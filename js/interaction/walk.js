import { swingFacility, fitnessFacility } from '../world/publicFacilities.js';
import * as THREE from 'three';
import { SurfaceQueries, MAX_STEP } from './surfaceQueries.js';
import { clamp } from '../core/utils.js';
import { buildAvatar, poseAvatar } from '../world/avatar.js';
import { WORLD, BUILDINGS, CLUBHOUSE } from '../data/community.js';
const PLAYER_RADIUS = 0.30;
const EYE_HEIGHT = 1.66;
const GRAVITY = 22;
const JUMP_SPEED = 7.4;
/**
 * 第一 / 第三人称漫游：
 *  - WASD 移动，Shift 加速，空格跳跃，鼠标转向（指针锁定，失败时按住拖拽）
 *  - 与建筑 OBB、湖面、围墙做碰撞，禁止走进水里或楼里
 */
export class WalkController {
    npcBlocked = () => false;
    mode = null;
    position = new THREE.Vector3(5, 0, 136);
    velocity = new THREE.Vector3();
    keys = new Set();
    yaw = 0;
    pitch = 0;
    virtualX = 0;
    virtualZ = 0;
    vy = 0;
    lastSafe = new THREE.Vector3(5, 0, 136);
    safeTimer = 0;
    collisionTestStep = false;
    onGround = true;
    savedFov = 37;
    walkPhase = 0;
    speed = 0;
    dragging = false;
    avatar;
    avatarRig;
    surfaces;
    camera;
    dom;
    lake;
    colliders;
    noGo;
    onExit;
    onMode;
    onSpot;
    onNearSpot;
    spots;
    nearSpot = null;
    activity = null;
    constructor(opts) {
        this.camera = opts.camera;
        if (opts.scene)
            this.surfaces = new SurfaceQueries(opts.scene);
        this.dom = opts.dom;
        this.lake = opts.lake;
        this.colliders = opts.colliders.filter(c => BUILDINGS.some(b => Math.hypot(b.x - c.x, b.z - c.z) < .01) || Math.hypot(CLUBHOUSE.x - c.x, CLUBHOUSE.z - c.z) < .01);
        this.noGo = opts.noGoRects ?? [];
        this.onExit = opts.onExit;
        this.onMode = opts.onMode;
        this.onSpot = opts.onSpot;
        this.onNearSpot = opts.onNearSpot;
        this.spots = opts.spots ?? [];
        const built = buildAvatar();
        this.avatarRig = built;
        this.avatar = built.group;
        this.avatar.visible = false;
        this.bind();
    }
    get group() {
        return this.avatar;
    }
    get active() {
        return this.mode !== null;
    }
    get currentSpeed() {
        return this.speed;
    }
    enter(mode, spawn, yaw) {
        this.mode = mode;
        this.avatar.visible = mode === 'third';
        const target = spawn ?? this.position, landing = this.findLanding(target.x, target.z);
        if (!landing) {
            this.mode = null;
            return;
        }
        this.position.copy(landing);
        this.lastSafe.copy(landing);
        if (typeof yaw === 'number')
            this.yaw = yaw;
        this.pitch = mode === 'third' ? -0.22 : 0;
        this.velocity.set(0, 0, 0);
        this.vy = 0;
        this.onGround = true;
        this.savedFov = this.camera.fov;
        this.applyFov();
        this.onMode?.(mode);
        this.syncCamera();
    }
    exit() {
        if (!this.active)
            return;
        if (this.activity) {
            this.activity.spot.finish?.();
            this.avatarRig.person.clearSeat();
            this.position.copy(this.lastSafe);
            this.activity = null;
        }
        this.nearSpot = null;
        this.mode = null;
        this.avatar.visible = false;
        this.keys.clear();
        this.camera.fov = this.savedFov;
        this.camera.updateProjectionMatrix();
        if (document.pointerLockElement === this.dom)
            document.exitPointerLock();
        this.onExit?.();
    }
    /** 移动端虚拟摇杆：x 右为正，z 下为正（上推为负） */
    setVirtualDirection(x, z) {
        const length = Math.hypot(x, z);
        if (length > 1) {
            this.virtualX = x / length;
            this.virtualZ = z / length;
        }
        else {
            this.virtualX = x;
            this.virtualZ = z;
        }
    }
    setMode(mode) {
        if (!this.active || this.mode === mode)
            return;
        this.mode = mode;
        this.avatar.visible = mode === 'third';
        this.savedFov = this.camera.fov;
        this.applyFov();
        this.onMode?.(mode);
        this.syncCamera();
    }
    teleport(x, z, yaw = this.yaw) {
        if (this.busy)
            return false;
        const landing = this.landing(x, z);
        if (!landing)
            return false;
        this.position.copy(landing);
        this.lastSafe.copy(landing);
        this.vy = 0;
        this.onGround = true;
        this.yaw = yaw;
        this.velocity.set(0, 0, 0);
        this.syncCamera();
        return true;
    }
    landing(x, z) {
        if (!Number.isFinite(x) || !Number.isFinite(z) || this.isBlocked(x, z))
            return null;
        const p = this.surfaces?.stand(x, z);
        if (!p || this.insideBuilding(p))
            return null;
        return p;
    }
    findLanding(x, z) { const exact = this.landing(x, z); if (exact)
        return exact; for (let r = .4; r <= 6; r += .4)
        for (let i = 0; i < 24; i++) {
            const p = this.landing(x + Math.cos(i * Math.PI / 12) * r, z + Math.sin(i * Math.PI / 12) * r);
            if (p)
                return p;
        } return null; }
    groundAt(x, z, previous = 0) { return this.surfaces?.support(x, z, previous, .4)?.y ?? previous; }
    look(yaw, pitch) { this.yaw = yaw; this.pitch = clamp(pitch, -1.3, 1.1); if (this.active)
        this.syncCamera(); }
    get heading() { return this.yaw; }
    canTeleport(x, z) { return !this.busy && !!this.landing(x, z); }
    physicsAudit() { return this.surfaces?.audit(); }
    blockAudit() { return this.surfaces?.lastBlock; }
    inspectGround(x = this.position.x, z = this.position.z) { const h = this.surfaces?.support(x, z); return h ? { height: h.height, feet: h.y, normal: h.normal.toArray(), surface: h.surface } : null; }
    driveTo(x, z, dt = 1 / 60) { this.yaw = Math.atan2(this.position.x - x, this.position.z - z); this.setVirtualDirection(0, -1); this.collisionTestStep = true; this.update(dt); this.collisionTestStep = false; this.setVirtualDirection(0, 0); return this.position.toArray(); }
    seatStand(spot) { if (!spot.seatPoint)
        return null; for (const offset of [0, .6, -.6, 1, -1, 1.5, -1.5, 1.9, -1.9])
        for (const d of [.8, 1, 1.3, 1.6, 1.9]) {
            const p = this.landing(spot.x + spot.dx * d + spot.dz * offset, spot.z + spot.dz * d - spot.dx * offset);
            if (p && spot.seatPoint.y - p.y > .25 && spot.seatPoint.y - p.y < .85)
                return p.toArray();
        } return null; }
    poseAudit() { return { ...this.avatarRig.person.poseAudit(), phase: this.activity?.phase, seat: this.activity?.seat?.toArray(), stand: this.activity?.stand?.toArray() }; }
    getSpots() {
        return this.spots;
    }
    setSpots(spots) {
        this.spots = spots;
    }
    get currentSpot() {
        return this.nearSpot;
    }
    get busy() {
        return this.activity !== null;
    }
    stopActivity(immediate = false) {
        if (!this.activity)
            return;
        const old = this.activity;
        if (!immediate && old.spot.beginExit && old.returnTime === undefined) {
            old.returnTime = 0;
            old.returnDuration = old.spot.beginExit();
            return;
        }
        if (!immediate && old.returnTime !== undefined && old.returnTime < (old.returnDuration ?? 0))
            return;
        if (old.spot.kind === 'seat' && old.phase !== 'rise') {
            old.phase = 'rise';
            old.phaseTime = 0;
            this.avatarRig.person.clearSeat();
            return;
        }
        if (old.spot.kind === 'seat' && (old.phaseTime ?? 0) < 2.3)
            return;
        this.avatarRig.person.clearSeat();
        old.spot.finish?.();
        if (old.spot.kind === 'swing')
            swingFacility(old.spot.x, old.spot.z, 0);
        if (old.spot.kind === 'fitness')
            fitnessFacility(old.spot.x, old.spot.z, 0);
        const landing = this.landing(old.exit.x, old.exit.z) ?? this.findLanding(old.exit.x, old.exit.z);
        if (landing)
            this.position.copy(landing);
        else
            this.position.copy(this.lastSafe);
        this.vy = 0;
        this.onGround = true;
        this.activity = null;
        this.nearSpot = null;
        this.onNearSpot?.(null);
        this.keys.clear();
        this.avatar.visible = this.mode === 'third';
        this.velocity.set(0, 0, 0);
        this.syncCamera();
    }
    startActivity(spot) {
        if (this.npcBlocked(spot.x, spot.z)) {
            this.onNearSpot?.({ ...spot, label: '设施使用中，请稍候' });
            return;
        }
        if (spot.kind === 'control') {
            spot.start?.();
            return;
        }
        if (spot.kind === 'seat') {
            if (!spot.seatPoint)
                return;
            const seat = new THREE.Vector3(spot.seatPoint.x, spot.seatPoint.y, spot.seatPoint.z);
            let stand = null;
            for (const offset of [0, .6, -.6, 1, -1, 1.5, -1.5, 1.9, -1.9]) {
                for (const d of [.8, 1, 1.3, 1.6, 1.9]) {
                    const p = this.landing(seat.x + spot.dx * d + spot.dz * offset, seat.z + spot.dz * d - spot.dx * offset);
                    if (p && seat.y - p.y > .25 && seat.y - p.y < .85) {
                        stand = p;
                        break;
                    }
                }
                if (stand)
                    break;
            }
            if (!stand) {
                this.onNearSpot?.({ ...spot, label: '座椅前方无安全起身位置' });
                return;
            }
            this.activity = { spot, t: 0, exit: stand.clone(), seat, stand, phase: 'sit', phaseTime: 0 };
            this.position.copy(stand);
            this.yaw = Math.atan2(-spot.dx, -spot.dz);
            this.keys.clear();
            this.velocity.set(0, 0, 0);
            return;
        }
        this.activity = { spot, t: 0, exit: this.position.clone() };
        spot.start?.();
        this.avatarRig.shadow.visible = true;
        this.keys.clear();
        this.velocity.set(0, 0, 0);
        this.position.set(spot.x, this.surfaces?.ground(spot.x, spot.z, this.position.y, .34) ?? this.position.y, spot.z);
        this.yaw = Math.atan2(-spot.dx, -spot.dz);
        this.avatar.visible = false;
        if (spot.kind === 'swing') {
            this.pitch = -0.05;
        }
        else {
            this.pitch = -0.2;
        }
    }
    updateActivity(dt) {
        const act = this.activity;
        if (!act)
            return;
        act.t += Math.min(dt, .1);
        if (act.returnTime !== undefined) {
            act.returnTime += Math.min(dt, .1);
            if (act.returnTime >= (act.returnDuration ?? 0)) {
                this.stopActivity(true);
                return;
            }
        }
        const s = act.spot;
        if (!s.motion)
            this.onNearSpot?.({ ...s, label: s.kind === 'seat' ? (act.phase === 'seated' ? 'F 起身' : act.phase === 'rise' ? '正在起身…' : '正在坐下…') : 'F 结束体验 / 返回安全位置' });
        if (s.kind === 'seat' && act.seat && act.stand) {
            act.phaseTime = (act.phaseTime ?? 0) + Math.min(dt, .1);
            const u = clamp(act.phaseTime / 2.3, 0, 1), blend = u * u * (3 - 2 * u), seat = act.seat, stand = act.stand;
            if (act.phase === 'sit' && u >= 1) {
                act.phase = 'seated';
                act.phaseTime = 0;
            }
            if (act.phase === 'rise' && u >= 1) {
                this.stopActivity();
                return;
            }
            const amount = act.phase === 'seated' ? 1 : act.phase === 'rise' ? 1 - blend : blend;
            this.position.set(THREE.MathUtils.lerp(stand.x, seat.x, amount), stand.y, THREE.MathUtils.lerp(stand.z, seat.z, amount));
            this.avatar.position.copy(this.position);
            this.avatar.rotation.y = this.yaw;
            this.avatar.visible = this.mode === 'third';
            this.avatarRig.person.setAction(act.phase === 'seated' ? 'sit_chair_idle' : act.phase === 'rise' ? 'stand_up_chair' : 'sit_down_chair');
            this.avatarRig.person.update(dt, 2, true, true);
            if (act.phase === 'seated') {
                this.avatarRig.person.alignSeat(seat.clone().add(new THREE.Vector3(0, .10, 0)));
                this.avatarRig.person.seatedFeet((x, z) => this.surfaces?.support(x, z, seat.y, .1)?.y ?? null);
            }
            else
                this.avatarRig.person.keepFeetAbove(stand.y);
            const pose = this.avatarRig.person.poseAudit(), head = pose?.hip ? new THREE.Vector3(...pose.hip).add(new THREE.Vector3(0, .70, 0)) : this.position.clone().add(new THREE.Vector3(0, 1.6, 0));
            if (this.mode === 'first') {
                this.camera.position.copy(head);
                this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            }
            else {
                const desired = head.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 3.2, 1.1, Math.cos(this.yaw) * 3.2));
                this.camera.position.copy(this.surfaces?.camera(head, desired) ?? desired);
                this.camera.lookAt(head);
            }
            return;
        }
        if (['seat', 'boat', 'fitness', 'tennis', 'carousel', 'badminton', 'pingpong', 'pet'].includes(s.kind)) {
            if (s.kind === 'fitness')
                fitnessFacility(s.x, s.z, act.t);
            s.move?.((this.keys.has('KeyA') ? 1 : 0) - (this.keys.has('KeyD') ? 1 : 0) - this.virtualX, (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0) - this.virtualZ, Math.min(dt, .1));
            const motion = s.motion?.(act.t), floor = this.surfaces?.ground(motion?.x ?? s.x, motion?.z ?? s.z, this.position.y, .34) ?? this.position.y;
            this.position.set(motion?.x ?? s.x, motion?.y ?? (s.kind === 'fitness' ? .33 : floor), motion?.z ?? s.z);
            if (motion?.prompt)
                this.onNearSpot?.({ ...s, label: motion.prompt });
            this.yaw = motion?.yaw ?? Math.atan2(-s.dx, -s.dz);
            this.avatar.visible = this.mode === 'third';
            this.avatar.position.copy(this.position);
            this.avatar.rotation.y = this.yaw;
            this.avatarRig.person.setAction(motion?.pose ?? (s.kind === 'fitness' ? 'exercise' : ['tennis', 'badminton', 'pingpong', 'pet'].includes(s.kind) ? (motion?.hit ? 'ball' : motion?.moving ? 'walk' : 'idle') : 'sit_chair_idle'));
            this.avatarRig.person.update(dt, 2, true, true);
            if (motion?.seat) {
                this.avatarRig.person.alignSeat(new THREE.Vector3(motion.seat.x, motion.seat.y, motion.seat.z));
                if (motion.deckY !== undefined)
                    this.avatarRig.person.seatedFeet(() => motion.deckY);
            }
            else if (s.kind === 'boat' && motion?.deckY !== undefined)
                this.avatarRig.person.keepFeetAbove(motion.deckY);
            if (s.held) {
                const hand = this.avatarRig.person.handPose();
                if (hand && s.held.parent) {
                    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2)), rotation = hand.quaternion.clone().multiply(turn), centre = hand.position.clone().add(new THREE.Vector3(0, .23, 0).applyQuaternion(rotation));
                    s.held.position.copy(s.held.parent.worldToLocal(centre));
                    s.held.quaternion.copy(s.held.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rotation));
                    s.held.userData.handAttached = true;
                }
            }
            const head = this.position.clone().add(new THREE.Vector3(0, s.kind === 'seat' || s.kind === 'boat' ? 1.12 : 1.6, 0));
            if (this.mode === 'first') {
                this.camera.position.copy(head);
                this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            }
            else {
                const to = head.clone().add(s.kind === 'boat' ? new THREE.Vector3(Math.cos(this.yaw) * 3.8, .25, -Math.sin(this.yaw) * 3.8) : new THREE.Vector3(Math.sin(this.yaw) * 3.8, 1.2, Math.cos(this.yaw) * 3.8));
                this.camera.position.copy(this.surfaces?.camera(head, to) ?? to);
                this.camera.lookAt(head);
            }
            return;
        }
        const floor = this.surfaces?.ground(s.x, s.z, 0, .34) ?? 0;
        let x = s.x, z = s.z, y = floor;
        if (s.kind === 'swing') {
            const scale = s.length / 1.6, angle = Math.sin(act.t * 2.2) * .65;
            const seat = swingFacility(s.x, s.z, angle);
            if (seat) {
                x = seat.x;
                z = seat.z;
                y = seat.y - .5;
            }
            else {
                z = s.z + Math.sin(angle) * 2.08 * scale;
                y = (2.8 - 2.08 * Math.cos(angle)) * scale - .5;
            }
        }
        else {
            const u = clamp(act.t * .5, 0, 1);
            x += s.dx * s.length * u;
            z += s.dz * s.length * u;
            if (s.path) {
                const at = u * (s.path.length - 1), i = Math.min(s.path.length - 2, Math.floor(at)), v = at - i, a = s.path[i], b = s.path[i + 1];
                x = THREE.MathUtils.lerp(a.x, b.x, v);
                z = THREE.MathUtils.lerp(a.z, b.z, v);
                y = THREE.MathUtils.lerp(a.y, b.y, v) - .5;
            }
            else
                y = 1.8 * (1 - (3 * u * u - 2 * u * u * u)) + .18 - .5;
            if (u >= 1) {
                if (this.canTeleport(x, z))
                    act.exit.set(x, this.surfaces?.ground(x, z, 0, .7) ?? 0, z);
                this.stopActivity();
                return;
            }
        }
        this.position.set(x, y, z);
        this.avatar.visible = this.mode === 'third';
        this.avatar.position.copy(this.position);
        this.avatar.rotation.y = this.yaw;
        this.avatarRig.person.setAction(s.kind === 'swing' ? 'swing' : 'slide');
        this.avatarRig.person.update(dt, 2, true, true);
        this.avatarRig.person.alignSeat(new THREE.Vector3(x, y + .6, z));
        const head = this.position.clone().add(new THREE.Vector3(0, 1.1, 0));
        if (this.mode === 'first') {
            this.camera.position.copy(head);
            this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
        }
        else {
            const to = head.clone().add(new THREE.Vector3(3, 1.2, 3));
            this.camera.position.copy(this.surfaces?.camera(head, to) ?? to);
            this.camera.lookAt(head);
        }
    }
    update(dt) {
        if (!this.active)
            return;
        if (this.activity) {
            this.updateActivity(dt);
            return;
        }
        dt = Math.min(Math.max(dt, 0), .1);
        let nearest = null;
        let bestDist = 3.2;
        for (const spot of this.spots) {
            const dist = Math.hypot(this.position.x - spot.x, this.position.z - spot.z);
            if (dist < Math.min(bestDist, spot.radius ?? 3.2)) {
                bestDist = dist;
                nearest = spot;
            }
        }
        if (nearest !== this.nearSpot) {
            this.nearSpot = nearest;
            this.onNearSpot?.(nearest);
        }
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const input = new THREE.Vector3();
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))
            input.add(forward);
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))
            input.sub(forward);
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight'))
            input.add(right);
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))
            input.sub(right);
        const joy = Math.hypot(this.virtualX, this.virtualZ);
        if (joy > 0.02) {
            input.addScaledVector(forward, -this.virtualZ);
            input.addScaledVector(right, this.virtualX);
            input.multiplyScalar(Math.min(1, joy));
        }
        const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
        const targetSpeed = running ? 8.4 : 4.4;
        if (input.lengthSq() > 0)
            input.normalize().multiplyScalar(targetSpeed);
        const smoothing = 1 - Math.exp(-12 * dt);
        this.velocity.x += (input.x - this.velocity.x) * smoothing;
        this.velocity.z += (input.z - this.velocity.z) * smoothing;
        this.speed = Math.hypot(this.velocity.x, this.velocity.z);
        if (this.keys.has('Space') && this.onGround) {
            this.vy = JUMP_SPEED;
            this.onGround = false;
        }
        const prevX = this.position.x, prevZ = this.position.z;
        const steps = Math.max(1, Math.ceil(this.speed * dt / .12));
        for (let i = 0; i < steps; i++) {
            for (const axis of ['x', 'z']) {
                const from = this.position.clone(), to = from.clone();
                to[axis] += this.velocity[axis] * dt / steps;
                if (this.onGround) {
                    const y = this.surfaces?.ground(to.x, to.z, from.y);
                    if (y !== null && y !== undefined)
                        to.y = y;
                }
                if (this.isBlocked(to.x, to.z) || this.surfaces?.blocked(from, to))
                    continue;
                this.position.copy(to);
                this.resolveCollisions();
            }
        }
        const support = this.surfaces?.support(this.position.x, this.position.z, this.position.y, MAX_STEP), ground = support?.y;
        this.vy -= GRAVITY * dt;
        const vertical = this.vy * dt, verticalSteps = Math.max(1, Math.ceil(Math.abs(vertical) / .06));
        for (let i = 0; i < verticalSteps; i++) {
            const from = this.position.clone(), to = from.clone();
            to.y += vertical / verticalSteps;
            if (vertical > 0 && this.surfaces?.blocked(from, to, PLAYER_RADIUS)) {
                this.vy = 0;
                break;
            }
            this.position.copy(to);
        }
        if (ground !== undefined && this.position.y <= ground) {
            this.position.y = ground;
            this.vy = 0;
            this.onGround = true;
        }
        else
            this.onGround = false;
        if (this.position.y < this.lastSafe.y - 3) {
            this.position.copy(this.lastSafe);
            this.vy = 0;
            this.onGround = true;
        }
        this.safeTimer += dt;
        if (this.onGround && this.safeTimer > .25) {
            this.safeTimer = 0;
            const safe = this.landing(this.position.x, this.position.z);
            if (safe && Math.abs(safe.y - this.position.y) < .05)
                this.lastSafe.copy(safe);
        }
        if (this.speed > 0.2)
            this.walkPhase += dt * (running ? 11 : 7.5);
        this.animateAvatar(dt, Math.hypot(this.position.x - prevX, this.position.z - prevZ) / Math.max(.001, dt));
        if (this.mode === 'first' && this.avatar.visible)
            this.avatar.visible = false;
        if (this.mode === 'third')
            this.avatar.visible = true;
        this.syncCamera();
    }
    isBlocked(x, z) {
        if (this.npcBlocked(x, z))
            return true;
        if (x < WORLD.minX + 4 || x > WORLD.maxX - 4 || z < WORLD.minZ + 4 || z > WORLD.maxZ - 4)
            return true;
        if (pointInPolygonLocal(x, z, this.lake) && !this.surfaces?.support(x, z))
            return true;
        for (const rect of this.noGo) {
            if (Math.abs(x - rect.x) < rect.hw && Math.abs(z - rect.z) < rect.hd)
                return true;
        }
        return false;
    }
    resolveCollisions() {
        for (let iter = 0; iter < 2; iter += 1) {
            for (const c of this.colliders) {
                if (this.position.y > (c.maxY ?? 20) || this.position.y + 1.75 < (c.minY ?? 0))
                    continue;
                const dx = this.position.x - c.x;
                const dz = this.position.z - c.z;
                const cos = Math.cos(c.rot);
                const sin = Math.sin(c.rot);
                let lx = dx * cos - dz * sin;
                let lz = dx * sin + dz * cos;
                const insideX = Math.abs(lx) <= c.hw;
                const insideZ = Math.abs(lz) <= c.hd;
                if (Math.abs(lx) > c.hw + PLAYER_RADIUS || Math.abs(lz) > c.hd + PLAYER_RADIUS)
                    continue;
                if (insideX && insideZ) {
                    const penX = c.hw - Math.abs(lx);
                    const penZ = c.hd - Math.abs(lz);
                    if (penX < penZ)
                        lx = (Math.sign(lx) || 1) * (c.hw + PLAYER_RADIUS);
                    else
                        lz = (Math.sign(lz) || 1) * (c.hd + PLAYER_RADIUS);
                }
                else {
                    const nx = clamp(lx, -c.hw, c.hw);
                    const nz = clamp(lz, -c.hd, c.hd);
                    const ox = lx - nx;
                    const oz = lz - nz;
                    const dist = Math.hypot(ox, oz);
                    if (dist >= PLAYER_RADIUS || dist < 1e-5)
                        continue;
                    lx = nx + (ox / dist) * PLAYER_RADIUS;
                    lz = nz + (oz / dist) * PLAYER_RADIUS;
                }
                this.position.x = c.x + lx * cos + lz * sin;
                this.position.z = c.z - lx * sin + lz * cos;
            }
        }
    }
    applyFov() {
        this.camera.fov = this.mode === 'first' ? 70 : 60;
        this.camera.updateProjectionMatrix();
    }
    syncCamera() {
        const bob = this.speed > 0.4 && this.onGround ? Math.sin(this.walkPhase * 2) * 0.035 : 0;
        if (this.mode === 'first') {
            this.camera.position.set(this.position.x, this.position.y + EYE_HEIGHT + bob, this.position.z);
            this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            this.avatar.visible = false;
            return;
        }
        this.avatar.visible = true;
        this.avatar.position.copy(this.position);
        this.avatar.rotation.y = this.yaw;
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const target = new THREE.Vector3(this.position.x, this.position.y + 1.35, this.position.z);
        const lookAt = target.clone().addScaledVector(right, 0.45);
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
        let dist = 5.2;
        const candidate = new THREE.Vector3();
        for (let i = 0; i < 6; i += 1) {
            candidate.copy(lookAt).addScaledVector(forward, -dist).addScaledVector(right, 0.55);
            if (candidate.y > 0.45 && !this.insideBuilding(candidate))
                break;
            dist = Math.max(1.6, dist - 0.6);
        }
        this.camera.position.copy(this.surfaces?.camera(lookAt, candidate) ?? candidate);
        if (this.camera.position.y < 0.5)
            this.camera.position.y = 0.5;
        this.camera.lookAt(lookAt);
    }
    insideBuilding(p, ignoreHeight = false) {
        for (const c of this.colliders) {
            if (!ignoreHeight && (p.y > (c.maxY ?? 20) || p.y + .2 < (c.minY ?? 0)))
                continue;
            const dx = p.x - c.x;
            const dz = p.z - c.z;
            const cos = Math.cos(c.rot);
            const sin = Math.sin(c.rot);
            const lx = dx * cos - dz * sin;
            const lz = dx * sin + dz * cos;
            if (Math.abs(lx) < c.hw + 0.4 && Math.abs(lz) < c.hd + 0.4)
                return true;
        }
        return false;
    }
    animateAvatar(dt, actualSpeed) {
        if (!this.collisionTestStep && this.mode === 'third')
            poseAvatar(this.avatarRig, actualSpeed, this.walkPhase, this.onGround, dt);
    }
    bind() {
        window.addEventListener('keydown', (event) => {
            if (!this.active)
                return;
            this.keys.add(event.code);
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
                event.preventDefault();
            }
            if (event.code === 'Space' && this.activity) {
                this.activity.spot.strike?.();
                event.preventDefault();
            }
            if (event.code === 'KeyV') {
                event.preventDefault();
                this.setMode(this.mode === 'first' ? 'third' : 'first');
            }
            if (event.code === 'KeyF') {
                event.preventDefault();
                if (this.activity) {
                    this.stopActivity();
                }
                else if (this.nearSpot) {
                    if (this.nearSpot.kind === 'door')
                        this.onSpot?.(this.nearSpot);
                    else
                        this.startActivity(this.nearSpot);
                }
            }
            if (event.code === 'Escape') {
                if (this.activity)
                    this.stopActivity(true);
                else
                    this.exit();
            }
        });
        window.addEventListener('keyup', (event) => {
            this.keys.delete(event.code);
        });
        window.addEventListener('blur', () => this.keys.clear());
        document.addEventListener('mousemove', (event) => {
            if (!this.active)
                return;
            if (document.pointerLockElement !== this.dom && !this.dragging)
                return;
            this.yaw -= event.movementX * 0.0022;
            this.pitch = clamp(this.pitch - event.movementY * 0.0019, -1.05, 0.85);
        });
        this.dom.addEventListener('pointerdown', () => {
            if (!this.active)
                return;
            this.dragging = true;
        });
        this.dom.addEventListener('pointermove', (event) => {
            if (!this.active || !this.dragging || event.pointerType !== 'touch')
                return;
            this.yaw -= event.movementX * 0.0024;
            this.pitch = clamp(this.pitch - event.movementY * 0.002, -1.05, 0.85);
        });
        window.addEventListener('pointerup', () => {
            this.dragging = false;
        });
    }
}
function pointInPolygonLocal(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0];
        const zi = poly[i][1];
        const xj = poly[j][0];
        const zj = poly[j][1];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)
            inside = !inside;
    }
    return inside;
}
