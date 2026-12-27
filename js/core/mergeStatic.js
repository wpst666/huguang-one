import { walkProxy } from '../world/physicsSurfaces.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/**
 * 静态几何合并：保留 Object3D/分类组结构，只把同一组内同材质的 Mesh
 * 合并成一个 Mesh。用于道路、园林、商业、庭院和静态景观。
 *
 * 注意：
 * - 不处理 InstancedMesh / Sprite / 有 userData.noMerge 的对象；
 * - 不合并动态组（游船、喷泉、旋转设施）；
 * - 不合并点击用的 pick mesh（通过 protectedMeshes 传入）。
 */
export function mergeStaticTree(root, protectedMeshes = new Set()) {
    let mergedCount = 0;
    const visit = (node) => {
        if (node.userData.noMerge)
            return;
        if (node instanceof THREE.InstancedMesh)
            return;
        if (node instanceof THREE.Mesh)
            return;
        mergeDirectMeshes(node, protectedMeshes, () => { mergedCount += 1; });
        for (const child of [...node.children])
            visit(child);
    };
    visit(root);
    return mergedCount;
}
function mergeDirectMeshes(group, protectedMeshes, onMerged) {
    group.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    const sources = [];
    for (const child of group.children) {
        if (!(child instanceof THREE.Mesh))
            continue;
        if (child instanceof THREE.InstancedMesh)
            continue;
        if (child.userData.noMerge || protectedMeshes.has(child))
            continue;
        if (Array.isArray(child.material))
            continue;
        if (child.name === 'pick' || child.name === 'ghost' || child.name === 'door-ring')
            continue;
        if (child.geometry.userData.walkable && !child.userData.walkProxyCreated) {
            const proxy = walkProxy(child.parent, child.geometry, child.name);
            proxy.matrix.copy(child.matrix);
            proxy.matrix.decompose(proxy.position, proxy.quaternion, proxy.scale);
            child.userData.walkProxyCreated = true;
        }
        let geometry = child.geometry.clone();
        geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, child.matrixWorld));
        if (geometry.index)
            geometry = geometry.toNonIndexed();
        const list = buckets.get(child.material) ?? [];
        list.push(geometry);
        buckets.set(child.material, list);
        sources.push(child);
    }
    if (sources.length === 0)
        return;
    const mergedMeshes = [];
    for (const [material, geometries] of buckets) {
        const merged = mergeGeometries(geometries, false);
        if (!merged) {
            for (const geometry of geometries)
                geometry.dispose();
            return;
        }
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = sources.some(source => source.material === material && source.castShadow);
        mesh.receiveShadow = true;
        mesh.name = `merged-${group.name || 'static'}`;
        mergedMeshes.push(mesh);
        for (const geometry of geometries)
            geometry.dispose();
    }
    if (mergedMeshes.length === 0)
        return;
    for (const source of sources) {
        group.remove(source);
    }
    for (const mesh of mergedMeshes)
        group.add(mesh);
    onMerged();
}
/** 把一个静态根节点下的所有后代同材质 Mesh 压成一个 Mesh（保留根节点可见性开关）。 */
export function mergeStaticDeep(root, protectedMeshes = new Set()) {
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const sources = [];
    root.traverse((child) => {
        if (!(child instanceof THREE.Mesh))
            return;
        if (child instanceof THREE.InstancedMesh)
            return;
        if (child.userData.noMerge || protectedMeshes.has(child))
            return;
        for (let parent = child.parent; parent && parent !== root; parent = parent.parent)
            if (parent.userData.noMerge)
                return;
        if (Array.isArray(child.material))
            return;
        if (child.name === 'pick' || child.name === 'ghost' || child.name === 'door-ring')
            return;
        if (child.geometry.userData.walkable && !child.userData.walkProxyCreated) {
            const proxy = walkProxy(child.parent, child.geometry, child.name);
            proxy.matrix.copy(child.matrix);
            proxy.matrix.decompose(proxy.position, proxy.quaternion, proxy.scale);
            child.userData.walkProxyCreated = true;
        }
        let geometry = child.geometry.clone();
        geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, child.matrixWorld));
        if (geometry.index)
            geometry = geometry.toNonIndexed();
        const list = buckets.get(child.material) ?? [];
        list.push(geometry);
        buckets.set(child.material, list);
        sources.push(child);
    });
    if (sources.length === 0)
        return 0;
    const mergedMeshes = [];
    for (const [material, geometries] of buckets) {
        const merged = mergeGeometries(geometries, false);
        if (!merged) {
            for (const geometry of geometries)
                geometry.dispose();
            return 0;
        }
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = sources.some(source => source.material === material && source.castShadow);
        mesh.receiveShadow = true;
        mesh.name = `deep-${root.name || 'static'}`;
        mergedMeshes.push(mesh);
        for (const geometry of geometries)
            geometry.dispose();
    }
    if (mergedMeshes.length === 0)
        return 0;
    for (const source of sources)
        source.parent?.remove(source);
    for (const mesh of mergedMeshes)
        root.add(mesh);
    return sources.length;
}
