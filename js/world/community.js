import * as THREE from 'three';
import { BUILDINGS, TYPE_META } from '../data/community.js';
import { cloneVillaMaterials, createVillaMaterials } from '../core/materials.js';
import { beaconTexture, buildingLabelTexture, floorLabelTexture } from '../core/textures.js';
import { Kit } from '../core/kit.js';
import { planOf } from '../data/buildingPlans.js';
import { createVilla } from './villa.js';
import { decorateSignature } from './signature.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/**
 * 静态合并：同材质 geometry 合并成一个 Mesh。
 * 只合并静态装饰和每层壳体，楼层组、pickBox、标签、光柱保留。
 */
function mergeStaticGroup(group, name) {
    group.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    const sources = [];
    const meshes = [];
    group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh))
            return;
        if (Array.isArray(obj.material))
            return;
        if (obj.userData.noMerge)
            return;
        for (let p = obj.parent; p && p !== group; p = p.parent)
            if (p.userData.noMerge)
                return;
        if (obj.name === 'pick' || obj.name === 'ghost' || obj.name === 'door-ring')
            return;
        meshes.push(obj);
    });
    for (const mesh of meshes) {
        const mat = mesh.material;
        let geo = mesh.geometry.clone();
        const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
        geo.applyMatrix4(m);
        if (geo.index)
            geo = geo.toNonIndexed();
        const list = buckets.get(mat) ?? [];
        list.push(geo);
        buckets.set(mat, list);
        sources.push(mesh);
    }
    const mergedMeshes = [];
    for (const [mat, geos] of buckets) {
        const prepared = geos.map((g) => (g.index ? g.toNonIndexed() : g));
        const merged = mergeGeometries(prepared, false);
        if (!merged) {
            for (const g of geos)
                g.dispose();
            for (const mesh of sources)
                mesh.visible = true;
            return;
        }
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, mat);
        mesh.name = name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mergedMeshes.push(mesh);
        for (const g of geos)
            g.dispose();
    }
    if (mergedMeshes.length === 0)
        return;
    for (const source of sources)
        source.parent?.remove(source);
    for (const mesh of mergedMeshes)
        group.add(mesh);
}
function optimizeVilla(model, root) {
    // 每层必须独立：楼层分解依赖 floor.group。
    for (const floor of model.floors)
        mergeStaticGroup(floor.group, `merged-${floor.key}`);
    // 场地、庭院、signature 合为一个静态层；pickBox/标签/光柱/门环不动。
    const staticGroup = new THREE.Group();
    staticGroup.name = 'villa-static-merged';
    for (const child of [...root.children]) {
        if (child.name.startsWith('floor-'))
            continue;
        if (child instanceof THREE.Mesh || child instanceof THREE.Sprite)
            continue;
        if (child.name === 'villa-static-merged')
            continue;
        staticGroup.add(child);
    }
    mergeStaticGroup(staticGroup, 'villa-static-merged');
    if (staticGroup.children.length > 0)
        root.add(staticGroup);
}
/** 实例化 16 栋别墅 + 同户型筛选光柱 */
const TYPE_WALLS = {
    A: [0xefe8da, 0xe7dfcf, 0xe2d8c6],
    B: [0xdecbb0, 0xd6c19f, 0xe3d2b8],
    C: [0xe9e9e5, 0xdfe0db, 0xf0efeb],
};
const TYPE_ROOFS = {
    A: [0x33363b, 0x3c4046],
    B: [0x5a4636, 0x644e3a],
    C: [0x41474c, 0x4a5157],
};
// 每栋独立外墙 / 屋顶色，远距离也能区分；不改变 A/B/C 基本色系
const BUILDING_WALLS = {
    'A-01': 0xefe8da,
    'A-02': 0xf0e7d4,
    'A-03': 0xf5efe4,
    'A-04': 0xe9e2d4,
    'B-01': 0xe3cfa8,
    'B-02': 0xdec49a,
    'B-03': 0xe8d5b8,
    'B-04': 0xe6d0ae,
    'B-05': 0xd8bd8e,
    'B-06': 0xe0c9a4,
    'C-01': 0xe4e3dc,
    'C-02': 0xecebe4,
    'C-03': 0xe9e9e2,
    'C-04': 0xdadad7,
    'C-05': 0xe1e0da,
    'C-06': 0xe8e4da,
};
const BUILDING_ROOFS = {
    'A-01': 0x2d3034,
    'A-02': 0x3a3029,
    'A-03': 0x34373b,
    'A-04': 0x2b2e32,
    'B-01': 0x4a382a,
    'B-02': 0x7a3f2a,
    'B-03': 0x5a3428,
    'B-04': 0x6b4632,
    'B-05': 0x4f3a2a,
    'B-06': 0x6a3c2c,
    'C-01': 0x3b4045,
    'C-02': 0x454a4e,
    'C-03': 0x343a40,
    'C-04': 0x24282c,
    'C-05': 0x3d4348,
    'C-06': 0x474c50,
};
function buildRoofForTwoFloor(model, root, materials) {
    const group = new THREE.Group();
    group.name = 'roof-2F';
    group.position.y = 7.4;
    const kit = new Kit();
    kit.box(model.width + 0.7, 0.3, model.depth + 0.7, materials.roof, 0, 0, 0);
    kit.box(model.width + 0.9, 0.12, model.depth + 0.9, materials.trim, 0, 0.2, 0);
    kit.box(model.width - 0.5, 0.04, model.depth - 0.5, materials.wood, 0, 0.28, 0);
    for (const side of [-1, 1]) {
        kit.box(model.width + 0.9, 0.5, 0.24, materials.frame, 0, 0.45, side * (model.depth / 2 + 0.34));
        kit.box(0.24, 0.5, model.depth + 0.9, materials.frame, side * (model.width / 2 + 0.34), 0.45, 0);
        // 露台玻璃栏板
        kit.box(model.width - 1.0, 0.9, 0.05, materials.glass, 0, 0.9, side * (model.depth / 2 - 0.05));
        kit.box(0.05, 0.9, model.depth - 1.0, materials.glass, side * (model.width / 2 - 0.05), 0.9, 0);
        kit.box(model.width - 0.8, 0.06, 0.08, materials.frame, 0, 1.35, side * (model.depth / 2 - 0.05));
        kit.box(0.08, 0.06, model.depth - 0.8, materials.frame, side * (model.width / 2 - 0.05), 1.35, 0);
    }
    // 屋顶露台休闲家具
    kit.box(2.0, 0.35, 0.8, materials.trim, -model.width * 0.2, 0.62, 0);
    kit.box(0.8, 0.3, 0.6, materials.wood, model.width * 0.15, 0.55, 0);
    for (const side of [-1, 1]) {
        kit.cylinder(0.18, 0.22, 0.45, 10, materials.stone, side * (model.width * 0.32), 0.55, model.depth * 0.25);
        kit.cylinder(0.25, 0.16, 0.65, 8, materials.wood, side * (model.width * 0.32), 0.95, model.depth * 0.25);
    }
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'roof-2F' });
    root.add(group);
    model.height = 7.9;
}
function buildAtticFloor(model, root, materials, type) {
    const baseY = type === 'B' ? 6.7 : 6.3;
    const wallH = 3.0;
    // 旧屋顶收进三层体块内部：隐藏，避免三层室内看到旧屋面
    for (const floor of model.floors) {
        floor.group.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material === materials.roof)
                child.visible = false;
        });
    }
    const group = new THREE.Group();
    group.name = 'floor-3F';
    group.position.y = baseY;
    const kit = new Kit();
    const w = model.width + 2.0;
    const d = model.depth + 2.0;
    kit.box(w + 0.5, 0.34, d + 0.5, materials.stone, 0, -0.17, 0);
    // 三面实体墙 + 正面落地玻璃
    kit.box(w + 0.3, wallH, 0.34, materials.wall, 0, wallH / 2, d / 2);
    kit.box(w + 0.3, wallH, 0.34, materials.wall, 0, wallH / 2, -d / 2);
    kit.box(0.34, wallH, d + 0.3, materials.wall, w / 2, wallH / 2, 0);
    kit.box(0.34, wallH, d + 0.3, materials.wall, -w / 2, wallH / 2, 0);
    kit.box(w * 0.86, 1.75, 0.08, materials.glass, 0, 1.6, d / 2 + 0.18);
    kit.box(w * 0.78, 1.4, 0.08, materials.glass, 0, 1.8, -d / 2 - 0.18);
    kit.box(0.08, 1.4, d * 0.62, materials.glass, w / 2 + 0.18, 1.8, 0);
    kit.box(0.08, 1.4, d * 0.62, materials.glass, -w / 2 - 0.18, 1.8, 0);
    // 前立面竖挺、横挺、门框
    for (let i = 0; i < 5; i += 1) {
        kit.box(0.1, 1.85, 0.14, materials.frame, -w * 0.43 + i * (w * 0.215), 1.55, d / 2 + 0.2);
    }
    kit.box(w * 0.9, 0.09, 0.14, materials.frame, 0, 2.4, d / 2 + 0.2);
    kit.box(w * 0.9, 0.09, 0.14, materials.frame, 0, 0.72, d / 2 + 0.2);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
            kit.box(0.1, 1.45, 0.1, materials.frame, side * (w / 2 + 0.2), 1.8, -d * 0.3 + i * d * 0.3);
        }
    }
    // 二层挑出的观景阳台 + 玻璃栏板 + 木平台
    const balW = w * 0.64;
    const balD = 1.5;
    kit.box(balW, 0.14, balD, materials.wood, 0, 0.06, d / 2 + balD / 2 - 0.05);
    for (let i = 0; i < 8; i += 1) {
        kit.box(balW / 8 - 0.04, 0.04, balD - 0.1, materials.frame, -balW / 2 + balW / 16 + i * (balW / 8), 0.15, d / 2 + balD / 2 - 0.05);
    }
    kit.box(balW, 1.0, 0.05, materials.glass, 0, 0.65, d / 2 + balD - 0.02);
    kit.box(0.05, 1.0, balD, materials.glass, -balW / 2, 0.65, d / 2 + balD / 2 - 0.05);
    kit.box(0.05, 1.0, balD, materials.glass, balW / 2, 0.65, d / 2 + balD / 2 - 0.05);
    kit.box(balW + 0.1, 0.06, 0.1, materials.frame, 0, 1.15, d / 2 + balD - 0.02);
    // 屋面挑檐 + 女儿墙
    kit.box(w + 1.0, 0.32, d + 1.0, materials.roof, 0, wallH, 0);
    kit.box(w + 0.9, 0.06, d + 0.9, materials.trim, 0, wallH + 0.19, 0);
    for (const side of [-1, 1]) {
        kit.box(w + 1.1, 0.5, 0.24, materials.frame, 0, wallH + 0.4, side * (d / 2 + 0.48));
        kit.box(0.24, 0.5, d + 1.1, materials.frame, side * (w / 2 + 0.48), wallH + 0.4, 0);
    }
    // 女儿墙内屋顶露台铺装 + 玻璃栏板 + 户外家具
    kit.box(w - 0.4, 0.05, d - 0.4, materials.wood, 0, wallH + 0.19, 0);
    for (const side of [-1, 1]) {
        kit.box(w - 0.9, 0.85, 0.05, materials.glass, 0, wallH + 0.65, side * (d / 2 - 0.05));
        kit.box(0.05, 0.85, d - 0.9, materials.glass, side * (w / 2 - 0.05), wallH + 0.65, 0);
        kit.box(w - 0.7, 0.06, 0.08, materials.frame, 0, wallH + 1.1, side * (d / 2 - 0.05));
        kit.box(0.08, 0.06, d - 0.7, materials.frame, side * (w / 2 - 0.05), wallH + 1.1, 0);
    }
    kit.box(2.0, 0.35, 0.8, materials.trim, -w * 0.18, wallH + 0.55, -d * 0.12);
    kit.box(0.8, 0.3, 0.6, materials.wood, w * 0.15, wallH + 0.45, -d * 0.12);
    for (const side of [-1, 1]) {
        kit.cylinder(0.18, 0.22, 0.45, 10, materials.stone, side * (w * 0.3), wallH + 0.45, d * 0.22);
        kit.cylinder(0.25, 0.16, 0.65, 8, materials.wood, side * (w * 0.3), wallH + 0.85, d * 0.22);
    }
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'attic-floor' });
    const label = new THREE.Sprite(new THREE.SpriteMaterial({
        map: floorLabelTexture('3F', type === 'B' ? '休闲 · 客卧' : '书房 · 露台'),
        transparent: true,
        depthTest: false,
        depthWrite: false,
    }));
    label.scale.set(5.4, 1.35, 1);
    label.visible = false;
    label.position.y = wallH + 0.9;
    label.renderOrder = 30;
    group.add(label);
    root.add(group);
    model.floors.push({ key: '3F', use: type === 'B' ? '休闲 · 客卧' : '书房 · 露台', group, baseY, height: wallH, label });
    model.height = baseY + wallH + 0.5;
}
export function buildCommunity() {
    const group = new THREE.Group();
    group.name = 'community';
    const villas = [];
    const byId = new Map();
    const pickMeshes = [];
    const baseMaterials = {
        A: createVillaMaterials('A'),
        B: createVillaMaterials('B'),
        C: createVillaMaterials('C'),
    };
    const beaconGeo = new THREE.CylinderGeometry(2.5, 3.2, 22, 24, 1, true);
    beaconGeo.translate(0, 11, 0);
    for (const [index, data] of BUILDINGS.entries()) {
        data.floors.splice(0, data.floors.length, ...planOf(data.id).floors);
        const materials = cloneVillaMaterials(baseMaterials[data.type]);
        // 每栋一个外立面与屋顶色调，避免 16 栋完全一样
        const walls = TYPE_WALLS[data.type];
        const roofs = TYPE_ROOFS[data.type];
        const wallColor = BUILDING_WALLS[data.id] ?? walls[index % walls.length];
        const roofColor = BUILDING_ROOFS[data.id] ?? roofs[index % roofs.length];
        materials.wall.color.setHex(wallColor);
        materials.wallAlt.color
            .setHex(wallColor)
            .multiplyScalar(index % 2 === 0 ? 0.9 : 0.94);
        materials.roof.color.setHex(roofColor);
        materials.trim.color.multiplyScalar(0.96 + (index % 3) * 0.02);
        const model = createVilla(data.type, materials, data.id);
        const root = model.group;
        root.name = `villa-${data.id}`;
        root.position.set(data.x, 0, data.z);
        root.rotation.y = data.rotation;
        root.userData.buildingId = data.id;
        model.pickBox.userData.buildingId = data.id;
        const originalHeight = model.height;
        const plan = planOf(data.id);
        // 楼层变体：A 型两层 / B/C 型三层
        if (!root.userData.calibratedExterior && data.type === 'A' && !plan.floors.includes('3F')) {
            const top = model.floors.find((floor) => floor.key === '3F');
            if (top) {
                root.remove(top.group);
                model.floors = model.floors.filter((floor) => floor.key !== '3F');
            }
            buildRoofForTwoFloor(model, root, materials);
        }
        if (!root.userData.calibratedExterior && plan.extraFloor)
            buildAtticFloor(model, root, materials, data.type);
        model.pickBox.scale.y = (model.height + 2.4) / (originalHeight + 2.4);
        model.pickBox.position.y = model.height / 2 - 0.4;
        // 无花园楼栋：用石材/铺装庭院覆盖草坪，不做大面积绿化
        if (!plan.garden) {
            const yard = new THREE.Group();
            yard.name = 'hardscape-yard';
            const yardKit = new Kit();
            yardKit.box(model.width + 7.0, 0.06, model.depth + 6.0, materials.stone, 0, 0.03, 0);
            for (let i = 0; i < 5; i += 1) {
                yardKit.box(0.08, 0.02, model.depth + 4.8, materials.frame, -model.width / 2 + 1.4 + i * (model.width + 4.0) / 4, 0.07, 0);
            }
            yardKit.build(yard, { castShadow: false, receiveShadow: true, name: 'hardscape-yard' });
            root.add(yard);
        }
        // 每栋独立建筑语言：立面构件、屋顶细节、庭院景观
        decorateSignature(root, data, model, materials, !!root.userData.calibratedExterior);
        optimizeVilla(model, root);
        pickMeshes.push(model.pickBox);
        // 楼栋标识：编号 / 户型 / 总价 / 状态，始终朝向相机
        const label = new THREE.Sprite(new THREE.SpriteMaterial({
            map: buildingLabelTexture(data.id, data.type, data.price, data.status),
            transparent: true,
            depthTest: false,
            depthWrite: false,
            fog: false,
        }));
        label.scale.set(8.4, 4.2, 1);
        label.position.set(0, model.height + 3.4, 0);
        label.renderOrder = 40;
        label.userData.noMerge = true;
        root.add(label);
        // 门口地面光环：提示这里可以按 F 进屋
        const doorRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
            color: 0xe8c88a,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        }));
        doorRing.position.set(0, 0.06, model.depth / 2 + 1.6);
        doorRing.renderOrder = 4;
        doorRing.userData.noMerge = true;
        doorRing.name = 'door-ring';
        root.add(doorRing);
        // 同户型筛选光柱
        const beacon = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({
            map: beaconTexture(),
            color: TYPE_META[data.type].color,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        }));
        beacon.visible = false;
        beacon.renderOrder = 5;
        beacon.userData.noMerge = true;
        beacon.userData.buildingId = data.id;
        root.add(beacon);
        // 弱化体块：比逐个材质替换更干净
        const ghostBox = new THREE.Mesh(new THREE.BoxGeometry(model.width + 1.4, model.height + 0.5, model.depth + 1.4), new THREE.MeshBasicMaterial({
            color: 0xaab8bc,
            transparent: true,
            opacity: 0.07,
            depthWrite: false,
        }));
        ghostBox.position.y = model.height / 2;
        ghostBox.visible = false;
        ghostBox.name = 'ghost';
        ghostBox.userData.noMerge = true;
        root.add(ghostBox);
        const dimTargets = [];
        root.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj !== model.pickBox && obj !== beacon && obj !== ghostBox) {
                dimTargets.push(obj);
            }
        });
        group.add(root);
        const instance = {
            data,
            root,
            model,
            materials,
            dimTargets,
            beacon,
            ghostBox,
            label,
            dimmed: false,
        };
        villas.push(instance);
        byId.set(data.id, instance);
    }
    return { group, villas, byId, pickMeshes };
}
/** 弱化 = 隐藏完整模型 + 只保留一个半透明体块，突出目标户型 */
export function setVillaDimmed(villa, dimmed) {
    if (villa.dimmed === dimmed)
        return;
    villa.dimmed = dimmed;
    villa.root.userData.exteriorDimmed = dimmed;
    for (const floor of villa.model.floors) {
        const facade = floor.group.getObjectByName('calibrated-exterior');
        if (facade)
            facade.visible = !dimmed;
    }
    for (const mesh of villa.dimTargets) {
        mesh.visible = !dimmed;
    }
    villa.ghostBox.visible = dimmed;
}
