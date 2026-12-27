import { FACILITY_SURFACES, FACILITY_SEATS } from '../data/publicFacilitySurfaces.js';
import { solidBox, walkRect, WALK_ROUTES, routeDistance } from './physicsSurfaces.js';
import { SPATIAL, inside, rectangle, polygonsMeet } from '../config/spatial.js';
import { pointInPolygon } from '../core/utils.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FACILITY_COLLIDERS } from '../data/publicFacilityColliders.js';
import { addCollider } from './colliders.js';
const loader = new GLTFLoader(), templates = new Map();
const roots = [];
export const FACILITY_RELOCATIONS = [];
export function repairFacilityPlacements(lake, records) {
    for (const [index, { root, asset }] of roots.entries()) {
        if (asset !== 'bench')
            continue;
        root.updateWorldMatrix(true, true);
        const original = root.getWorldPosition(new THREE.Vector3()), rotation = new THREE.Euler().setFromQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).y, scale = root.getWorldScale(new THREE.Vector3()), w = 2.15 * scale.x + .4, d = .65 * scale.z + .4, own = [...SPATIAL.values()].filter(r => r.kind === 'furniture' && inside([original.x, original.z], r.polygon));
        const poly = (x, z) => rectangle(x, z, w, d, rotation), routeConflict = (x, z) => poly(x, z).some(([a, b]) => WALK_ROUTES.some(r => routeDistance(a, b, r) < r.width / 2 + .35));
        if (!routeConflict(original.x, original.z))
            continue;
        const safe = (x, z) => { const shape = poly(x, z); if (shape.some(([a, b]) => pointInPolygon(a, b, lake)) || routeConflict(x, z))
            return false; return ![...SPATIAL.values()].some(r => !own.includes(r) && ['building', 'tree', 'pool', 'furniture', 'parking'].includes(r.kind) && polygonsMeet(shape, r.polygon)); };
        let found = null;
        for (let radius = .5; radius <= 20 && !found; radius += .5)
            for (let i = 0; i < 48 && !found; i++) {
                const angle = i * Math.PI / 24, x = original.x + Math.cos(angle) * radius, z = original.z + Math.sin(angle) * radius;
                if (safe(x, z))
                    found = new THREE.Vector3(x, original.y, z);
            }
        if (found) {
            const delta = found.clone().sub(original), local = root.parent.worldToLocal(found.clone());
            root.position.copy(local);
            root.updateWorldMatrix(true, true);
            for (const rec of own) {
                const cx = rec.polygon.reduce((s, p) => s + p[0], 0) / rec.polygon.length, cz = rec.polygon.reduce((s, p) => s + p[1], 0) / rec.polygon.length;
                if (Math.hypot(cx - original.x, cz - original.z) < .4)
                    rec.polygon = rec.polygon.map(([x, z]) => [x + delta.x, z + delta.z]);
            }
            for (const r of records)
                if (r.kind === 'bench' && Math.hypot(r.x - original.x, r.z - original.z) < .3) {
                    r.x += delta.x;
                    r.z += delta.z;
                    r.box.translate(delta);
                }
        }
        FACILITY_RELOCATIONS.push({ id: 'bench/' + index, from: original.toArray(), to: (found ?? original).toArray(), resolved: !!found });
    }
}
export function finalizeFacilityColliders() {
    for (const { root, asset } of roots) {
        if (asset === 'boat')
            continue;
        root.userData.hasPhysicsProxy = true;
        root.updateWorldMatrix(true, true);
        const rotation = new THREE.Euler().setFromQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).y, scales = root.getWorldScale(new THREE.Vector3());
        for (const [i, c] of FACILITY_COLLIDERS[asset].entries()) {
            solidBox(root, asset + '/' + i, c.x, (c.minY + c.maxY) / 2, c.z, c.hw * 2, c.maxY - c.minY, c.hd * 2);
            if (c.maxY < .35 || c.minY > 1.8)
                continue;
            const p = new THREE.Vector3(c.x, 0, c.z).applyMatrix4(root.matrixWorld);
            addCollider(p.x, p.z, c.hw * scales.x, c.hd * scales.z, rotation, p.y + c.minY * scales.y, p.y + c.maxY * scales.y);
        }
        const surfaces = FACILITY_SURFACES[asset];
        if (asset === 'dock')
            walkRect(root, 'dock-continuous-plank-support', 0, .455, 0, 3.8, 12.985);
        for (const [i, s] of surfaces.entries()) {
            if (asset === 'dock' && s.w > 3 && s.d < .3 && s.y > .44)
                continue;
            walkRect(root, asset + '/' + i, s.x, s.y, s.z, s.w, s.d);
        }
    }
}
const swingPivots = [], fitnessPivots = [];
export function fitnessFacility(x, z, t) { for (const p of fitnessPivots) {
    const v = p.getWorldPosition(new THREE.Vector3());
    if (Math.hypot(v.x - x, v.z - z) < .8)
        p.rotation.x = Math.sin(t * 2.4) * .35 * (p.name.endsWith('L') ? 1 : -1);
} }
export function swingFacility(x, z, angle) { let seat = null; for (const p of swingPivots) {
    const v = p.getWorldPosition(new THREE.Vector3());
    if (Math.hypot(v.x - x, v.z - z) >= .6)
        continue;
    p.rotation.x = angle;
    p.updateWorldMatrix(true, true);
    if (!seat) {
        const child = p.children.find(c => /seat/i.test(c.name));
        if (child) {
            const centre = new THREE.Box3().setFromObject(child).getCenter(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.getWorldQuaternion(new THREE.Quaternion()));
            seat = centre.addScaledVector(up, .04 * p.getWorldScale(new THREE.Vector3()).y);
        }
    }
} return seat; }
export const facilityJobs = [];
function template(file) { let p = templates.get(file); if (!p) {
    p = loader.loadAsync('./models/public-realm/' + file + '.glb').then(g => g.scene);
    templates.set(file, p);
} return p; }
export function publicFacility(parent, asset, x, z, scale = 1, rotation = 0) {
    const root = new THREE.LOD();
    root.name = 'crafted-' + asset;
    root.position.set(x, 0, z);
    root.rotation.y = rotation;
    root.scale.setScalar(scale);
    root.userData.noMerge = true;
    parent.add(root);
    roots.push({ root, asset });
    const job = Promise.all([template(asset), template(asset + '.low')]).then(([high, low]) => {
        for (const [scene, distance] of [[high, 0], [low, 85]]) {
            const clone = scene.clone(true);
            if (distance === 0)
                clone.userData.collisionSource = true;
            else
                clone.userData.noCollision = true;
            clone.traverse(o => { if (o.name.startsWith('fitness-motion-')) {
                fitnessPivots.push(o);
                o.userData.noCollision = true;
            } if (o.name.startsWith('swing-motion-')) {
                swingPivots.push(o);
                o.userData.noCollision = true;
            } if (o instanceof THREE.Mesh) {
                o.castShadow = !(Array.isArray(o.material) ? o.material : [o.material]).every(m => m.name.startsWith('ground-surface'));
                o.receiveShadow = true;
                o.userData.keepGeometry = true;
            } });
            root.addLevel(clone, distance);
        }
        root.userData.loaded = true;
    }).catch(error => { root.userData.error = String(error); console.error('Public facility failed', asset, error); });
    facilityJobs.push(job);
    return root;
}
export function publicFacilitySpots() {
    const spots = [];
    for (const { root, asset } of roots) {
        root.updateWorldMatrix(true, false);
        const scale = root.getWorldScale(new THREE.Vector3()), q = root.getWorldQuaternion(new THREE.Quaternion()), direction = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        const add = (kind, x, z, label, length = 0) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(root.matrixWorld); spots.push({ kind, x: p.x, z: p.z, dx: direction.x, dz: direction.z, length: kind === 'slide' ? length * scale.z : length * scale.y, label, radius: kind === 'seat' ? 2.2 : 2.5 }); };
        for (const seat of FACILITY_SEATS[asset]) {
            const p = new THREE.Vector3(seat.x, seat.y, seat.z).applyMatrix4(root.matrixWorld);
            add('seat', seat.x, seat.z, '休憩座椅 · F 坐下/起身');
            spots[spots.length - 1].seatPoint = { x: p.x, y: p.y, z: p.z };
            if (seat.yaw !== undefined) {
                const d = new THREE.Vector3(Math.sin(seat.yaw), 0, Math.cos(seat.yaw)).applyQuaternion(q);
                Object.assign(spots[spots.length - 1], { dx: d.x, dz: d.z });
            }
            if (asset === 'tea-terrace' || asset === 'picnic')
                spots[spots.length - 1].label = (asset === 'tea-terrace' ? '亲水茶座' : '野餐桌椅') + ' · F 坐下/起身';
        }
        if (asset === 'playground') {
            for (const x of [-5.1, -2.9])
                add('swing', x, -1.4, '荡秋千 · F 退出', 1.6);
            add('slide', 4, -.8, '滑梯体验 · F 退出', 3.4);
            spots[spots.length - 1].dx = -direction.x;
            spots[spots.length - 1].dz = -direction.z;
            spots[spots.length - 1].path = Array.from({ length: 25 }, (_, i) => { const t = i / 24, p = new THREE.Vector3(4, .18 + 1.7 * (1 - (3 * t * t - 2 * t * t * t)), -.8 - 3.4 * t).applyMatrix4(root.matrixWorld); return { x: p.x, y: p.y, z: p.z }; });
        }
        if (asset === 'fitness')
            for (const x of [-9, -4.5, 0, 4.5, 8.5])
                add('fitness', x, 3, '使用健身器材 · F 退出');
    }
    return spots;
}
export function publicFacilityAudit() { return roots.map(({ root, asset }) => ({ asset, position: root.getWorldPosition(new THREE.Vector3()).toArray(), scale: root.getWorldScale(new THREE.Vector3()).toArray(), loaded: !!root.userData.loaded, error: root.userData.error ?? null, levels: root.levels.length })); }
export function publicBenchRoots() { return roots.filter(r => r.asset === 'bench').map(r => r.root); }
export function publicFacilityFootprints() { return roots.filter(r => r.asset !== 'boat').map(({ root, asset }) => { root.updateWorldMatrix(true, false); const surfaces = [...FACILITY_SURFACES[asset], ...FACILITY_COLLIDERS[asset].map(c => ({ x: c.x, z: c.z, w: c.hw * 2, d: c.hd * 2, y: c.maxY }))]; const corners = []; for (const s of surfaces)
    for (const dx of [-.5, .5])
        for (const dz of [-.5, .5])
            corners.push(new THREE.Vector3(s.x + dx * s.w, 0, s.z + dz * s.d).applyMatrix4(root.matrixWorld)); const b = new THREE.Box3().setFromPoints(corners); return { asset, polygon: rectangle((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, b.max.x - b.min.x + .5, b.max.z - b.min.z + .5) }; }).filter(r => r.polygon.every(p => p.every(Number.isFinite))); }
