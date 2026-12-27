import * as THREE from 'three';
import { BUILDINGS, ENTRANCE, EXTERNAL_ROADS, GARDEN, ROADS, VILLA_CLUSTER_BY_ID } from '../data/community.js';
import { Kit, scaleUV } from '../core/kit.js';
/** 道路、人行道、路缘、车道、斑马线（第2-3周） */
export function buildRoads(mats) {
    const group = new THREE.Group();
    group.name = 'roads';
    const kit = new Kit();
    const dashKit = new Kit();
    [...EXTERNAL_ROADS, ...ROADS].forEach((road, index) => {
        if (road.id === 'garage-ramp')
            return; // 由真实下坡面和地面开洞单独建模
        const [x0, z0] = road.from;
        const [x1, z1] = road.to;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const length = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);
        const cx = (x0 + x1) / 2;
        const cz = (z0 + z1) / 2;
        // 大场景远景深度精度较低，路面与人行道需有可见高差，避免闪烁条纹。
        const y = 0.115 + index * 0.003;
        const sidewalk = new THREE.PlaneGeometry(road.width + 4.2, length + 3.6);
        sidewalk.rotateX(-Math.PI / 2);
        sidewalk.rotateY(angle);
        sidewalk.translate(cx, 0.04, cz);
        scaleUV(sidewalk, (road.width + 4.2) / 4, (length + 3.6) / 4);
        sidewalk.userData.walkable = true;
        const sidewalkMesh = new THREE.Mesh(sidewalk, mats.sidewalk);
        sidewalkMesh.receiveShadow = true;
        group.add(sidewalkMesh);
        const asphalt = new THREE.PlaneGeometry(road.width, length);
        asphalt.rotateX(-Math.PI / 2);
        asphalt.rotateY(angle);
        asphalt.translate(cx, y, cz);
        scaleUV(asphalt, road.width / 6, length / 6);
        asphalt.userData.walkable = true;
        const roadMesh = new THREE.Mesh(asphalt, mats.asphalt);
        roadMesh.receiveShadow = true;
        group.add(roadMesh);
        // 路缘石
        const halfW = road.width / 2 + 0.16;
        const nx = Math.cos(angle);
        const nz = -Math.sin(angle);
        kit.box(0.3, 0.18, length, mats.concrete, cx + nx * halfW, y - 0.02, cz + nz * halfW, angle);
        kit.box(0.3, 0.18, length, mats.concrete, cx - nx * halfW, y - 0.02, cz - nz * halfW, angle);
        // 中心虚线
        const step = 9;
        for (let s = 6; s < length - 4; s += step) {
            const t = s / length;
            const px = x0 + dx * t;
            const pz = z0 + dz * t;
            dashKit.plane(0.18, 4, mats.roadLine, px, y + 0.023, pz, angle);
        }
    });
    // --- 林荫中央分隔带（主路北段） --------------------------------------
    const medianZ0 = 48;
    const medianZ1 = -126;
    const medianLen = medianZ0 - medianZ1;
    kit.box(1.15, 0.18, medianLen, mats.lawn, 5, 0.1, (medianZ0 + medianZ1) / 2);
    kit.box(0.14, 0.22, medianLen, mats.concrete, 4.37, 0.1, (medianZ0 + medianZ1) / 2);
    kit.box(0.14, 0.22, medianLen, mats.concrete, 5.63, 0.1, (medianZ0 + medianZ1) / 2);
    for (let z = medianZ0 - 6; z > medianZ1 + 6; z -= 18) {
        kit.box(0.72, 0.42, 11, mats.hedge, 5, 0.4, z);
    }
    // --- 中央环岛 --------------------------------------------------------
    const ringGeo = new THREE.RingGeometry(GARDEN.plaza, GARDEN.ring, 120);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.translate(GARDEN.x, 0.045, GARDEN.z);
    scaleUV(ringGeo, 8, 8);
    ringGeo.userData.walkable = true;
    const ring = new THREE.Mesh(ringGeo, mats.asphalt);
    ring.receiveShadow = true;
    group.add(ring);
    const ringEdge = new THREE.RingGeometry(GARDEN.ring - 0.4, GARDEN.ring + 0.15, 120);
    ringEdge.rotateX(-Math.PI / 2);
    ringEdge.translate(GARDEN.x, 0.055, GARDEN.z);
    const ringEdgeMesh = new THREE.Mesh(ringEdge, mats.concrete);
    ringEdgeMesh.receiveShadow = true;
    group.add(ringEdgeMesh);
    // --- 入户车道 --------------------------------------------------------
    for (const b of BUILDINGS) {
        const front = frontPoint(b);
        const target = roadAccessPoint(b);
        const dx = target[0] - front[0];
        const dz = target[1] - front[1];
        const length = Math.hypot(dx, dz);
        if (length < 1)
            continue;
        const angle = Math.atan2(dx, dz);
        const geo = new THREE.PlaneGeometry(5.2, length + 1.2);
        geo.rotateX(-Math.PI / 2);
        geo.rotateY(angle);
        geo.translate((front[0] + target[0]) / 2, 0.036, (front[1] + target[1]) / 2);
        scaleUV(geo, 1.6, length / 3.2);
        const mesh = new THREE.Mesh(geo, mats.sidewalk);
        mesh.receiveShadow = true;
        group.add(mesh);
        // 门前回车铺装
        kit.plane(6.4, 5.6, mats.sidewalk, front[0], 0.038, front[1]);
    }
    // --- 环岛四向人行横道 ------------------------------------------------
    for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        for (let k = 0; k < 7; k += 1) {
            const r = GARDEN.plaza + 1.3 + k * 1.15;
            const px = GARDEN.x + Math.cos(a) * r;
            const pz = GARDEN.z + Math.sin(a) * r;
            dashKit.plane(0.55, 7.4, mats.roadLine, px, 0.07, pz, -a);
        }
    }
    // --- 入口斑马线 ------------------------------------------------------
    for (let i = 0; i < 7; i += 1) {
        dashKit.plane(8.4, 0.55, mats.roadLine, ENTRANCE.x, 0.19, ENTRANCE.z - 6 + i * 1.25);
    }
    for (let i = 0; i < 6; i += 1) {
        dashKit.plane(14.0, 0.55, mats.roadLine, 192, 0.19, -29 + i * 1.35);
    }
    kit.build(group, { castShadow: false, receiveShadow: true, name: 'road-curbs' });
    dashKit.build(group, { castShadow: false, receiveShadow: false, name: 'road-markings' });
    return group;
}
/** 楼栋正门（局部 +Z）在世界坐标中的点 */
export function frontPoint(b) {
    const depth = b.type === 'A' ? 14 : b.type === 'B' ? 12 : 11;
    const dx = Math.sin(b.rotation);
    const dz = Math.cos(b.rotation);
    return [b.x + dx * (depth / 2 + 0.2), b.z + dz * (depth / 2 + 0.2)];
}
/** 楼栋对应的道路接入点 */
export function roadAccessPoint(b) {
    const cluster = VILLA_CLUSTER_BY_ID[b.id];
    if (cluster === 'A')
        return [-205, b.z];
    if (cluster === 'B')
        return [b.x, 145];
    if (cluster === 'C')
        return [b.x, -145];
    return [115, b.z];
}
