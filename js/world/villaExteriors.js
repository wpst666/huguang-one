import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { floorLabelTexture } from '../core/textures.js';
const plans = new Map(), manifests = new Map(), records = new Map();
const sources = new Map(), lowSources = new Map();
const materials = new Map(), textures = new Map();
const loader = new GLTFLoader();
let farActive = false, shadowDirty = false, timer = 0;
const position = new THREE.Vector3();
const asset = './models/villa-exteriors/';
function reuseResources(source) {
    source.traverse(o => {
        if (!(o instanceof THREE.Mesh))
            return;
        const use = (m) => {
            const key = m.name;
            const previous = materials.get(key);
            if (previous)
                return previous;
            if (m instanceof THREE.MeshStandardMaterial) {
                for (const name of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
                    const tex = m[name];
                    if (!tex)
                        continue;
                    const tk = tex.name + '/' + tex.colorSpace;
                    const cached = textures.get(tk);
                    if (cached)
                        m[name] = cached;
                    else {
                        tex.anisotropy = 4;
                        textures.set(tk, tex);
                    }
                }
                m.envMapIntensity = m.name.startsWith('glass') ? 1.1 : .7;
            }
            materials.set(key, m);
            return m;
        };
        o.material = Array.isArray(o.material) ? o.material.map(use) : use(o.material);
        o.userData.noMerge = true;
        o.castShadow = false;
        o.receiveShadow = true;
    });
    return source;
}
function loadAsset(file) { let promise = sources.get(file); if (!promise) {
    promise = loader.loadAsync(asset + file).then(g => reuseResources(g.scene));
    sources.set(file, promise);
} return promise; }
export async function preloadVillaExteriorPlans() {
    const [layoutResponse, manifestResponse] = await Promise.all([fetch(asset + 'layouts.json'), fetch(asset + 'model-manifest.json')]);
    if (!layoutResponse.ok || !manifestResponse.ok)
        throw Error('Blender别墅模型目录加载失败');
    const data = await layoutResponse.json();
    const manifest = await manifestResponse.json();
    if (data.version !== 3 || manifest.length !== 16 || manifest.some(m => m.lods.length !== 3))
        throw Error('需要完整的16栋Blender三级模型，禁止替代外壳');
    for (const p of data.plans)
        plans.set(p.id, p);
    for (const m of manifest)
        manifests.set(m.id, m);
    // All initial facades are real authored GLBs. No geometric or white-box placeholder.
    let cursor = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { while (cursor < manifest.length) {
        const m = manifest[cursor++];
        const source = await loadAsset(m.lods[2].file);
        lowSources.set(m.id, source);
    } }));
}
export function exteriorPlan(id) { const p = plans.get(id); if (!p)
    throw Error('Missing exterior plan ' + id); return p; }
function floorClone(source, id, key) { const floor = source.getObjectByName('floor_' + key); if (!floor)
    throw Error(id + ' missing authored floor ' + key); const clone = floor.clone(true); clone.name = 'authored-exterior/' + id + '/' + key; clone.traverse(o => { o.userData.floorId = key; o.userData.noMerge = true; }); return clone; }
export function createCalibratedExterior(building) {
    const p = exteriorPlan(building.id), source = lowSources.get(p.id);
    if (!source)
        throw Error(p.id + ' low GLB was not preloaded');
    const root = new THREE.Group(), floors = [], meshes = [];
    root.userData.calibratedExterior = true;
    root.userData.exteriorProfile = p.profile.name;
    const record = { plan: p, root, levels: new Map(), loaded: false, loading: null, mediumLoading: null, error: null, shadow: false };
    records.set(p.id, record);
    for (const f of p.floors) {
        const group = new THREE.Group();
        group.name = 'floor-' + f.key;
        group.position.y = f.baseY;
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: floorLabelTexture(f.key, f.key === 'B1' ? '地下层' : '独立楼层'), transparent: true, depthTest: false, depthWrite: false }));
        label.scale.set(5.4, 1.35, 1);
        label.position.set(0, f.height + .55, 0);
        label.visible = false;
        label.renderOrder = 30;
        const container = new THREE.Group();
        container.name = 'calibrated-exterior';
        container.userData.noMerge = true;
        container.userData.floorId = f.key;
        const lod = new THREE.LOD();
        lod.name = 'Blender-authored-floor-LOD';
        const high = new THREE.Group(), medium = new THREE.Group(), low = floorClone(source, p.id, f.key);
        high.name = 'high-detail-replacement';
        medium.name = 'medium-detail-replacement';
        high.add(low.clone(true));
        medium.add(low.clone(true));
        lod.addLevel(high, 0);
        lod.addLevel(medium, 58, .12);
        lod.addLevel(low, 125, .12);
        container.add(lod);
        group.add(container, label);
        root.add(group);
        record.levels.set(f.key, { lod, high, medium, ready: false });
        container.traverse(o => { if (o instanceof THREE.Mesh)
            meshes.push(o); });
        floors.push({ key: f.key, use: f.key === 'B1' ? '地下空间' : '居住空间', group, baseY: f.baseY, height: f.height, label });
    }
    const width = building.type === 'A' ? 18 : building.type === 'B' ? 15 : 13, depth = building.type === 'A' ? 14 : building.type === 'B' ? 12 : 11;
    // This invisible mesh serves the existing picker only; it never renders a facade.
    const pickBox = new THREE.Mesh(new THREE.BoxGeometry(width + 1.6, p.height + 2.4, depth + 1.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    pickBox.name = 'pick';
    pickBox.position.y = p.height / 2 - .4;
    root.add(pickBox);
    return { group: root, floors, width, depth, height: p.height, pickBox, meshes };
}
async function ensureMedium(record) { if (record.mediumLoading)
    return record.mediumLoading; record.mediumLoading = (async () => { try {
    const source = await loadAsset(manifests.get(record.plan.id).lods[1].file);
    for (const f of record.plan.floors) {
        const l = record.levels.get(f.key);
        l.medium.clear();
        l.medium.add(floorClone(source, record.plan.id, f.key));
        if (!l.ready) {
            l.high.clear();
            l.high.add(floorClone(source, record.plan.id, f.key));
        }
    }
    shadowDirty = true;
}
catch (e) {
    record.error = String(e);
    console.error(e);
} })(); return record.mediumLoading; }
export async function ensureExteriorDetail(id) {
    const r = records.get(id);
    if (!r)
        return;
    if (r.loading)
        return r.loading;
    r.loading = (async () => { try {
        const source = await loadAsset(manifests.get(id).lods[0].file);
        for (const f of r.plan.floors) {
            const l = r.levels.get(f.key);
            l.high.clear();
            l.high.add(floorClone(source, id, f.key));
            l.ready = true;
        }
        r.loaded = true;
        shadowDirty = true;
    }
    catch (e) {
        r.error = String(e);
        console.error('Blender别墅模型加载失败', id, e);
    } })();
    return r.loading;
}
export function createExteriorOverview(parent) {
    const group = new THREE.Group();
    group.name = 'Blender-villa-far-batch';
    group.userData.noMerge = true;
    group.visible = false;
    const buckets = new Map(), batchMaterials = new Map();
    parent.updateWorldMatrix(true, true);
    const inv = parent.matrixWorld.clone().invert();
    for (const r of records.values())
        for (const l of r.levels.values()) {
            const low = l.lod.levels[2].object;
            low.updateWorldMatrix(true, true);
            low.traverse(o => { if (o instanceof THREE.Mesh) {
                const original = o.material, kind = original.name.split('_')[0];
                let material = batchMaterials.get(kind);
                if (!material) {
                    material = original.clone();
                    material.color.set(0xffffff);
                    material.vertexColors = true;
                    material.name = 'Blender-far-shared-' + kind;
                    batchMaterials.set(kind, material);
                }
                const list = buckets.get(material) ?? [];
                let g = o.geometry.clone();
                if (g.index)
                    g = g.toNonIndexed();
                g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
                g.deleteAttribute('tangent');
                const colors = new Float32Array(g.getAttribute('position').count * 3);
                for (let i = 0; i < colors.length; i += 3) {
                    colors[i] = original.color.r;
                    colors[i + 1] = original.color.g;
                    colors[i + 2] = original.color.b;
                }
                g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                list.push(g);
                buckets.set(material, list);
            } });
        }
    for (const [material, geometries] of buckets) {
        const geometry = mergeGeometries(geometries, false);
        if (!geometry)
            throw Error('Blender远景合批失败');
        for (const g of geometries)
            g.dispose();
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;
        group.add(mesh);
    }
    parent.add(group);
    return { setActive(active) { if (active === farActive)
            return; farActive = active; shadowDirty = true; group.visible = active; for (const r of records.values())
            for (const l of r.levels.values())
                l.lod.parent.visible = !active && !r.root.userData.exteriorDimmed; }, state: () => ({ active: farActive, draws: group.children.length, authoredGLB: true, individualPalettes: true }) };
}
export function updateVillaExteriors(dt, camera) {
    timer += dt;
    if (timer < .4)
        return false;
    timer = 0;
    const changed = shadowDirty;
    shadowDirty = false;
    if (farActive)
        return changed;
    let shadowsChanged = false;
    for (const r of records.values()) {
        let visible = true;
        for (let o = r.root; o; o = o.parent)
            if (!o.visible) {
                visible = false;
                break;
            }
        if (!visible)
            continue;
        r.root.getWorldPosition(position);
        const distance = camera.position.distanceTo(position);
        if (distance < 140 && !r.mediumLoading)
            void ensureMedium(r);
        if (distance < 75 && !r.loading)
            void ensureExteriorDetail(r.plan.id);
        const shadow = distance < 40;
        if (r.loaded && r.shadow !== shadow) {
            r.shadow = shadow;
            shadowsChanged = true;
            for (const l of r.levels.values())
                l.high.traverse(o => { if (o instanceof THREE.Mesh)
                    o.castShadow = shadow; });
        }
    }
    return changed || shadowsChanged;
}
export function exteriorAudit() { return [...records.values()].map(r => ({ id: r.plan.id, profile: r.plan.profile.name, style: r.plan.profile.style, author: manifests.get(r.plan.id).authored, loaded: r.loaded, error: r.error, source: 'GLB-only', floors: r.plan.floors.map(f => ({ key: f.key, baseY: f.baseY, height: f.height, parts: f.parts.length, ready: r.levels.get(f.key)?.ready, highChildren: r.levels.get(f.key)?.high.children.length })), entries: r.plan.entries, blockers: r.plan.blockers, legacyShells: r.root.getObjectsByProperty('name', 'a01-premium-shell').length })); }
export function exteriorCollisionBoxes(building) { const p = exteriorPlan(building.id), c = Math.cos(building.rotation), s = Math.sin(building.rotation); return p.blockers.map(b => ({ x: building.x + b.x * c + b.z * s, z: building.z - b.x * s + b.z * c, hw: b.hw, hd: b.hd, rot: building.rotation })); }
export function exteriorGeometryAudit() {
    const results = [];
    for (const r of records.values())
        for (const f of r.plan.floors) {
            const l = r.levels.get(f.key), reference = manifests.get(r.plan.id).lods[0].floors.find(q => q.key === f.key), actual = new THREE.Box3();
            l.high.updateWorldMatrix(true, true);
            const inv = l.high.matrixWorld.clone().invert();
            l.high.traverse(o => { if (o instanceof THREE.Mesh) {
                o.geometry.computeBoundingBox();
                actual.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
            } });
            const min = reference.bounds[0], max = reference.bounds[1], error = Math.max(...['x', 'y', 'z'].flatMap((key, i) => [Math.abs(min[i] - actual.min[key]), Math.abs(max[i] - actual.max[key])]));
            results.push({ id: r.plan.id, floor: f.key, maxError: error, ready: l.ready });
        }
    return results;
}
