import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { inside } from '../config/spatial.js';
const assets = new Map();
const sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
export class AnimalLife {
    lake;
    nav;
    group = new THREE.Group();
    ready;
    animals = [];
    time = 0;
    frustum = new THREE.Frustum();
    matrix = new THREE.Matrix4();
    constructor(lake, nav) {
        this.lake = lake;
        this.nav = nav;
        this.group.name = 'community-animals';
        const kinds = ['shiba-inu-dog', 'british-shorthair-cat', 'siamese-cat', 'mallard-duck', 'white-swan', 'black-swan', 'city-pigeon'];
        const jobs = [];
        for (let i = 0; i < 24; i++) {
            const kind = kinds[i % kinds.length], water = /swan|duck/.test(kind), flying = kind === 'city-pigeon', group = new THREE.Group();
            group.name = 'animal/' + kind + '/' + i;
            group.userData.noMerge = true;
            let p = water ? this.waterPoint(i) : flying ? { x: -105 + (i % 3) * 14, z: 80 + (i % 4) * 8 } : this.nav.nearest(i % 2 ? -183 : 150, i % 2 ? 90 : 56);
            if (!water && !flying) {
                const base = this.nav.nearest(p.x, p.z);
                const free = this.nav.nodes.filter(n => n.component === base.component && Math.hypot(n.x - base.x, n.z - base.z) < 12 && this.animals.every(a => a.water || a.flying || Math.hypot(a.position.x - n.x, a.position.z - n.z) > 1)).sort((a, b) => Math.hypot(a.x - base.x - Math.sin(i) * 3, a.z - base.z - Math.cos(i) * 3) - Math.hypot(b.x - base.x - Math.sin(i) * 3, b.z - base.z - Math.cos(i) * 3))[0];
                if (free)
                    p = free;
            }
            const position = new THREE.Vector3(p.x, water ? (kind.includes('swan') ? -1.45 : -1.32) : flying ? 8 : this.nav.heightAt(p.x, p.z), p.z);
            group.position.copy(position);
            this.group.add(group);
            const a = { id: i, kind, water, flying, group, position, destination: position.clone(), path: [], cursor: 0, timer: 1 + i * .17, debt: 0, mixer: null, actions: new Map(), action: '', travelled: 0, loaded: false, error: null };
            this.animals.push(a);
            let asset = assets.get(kind);
            if (!asset) {
                asset = new GLTFLoader().loadAsync('./models/animals/' + kind + '.glb');
                assets.set(kind, asset);
            }
            jobs.push(asset.then(gltf => { const body = clone(gltf.scene); group.add(body); a.mixer = new THREE.AnimationMixer(body); for (const c of gltf.animations)
                a.actions.set(c.name, a.mixer.clipAction(c)); a.loaded = true; }).catch(e => { a.error = String(e); console.error('Animal load', kind, e); }));
        }
        this.ready = Promise.all(jobs).then(() => undefined);
    }
    waterPoint(seed) { const center = { x: this.lake.reduce((s, p) => s + p[0], 0) / this.lake.length, z: this.lake.reduce((s, p) => s + p[1], 0) / this.lake.length }; for (let n = 0; n < 50; n++) {
        const p = { x: center.x + Math.cos(seed * 2.4 + n) * 30, z: center.z + Math.sin(seed * 1.7 + n) * 45 };
        if (this.inLake(p.x, p.z, 3))
            return p;
    } return center; }
    inLake(x, z, margin) { for (const [dx, dz] of [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]])
        if (!inside([x + dx, z + dz], this.lake))
            return false; return true; }
    update(dt, camera, owners, paused) {
        this.group.visible = !paused;
        if (paused)
            return;
        this.time += dt;
        this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.matrix);
        for (const a of this.animals) {
            a.timer -= dt;
            if (a.timer < 0) {
                a.timer = 5 + Math.random() * 9;
                if (a.water) {
                    const leader = this.waterPoint(Math.floor(this.time / 12) + Math.floor(a.id / 7));
                    a.destination.set(leader.x + (a.id % 3) * 1.5, -1.24, leader.z + (a.id % 2) * 1.8);
                }
                else if (a.flying)
                    a.destination.set(-110 + Math.sin(this.time * .04 + a.id) * 65, 7 + Math.random() * 7, Math.cos(this.time * .04 + a.id) * 100);
                else {
                    const candidates = owners.filter(o => (o.role === 'dogwalker' || o.role === 'resident') && Math.hypot(o.position[0] - a.position.x, o.position[2] - a.position.z) < 55), owner = candidates[a.id % Math.max(1, candidates.length)];
                    const start = this.nav.nearest(a.position.x, a.position.z);
                    const goal = (owner && start ? this.nav.nearest(owner.position[0] + Math.sin(a.id) * 1.4, owner.position[2] + Math.cos(a.id) * 1.4, start.component, 10) : null) ?? (start ? this.nav.nearest(a.position.x + Math.sin(a.id + this.time) * 7, a.position.z + Math.cos(a.id + this.time) * 7, start.component, 10) : null);
                    if (start && goal) {
                        a.path = this.nav.route(start, goal);
                        a.cursor = 0;
                    }
                }
            }
            let moving = false;
            if (a.water || a.flying) {
                const dx = a.destination.x - a.position.x, dz = a.destination.z - a.position.z, d = Math.hypot(dx, dz), step = Math.min(d, dt * (a.flying ? 3.2 : .42));
                const x = a.position.x + dx / (d || 1) * step, z = a.position.z + dz / (d || 1) * step;
                if (d > .3 && (a.flying || this.inLake(x, z, 2)) && this.animals.every(b => b === a || b.water !== a.water || Math.hypot(b.position.x - x, b.position.z - z) > .9)) {
                    a.position.x = x;
                    a.position.z = z;
                    a.position.y = a.flying ? THREE.MathUtils.lerp(a.position.y, a.destination.y, dt * .4) : (a.kind.includes('swan') ? -1.45 : -1.32) + Math.sin(this.time * 1.4 + a.id) * .012;
                    const yaw = Math.atan2(dx, dz) + Math.PI;
                    const delta = Math.atan2(Math.sin(yaw - a.group.rotation.y), Math.cos(yaw - a.group.rotation.y));
                    a.group.rotation.y += delta * Math.min(1, dt * 1.3);
                    a.travelled += step;
                    moving = true;
                }
            }
            else if (a.path.length) {
                const p = a.path[a.cursor], dx = p.x - a.position.x, dz = p.z - a.position.z, d = Math.hypot(dx, dz), step = Math.min(d, dt * (a.kind.includes('dog') ? 1.5 : .85)), next = { x: a.position.x + dx / (d || 1) * step, z: a.position.z + dz / (d || 1) * step };
                if (this.nav.clear(a.position, next) && owners.every(o => Math.hypot(o.position[0] - next.x, o.position[2] - next.z) > .65) && this.animals.every(b => a === b || b.water || b.flying || Math.hypot(b.position.x - next.x, b.position.z - next.z) > .7)) {
                    a.position.set(next.x, this.nav.heightAt(next.x, next.z), next.z);
                    a.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
                    a.travelled += step;
                    moving = true;
                    if (d < .1 && ++a.cursor >= a.path.length)
                        a.path = [];
                }
                else {
                    a.path = [];
                    a.timer = 1;
                }
            }
            a.group.position.copy(a.position);
            sphere.center.copy(a.position);
            const visible = this.frustum.intersectsSphere(sphere);
            a.group.visible = visible;
            if (!visible)
                continue;
            const distance = camera.position.distanceTo(a.position), level = distance < 18 ? 0 : distance < 65 ? 1 : 2;
            a.group.traverse(o => { const match = /_LOD([012])/.exec(o.name); if (match)
                o.visible = Number(match[1]) === level; });
            const name = moving ? 'move' : Math.sin(this.time * .3 + a.id) > .65 ? 'play' : 'idle';
            if (name !== a.action) {
                a.actions.get(a.action)?.fadeOut(.25);
                a.actions.get(name)?.reset().fadeIn(.25).play();
                a.action = name;
            }
            if (moving && !a.water && !a.flying)
                a.actions.get('move')?.setEffectiveTimeScale(a.kind.includes('dog') ? 2.6 : 1.7);
            a.debt += dt;
            const hz = camera.position.distanceTo(a.position) > 80 ? 7 : 18;
            if (a.debt > 1 / hz) {
                a.mixer?.update(Math.min(.18, a.debt));
                a.debt = 0;
            }
        }
    }
    state() { return { count: this.animals.length, visible: this.animals.filter(a => a.group.visible && a.loaded && this.group.visible).length, animals: this.animals.map(a => ({ id: a.id, kind: a.kind, loaded: a.loaded, clips: [...a.actions.keys()], position: a.position.toArray(), action: a.action, travelled: a.travelled, error: a.error })), issues: this.animals.flatMap(a => a.water && !this.inLake(a.position.x, a.position.z, 1) ? ['shore/' + a.id] : !a.water && !a.flying && !this.nav.walkable(a.position.x, a.position.z) ? ['ground/' + a.id] : []) }; }
}
