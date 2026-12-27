import * as THREE from 'three';
import { loadAvatar, loadClipSet, ClipSet, AvatarAnimator, clipInfo, clipSkeletonFor } from 'rocketbox-threejs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const PERSON_ASSETS = {
    woman: 'Female_Adult_01', womanCasual: 'Female_Adult_08', man: 'Male_Adult_09',
    elderWoman: 'Female_Adult_04', elderMan: 'Male_Adult_03', girl: 'Female_Child_01', boy: 'Male_Child_01',
    guard: 'Security_Male_01', property: 'Gardener_Male_01', clerk: 'Business_Female_01', chef: 'Chef_Female_01',
    athleteWoman: 'Sports_Female_02', athleteMan: 'Sports_Male_04',
    police: 'Police_Male_01', doctor: 'Medical_Male_01', nurse: 'Medical_Female_02', courier: 'Delivery_Male_01', cleaner: 'Security_Female_01', middleWoman: 'Female_Adult_14', middleMan: 'Male_Adult_02',
};
const templates = new Map();
const clipSets = new Map();
const errors = [];
const propMaterials = { dark: new THREE.MeshStandardMaterial({ color: 0x455461, roughness: .8 }), wood: new THREE.MeshStandardMaterial({ color: 0x967951, roughness: .9 }) };
const propGeometry = { book: new THREE.BoxGeometry(.20, .035, .27), parcel: new THREE.BoxGeometry(.27, .24, .26), broom: new THREE.CylinderGeometry(.012, .015, 1.1, 8).translate(0, -.4, 0), radio: new THREE.BoxGeometry(.06, .12, .04), tablet: new THREE.BoxGeometry(.17, .23, .018), pan: new THREE.CylinderGeometry(.12, .10, .04, 20).rotateX(Math.PI / 2), ball: new THREE.SphereGeometry(.12, 16, 10), cup: new THREE.CylinderGeometry(.035, .029, .09, 12) };
const broomHandle = propGeometry.broom, broomHead = new THREE.BoxGeometry(.24, .05, .09).translate(0, -.96, 0);
propGeometry.broom = mergeGeometries([broomHandle, broomHead]);
broomHandle.dispose();
broomHead.dispose();
let activeMixers = 0;
function clipsFor(gender) {
    let promise = clipSets.get(gender);
    if (!promise) {
        promise = Promise.all([loadClipSet(`./models/people/animations/rocketbox-anims-${gender}.glb`), new GLTFLoader().loadAsync(`./models/people/animations/run-${gender}.glb`), fetch(`./models/people/animations/run-${gender}.json`).then(r => r.json())]).then(([base, gltf, report]) => {
            const run = gltf.animations[0];
            run.name = 'run';
            for (const track of run.tracks) {
                const n = track.getValueSize(), end = track.values.length - n;
                for (let k = 0; k < n; k++)
                    if (track.name.endsWith('.quaternion'))
                        track.values[end + k] = track.values[k];
            }
            run.userData = { category: 'walk', loop: true, rootMotion: 'xy', speed: report.travel / Math.max(.1, run.duration), source: 'Microsoft Rocketbox slow run' };
            const idle = base.get('idle_breathe') ?? base.get('idle'), tracks = idle.tracks.map(t => t.clone());
            for (const track of tracks)
                if (/(UpperArm|Forearm).*quaternion/.test(track.name)) {
                    const sign = track.name.includes('_L_') ? 1 : -1;
                    for (let i = 0; i < track.times.length; i++) {
                        const q = new THREE.Quaternion().fromArray(track.values, i * 4), angle = Math.sin(track.times[i] / Math.max(.1, idle.duration) * Math.PI * 2) * .34 * sign;
                        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle)).toArray(track.values, i * 4);
                    }
                }
            const exercise = new THREE.AnimationClip('exercise', idle.duration, tracks);
            exercise.userData = { category: 'action', loop: true, rootMotion: 'none', speed: null, source: 'Shoulder mobility over Rocketbox breathing stance' };
            const more = [];
            const aliases = { cook: 'work_table', eat: 'drink', read: 'newspaper', watch: 'idle_look_around', rest: 'idle_breathe', cashier: 'work_table', consult: 'talk', deliver: 'knock_door', swing: 'sit_chair_idle', slide: 'sit_chair_idle' };
            for (const [name, original] of Object.entries(aliases)) {
                const c = base.get(original).clone();
                c.name = name;
                c.userData = { ...base.get(original).userData, loop: true };
                more.push(c);
            }
            for (const name of ['tai_chi', 'clean', 'ball']) {
                const c = exercise.clone();
                c.name = name;
                for (const track of c.tracks)
                    if (/(UpperArm|Forearm).*quaternion/.test(track.name))
                        for (let i = 0; i < track.times.length; i++) {
                            const q = new THREE.Quaternion().fromArray(track.values, i * 4), phase = track.times[i] / Math.max(.1, c.duration) * Math.PI * 2;
                            q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(phase) * (name === 'ball' ? .7 : name === 'clean' ? .4 : .45))).toArray(track.values, i * 4);
                        }
                more.push(c);
            }
            return new ClipSet([...base.clips.values(), run, exercise, ...more], base.restPelvisHeight, base.rest, base.skeleton);
        });
        clipSets.set(gender, promise);
    }
    return promise;
}
function template(model, lod) {
    const id = PERSON_ASSETS[model], key = id + '/' + lod;
    let promise = templates.get(key);
    if (!promise) {
        promise = loadAvatar({ id, lod, baseUrl: './models/people' }, { castShadow: false, receiveShadow: true }).then(avatar => {
            // Facial features are in the real mesh and textures. Unused 67-way expression targets
            // otherwise add a costly texture loop to every close-up vertex, including indoors.
            // Body motion is driven by the independently cloned skeleton at every detail level.
            for (const mesh of avatar.skinnedMeshes) {
                mesh.geometry.morphAttributes = {};
                mesh.morphTargetInfluences = [];
                mesh.morphTargetDictionary = {};
            }
            return avatar;
        });
        templates.set(key, promise);
    }
    return promise;
}
const tempV = new THREE.Vector3();
export class RealPerson {
    model;
    group = new THREE.Group();
    ready;
    loaded = new Map();
    pending = new Set();
    action = 'idle';
    speed = 0;
    lod = 'low';
    error = null;
    visibleUpdates = 0;
    animationUpdates = 0;
    animationDebt = 0;
    disposed = false;
    loadedPhase = Math.random() * 2;
    propKind = '';
    constructor(model = 'woman', heightScale = 1) {
        this.model = model;
        this.group.name = 'real-human/' + model;
        this.group.scale.setScalar(heightScale);
        this.group.userData.person = true;
        this.ready = this.ensure('low');
    }
    async ensure(lod) {
        if (this.loaded.has(lod) || this.pending.has(lod) || this.disposed)
            return;
        this.pending.add(lod);
        try {
            const source = await template(this.model, lod);
            if (this.disposed)
                return;
            const avatar = source.clone();
            const gender = clipSkeletonFor(avatar) ?? (this.model === 'boy' ? 'male' : this.model === 'girl' ? 'female' : PERSON_ASSETS[this.model].includes('Female') ? 'female' : 'male');
            const clips = await clipsFor(gender);
            if (this.disposed) {
                avatar.dispose();
                return;
            }
            const animator = new AvatarAnimator(avatar, { inPlace: true, fade: .28, bounds: true });
            const d = { avatar, animator, clips, action: '', ground: 0, lastRate: 1 };
            this.loaded.set(lod, d);
            avatar.scene.visible = false;
            this.group.add(avatar.scene);
            this.mountProp(d);
            avatar.scene.traverse(o => { o.userData.person = true; });
            this.applyAction(d);
            animator.update(this.loadedPhase);
            activeMixers++;
            if (lod === this.lod)
                this.activate(lod);
        }
        catch (e) {
            this.error = String(e);
            errors.push(this.model + '/' + lod + ': ' + String(e));
            console.error('[people asset]', e);
        }
        finally {
            this.pending.delete(lod);
        }
    }
    activate(lod) { for (const [key, d] of this.loaded)
        d.avatar.scene.visible = key === lod; }
    alignSeat(point) { const d = this.loaded.get(this.lod); if (!d)
        return; const hip = d.avatar.getBone('Bip01 Pelvis'); if (!hip)
        return; d.avatar.scene.updateWorldMatrix(true, true); const current = this.group.worldToLocal(hip.getWorldPosition(new THREE.Vector3())), target = this.group.worldToLocal(point.clone()); d.avatar.scene.position.add(target.sub(current)); d.avatar.scene.updateWorldMatrix(true, true); }
    keepFeetAbove(height) { const d = this.loaded.get(this.lod); if (!d)
        return; const pose = this.poseAudit(); if (pose?.sole !== null && pose?.sole !== undefined && pose.sole < height - .01) {
        const scale = this.group.getWorldScale(new THREE.Vector3()).y;
        d.avatar.scene.position.y += (height - pose.sole) / scale;
        d.avatar.scene.updateWorldMatrix(true, true);
    } }
    seatedFeet(ground) {
        const d = this.loaded.get(this.lod);
        if (!d)
            return;
        const setWorld = (bone, q) => { const parent = bone.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion(); bone.quaternion.copy(parent.invert().multiply(q)); d.avatar.scene.updateWorldMatrix(true, true); };
        for (const side of ['L', 'R']) {
            const thigh = d.avatar.getBone('Bip01 ' + side + ' Thigh'), calf = d.avatar.getBone('Bip01 ' + side + ' Calf'), foot = d.avatar.getBone('Bip01 ' + side + ' Foot'), toe = d.avatar.getBone('Bip01 ' + side + ' Toe0');
            if (!thigh || !calf || !foot || !toe)
                continue;
            d.avatar.scene.updateWorldMatrix(true, true);
            const tip = toe.getWorldPosition(new THREE.Vector3()), floor = ground(tip.x, tip.z);
            if (floor === null)
                continue;
            const dy = floor + .055 * this.group.getWorldScale(new THREE.Vector3()).y - tip.y;
            if (Math.abs(dy) < .003)
                continue;
            const hip = thigh.getWorldPosition(new THREE.Vector3()), knee = calf.getWorldPosition(new THREE.Vector3()), ankle = foot.getWorldPosition(new THREE.Vector3()), target = ankle.clone().add(new THREE.Vector3(0, dy, 0)), a = hip.distanceTo(knee), b = knee.distanceTo(ankle), direction = target.clone().sub(hip), distance = THREE.MathUtils.clamp(direction.length(), Math.abs(a - b) + .001, a + b - .001);
            direction.normalize();
            const along = (a * a - b * b + distance * distance) / (2 * distance), height = Math.sqrt(Math.max(0, a * a - along * along)), bend = knee.clone().sub(hip).addScaledVector(direction, -knee.clone().sub(hip).dot(direction)).normalize(), desiredKnee = hip.clone().addScaledVector(direction, along).addScaledVector(bend, height), footRotation = foot.getWorldQuaternion(new THREE.Quaternion());
            const q1 = new THREE.Quaternion().setFromUnitVectors(knee.clone().sub(hip).normalize(), desiredKnee.clone().sub(hip).normalize()).multiply(thigh.getWorldQuaternion(new THREE.Quaternion()));
            setWorld(thigh, q1);
            const k = calf.getWorldPosition(new THREE.Vector3()), f = foot.getWorldPosition(new THREE.Vector3()), q2 = new THREE.Quaternion().setFromUnitVectors(f.sub(k).normalize(), target.clone().sub(k).normalize()).multiply(calf.getWorldQuaternion(new THREE.Quaternion()));
            setWorld(calf, q2);
            setWorld(foot, footRotation);
        }
    }
    clearSeat() { for (const d of this.loaded.values()) {
        d.avatar.scene.position.x = 0;
        d.avatar.scene.position.z = 0;
    } }
    handPose() { const d = this.loaded.get(this.lod); if (!d)
        return null; const hand = d.avatar.getBone('Bip01 R Hand'); if (!hand)
        return null; d.avatar.scene.updateWorldMatrix(true, true); return { position: hand.getWorldPosition(new THREE.Vector3()), quaternion: hand.getWorldQuaternion(new THREE.Quaternion()) }; }
    poseAudit() { const d = this.loaded.get(this.lod); if (!d)
        return null; d.avatar.scene.updateWorldMatrix(true, true); const hip = d.avatar.getBone('Bip01 Pelvis'), left = d.avatar.getBone('Bip01 L Toe0'), right = d.avatar.getBone('Bip01 R Toe0'), scale = this.group.getWorldScale(new THREE.Vector3()).y; return { hip: hip?.getWorldPosition(new THREE.Vector3()).toArray(), left: left?.getWorldPosition(new THREE.Vector3()).toArray(), right: right?.getWorldPosition(new THREE.Vector3()).toArray(), sole: left && right ? Math.min(left.getWorldPosition(new THREE.Vector3()).y, right.getWorldPosition(new THREE.Vector3()).y) - .055 * scale : null }; }
    setAction(action, speed = 0) { this.action = action; this.speed = speed; }
    setProp(kind) { if (this.propKind === kind)
        return; this.propKind = kind; for (const d of this.loaded.values())
        this.mountProp(d); }
    mountProp(d) {
        d.avatar.scene.getObjectByName('role-prop')?.removeFromParent();
        if (!this.propKind)
            return;
        const bone = d.avatar.getBone(this.propKind === 'book' ? 'Bip01 L Hand' : 'Bip01 R Hand');
        if (!bone)
            return;
        const g = new THREE.Group();
        g.name = 'role-prop';
        const material = propMaterials[this.propKind === 'broom' ? 'wood' : 'dark'];
        const mesh = new THREE.Mesh(propGeometry[this.propKind] ?? propGeometry.parcel, material);
        g.add(mesh);
        g.position.set(.02, 0, 0);
        g.scale.setScalar(.75);
        bone.add(g);
    }
    applyAction(d) {
        const name = this.action === 'exercise' ? 'exercise' : this.action;
        const clip = d.clips.clipFor(name, d.avatar) ?? d.clips.clipFor('idle', d.avatar);
        if (d.action !== name) {
            d.animator.play(clip, { inPlace: true, loop: !['sit_down_chair', 'stand_up_chair', 'turn_left_90', 'turn_right_90', 'wave'].includes(name) });
            d.action = name;
        }
        const native = clipInfo(clip)?.speed ?? (name === 'run' ? 2.7 : 1.2);
        const rate = (name === 'walk' || name === 'run') ? Math.max(.1, Math.min(4, this.speed / (native * this.group.scale.x))) : 1;
        if (d.animator.current)
            d.animator.current.setEffectiveTimeScale(rate);
        d.lastRate = rate;
    }
    /** Invisibility pauses skinning and mixers. Catch-up time is bounded, never the hidden duration. */
    update(dt, distance, visible, forceHigh = false) {
        this.group.visible = visible;
        if (!visible) {
            this.animationDebt = 0;
            return;
        }
        this.visibleUpdates++;
        const desired = forceHigh || distance < 13 ? 'high' : distance < 45 ? 'mid' : 'low';
        // Lazy detail loading keeps high resolution textures out of aerial views.
        if (!this.loaded.has(desired))
            void this.ensure(desired);
        const available = this.loaded.has(desired) ? desired : this.loaded.has('mid') ? 'mid' : 'low';
        if (available !== this.lod) {
            this.lod = available;
            this.activate(available);
        }
        const detail = this.loaded.get(this.lod);
        if (!detail)
            return;
        this.animationDebt += dt;
        const hz = forceHigh ? 30 : distance > 220 ? 1 : distance > 100 ? 3 : this.lod === 'high' ? 30 : this.lod === 'mid' ? 18 : 8;
        if (this.animationDebt < 1 / hz)
            return;
        this.applyAction(detail);
        detail.animator.update(Math.min(.16, this.animationDebt));
        this.animationDebt = 0;
        this.animationUpdates++;
        // Align the mocap's sole to the actual path surface, rather than floating at bind-pose height.
        const seated = ['sit_chair_idle', 'sit_down_chair', 'stand_up_chair', 'watch', 'rest', 'swing', 'slide'].includes(this.action);
        if (!seated) {
            detail.avatar.scene.updateMatrixWorld(true);
            const left = detail.avatar.getBone('Bip01 L Toe0'), right = detail.avatar.getBone('Bip01 R Toe0');
            if (left && right) {
                const ly = left.getWorldPosition(tempV).y, ry = right.getWorldPosition(tempV).y;
                const y = Math.min(ly, ry) - this.group.getWorldPosition(tempV).y;
                const correction = (y - .055 * this.group.scale.x) / this.group.getWorldScale(tempV).x;
                if (Math.abs(correction) < .6)
                    detail.avatar.scene.position.y -= correction;
            }
        }
    }
    async requireDetail(lod = 'high') { await this.ensure(lod); if (this.loaded.has(lod)) {
        this.lod = lod;
        this.activate(lod);
    } }
    state() { return { model: this.model, action: this.action, lod: this.lod, loaded: [...this.loaded.keys()], bones: this.loaded.get(this.lod)?.avatar.skeleton?.bones.length ?? 0, error: this.error, animationUpdates: this.animationUpdates }; }
    dispose() { this.disposed = true; for (const d of this.loaded.values()) {
        d.animator.dispose();
        d.avatar.dispose();
        activeMixers--;
    } this.loaded.clear(); this.group.removeFromParent(); }
}
export function peopleAssetState() { return { templates: templates.size, clipSets: clipSets.size, activeMixers, errors: [...errors] }; }
