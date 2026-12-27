import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const loader = new GLTFLoader(), files = new Map(), shared = new Map();
let manifest;
const url = './models/context/';
function load(file) { let pending = files.get(file); if (!pending) {
    pending = loader.loadAsync(url + file).then(g => { g.scene.traverse(o => { if (o instanceof THREE.Mesh) {
        const use = (m) => { const old = shared.get(m.name); if (old)
            return old; shared.set(m.name, m); return m; };
        o.material = Array.isArray(o.material) ? o.material.map(use) : use(o.material);
        o.castShadow = false;
        o.receiveShadow = false;
        o.userData.noMerge = true;
    } }); return g.scene; });
    files.set(file, pending);
} return pending; }
let low, medium, terrain, streets, prototypes;
export async function preloadOuterContext() { const response = await fetch(url + 'manifest.json'); if (!response.ok)
    throw Error('Peripheral Blender manifest missing'); manifest = await response.json(); [low, medium, terrain, streets, prototypes] = await Promise.all(['city-2.glb', 'city-1.glb', 'terrain-1.glb', 'roads.glb', 'trees.glb'].map(load)); }
export function buildOuterContext() {
    const group = new THREE.Group();
    group.name = 'Blender-peripheral-city-and-landscape';
    group.userData.noMerge = true;
    const sectors = new Map();
    let highLoaded = false, highRequested = false, terrainLoaded = false, error = null, highWork = null;
    for (const source of low.children) {
        if (!source.name.startsWith('sector_'))
            continue;
        const lod = new THREE.LOD();
        lod.name = source.name;
        lod.position.copy(source.position);
        const lo = source.clone(true), mid = medium.getObjectByName(source.name)?.clone(true);
        if (!mid)
            throw Error('Missing Blender sector ' + source.name);
        lo.position.set(0, 0, 0);
        mid.position.set(0, 0, 0);
        const high = new THREE.Group();
        high.add(mid.clone(true));
        lod.addLevel(high, 0);
        lod.addLevel(mid, 350, .12);
        lod.addLevel(lo, 850, .12);
        sectors.set(source.name, { lod, high, center: lod.position.clone() });
        group.add(lod);
    }
    const terrainLOD = new THREE.LOD();
    terrainLOD.name = 'graded-outer-terrain-LOD';
    const detailedTerrain = new THREE.Group();
    detailedTerrain.add(terrain.clone(true));
    terrainLOD.addLevel(detailedTerrain, 0);
    terrainLOD.addLevel(terrain.clone(true), 450, .12);
    group.add(terrainLOD, streets.clone(true));
    const ensureHigh = () => { if (highWork)
        return highWork; highRequested = true; highWork = (async () => { try {
        const source = await load('city-0.glb');
        for (const [name, r] of sectors) {
            const clone = source.getObjectByName(name)?.clone(true);
            if (!clone)
                throw Error('Missing high sector ' + name);
            clone.position.set(0, 0, 0);
            r.high.clear();
            r.high.add(clone);
        }
        const shape = await load('terrain-0.glb');
        detailedTerrain.clear();
        detailedTerrain.add(shape.clone(true));
        highLoaded = terrainLoaded = true;
    }
    catch (e) {
        error = String(e);
        console.error(e);
    } })(); return highWork; };
    const batches = [];
    for (let species = 0; species < 3; species++)
        for (let level = 0; level < 3; level++) {
            const source = prototypes.getObjectByName('tree_' + species + '_lod' + level);
            if (!source)
                throw Error('Missing Blender plant prototype');
            const count = manifest.trees.filter(p => p.type === species).length, meshes = [];
            source.traverse(o => { if (o instanceof THREE.Mesh) {
                const mesh = new THREE.InstancedMesh(o.geometry, o.material, count);
                mesh.name = 'context-instanced-' + species + '-' + level;
                mesh.count = 0;
                mesh.castShadow = false;
                mesh.receiveShadow = false;
                mesh.frustumCulled = false;
                mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                mesh.userData.noMerge = true;
                meshes.push(mesh);
                group.add(mesh);
            } });
            batches.push({ species, lod: level, meshes });
        }
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), rotation = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0), frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), sphere = new THREE.Sphere(), lastPosition = new THREE.Vector3(Infinity, 0, 0), lastRotation = new THREE.Quaternion();
    let timer = 1, visibleTrees = 0, nearTrees = 0, nightState = 0;
    const update = (dt, camera, quality, night) => {
        if (!group.visible)
            return;
        nightState = night;
        timer += dt;
        for (const [name, material] of shared) {
            if (material instanceof THREE.MeshStandardMaterial && (name === 'city-glass' || name === 'street-light')) {
                material.emissive.setHex(name === 'street-light' ? 0xffdda2 : 0xffd8ae);
                material.emissiveIntensity = night * (name === 'street-light' ? 2.5 : .45);
            }
        }
        if (!highRequested && quality !== 'low' && [...sectors.values()].some(s => s.center.distanceTo(camera.position) < 480))
            void ensureHigh();
        if (timer < .6 && camera.position.distanceToSquared(lastPosition) < 16 && camera.quaternion.angleTo(lastRotation) < .08)
            return;
        timer = 0;
        lastPosition.copy(camera.position);
        lastRotation.copy(camera.quaternion);
        camera.updateMatrixWorld();
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projection);
        const counts = new Array(9).fill(0);
        visibleTrees = nearTrees = 0;
        for (const p of manifest.trees) {
            position.set(p.x, p.y + 5 * p.scale, p.z);
            sphere.center.copy(position);
            sphere.radius = 22 * p.scale;
            if (!frustum.intersectsSphere(sphere))
                continue;
            const distance = camera.position.distanceTo(position), level = quality === 'low' ? 2 : distance < 95 ? 0 : distance < 300 ? 1 : 2, index = p.type * 3 + level, batch = batches[index], offset = counts[index]++;
            position.set(p.x, p.y, p.z);
            rotation.setFromAxisAngle(axis, p.rotation);
            scale.setScalar(p.scale);
            matrix.compose(position, rotation, scale);
            for (const mesh of batch.meshes)
                mesh.setMatrixAt(offset, matrix);
            visibleTrees++;
            if (level === 0)
                nearTrees++;
        }
        for (let i = 0; i < batches.length; i++)
            for (const mesh of batches[i].meshes) {
                mesh.count = counts[i];
                mesh.instanceMatrix.needsUpdate = true;
                mesh.visible = mesh.count > 0;
            }
    };
    return { group, update, ready: ensureHigh, audit: () => ({ author: manifest.generator, buildings: manifest.city.length, trees: manifest.trees.length, visibleTrees, nearTrees, plantBatches: batches.reduce((n, b) => n + b.meshes.length, 0), protectedRect: manifest.protectedRect, roads: manifest.roads.length, connections: manifest.roads.filter(r => r.connection).length, highLoaded, terrainLoaded, error, night: nightState, visible: group.visible, sectors: [...sectors.values()].map(r => ({ name: r.lod.name, level: r.lod.getCurrentLevel() })) }) };
}
