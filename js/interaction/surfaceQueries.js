import * as THREE from 'three';
import { Octree } from 'three/examples/jsm/math/Octree.js';
import { Capsule } from 'three/examples/jsm/math/Capsule.js';
export const FOOT_SKIN = .012, PLAYER_RADIUS = .30, PLAYER_HEIGHT = 1.75, MAX_STEP = .24;
/** One world-space index for real support faces, simplified solids, capsules and camera sweeps. */
export class SurfaceQueries {
    root;
    lastBlock = null;
    entries = [];
    grid = new Map();
    global = [];
    stamp = -Infinity;
    ray = new THREE.Raycaster();
    tagged = false;
    constructor(root) {
        this.root = root;
    }
    invalidate() { this.stamp = -Infinity; }
    active(mesh) { for (let p = mesh; p; p = p.parent) {
        if ((!p.visible && !p.userData.collisionSource) || p.userData.noCollision || p.userData.rider || p.userData.person || p.name === 'walker')
            return false;
        if (p === this.root)
            return true;
    } return false; }
    refresh() {
        this.root.updateWorldMatrix(true, true);
        const previous = new Map(this.entries.map(e => [e.mesh, e]));
        this.entries = [];
        this.grid.clear();
        this.global = [];
        this.root.traverse(o => {
            if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh)
                return;
            const proxy = !!(o.userData.physicsWalk || o.userData.physicsSolid), walk = !!(o.userData.physicsWalk || o.geometry.userData.walkable);
            for (let p = o; p; p = p.parent) {
                if (p.userData.noCollision || p.userData.person || p.name === 'walker' || /avatar|people|animal|snow|sky|label|pick|route|selection|rental-boats|peripheral-city|graded-outer-terrain/i.test(p.name))
                    return;
                if (p.userData.hasPhysicsProxy && !proxy)
                    return;
            }
            if (!proxy && (Array.isArray(o.material) ? o.material : [o.material]).some(m => m.transparent || !m.visible))
                return;
            o.geometry.computeBoundingBox();
            if (!o.geometry.boundingBox)
                return;
            const bounds = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
            if (!Number.isFinite(bounds.min.x + bounds.max.y))
                return;
            const old = previous.get(o), entry = { mesh: o, bounds, walk, tree: old?.bounds.equals(bounds) ? old.tree : undefined };
            this.entries.push(entry);
            const x0 = Math.floor(bounds.min.x / 12), x1 = Math.floor(bounds.max.x / 12), z0 = Math.floor(bounds.min.z / 12), z1 = Math.floor(bounds.max.z / 12);
            if ((x1 - x0 + 1) * (z1 - z0 + 1) > 256) {
                this.global.push(entry);
                return;
            }
            for (let x = x0; x <= x1; x++)
                for (let z = z0; z <= z1; z++) {
                    const key = x + ',' + z, list = this.grid.get(key) ?? [];
                    list.push(entry);
                    this.grid.set(key, list);
                }
        });
        this.tagged = this.entries.some(e => e.walk);
        this.stamp = performance.now();
    }
    nearby(p, range = 0) { if (performance.now() - this.stamp > 2500)
        this.refresh(); const set = new Set(this.global); for (let x = Math.floor((p.x - range) / 12); x <= Math.floor((p.x + range) / 12); x++)
        for (let z = Math.floor((p.z - range) / 12); z <= Math.floor((p.z + range) / 12); z++)
            for (const e of this.grid.get(x + ',' + z) ?? [])
                set.add(e); return [...set].filter(e => this.active(e.mesh)); }
    candidates(x, z, reference, step = MAX_STEP) {
        const p = new THREE.Vector3(x, 0, z), hits = [];
        for (const e of this.nearby(p)) {
            if (this.tagged && !e.walk)
                continue;
            const b = e.bounds;
            if (x < b.min.x - .001 || x > b.max.x + .001 || z < b.min.z - .001 || z > b.max.z + .001)
                continue;
            const top = reference === undefined ? b.max.y + .05 : Math.min(b.max.y + .05, reference + step + .001), bottom = b.min.y - .05;
            if (top < bottom)
                continue;
            this.ray.set(new THREE.Vector3(x, top, z), new THREE.Vector3(0, -1, 0));
            this.ray.far = top - bottom;
            if (e.mesh.geometry.getAttribute('position').count > 600) {
                if (!e.tree) {
                    e.tree = new Octree();
                    e.tree.maxLevel = 8;
                    e.tree.trianglesPerLeaf = 20;
                    e.tree.fromGraphNode(e.mesh);
                }
                const hit = e.tree.rayIntersect(this.ray.ray);
                if (hit && hit.distance <= this.ray.far) {
                    const normal = hit.triangle.getNormal(new THREE.Vector3());
                    if (normal.y > .65)
                        hits.push({ height: hit.position.y, y: hit.position.y + FOOT_SKIN, point: hit.position.clone(), normal, surface: e.mesh.name });
                }
                continue;
            }
            for (const h of this.ray.intersectObject(e.mesh, false)) {
                if (!h.face)
                    continue;
                const normal = h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(e.mesh.matrixWorld)).normalize();
                if (normal.y < .65)
                    continue;
                hits.push({ height: h.point.y, y: h.point.y + FOOT_SKIN, point: h.point.clone(), normal, surface: e.mesh.name });
            }
        }
        return hits.sort((a, b) => b.height - a.height).filter((h, i, a) => !i || Math.abs(h.height - a[i - 1].height) > .003);
    }
    support(x, z, reference, step = MAX_STEP, radius = .32) {
        const samples = radius ? [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]] : [[0, 0]], hits = samples.map(([dx, dz]) => this.candidates(x + dx, z + dz, reference, step)[0] ?? null), valid = hits.filter((h) => !!h);
        if (valid.length < (radius ? 3 : 1))
            return null;
        const chosen = valid.sort((a, b) => b.height - a.height)[0];
        if (hits[0] && Math.abs(chosen.height - hits[0].height) > step + .02)
            return null;
        return { ...chosen, point: new THREE.Vector3(x, chosen.height, z) };
    }
    ground(x, z, feet, step = MAX_STEP) { return this.support(x, z, feet, step)?.y ?? null; }
    stand(x, z, reference) {
        for (const hit of this.candidates(x, z, reference, reference === undefined ? MAX_STEP : .4)) {
            const h = this.support(x, z, hit.y, MAX_STEP, PLAYER_RADIUS + .02);
            if (!h || Math.abs(h.y - hit.y) > MAX_STEP + .02)
                continue;
            const p = new THREE.Vector3(x, h.y, z);
            if (!this.blocked(p, p))
                return p;
        }
        return null;
    }
    blocked(from, to, radius = PLAYER_RADIUS, height = PLAYER_HEIGHT) {
        const length = from.distanceTo(to), steps = Math.max(1, Math.ceil(length / .08));
        for (let n = 1; n <= steps; n++) {
            const feet = from.clone().lerp(to, n / steps), cap = new Capsule(feet.clone().add(new THREE.Vector3(0, radius + .006, 0)), feet.clone().add(new THREE.Vector3(0, height - radius, 0)), radius), box = new THREE.Box3().setFromPoints([cap.start, cap.end]).expandByScalar(radius);
            for (const e of this.nearby(feet, radius)) {
                if (!e.bounds.intersectsBox(box))
                    continue;
                // Triangle contacts alone cannot detect a capsule wholly enclosed by a solid box.
                if (e.mesh.geometry.type === 'BoxGeometry' && e.mesh.geometry.boundingBox) {
                    const inverse = e.mesh.matrixWorld.clone().invert(), a = cap.start.clone().applyMatrix4(inverse), b = cap.end.clone().applyMatrix4(inverse), delta = b.clone().sub(a), local = e.mesh.geometry.boundingBox, hit = new THREE.Ray(a, delta.clone().normalize()).intersectBox(local, new THREE.Vector3());
                    if (local.containsPoint(a) || local.containsPoint(b) || (hit && hit.distanceTo(a) <= delta.length())) {
                        this.lastBlock = { name: e.mesh.name, depth: radius, normal: feet.clone().sub(e.bounds.getCenter(new THREE.Vector3())).normalize().toArray(), at: feet.toArray(), contained: true };
                        return true;
                    }
                }
                if (!e.tree) {
                    e.tree = new Octree();
                    e.tree.maxLevel = 8;
                    e.tree.trianglesPerLeaf = 20;
                    e.tree.fromGraphNode(e.mesh);
                }
                const triangles = [];
                e.tree.getCapsuleTriangles(cap, triangles);
                let h = false;
                for (const triangle of triangles) {
                    const front = e.tree.triangleCapsuleIntersect(cap, triangle);
                    if (front && front.depth > .01) {
                        h = front;
                        break;
                    }
                    const back = e.tree.triangleCapsuleIntersect(cap, new THREE.Triangle(triangle.c, triangle.b, triangle.a));
                    if (back && back.depth > .01) {
                        h = back;
                        break;
                    }
                }
                if (h) {
                    this.lastBlock = { name: e.mesh.name, depth: h.depth, normal: h.normal.toArray(), at: feet.toArray(), bounds: [e.bounds.min.toArray(), e.bounds.max.toArray()] };
                    return true;
                }
            }
        }
        return false;
    }
    camera(from, to, radius = .20) {
        const delta = to.clone().sub(from), length = delta.length();
        if (length < .001)
            return to.clone();
        delta.normalize();
        const side = new THREE.Vector3().crossVectors(delta, new THREE.Vector3(0, 1, 0)).normalize(), entries = this.nearby(from, length + radius);
        let distance = length;
        for (const offset of [new THREE.Vector3(), side.clone().multiplyScalar(radius), side.clone().multiplyScalar(-radius), new THREE.Vector3(0, radius, 0), new THREE.Vector3(0, -radius, 0)]) {
            this.ray.set(from.clone().add(offset), delta);
            this.ray.far = length + radius;
            for (const e of entries) {
                if (!this.ray.ray.intersectsBox(e.bounds))
                    continue;
                let hitDistance = Infinity;
                if (e.mesh.geometry.getAttribute('position').count > 600) {
                    if (!e.tree) {
                        e.tree = new Octree();
                        e.tree.maxLevel = 8;
                        e.tree.trianglesPerLeaf = 20;
                        e.tree.fromGraphNode(e.mesh);
                    }
                    const triangles = [];
                    e.tree.getRayTriangles(this.ray.ray, triangles);
                    const point = new THREE.Vector3();
                    for (const t of triangles)
                        if (this.ray.ray.intersectTriangle(t.a, t.b, t.c, false, point))
                            hitDistance = Math.min(hitDistance, point.distanceTo(this.ray.ray.origin));
                }
                else
                    hitDistance = this.ray.intersectObject(e.mesh, false)[0]?.distance ?? Infinity;
                if (hitDistance <= this.ray.far)
                    distance = Math.min(distance, Math.max(.10, hitDistance - radius));
            }
        }
        return from.clone().addScaledVector(delta, distance);
    }
    audit() { this.refresh(); return { meshes: this.entries.length, walkMeshes: this.entries.filter(e => e.walk).length, solids: this.entries.filter(e => !e.walk).length, proxies: this.entries.filter(e => e.mesh.userData.physicsWalk || e.mesh.userData.physicsSolid).length, invalid: this.entries.filter(e => !Number.isFinite(e.bounds.min.y + e.bounds.max.y) || e.mesh.matrixWorld.determinant() === 0).map(e => e.mesh.name) }; }
}
