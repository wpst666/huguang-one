import { promenadeHeight, bridgeProfile } from './accessibleBridge.js';
import { route, walkProxy, gradedRibbon } from './physicsSurfaces.js';
import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { Kit, ribbonGeometry } from '../core/kit.js';
import { lakePolygon } from './terrain.js';
import { BUILDINGS, GARDEN, ROADS, WORLD } from '../data/community.js';
import { signTexture } from '../core/textures.js';
import { landscapeTree, flowerDrift } from './outdoorAssets.js';
import { boxRecord, canPlace, registerSpatial } from '../config/spatial.js';
import { pointInPolygon } from '../core/utils.js';
function centroid(points) {
    let x = 0;
    let z = 0;
    for (const p of points) {
        x += p[0];
        z += p[1];
    }
    return [x / points.length, z / points.length];
}
function nearBuildings(x, z, pad = 6) {
    return BUILDINGS.some((b) => Math.hypot(x - b.x, z - b.z) < pad + (b.type === 'A' ? 10 : 8));
}
function signSprite(name, sub) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: signTexture(name, sub),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
    }));
    sprite.scale.set(7.5, 2.3, 1);
    sprite.renderOrder = 50;
    return sprite;
}
export function buildLakesidePark(mats) {
    const group = new THREE.Group();
    group.name = 'lakeside-park';
    const categories = {
        path: new THREE.Group(),
        decks: new THREE.Group(),
        pavilion: new THREE.Group(),
        plaza: new THREE.Group(),
        ecology: new THREE.Group(),
        pets: new THREE.Group(),
        lighting: new THREE.Group(),
        labels: new THREE.Group(),
    };
    for (const [key, cat] of Object.entries(categories)) {
        cat.name = `park-${key}`;
        group.add(cat);
    }
    const kit = new Kit();
    const lightSpots = [];
    const objects = [];
    const places = [];
    const pickTargets = [];
    const lake = lakePolygon();
    const [] = centroid(lake);
    // 使用湖岸多边形有向面积确定外侧法线，避免凹岸/质心方向把步道推进湖里
    let area = 0;
    for (let i = 0; i < lake.length; i += 1) {
        const a = lake[i];
        const b = lake[(i + 1) % lake.length];
        area += a[0] * b[1] - b[0] * a[1];
    }
    const ccw = area > 0;
    const outwardAt = (x, z) => {
        let best = Infinity;
        let nx = 0;
        let nz = 1;
        for (let i = 0; i < lake.length; i += 1) {
            const a = lake[i];
            const b = lake[(i + 1) % lake.length];
            const ex = b[0] - a[0];
            const ez = b[1] - a[1];
            const len = Math.hypot(ex, ez) || 1;
            const px = x - a[0];
            const pz = z - a[1];
            const t = Math.max(0, Math.min(1, (px * ex + pz * ez) / (len * len)));
            const qx = a[0] + ex * t;
            const qz = a[1] + ez * t;
            const d = Math.hypot(x - qx, z - qz);
            if (d < best) {
                best = d;
                nx = ccw ? ez / len : -ez / len;
                nz = ccw ? -ex / len : ex / len;
            }
        }
        return [nx, nz];
    };
    const pushOutside = (x, z) => {
        let px = x;
        let pz = z;
        let [nx, nz] = outwardAt(px, pz);
        for (let k = 0; k < 8 && pointInPolygon(px, pz, lake); k += 1) {
            px += nx * 2.4;
            pz += nz * 2.4;
        }
        return [px, pz];
    };
    const lakePad = 5.4;
    const pathControl = lake.map(([x, z]) => {
        const [ox, oz] = outwardAt(x, z);
        const [px, pz] = pushOutside(x + ox * lakePad, z + oz * lakePad);
        return [
            Math.max(WORLD.minX + 3, Math.min(WORLD.maxX - 3, px)),
            Math.max(WORLD.minZ + 3, Math.min(WORLD.maxZ - 3, pz)),
        ];
    });
    const pathCurve = new THREE.CatmullRomCurve3(pathControl.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
    const samples = pathCurve.getSpacedPoints(260).slice(0, -1).map((p) => {
        const [x, z] = pushOutside(p.x, p.z);
        return [
            Math.max(WORLD.minX + 3, Math.min(WORLD.maxX - 3, x)),
            Math.max(WORLD.minZ + 3, Math.min(WORLD.maxZ - 3, z)),
        ];
    });
    samples.push(samples[0]);
    const pathMat = new THREE.MeshBasicMaterial({
        map: mats.sidewalk.map ?? null,
        color: 0xcfc4b1,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: true,
    });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x8c8578, side: THREE.DoubleSide, depthTest: true, depthWrite: true });
    const pathGeo = gradedRibbon(samples, 3.6, promenadeHeight);
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.renderOrder = 2;
    pathMesh.name = 'park-loop-path';
    pathMesh.receiveShadow = true;
    categories.path.add(pathMesh);
    walkProxy(categories.path, pathGeo, 'lake-loop');
    route(categories.path, 'lake-loop', samples.map(([x, z]) => new THREE.Vector3(x, bridgeProfile(x, z).distance < 1.4 ? bridgeProfile(x, z).height : promenadeHeight(x, z), z)), 3.6, 'loop');
    pathGeo.computeBoundingBox();
    if (pathGeo.boundingBox) {
        objects.push({ name: '环湖步道', kind: 'path', box: pathGeo.boundingBox.clone(), x: 0, z: 0 });
    }
    // 路缘 / 湖侧收边
    const edgeL = samples.map(([x, z], i) => {
        const prev = samples[(i - 1 + samples.length - 1) % (samples.length - 1)];
        const next = samples[(i + 1) % (samples.length - 1)];
        let dx = next[0] - prev[0];
        let dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        return [x - dz * 1.95, z + dx * 1.95];
    });
    const edgeR = samples.map(([x, z], i) => {
        const prev = samples[(i - 1 + samples.length - 1) % (samples.length - 1)];
        const next = samples[(i + 1) % (samples.length - 1)];
        let dx = next[0] - prev[0];
        let dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        return [x + dz * 1.95, z - dx * 1.95];
    });
    for (const edge of [edgeL, edgeR]) {
        const geo = gradedRibbon(edge, .22, (x, z) => promenadeHeight(x, z) + .025);
        const mesh = new THREE.Mesh(geo, edgeMat);
        mesh.receiveShadow = true;
        categories.path.add(mesh);
    }
    // 与现有园林/道路的接驳
    const connector = (from, via, to) => {
        const curve = new THREE.CatmullRomCurve3([from, via, to].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
        const pts = curve.getSpacedPoints(30).map((p) => [p.x, p.z]);
        const geo = ribbonGeometry(pts, 3.0, 0.16, 0.4);
        const mesh = new THREE.Mesh(geo, pathMat);
        mesh.receiveShadow = true;
        categories.path.add(mesh);
        walkProxy(categories.path, geo, 'lake-connector');
        route(categories.path, 'lake-connector-' + from.join('-'), pts.map(([x, z]) => new THREE.Vector3(x, .16, z)), 3, 'connector');
    };
    // Removed the disconnected north-plaza spur and its physics/navigation geometry.
    // The old branch stopped in the lawn. Connect the actual loop to the plaza entrance.
    const plazaEntry = [-36, -72], shore = samples.reduce((best, p) => Math.hypot(p[0] - plazaEntry[0], p[1] - plazaEntry[1]) < Math.hypot(best[0] - plazaEntry[0], best[1] - plazaEntry[1]) ? p : best, samples[0]);
    connector(shore, [(shore[0] + plazaEntry[0]) / 2, (shore[1] + plazaEntry[1]) / 2], plazaEntry);
    const pathAt = (x, z) => {
        let best = 0;
        let dist = Infinity;
        for (let i = 0; i < samples.length; i += 1) {
            const d = Math.hypot(samples[i][0] - x, samples[i][1] - z);
            if (d < dist) {
                dist = d;
                best = i;
            }
        }
        return { point: samples[best], out: outwardAt(samples[best][0], samples[best][1]), index: best };
    };
    const addDeck = (name, target, sizeX, sizeZ) => {
        const { point, out } = pathAt(target[0], target[1]);
        const center = [point[0] - out[0] * (sizeZ / 2 + 1.8), point[1] - out[1] * (sizeZ / 2 + 1.8)];
        const platform = new THREE.Group();
        platform.name = 'accessible-deck/' + name;
        platform.position.set(center[0], 0, center[1]);
        platform.rotation.y = Math.atan2(out[0], out[1]);
        categories.decks.add(platform);
        const dk = new Kit(), y = .16;
        dk.walkBox(sizeX, .18, sizeZ, mats.wood, 0, y - .09, 0);
        for (let x = -sizeX / 2 + .1; x < sizeX / 2; x += .28)
            dk.box(.012, .008, sizeZ - .04, mats.metal, x, y + .004, 0);
        for (const sx of [-1, 1]) {
            dk.box(.18, .28, sizeZ - .2, mats.wood, sx * (sizeX / 2 - .2), y - .25, 0);
            for (const sz of [-1, 1])
                dk.cylinder(.14, .18, 2.88, 10, mats.wood, sx * (sizeX / 2 - .35), -1, sz * (sizeZ / 2 - .35));
        }
        const rail = (x0, z0, x1, z1) => { const length = Math.hypot(x1 - x0, z1 - z0), angle = Math.atan2(x1 - x0, z1 - z0); for (const t of [0, 1])
            dk.box(.08, 1.05, .08, mats.metal, x0 + (x1 - x0) * t, y + .525, z0 + (z1 - z0) * t); for (const h of [.55, 1.05])
            dk.box(.055, .055, length, mats.metal, (x0 + x1) / 2, y + h, (z0 + z1) / 2, angle); };
        rail(-sizeX / 2, -sizeZ / 2, -sizeX / 2, sizeZ / 2);
        rail(sizeX / 2, -sizeZ / 2, sizeX / 2, sizeZ / 2);
        rail(-sizeX / 2, -sizeZ / 2, sizeX / 2, -sizeZ / 2);
        rail(-sizeX / 2, sizeZ / 2, -1.3, sizeZ / 2);
        rail(1.3, sizeZ / 2, sizeX / 2, sizeZ / 2);
        dk.build(platform, { name: 'accessible-deck-frame' });
        route(platform, 'deck/' + name, [new THREE.Vector3(0, y, sizeZ / 2 + 1.8), new THREE.Vector3(0, y, sizeZ / 2), new THREE.Vector3(0, y, 0)], 2.6, 'deck');
        objects.push({ name, kind: 'deck', box: new THREE.Box3(new THREE.Vector3(center[0] - sizeX / 2, 0, center[1] - sizeZ / 2), new THREE.Vector3(center[0] + sizeX / 2, y + 1.1, center[1] + sizeZ / 2)), x: center[0], z: center[1] });
        lightSpots.push({ x: center[0], z: center[1], y: 2.0, color: 0xffd8a8, intensity: 14, distance: 14 });
    };
    addDeck('望湖栈桥', [-50, 52], 7.0, 4.6);
    addDeck('北岸亲水平台', [-72, 96], 6.0, 4.2);
    addDeck('南岸观景挑台', [-55, -42], 6.0, 4.0);
    addDeck('西岸观景台', [-160, 34], 6, 4);
    // 望湖亭：基础、八柱、双层檐口、栏杆、座椅、灯
    const pav = new THREE.Group();
    pav.name = 'pavilion';
    const px = -32;
    const pz = 70;
    publicFacility(categories.pavilion, 'pavilion', px, pz);
    lightSpots.push({ x: px, z: pz, y: 2.3, color: 0xffd9a8, intensity: 18, distance: 18 });
    objects.push({ name: '望湖亭', kind: 'pavilion', box: new THREE.Box3(new THREE.Vector3(px - 5.4, 0, pz - 5.4), new THREE.Vector3(px + 5.4, 6.5, pz + 5.4)), x: px, z: pz });
    // 湖畔休闲广场：完整铺装、树池、座椅、灯、指示牌
    const plazaX = -40;
    const plazaZ = 86;
    publicFacility(categories.plaza, 'plaza', plazaX, plazaZ);
    lightSpots.push({ x: plazaX, z: plazaZ, y: 3.0, color: 0xffd6a2, intensity: 18, distance: 20 });
    objects.push({ name: '湖畔广场', kind: 'plaza', box: new THREE.Box3(new THREE.Vector3(plazaX - 6.5, 0, plazaZ - 4.5), new THREE.Vector3(plazaX + 6.5, 1.0, plazaZ + 4.5)), x: plazaX, z: plazaZ });
    // 沿步道座椅 / 垃圾桶 / 灯具
    // 座椅/灯具集中到广场与亭子，沿湖路径不再放置容易落入水面的小家具。
    // 保留少量路灯位置用于夜间辨识。
    for (let i = 0; i < 7; i += 1) {
        const idx = Math.floor((i / 7) * (samples.length - 1));
        const [x, z] = samples[idx];
        const [ox, oz] = outwardAt(x, z);
        const lx = x + ox * 3.8;
        const lz = z + oz * 3.8;
        if (lx < WORLD.minX + 1 || lx > WORLD.maxX - 1 || lz < WORLD.minZ + 1 || lz > WORLD.maxZ - 1)
            continue;
        if (pointInPolygon(lx, lz, lake))
            continue;
        kit.cylinder(0.08, 0.1, 3.3, 8, mats.metal, lx, 1.65, lz);
        kit.box(0.28, 0.12, 0.28, mats.metal, lx, 3.3, lz);
        lightSpots.push({ x: lx, z: lz, y: 3.2, color: 0xffd7a1, intensity: 10, distance: 13 });
        objects.push({ name: `环湖灯-${i + 1}`, kind: 'lamp', box: new THREE.Box3(new THREE.Vector3(lx - 0.2, 0, lz - 0.2), new THREE.Vector3(lx + 0.2, 3.4, lz + 0.2)), x: lx, z: lz });
    }
    // 宠物饮水/拾便点，放在广场与步道之间，不进入观景平台
    for (const [id, tx, tz] of [['pet-north', -64, 94], ['pet-south', -58, -54]]) {
        const { point, out } = pathAt(tx, tz);
        const x = point[0] + out[0] * 4.8;
        const z = point[1] + out[1] * 4.8;
        if (pointInPolygon(x, z, lake))
            continue;
        kit.box(0.35, 0.9, 0.25, mats.metal, x, 0.45, z);
        kit.cylinder(0.3, 0.3, 0.1, 12, mats.waterJet, x + 0.45, 0.45, z);
        kit.box(0.25, 0.18, 0.35, mats.sidewalk, x, 0.95, z);
        kit.box(0.9, 0.28, 0.55, mats.wood, x - 0.7, 0.25, z + 0.6);
        lightSpots.push({ x, z, y: 1.5, color: 0xffe0b0, intensity: 6, distance: 8 });
        objects.push({ name: id, kind: 'pet', box: new THREE.Box3(new THREE.Vector3(x - 0.9, 0, z - 0.6), new THREE.Vector3(x + 1.0, 1.1, z + 0.7)), x, z });
    }
    // 生态植物：三类乔木、灌木、岸线水生植物；全部做占用排除
    const treeSets = [
        { leaf: mats.leaf, scale: 1.0, count: 10 },
        { leaf: mats.leafDark, scale: 0.75, count: 9 },
        { leaf: mats.hedge, scale: 0.55, count: 8 },
    ];
    const plantBox = (x, z, pad = 2) => {
        if (x < WORLD.minX + 4 || x > WORLD.maxX - 4 || z < WORLD.minZ + 4 || z > WORLD.maxZ - 4)
            return false;
        // 四岸新增功能区不做公园散树，避免树冠压住滑梯/器材/舞台
        if (x > -90 && x < -60 && z > -125 && z < -100)
            return false;
        if (x > -128 && x < -96 && z > 116 && z < 140)
            return false;
        if (x > -49 && x < -23 && z > -93 && z < -67)
            return false;
        if (Math.hypot(x - px, z - pz) < 9)
            return false;
        if (pointInPolygon(x, z, lake))
            return false;
        if (nearBuildings(x, z, 4))
            return false;
        if (Math.hypot(x - GARDEN.x, z - GARDEN.z) < GARDEN.plaza + 5)
            return false;
        for (const o of objects) {
            if (Math.abs(x - o.x) < pad + 1.5 && Math.abs(z - o.z) < pad + 1.5)
                return false;
        }
        for (let i = 0; i < samples.length; i += 1) {
            if (Math.hypot(x - samples[i][0], z - samples[i][1]) < 4.2)
                return false;
        }
        for (const road of ROADS) {
            const dx = road.to[0] - road.from[0];
            const dz = road.to[1] - road.from[1];
            const len = Math.hypot(dx, dz) || 1;
            const t = ((x - road.from[0]) * dx + (z - road.from[1]) * dz) / (len * len);
            const px = road.from[0] + dx * Math.max(0, Math.min(1, t));
            const pz = road.from[1] + dz * Math.max(0, Math.min(1, t));
            if (Math.hypot(x - px, z - pz) < road.width / 2 + 4)
                return false;
        }
        return true;
    };
    const placedTrees = [];
    for (let i = 0; i < 36; i += 1) {
        const groups = [5, 22, 43, 67, 86, 105, 128, 149, 177, 200, 226, 247];
        const idx = groups[Math.floor(i / 3)] + [-2, 1, 3][i % 3];
        const [x, z] = samples[idx];
        const [ox, oz] = outwardAt(x, z);
        const tx = x + ox * (5.5 + (i % 3) * 2.1);
        const tz = z + oz * (5.5 + (i % 3) * 2.1);
        if (!plantBox(tx, tz, 2.4))
            continue;
        const type = i % 3;
        const scale = [1.0, 0.8, 0.55][type] * (0.9 + (i % 4) * 0.08);
        const treeFootprint = boxRecord('lake-tree/' + i, 'lake-tree/' + i, 'tree', tx, tz, 2.6 * scale, 2.6 * scale);
        if (!canPlace(treeFootprint))
            continue;
        registerSpatial(treeFootprint);
        placedTrees.push({ x: tx, z: tz, type, scale });
        objects.push({ name: `乔木-${i + 1}`, kind: 'tree', box: new THREE.Box3(new THREE.Vector3(tx - 0.7, 0, tz - 0.7), new THREE.Vector3(tx + 0.7, 2.6 * scale, tz + 0.7)), x: tx, z: tz });
    }
    // 合并树干/树冠 InstancedMesh
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7).translate(0, 1.1, 0);
    const leafGeo = new THREE.IcosahedronGeometry(1.3, 1).scale(1, 1.35, 1).translate(0, 3.0, 0);
    const trunk = new THREE.InstancedMesh(trunkGeo, mats.trunk, placedTrees.length);
    const byType = new Map();
    for (const t of placedTrees) {
        const arr = byType.get(t.type) ?? [];
        arr.push(t);
        byType.set(t.type, arr);
    }
    const matrix = new THREE.Matrix4();
    placedTrees.forEach((t, i) => {
        matrix.compose(new THREE.Vector3(t.x, 0, t.z), new THREE.Quaternion(), new THREE.Vector3(t.scale, t.scale, t.scale));
        trunk.setMatrixAt(i, matrix);
    });
    trunk.instanceMatrix.needsUpdate = true;
    trunk.castShadow = true;
    categories.ecology.add(trunk);
    for (const [type, list] of byType) {
        const mesh = new THREE.InstancedMesh(leafGeo, treeSets[type].leaf, list.length);
        list.forEach((t, i) => {
            matrix.compose(new THREE.Vector3(t.x, 0, t.z), new THREE.Quaternion(), new THREE.Vector3(t.scale, t.scale, t.scale));
            mesh.setMatrixAt(i, matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = true;
        categories.ecology.add(mesh);
    }
    // 灌木 / 花境
    const shrubs = [];
    for (let i = 0; i < 44; i += 1) {
        const idx = Math.floor((i / 44) * (samples.length - 1));
        const [x, z] = samples[idx];
        const [ox, oz] = outwardAt(x, z);
        const sx = x + ox * (2.8 + (i % 2) * 1.0);
        const sz = z + oz * (2.8 + (i % 2) * 1.0);
        if (!plantBox(sx, sz, 1.0))
            continue;
        shrubs.push([sx, sz, 0.45 + (i % 3) * 0.12]);
    }
    const shrubGeo = new THREE.IcosahedronGeometry(0.7, 1).scale(1.2, 0.55, 1.2).translate(0, 0.4, 0);
    const shrubMesh = new THREE.InstancedMesh(shrubGeo, mats.hedge, shrubs.length);
    shrubs.forEach(([x, z, s], i) => {
        matrix.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
        shrubMesh.setMatrixAt(i, matrix);
        objects.push({ name: `灌木-${i + 1}`, kind: 'shrub', box: new THREE.Box3(new THREE.Vector3(x - 0.5, 0, z - 0.5), new THREE.Vector3(x + 0.5, 0.8, z + 0.5)), x, z });
    });
    shrubMesh.instanceMatrix.needsUpdate = true;
    categories.ecology.add(shrubMesh);
    // 湖岸水生植物（低矮，避免穿入步道）
    const reeds = [];
    const innerPath = samples.map(([x, z]) => {
        const [ox, oz] = outwardAt(x, z);
        return [x - ox * 2.6, z - oz * 2.6];
    });
    for (let i = 0; i < 60; i += 1) {
        const idx = Math.floor((i / 60) * (innerPath.length - 1));
        const [x, z] = innerPath[idx];
        if (pointInPolygon(x, z, lake))
            continue;
        if (Math.hypot(x - samples[idx][0], z - samples[idx][1]) < 3.0)
            continue;
        reeds.push([x, z]);
    }
    const reedGeo = new THREE.ConeGeometry(0.08, 0.9, 5).translate(0, 0.45, 0);
    const reedMesh = new THREE.InstancedMesh(reedGeo, mats.leafDark, reeds.length);
    reeds.forEach(([x, z], i) => {
        matrix.makeTranslation(x, 0, z);
        reedMesh.setMatrixAt(i, matrix);
    });
    reedMesh.instanceMatrix.needsUpdate = true;
    categories.ecology.add(reedMesh);
    // 景石
    const rockGeo = new THREE.DodecahedronGeometry(0.7, 0);
    rockGeo.scale(1.3, 0.65, 1.0);
    rockGeo.translate(0, 0.35, 0);
    for (let i = 0; i < 14; i += 1) {
        const idx = Math.floor((i / 14) * (samples.length - 1));
        const [x, z] = samples[idx];
        const [ox, oz] = outwardAt(x, z);
        const rx = x + ox * (3.2 + (i % 3));
        const rz = z + oz * (3.2 + (i % 3));
        if (!plantBox(rx, rz, 0.8))
            continue;
        const mesh = new THREE.Mesh(rockGeo, mats.stone);
        mesh.position.set(rx, 0.05, rz);
        mesh.rotation.y = i * 1.7;
        mesh.scale.setScalar(0.55 + (i % 3) * 0.18);
        mesh.castShadow = true;
        categories.ecology.add(mesh);
        objects.push({ name: `景石-${i + 1}`, kind: 'rock', box: new THREE.Box3(new THREE.Vector3(rx - 0.8, 0, rz - 0.8), new THREE.Vector3(rx + 0.8, 1.0, rz + 0.8)), x: rx, z: rz });
    }
    // Refine the existing continuous ring: a running inlay, distance posts and themed rest pockets.
    // One graded stone edge only; removed duplicate fixed-height wood strip.
    let walked = 0, nextMarker = 0;
    for (let i = 1; i < samples.length; i++) {
        const a = samples[i - 1], b = samples[i];
        walked += Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (walked < nextMarker)
            continue;
        nextMarker += 100;
        const [ox, oz] = outwardAt(b[0], b[1]), x = b[0] + ox * 3.6, z = b[1] + oz * 3.6;
        const record = boxRecord('lake-mile-' + nextMarker, 'lake-mile-' + nextMarker, 'furniture', x, z, .8, .8);
        if (!canPlace(record))
            continue;
        registerSpatial(record);
        kit.box(.12, 1.2, .12, mats.metal, x, .6, z);
        kit.box(.8, .4, .12, mats.wood, x, 1.1, z);
        const label = new THREE.Mesh(new THREE.PlaneGeometry(.75, .32), new THREE.MeshBasicMaterial({ map: signTexture(String(nextMarker - 100) + 'm', 'LAKE LOOP'), transparent: true, side: THREE.DoubleSide }));
        label.position.set(x, 1.12, z + .08);
        categories.lighting.add(label);
        lightSpots.push({ x, z, y: 1, color: 0xffd2a0, intensity: 3, distance: 6 });
    }
    const themes = [{ x: -177, z: 55, theme: 0 }, { x: -140, z: -125, theme: 1 }, { x: -54, z: 91, theme: 2 }];
    for (const [index, node] of themes.entries()) {
        for (const [dx, dz, scale] of [[0, 0, .8], [4.6, 2.1, .66], [-3.8, 3.2, .58]])
            landscapeTree('shore-grove/' + index + '/' + dx, node.x + dx, node.z + dz, scale, node.theme);
        flowerDrift(node.x, node.z - 3, 7, 2, node.theme);
        const bench = boxRecord('shore-seat-' + index, 'shore-seat-' + index, 'furniture', node.x + 2, node.z - 5, 2.6, 1);
        if (canPlace(bench)) {
            registerSpatial(bench);
            const seat = publicFacility(categories.pavilion, 'bench', node.x + 2, node.z - 5);
            seat.scale.x = 2.6 / 2.15;
        }
    }
    // 标注
    const addPlace = (id, name, sub, x, z, y, w, d) => {
        const label = signSprite(name, sub);
        label.position.set(x, y, z);
        categories.labels.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(w, y + 2, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        pick.position.set(x, (y + 2) / 2, z);
        pick.userData.parkPlace = id;
        pickTargets.push(pick);
        group.add(pick);
        places.push({ id, name, subtitle: sub, x, z, label, pick });
    };
    addPlace('lake-path', '环湖步道', 'LAKESIDE TRAIL', -48, 40, 3.2, 30, 30);
    addPlace('lake-pavilion', '望湖亭', 'LAKE PAVILION', px, pz, 7.2, 12, 12);
    addPlace('lake-deck-north', '北岸亲水平台', 'WATER DECK', -72, 96, 3.2, 12, 10);
    addPlace('lake-plaza', '湖畔广场', 'LAKESIDE PLAZA', plazaX, plazaZ, 3.0, 15, 11);
    addPlace('lake-pets', '宠物饮水点', 'PET STATION', -64, 94, 2.2, 6, 6);
    kit.build(categories.pavilion, { castShadow: false, receiveShadow: true, name: 'park-kit' });
    categories.pavilion.name = 'park-pavilion-structures';
    // 简易空间检测：检查树木/座椅/景石与亭/平台/广场的重叠
    const overlaps = [];
    for (let i = 0; i < objects.length; i += 1) {
        for (let j = i + 1; j < objects.length; j += 1) {
            const a = objects[i];
            const b = objects[j];
            if (!a.box.intersectsBox(b.box))
                continue;
            const kinds = new Set([a.kind, b.kind]);
            const allowed = kinds.has('path') ||
                (kinds.has('bench') && kinds.has('lamp')) ||
                (kinds.has('tree') && kinds.has('shrub')) ||
                (kinds.has('rock') && kinds.has('shrub'));
            if (!allowed) {
                overlaps.push({
                    a: a.name,
                    b: b.name,
                    type: `${a.kind}/${b.kind}`,
                    x: Math.round(((a.x + b.x) / 2) * 10) / 10,
                    z: Math.round(((a.z + b.z) / 2) * 10) / 10,
                    suggestion: '调整其中一个对象的中心或缩小占地',
                    allowed,
                });
            }
        }
    }
    // 新公园与原有别墅 / 道路的越界检查
    const villaRects = BUILDINGS.map((b) => {
        const half = b.type === 'A' ? 9.4 : b.type === 'B' ? 7.8 : 6.8;
        return { name: b.id, box: new THREE.Box3(new THREE.Vector3(b.x - half, 0, b.z - half), new THREE.Vector3(b.x + half, 12, b.z + half)) };
    });
    for (const o of objects) {
        for (const v of villaRects) {
            if (!o.box.intersectsBox(v.box))
                continue;
            overlaps.push({ a: o.name, b: v.name, type: `${o.kind}/villa`, x: o.x, z: o.z, suggestion: '把公园对象移出别墅占地', allowed: false });
        }
    }
    for (const o of objects) {
        if (o.kind !== 'tree' && o.kind !== 'shrub' && o.kind !== 'rock')
            continue;
        if (o.box.min.y < -0.02) {
            overlaps.push({ a: o.name, b: '地面', type: 'height/below-ground', x: o.x, z: o.z, suggestion: '抬高到地面', allowed: false });
        }
    }
    return {
        group,
        categories,
        places,
        labelGroup: categories.labels,
        pickTargets,
        lightSpots,
        objects,
        overlaps,
        setCategoryVisible(category, visible) {
            categories[category].visible = visible;
        },
        setLabelsVisible(visible) {
            categories.labels.visible = visible;
        },
    };
}
