import * as THREE from 'three';
import { publicBenchRoots } from '../world/publicFacilities.js';
/** Static bench visuals share GPU draws; authored interaction anchors and collision boxes stay on each root. */
export class CommunityBenchBatch {
    group = new THREE.Group();
    seen = new Set();
    parts = [];
    batches = new Map();
    timer = 1;
    position = new THREE.Vector3(Infinity, 0, 0);
    rotation = new THREE.Quaternion();
    projection = new THREE.Matrix4();
    frustum = new THREE.Frustum();
    sphere = new THREE.Sphere();
    near = 0;
    far = 0;
    active = 0;
    constructor(scene) { this.group.name = 'instanced-community-benches'; this.group.userData.noCollision = true; this.group.userData.noMerge = true; scene.add(this.group); }
    visible(root) { for (let p = root; p; p = p.parent)
        if (!p.visible)
            return false; return true; }
    update(camera, dt, quality) {
        for (const root of publicBenchRoots())
            if (root.userData.loaded && !this.seen.has(root)) {
                root.updateWorldMatrix(true, true);
                for (const [level, row] of root.levels.entries()) {
                    row.object.traverse(o => { if (!(o instanceof THREE.Mesh) || Array.isArray(o.material))
                        return; const key = level + '/' + o.geometry.uuid + '/' + o.material.uuid; let batch = this.batches.get(key); if (!batch) {
                        batch = new THREE.InstancedMesh(o.geometry, o.material, 512);
                        batch.name = 'bench-lod-' + level;
                        batch.count = 0;
                        batch.userData.noCollision = true;
                        batch.userData.noMerge = true;
                        batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                        batch.castShadow = true;
                        batch.receiveShadow = true;
                        batch.frustumCulled = true;
                        this.batches.set(key, batch);
                        this.group.add(batch);
                    } this.parts.push({ root, matrix: o.matrixWorld.clone(), level, key }); });
                    row.object.clear();
                    row.object.visible = false;
                }
                root.autoUpdate = false;
                root.userData.instanced = true;
                this.seen.add(root);
                this.timer = 1;
            }
        if (!this.group.visible)
            return;
        this.timer += dt;
        if (this.timer < .15 && camera.position.distanceToSquared(this.position) < 1 && camera.quaternion.angleTo(this.rotation) < .02)
            return;
        this.timer = 0;
        this.position.copy(camera.position);
        this.rotation.copy(camera.quaternion);
        camera.updateMatrixWorld();
        this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.projection);
        const counts = new Map(), levels = new Map();
        this.near = this.far = this.active = 0;
        for (const root of this.seen) {
            if (!this.visible(root)) {
                levels.set(root, -1);
                continue;
            }
            const p = root.getWorldPosition(new THREE.Vector3()), distance = camera.position.distanceTo(p);
            this.sphere.center.copy(p).y += .55;
            this.sphere.radius = Math.max(2.3, root.scale.x * 1.2);
            if (distance > (quality === 'low' ? 180 : 260) || !this.frustum.intersectsSphere(this.sphere)) {
                levels.set(root, -1);
                continue;
            }
            const level = quality === 'low' ? 1 : distance < 48 ? 0 : 1;
            levels.set(root, level);
            this.active++;
            if (level === 0)
                this.near++;
            else
                this.far++;
        }
        for (const part of this.parts)
            if (levels.get(part.root) === part.level) {
                const index = counts.get(part.key) ?? 0;
                if (index >= 512)
                    throw Error('Bench batch capacity exceeded');
                this.batches.get(part.key).setMatrixAt(index, part.matrix);
                counts.set(part.key, index + 1);
            }
        for (const [key, batch] of this.batches) {
            batch.count = counts.get(key) ?? 0;
            batch.visible = batch.count > 0;
            if (batch.count) {
                batch.instanceMatrix.needsUpdate = true;
                batch.computeBoundingSphere();
            }
        }
    }
    state() { return { registered: this.seen.size, visible: this.active, near: this.near, far: this.far, batches: this.batches.size, activeDraws: [...this.batches.values()].filter(b => b.visible).length }; }
}
