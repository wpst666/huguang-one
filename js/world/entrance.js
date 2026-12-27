import * as THREE from 'three';
import { PARKING, EXTERNAL_ROADS, ROADS } from '../data/community.js';
import { SITE_ZONES } from '../config/siteLayout.js';
import { Kit, hipRoofGeometry } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
import { addCollider } from './colliders.js';
export const GATES = [
    { id: 'main', name: '湖光壹号 · 主入口', ...SITE_ZONES.mainGate },
    { id: 'east', name: '湖光壹号 · 东入口', ...SITE_ZONES.eastGate },
    { id: 'rear', name: '后勤消防入口', ...SITE_ZONES.rearGate },
    { id: 'north', name: '湖光壹号 · 北苑次入口', ...SITE_ZONES.northGate },
].map(g => {
    const closest = EXTERNAL_ROADS.map(r => { const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1]; const t = Math.max(0, Math.min(1, ((g.x - r.from[0]) * dx + (g.z - r.from[1]) * dz) / (dx * dx + dz * dz))); return { r, x: r.from[0] + t * dx, z: r.from[1] + t * dz }; }).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))[0];
    const len = Math.hypot(closest.x - g.x, closest.z - g.z);
    const nx = (closest.x - g.x) / len, nz = (closest.z - g.z) / len;
    return { ...g, road: closest.r.id, normal: [nx, nz], rotation: Math.atan2(nx, nz), roadTangent: [closest.r.to[0] - closest.r.from[0], closest.r.to[1] - closest.r.from[1]] };
});
export function entranceAudit() {
    return GATES.map(g => ({ id: g.id, x: g.x, z: g.z, road: g.road, normal: g.normal, rotation: g.rotation, laneWidth: 9,
        connected: ROADS.some(r => Math.abs((g.x - r.from[0]) * (r.to[1] - r.from[1]) - (g.z - r.from[1]) * (r.to[0] - r.from[0])) < .1 && Math.min(r.from[0], r.to[0]) - 1 <= g.x && Math.max(r.from[0], r.to[0]) + 1 >= g.x && Math.min(r.from[1], r.to[1]) - 1 <= g.z && Math.max(r.from[1], r.to[1]) + 1 >= g.z) }));
}
function addFence(kit, mats, from, to) {
    const [x0, z0] = from;
    const [x1, z1] = to;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const length = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const steps = Math.max(1, Math.round(length / 6));
    // 石基
    kit.box(0.42, 0.42, length, mats.stone, (x0 + x1) / 2, 0.21, (z0 + z1) / 2, angle);
    // 横杆
    for (const h of [0.72, 1.38, 1.92]) {
        kit.box(0.07, 0.07, length, mats.metal, (x0 + x1) / 2, h, (z0 + z1) / 2, angle);
    }
    // 立柱
    for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const px = x0 + dx * t;
        const pz = z0 + dz * t;
        kit.box(0.34, 2.1, 0.34, mats.stone, px, 1.05, pz, angle);
        kit.box(0.44, 0.14, 0.44, mats.sidewalk, px, 2.16, pz, angle);
    }
}
function buildGate(mats, g) {
    const root = new THREE.Group();
    root.name = 'gate-' + g.id;
    root.position.set(g.x, 0, g.z);
    root.rotation.y = g.rotation;
    const k = new Kit();
    k.plane(35, 18, mats.plaza, 0, .06, 0);
    // The complete assembly uses local +Z toward the closest external road.
    k.plane(9, 21, mats.asphalt, 0, .07, 0);
    for (const x of [-6.7, 6.7]) {
        k.box(1.4, 5.5, 1.6, mats.stone, x, 2.75, 0);
        k.box(1.7, .22, 1.9, mats.sidewalk, x, 5.5, 0);
    }
    k.box(15, .55, 2.3, mats.stone, 0, 5.35, 0);
    const roof = hipRoofGeometry(17.4, 4.3, 1.2);
    roof.translate(0, 5.7, 0);
    k.add(roof, mats.roofTile);
    for (const face of [-1, 1]) {
        k.box(9.4, 1.08, .16, mats.wood, 0, 5.12, face * 2.15);
        const text = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.0), new THREE.MeshBasicMaterial({ map: signTexture(g.name, face === 1 ? 'HUGUANG ONE · WELCOME' : '平安出行 · 欢迎归家'), transparent: true }));
        text.position.set(0, 5.12, face * 2.24);
        text.rotation.y = face === 1 ? 0 : Math.PI;
        root.add(text);
    }
    // Side guard pavilion, separate pedestrian wicket and outward facing name wall.
    k.box(4.7, 3.2, 4.5, mats.sidewalk, 11.1, 1.6, -2.8);
    k.box(5.5, .28, 5.2, mats.roofTile, 11.1, 3.35, -2.8);
    k.box(3.9, 1.6, .12, mats.glass, 11.1, 1.9, -.48);
    k.box(.12, 1.6, 3.5, mats.glass, 8.7, 1.9, -2.8);
    k.box(6, 2.9, .65, mats.stone, -15, 1.45, -1.4);
    const wallText = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.6), new THREE.MeshBasicMaterial({ map: signTexture('湖光壹号', 'HUGUANG ONE'), transparent: true }));
    wallText.position.set(-15, 1.7, -1.04);
    root.add(wallText);
    k.plane(2.8, 18, mats.sidewalk, -10, .09, 0);
    for (const x of [-11.6, -8.4]) {
        k.box(.3, 1.4, .4, mats.metal, x, .7, 0);
        k.box(.15, .3, .2, mats.glass, x, 1.25, .23);
    }
    // Raised barrier leaves a real 4.8 m vehicle clearance at the centre.
    k.box(.45, 1.15, .45, mats.metal, 4.8, .58, 3);
    const barrier = new THREE.BoxGeometry(4.5, .12, .12);
    barrier.rotateZ(-Math.PI * .42);
    barrier.translate(4.8 - .56, 3.2, 3);
    k.add(barrier, mats.roadLine);
    for (const x of [-15, 15]) {
        k.box(4, .4, 2, mats.stone, x, .2, -6.2);
        k.box(3.7, .35, 1.7, mats.hedge, x, .58, -6.2);
    }
    for (let i = 0; i < 6; i++)
        k.plane(.6, 7.5, mats.roadLine, -3 + i * 1.2, .09, 7.7);
    k.build(root, { castShadow: false, receiveShadow: true, name: 'gate-assembly-' + g.id });
    const c = Math.cos(g.rotation), s = Math.sin(g.rotation);
    for (const [x, z, w, d] of [[-6.7, 0, 1.4, 1.6], [6.7, 0, 1.4, 1.6], [11.1, -2.8, 4.7, 4.5], [-15, -1.4, 6, .65]])
        addCollider(g.x + x * c + z * s, g.z - x * s + z * c, w / 2, d / 2, g.rotation);
    return root;
}
export function buildEntrance(mats) {
    const group = new THREE.Group();
    group.name = 'entrance';
    const kit = new Kit();
    const parkingSpots = [];
    for (const g of GATES)
        group.add(buildGate(mats, g));
    // Four real perimeter openings, including the new northern road connection.
    for (const [a, b] of [
        [[-270, 190], [42, 190]], [[78, 190], [175, 190]],
        [[-270, 190], [-270, -193]], [[-270, -193], [-263, -193]],
        [[-227, -193], [17, -193]], [[53, -193], [175, -193]],
        [[175, 190], [175, -7]], [[175, -43], [175, -193]],
    ])
        addFence(kit, mats, a, b);
    // --- 停车场 ----------------------------------------------------------
    const lotGeo = new THREE.PlaneGeometry(PARKING.w, PARKING.d);
    lotGeo.rotateX(-Math.PI / 2);
    lotGeo.translate(PARKING.x, 0.042, PARKING.z);
    const lot = new THREE.Mesh(lotGeo, mats.asphalt);
    lot.receiveShadow = true;
    group.add(lot);
    kit.plane(6, 6.2, mats.asphalt, PARKING.x - 17.8, 0.044, PARKING.z);
    const stallW = 4.6;
    const stallD = 5.2;
    const startX = PARKING.x - (6 * stallW) / 2;
    for (const rowZ of [PARKING.z - 4.6, PARKING.z + 4.6]) {
        for (let i = 0; i <= 6; i += 1) {
            const px = startX + i * stallW;
            kit.box(0.12, 0.02, stallD, mats.roadLine, px, 0.056, rowZ);
        }
        kit.box(6 * stallW, 0.02, 0.12, mats.roadLine, PARKING.x, 0.056, rowZ - stallD / 2);
        for (let i = 0; i < 6; i += 1) {
            parkingSpots.push({
                x: startX + (i + 0.5) * stallW,
                z: rowZ,
                rotation: rowZ < PARKING.z ? Math.PI / 2 : -Math.PI / 2,
            });
        }
    }
    // 停车场灯柱基座
    for (const px of [PARKING.x - 12, PARKING.x + 12]) {
        kit.box(0.5, 0.2, 0.5, mats.concrete, px, 0.11, PARKING.z);
    }
    kit.build(group, { castShadow: false, receiveShadow: true, name: 'perimeter-and-parking' });
    return { group, parkingSpots };
}
