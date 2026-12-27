import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const proxyMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
export const WALK_ROUTES = [];
/** Surface triangles are authored from the same vertices as the visible deck, never a height constant. */
export function upward(geometry) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
        const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
        if (new THREE.Vector3().crossVectors(b.sub(a), c.sub(a)).y >= 0)
            continue;
        for (const attr of Object.values(g.attributes)) {
            const array = attr.array;
            for (let j = 0; j < attr.itemSize; j++) {
                const a = (i + 1) * attr.itemSize + j, b = (i + 2) * attr.itemSize + j, t = array[a];
                array[a] = array[b];
                array[b] = t;
            }
        }
    }
    g.computeVertexNormals();
    g.userData.walkable = true;
    return g;
}
export function walkProxy(parent, geometry, id = 'surface') {
    const mesh = new THREE.Mesh(upward(geometry), proxyMaterial);
    mesh.name = 'physics-walk/' + id;
    mesh.visible = false;
    mesh.userData.collisionSource = true;
    mesh.userData.physicsWalk = true;
    mesh.userData.noMerge = true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    return mesh;
}
export function solidBox(parent, id, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), proxyMaterial);
    mesh.position.set(x, y, z);
    mesh.visible = false;
    mesh.name = 'physics-solid/' + id;
    mesh.userData.collisionSource = true;
    mesh.userData.physicsSolid = true;
    mesh.userData.noMerge = true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    return mesh;
}
export function walkRect(parent, id, x, y, z, w, d, rotation = 0) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(rotation).translate(x, y, z); return walkProxy(parent, g, id); }
export function route(parent, id, points, width, kind = 'path') {
    parent.updateWorldMatrix(true, false);
    WALK_ROUTES.push({ id, points: points.map(p => p.clone().applyMatrix4(parent.matrixWorld)), width, kind });
}
export function routeDistance(x, z, r) { let best = Infinity; for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], dx = b.x - a.x, dz = b.z - a.z, t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
} return best; }
export function joinedWalkProxy(parent, geometries, name) { if (!geometries.length)
    return; const merged = mergeGeometries(geometries.map(g => { const p = g.index ? g.toNonIndexed() : g.clone(); for (const key of Object.keys(p.attributes))
    if (key !== 'position')
        p.deleteAttribute(key); return p; })); if (merged) {
    walkProxy(parent, merged, name);
    merged.dispose();
} for (const g of geometries)
    g.dispose(); }
export function gradedRibbon(points, width, height) { const vertices = [], uv = []; for (let i = 1; i < points.length; i++) {
    const edges = (j) => { const closed = points.length > 2 && Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < .001, count = points.length - 1, a = points[closed ? (j - 1 + count) % count : Math.max(0, j - 1)], b = points[closed ? (j + 1) % count : Math.min(points.length - 1, j + 1)], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1; return [-1, 1].map(sign => { const x = points[j][0] + sign * dz / n * width / 2, z = points[j][1] - sign * dx / n * width / 2; return [x, height(x, z), z]; }); }, a = edges(i - 1), b = edges(i);
    for (const p of [a[0], a[1], b[1], a[0], b[1], b[0]]) {
        vertices.push(...p);
        uv.push(p[0] * .32, p[2] * .32);
    }
} const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return upward(g); }
