import { WALK_ROUTES, routeDistance } from './physicsSurfaces.js';
import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PARKING } from '../data/community.js';
import { addCollider } from './colliders.js';
import { mulberry32 } from '../core/utils.js';
import { SPATIAL, boxRecord, registerSpatial, canPlace, inside } from '../config/spatial.js';
import { plotTreeSpots } from './plots.js';
function instanced(geometry, material, placements, colored = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    placements.forEach((p, i) => {
        dummy.position.set(p.x, 0, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        if (colored) {
            color.setHex(p.tint);
            mesh.setColorAt(i, color);
        }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor)
        mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
}
function treeGeometry() {
    const trunk = new THREE.CylinderGeometry(0.16, 0.26, 2.8, 6);
    trunk.translate(0, 1.4, 0);
    const blobs = [
        new THREE.IcosahedronGeometry(1.75, 1).translate(0, 3.5, 0),
        new THREE.IcosahedronGeometry(1.25, 0).translate(1.0, 2.95, 0.35),
        new THREE.IcosahedronGeometry(1.1, 0).translate(-0.85, 3.1, -0.55),
        new THREE.IcosahedronGeometry(0.95, 0).translate(0.2, 4.45, -0.25),
    ];
    const canopy = mergeGeometries(blobs.map((g) => (g.index ? g.toNonIndexed() : g)), false);
    if (!canopy)
        throw new Error('canopy merge failed');
    return { trunk, canopy };
}
function coniferGeometry() {
    const trunk = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 6);
    trunk.translate(0, 1.1, 0);
    const cones = [
        new THREE.ConeGeometry(2.0, 3.4, 8).translate(0, 2.7, 0),
        new THREE.ConeGeometry(1.55, 3.0, 8).translate(0, 4.4, 0),
        new THREE.ConeGeometry(1.05, 2.5, 8).translate(0, 5.9, 0),
    ];
    const canopy = mergeGeometries(cones.map((g) => (g.index ? g.toNonIndexed() : g)), false);
    if (!canopy)
        throw new Error('conifer merge failed');
    return { trunk, canopy };
}
const GREENS = [0x6f9a4c, 0x5f8a42, 0x7fa858, 0x4f7a3a, 0x8fb066, 0x577f3d];
function pickTint(rng, conifer) {
    if (conifer)
        return [0x4c7442, 0x406638, 0x568049][Math.floor(rng() * 3)];
    return GREENS[Math.floor(rng() * GREENS.length)];
}
function collectTrees(_site) {
    const rng = mulberry32(20260909);
    const deciduous = [];
    const conifer = [];
    // The complete authored landscape replaces the earlier sparse exterior groves.
    // Core private plot specimen trees are retained below.
    // 每栋别墅庭院内的点景树
    for (const spot of plotTreeSpots()) {
        deciduous.push({ x: spot.x, z: spot.z, scale: spot.scale, rot: spot.rot, tint: spot.tint });
    }
    for (const p of deciduous)
        if (!p.tint)
            p.tint = pickTint(rng, false);
    for (const p of conifer)
        if (!p.tint)
            p.tint = pickTint(rng, true);
    return { deciduous, conifer };
}
function collectShrubs(_site) {
    const out = [];
    // Layered understorey is now batched by estateLandscape / outdoorAssets.
    return out;
}
function collectRocks(_site) {
    // Superseded random shoreline rocks crossed the rebuilt promenade.
    // Designed rocks remain in lakesidePark, with path-footprint clearance.
    return [];
}
export function lampPositions() {
    const out = [];
    for (let z = -118; z <= 148; z += 26) {
        if (z > 48 && z < 128)
            continue;
        out.push({ x: 5 - 8.4, z, scale: 1, rot: Math.PI / 2, tint: 0 });
        out.push({ x: 5 + 8.4, z, scale: 1, rot: -Math.PI / 2, tint: 0 });
    }
    for (let z = -88; z <= 110; z += 28) {
        out.push({ x: 70 - 5.6, z, scale: 1, rot: Math.PI / 2, tint: 0 });
        out.push({ x: 70 + 5.6, z, scale: 1, rot: -Math.PI / 2, tint: 0 });
    }
    for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        out.push({ x: 5 + Math.cos(a) * 29.2, z: 88 + Math.sin(a) * 29.2, scale: 1, rot: -a + Math.PI, tint: 0 });
    }
    out.push({ x: PARKING.x - 12.5, z: PARKING.z, scale: 1, rot: Math.PI / 2, tint: 0 });
    out.push({ x: PARKING.x + 12.5, z: PARKING.z, scale: 1, rot: -Math.PI / 2, tint: 0 });
    out.push({ x: -33.4, z: 8.6, scale: 1, rot: 0, tint: 0 });
    return out;
}
function benchPositions() {
    const out = [];
    // Central seating belongs to garden.ts.
    // 旧滨湖直步道已由 lakesidePark 重建，长椅统一由新公园生成。
    out.push({ x: -32, z: 9.5, scale: 1, rot: Math.PI, tint: 0 });
    return out;
}
export function buildProps(mats, site, _parkingSpots) {
    const group = new THREE.Group();
    group.name = 'props';
    // ---------------- 树木 ----------------
    const urbanClear = (x, z) => (x > 100 && x < 146 && z > -96 && z < 150) ||
        (x > 8 && x < 104 && z > -140 && z < -104) ||
        (x > -82 && x < -10 && z > 104 && z < 158);
    const collected = collectTrees(site);
    for (const list of [collected.deciduous, collected.conifer])
        for (let i = list.length - 1; i >= 0; i--)
            if ([...SPATIAL.values()].some(r => r.id.startsWith('leisure/') && inside([list[i].x, list[i].z], r.polygon)))
                list.splice(i, 1);
    let index = 0;
    const planTree = (p) => {
        if (urbanClear(p.x, p.z))
            return false;
        const parent = [...SPATIAL.values()].find(r => r.id.startsWith('plot/') && inside([p.x, p.z], r.polygon))?.id;
        for (const [dx, dz] of [[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8], [1.6, 0], [-1.6, 0]]) {
            const r = boxRecord('retained-tree/' + index, 'retained-tree/' + index, 'tree', p.x + dx, p.z + dz, 4.4 * p.scale, 4.4 * p.scale, 0, parent);
            if (canPlace(r)) {
                p.x += dx;
                p.z += dz;
                registerSpatial(r);
                index++;
                return true;
            }
        }
        return false;
    };
    const deciduous = collected.deciduous.filter(planTree), conifer = collected.conifer.filter(planTree);
    for (const p of [...deciduous, ...conifer])
        addCollider(p.x, p.z, 0.3 * p.scale, 0.3 * p.scale, 0);
    const tree = treeGeometry();
    const broadleafTrunk = instanced(tree.trunk, mats.trunk, deciduous);
    broadleafTrunk.name = 'trunks-broadleaf';
    const broadleafCanopy = instanced(tree.canopy, mats.leaf, deciduous, true);
    broadleafCanopy.name = 'canopy-broadleaf';
    group.add(broadleafTrunk, broadleafCanopy);
    const coniferGeo = coniferGeometry();
    const coniferTrunk = instanced(coniferGeo.trunk, mats.trunk, conifer);
    const coniferCanopy = instanced(coniferGeo.canopy, mats.leafDark, conifer, true);
    coniferCanopy.name = 'canopy-conifer';
    group.add(coniferTrunk, coniferCanopy);
    // ---------------- 灌木 ----------------
    const shrubs = collectShrubs(site);
    const shrubGeo = new THREE.IcosahedronGeometry(1, 0);
    shrubGeo.scale(1.35, 0.8, 1.35);
    shrubGeo.translate(0, 0.62, 0);
    const shrubMesh = instanced(shrubGeo, mats.hedge, shrubs, true);
    shrubMesh.castShadow = true;
    group.add(shrubMesh);
    // ---------------- 景石 ----------------
    const rocks = collectRocks(site);
    for (const p of rocks)
        addCollider(p.x, p.z, 0.8 * p.scale, 0.8 * p.scale, 0);
    const rockGeo = new THREE.DodecahedronGeometry(0.85, 0);
    rockGeo.scale(1.25, 0.7, 1.05);
    rockGeo.translate(0, 0.36, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x918c82, roughness: 0.95, metalness: 0.02 });
    group.add(instanced(rockGeo, rockMat, rocks, false));
    // ---------------- 路灯 ----------------
    const lamps = lampPositions().filter(p => WALK_ROUTES.every(r => routeDistance(p.x, p.z, r) > r.width / 2 + .4));
    for (const p of lamps)
        addCollider(p.x, p.z, 0.2, 0.2, 0);
    const poleGeo = mergeGeometries([
        new THREE.CylinderGeometry(0.09, 0.14, 4.6, 8).translate(0, 2.3, 0).toNonIndexed(),
        new THREE.BoxGeometry(0.1, 0.1, 1.5).translate(0, 4.52, 0.65).toNonIndexed(),
        new THREE.CylinderGeometry(0.22, 0.26, 0.28, 8).translate(0, 0.14, 0).toNonIndexed(),
    ], false);
    if (!poleGeo)
        throw new Error('lamp merge failed');
    const poleMesh = instanced(poleGeo, mats.metal, lamps);
    poleMesh.castShadow = true;
    group.add(poleMesh);
    const headGeo = new THREE.BoxGeometry(0.28, 0.12, 0.62);
    headGeo.translate(0, 4.42, 1.32);
    const headMat = new THREE.MeshStandardMaterial({
        color: 0xfff3d6,
        emissive: 0xffdda0,
        emissiveIntensity: 1.1,
        roughness: 0.5,
    });
    const headMesh = instanced(headGeo, headMat, lamps);
    headMesh.castShadow = false;
    group.add(headMesh);
    group.userData.lampHeadMaterial = headMat;
    group.userData.lamps = lamps;
    // ---------------- 座椅 ----------------
    const benches = benchPositions();
    for (const p of benches)
        publicFacility(group, 'bench', p.x, p.z, 1, p.rot);
    // 本项目不需要车辆模型：停车区只保留地面标线与灯光。
    return group;
}
