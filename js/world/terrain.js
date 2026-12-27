import * as THREE from 'three';
import { LAKE_OUTLINE, WORLD } from '../data/community.js';
/** 湖面轮廓平滑后的多边形（XZ），供地形、放置、拾取共用 */
export function lakePolygon() {
    const curve = new THREE.CatmullRomCurve3(LAKE_OUTLINE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
    const pts = curve.getPoints(220);
    return pts.map((p) => [p.x, p.z]);
}
export function makeLakeShape(poly) {
    // Shape 在 XY 平面，rotateX(-PI/2) 后 (x, y) -> (x, 0, -y)，因此 y 取 -z
    return new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
}
export function buildTerrain(mats) {
    const group = new THREE.Group();
    group.name = 'terrain';
    const lake = lakePolygon();
    const lakeShape = makeLakeShape(lake);
    // --- 大地面（带湖面开洞） -------------------------------------------
    const span = 1400;
    const groundShape = new THREE.Shape();
    groundShape.moveTo(-span, -span);
    groundShape.lineTo(span, -span);
    groundShape.lineTo(span, span);
    groundShape.lineTo(-span, span);
    groundShape.closePath();
    groundShape.holes.push(lakeShape);
    const garageOpening = new THREE.Path();
    garageOpening.moveTo(154, 158);
    garageOpening.lineTo(166, 158);
    garageOpening.lineTo(166, 188);
    garageOpening.lineTo(154, 188);
    garageOpening.closePath();
    groundShape.holes.push(garageOpening);
    const groundGeo = new THREE.ShapeGeometry(groundShape, 12);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(groundGeo, mats.ground);
    ground.receiveShadow = true;
    ground.name = 'ground';
    ground.geometry.userData.walkable = true;
    ground.userData.physicsWalk = true;
    group.add(ground);
    // --- 湖岸沙滩环（外扩 5%） ------------------------------------------
    const cx = lake.reduce((s, p) => s + p[0], 0) / lake.length;
    const cz = lake.reduce((s, p) => s + p[1], 0) / lake.length;
    const outer = lake.map(([x, z]) => {
        const dx = x - cx;
        const dz = z - cz;
        const len = Math.hypot(dx, dz) || 1;
        const scale = 1 + 2.6 / len;
        return [cx + dx * scale, cz + dz * scale];
    });
    const ringShape = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, -z)));
    ringShape.holes.push(makeLakeShape(lake));
    const ringGeo = new THREE.ShapeGeometry(ringShape, 8);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.translate(0, 0.02, 0);
    const shore = new THREE.Mesh(ringGeo, mats.sand);
    shore.receiveShadow = true;
    shore.name = 'shore';
    shore.geometry.userData.walkable = true;
    shore.userData.physicsWalk = true;
    group.add(shore);
    // --- 湖岸挡墙 --------------------------------------------------------
    const wallPositions = [];
    const wallUvs = [];
    const depth = 1.5;
    for (let i = 0; i < lake.length; i += 1) {
        const a = lake[i];
        const b = lake[(i + 1) % lake.length];
        const u0 = i * 0.5;
        const u1 = u0 + 0.5;
        wallPositions.push(a[0], 0.02, a[1], b[0], 0.02, b[1], b[0], -depth, b[1]);
        wallUvs.push(u0, 0, u1, 0, u1, 1);
        wallPositions.push(a[0], 0.02, a[1], b[0], -depth, b[1], a[0], -depth, a[1]);
        wallUvs.push(u0, 0, u1, 1, u0, 1);
    }
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wallUvs, 2));
    wallGeo.computeVertexNormals();
    const wallMat = mats.sand.clone();
    wallMat.color = new THREE.Color(0x9d9078);
    wallMat.side = THREE.DoubleSide;
    const lakeWall = new THREE.Mesh(wallGeo, wallMat);
    lakeWall.receiveShadow = true;
    group.add(lakeWall);
    // --- 水面 ------------------------------------------------------------
    const waterGeo = new THREE.ShapeGeometry(lakeShape, 12);
    waterGeo.rotateX(-Math.PI / 2);
    // 世界坐标 UV 太大，压缩到"每 8 米一个波纹"
    const uv = waterGeo.getAttribute('uv');
    const ca = Math.cos(0.42);
    const sa = Math.sin(0.42);
    for (let i = 0; i < uv.count; i += 1) {
        const u = uv.getX(i) * 0.3;
        const v = uv.getY(i) * 0.3;
        uv.setXY(i, u * ca - v * sa, u * sa + v * ca);
    }
    const waterMat = mats.water.clone();
    const waterNormal = mats.water.normalMap.clone();
    waterNormal.repeat.set(1, 1);
    waterNormal.needsUpdate = true;
    waterMat.normalMap = waterNormal;
    waterMat.normalScale = new THREE.Vector2(0.2, 0.2);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = -1.12;
    water.name = 'water';
    group.add(water);
    // 两层浅水色带：用真实岸线生成，不再让整片湖从岸边到中心只有同一种颜色。
    for (const [inset, color, opacity, y] of [
        [3.6, 0x9dd0c5, 0.34, -1.095],
        [8.2, 0x70b5b6, 0.17, -1.105],
    ]) {
        const inner = lake.map(([x, z]) => {
            const dx = x - cx;
            const dz = z - cz;
            const len = Math.hypot(dx, dz) || 1;
            return [x - dx / len * inset, z - dz / len * inset];
        });
        const band = makeLakeShape(lake);
        band.holes.push(makeLakeShape(inner));
        const geo = new THREE.ShapeGeometry(band, 8);
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            depthWrite: false,
            side: THREE.DoubleSide,
        }));
        mesh.position.y = y;
        mesh.name = 'shallow-water-band';
        group.add(mesh);
    }
    // --- 湖底（避免水边透空） -------------------------------------------
    const bottomGeo = new THREE.ShapeGeometry(lakeShape, 8);
    bottomGeo.rotateX(-Math.PI / 2);
    const bottom = new THREE.Mesh(bottomGeo, new THREE.MeshStandardMaterial({ color: 0x2c3a34, roughness: 1, metalness: 0 }));
    bottom.position.y = -2.4;
    group.add(bottom);
    // 滨湖步道/平台由 lakesidePark 模块统一重建，避免新旧两套重叠。
    return { group, waterMaterial: waterMat, waterNormalMap: waterNormal, lake };
}
/** 折线向"湖心方向"偏移（用于栏杆 / 步道边缘） */
export function offsetPolyline(points, distance) {
    return points.map(([x, z], i) => {
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];
        let dx = next[0] - prev[0];
        let dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        // 步道沿 +Z 方向行进时，-X 指向湖面
        return [x - dz * distance, z + dx * distance];
    });
}
/** 判定世界坐标是否在场地范围内 */
export function inWorld(x, z) {
    return x > WORLD.minX && x < WORLD.maxX && z > WORLD.minZ && z < WORLD.maxZ;
}
