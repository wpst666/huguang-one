import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Same geometry and material parameters, fewer submissions at whole-estate distance.
 * Original meshes, floor groups, pick boxes and data remain available for all interactions.
 * A-01's asynchronously loaded premium shell is left in its original hierarchy.
 */
export function createOverviewBatch(roots, parent) {
    const group = new THREE.Group();
    group.name = 'exact-geometry-overview-batches';
    group.visible = false;
    group.userData.noMerge = true;
    const sources = [], buckets = new Map();
    parent.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    for (const root of roots)
        root.traverse(o => {
            if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || Array.isArray(o.material) || o.userData.noMerge)
                return;
            for (let p = o; p; p = p.parent)
                if (!p.visible || p.userData.noMerge)
                    return;
            const m = o.material;
            if (m.transparent || m.opacity < .999 || !m.isMeshStandardMaterial)
                return;
            const attributes = Object.keys(o.geometry.attributes).sort().join(',');
            const key = JSON.stringify([m.type, m.color.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.map?.uuid, m.normalMap?.uuid, m.normalScale?.toArray(), m.roughnessMap?.uuid, m.metalnessMap?.uuid, m.emissiveMap?.uuid, m.aoMap?.uuid, m.lightMap?.uuid, m.envMapIntensity, m.flatShading, m.normalMapType, m.side, m.alphaTest, m.depthTest, m.depthWrite, m.vertexColors, attributes, o.castShadow, o.receiveShadow]);
            const b = buckets.get(key) ?? { material: m, geos: [], shadow: o.castShadow, receive: o.receiveShadow };
            let geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
            if (geo.index)
                geo = geo.toNonIndexed();
            b.geos.push(geo);
            buckets.set(key, b);
            sources.push(o);
        });
    for (const b of buckets.values()) {
        const geo = mergeGeometries(b.geos, false);
        if (!geo)
            throw new Error('overview geometry attribute mismatch');
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, b.material);
        mesh.castShadow = b.shadow;
        mesh.receiveShadow = b.receive;
        group.add(mesh);
        for (const g of b.geos)
            g.dispose();
    }
    parent.add(group);
    let active = false;
    const triangleCount = (geometry) => (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
    const sourceTriangles = sources.reduce((sum, mesh) => sum + triangleCount(mesh.geometry), 0), batchTriangles = group.children.reduce((sum, mesh) => sum + triangleCount(mesh.geometry), 0);
    const setActive = (next) => { if (next === active)
        return; active = next; group.visible = active; for (const mesh of sources)
        mesh.visible = !active; };
    return { setActive, state: () => ({ active, sources: sources.length, batches: group.children.length, sourceTriangles, batchTriangles, geometryPreserved: sourceTriangles === batchTriangles }) };
}
