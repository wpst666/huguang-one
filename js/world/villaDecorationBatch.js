import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Bake only non-interactive details, preserving near/far LOD and per-floor ownership. */
export function batchVillaDecor(items, name, owned) {
    const lod = new THREE.LOD();
    lod.name = name;
    lod.userData.noMerge = true;
    lod.userData.noCollision = name === 'floorDecoration' || name === 'surfaceDecoration';
    for (let level = 0; level < 2; level++) {
        const byMaterial = new Map();
        for (const item of items) {
            item.updateWorldMatrix(true, true);
            const root = item.levels[level]?.object ?? item.levels[0]?.object;
            if (!root)
                continue;
            root.traverse(o => { if (!(o instanceof THREE.Mesh) || Array.isArray(o.material))
                return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const attr of Object.keys(g.attributes))
                if (!['position', 'normal', 'uv'].includes(attr))
                    g.deleteAttribute(attr); if (!g.getAttribute('uv'))
                g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)); const list = byMaterial.get(o.material) ?? []; list.push(g.index ? g.toNonIndexed() : g); byMaterial.set(o.material, list); });
        }
        const group = new THREE.Group();
        for (const [material, parts] of byMaterial) {
            const merged = mergeGeometries(parts);
            for (const g of parts)
                g.dispose();
            if (!merged)
                throw Error('Decoration merge failed: ' + name);
            owned.push(merged);
            const mesh = new THREE.Mesh(merged, material);
            mesh.receiveShadow = true;
            mesh.userData.noCollision = lod.userData.noCollision;
            group.add(mesh);
        }
        lod.addLevel(group, level === 0 ? 0 : 22);
    }
    for (const item of items)
        item.userData.releaseResources?.();
    return lod;
}
