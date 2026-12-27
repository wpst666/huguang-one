import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
let source = null;
export class CompanionDog {
    group = new THREE.Group();
    leash;
    position = new THREE.Vector3();
    ready;
    mixer = null;
    actions = new Map();
    last = '';
    debt = 0;
    history = [];
    current = null;
    error = null;
    constructor() {
        this.group.name = 'dog-companion';
        this.group.userData.person = true;
        this.leash = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: 0x655345 }));
        this.leash.frustumCulled = false;
        this.group.add(this.leash);
        source ??= new GLTFLoader().loadAsync('./models/people/beagle.glb');
        this.ready = source.then(gltf => { const body = clone(gltf.scene); this.group.add(body); this.current = body; this.mixer = new THREE.AnimationMixer(body); for (const clip of gltf.animations)
            this.actions.set(clip.name, this.mixer.clipAction(clip)); }).catch(e => { this.error = String(e); console.error('[dog asset]', e); });
    }
    update(dt, owner, yaw, speed, nav, visible) {
        this.group.visible = visible;
        if (!this.history.length) {
            this.position.copy(owner);
            const n = nav.nearest(owner.x - Math.sin(yaw) * .9, owner.z - Math.cos(yaw) * .9, 0, 2);
            if (n)
                this.position.set(n.x, n.y, n.z);
            this.history.push(owner.clone());
        }
        if (this.history[this.history.length - 1].distanceToSquared(owner) > .05 ** 2)
            this.history.push(owner.clone());
        let remaining = 0, index = this.history.length - 1;
        while (index > 0 && remaining < 1.05) {
            remaining += this.history[index].distanceTo(this.history[index - 1]);
            index--;
        }
        if (index > 0)
            this.history.splice(0, index);
        const desired = this.history[0];
        if (desired.distanceTo(owner) > .75 && nav.clear(this.position, desired)) {
            const dx = desired.x - this.position.x, dz = desired.z - this.position.z, d = Math.hypot(dx, dz), step = Math.min(d, Math.max(speed, 1.1) * dt);
            if (d > .015) {
                this.position.x += dx / d * step;
                this.position.z += dz / d * step;
                this.position.y = nav.heightAt(this.position.x, this.position.z);
                this.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
            }
        }
        this.group.position.copy(this.position);
        // The line is in local space; both endpoints follow actual owner and collar positions.
        this.group.updateMatrixWorld(true);
        const hand = this.group.worldToLocal(owner.clone().add(new THREE.Vector3(-Math.cos(yaw) * .22, 1.02, Math.sin(yaw) * .22))), collar = new THREE.Vector3(0, .34, -.25), mid = hand.clone().lerp(collar, .5);
        mid.y -= .15;
        const attr = this.leash.geometry.getAttribute('position');
        attr.setXYZ(0, hand.x, hand.y, hand.z);
        attr.setXYZ(1, mid.x, mid.y, mid.z);
        attr.setXYZ(2, collar.x, collar.y, collar.z);
        attr.needsUpdate = true;
        if (!visible)
            return;
        this.debt += dt;
        if (this.debt < 1 / 15)
            return;
        const name = speed > .15 ? 'dog_walk' : 'dog_idle';
        if (this.last !== name) {
            this.actions.get(this.last)?.fadeOut(.2);
            this.actions.get(name)?.reset().fadeIn(.2).play();
            this.last = name;
        }
        this.mixer?.update(Math.min(.15, this.debt));
        this.debt = 0;
    }
    state() { return { loaded: !!this.current, bones: this.current?.getObjectByProperty('type', 'SkinnedMesh')?.type, clips: [...this.actions.keys()], error: this.error, position: this.position.toArray() }; }
}
