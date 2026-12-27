import { SurfaceQueries } from './surfaceQueries.js';
import * as THREE from 'three';
import { buildAvatar, poseAvatar } from '../world/avatar.js';
import { canStand, safeSpawn } from './interiorCollision.js';
import { clamp } from '../core/utils.js';
const EYE = 1.62;
const GRAVITY = 20;
const JUMP = 4.0;
const FOV_FIRST = 78;
const FOV_THIRD = 68;
/**
 * 室内第一/第三人称：
 *  - 房间矩形并集内行走，门洞连通
 *  - 门可开关（F），关着的门会挡路
 *  - 鼠标仅在按住拖拽时转向
 */
export class InteriorWalker {
    surfaces;
    supportCache = new Map();
    active = false;
    npcBlocked = () => false;
    mode = 'first';
    build = null;
    transform = { x: 0, z: 0, rot: 0, baseY: 0 };
    px = 0;
    pz = 0;
    y = 0;
    vy = 0;
    onGround = true;
    yaw = 0;
    pitch = 0;
    walkPhase = 0;
    keys = new Set();
    virtualX = 0;
    virtualZ = 0;
    dragging = false;
    camera;
    dom;
    nearStairFlag = false;
    nearDoorFlag = null;
    savedFov = 37;
    avatar;
    constructor(camera, dom) {
        this.camera = camera;
        this.dom = dom;
        this.avatar = buildAvatar();
        this.avatar.group.visible = false;
        this.bind();
    }
    get avatarGroup() {
        return this.avatar.group;
    }
    get nearStair() {
        return this.nearStairFlag;
    }
    get nearDoor() {
        return this.nearDoorFlag;
    }
    currentRoomName() {
        if (!this.build)
            return null;
        for (const room of this.build.namedRooms) {
            if (Math.abs(this.px - room.x) <= room.hw && Math.abs(this.pz - room.z) <= room.hd)
                return room.name;
        }
        return null;
    }
    canWalk(x, z) {
        return this.valid(x, z);
    }
    get northRotation() { return -this.transform.rot; }
    get localHeading() { return this.yaw - this.transform.rot; }
    get localPosition() {
        return { x: this.px, z: this.pz };
    }
    enter(build, transform, spawn) {
        this.build = build;
        this.supportCache.clear();
        this.surfaces = new SurfaceQueries(build.group);
        this.transform = transform;
        this.px = spawn.x;
        this.pz = spawn.z;
        this.yaw = spawn.yaw;
        this.pitch = -0.04;
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
        this.keys.clear();
        this.virtualX = this.virtualZ = 0;
        this.dragging = false;
        this.active = true;
        this.savedFov = this.camera.fov;
        this.applyFov();
        this.ensureValidSpawn();
        this.syncFloor();
        this.syncCamera();
    }
    setBuild(build, spawn, transform) {
        this.build = build;
        this.supportCache.clear();
        this.surfaces = new SurfaceQueries(build.group);
        if (transform)
            this.transform = transform;
        this.px = spawn.x;
        this.pz = spawn.z;
        if (typeof spawn.yaw === 'number')
            this.yaw = spawn.yaw;
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
        this.keys.clear();
        this.virtualX = this.virtualZ = 0;
        this.dragging = false;
        this.ensureValidSpawn();
        this.syncFloor();
        this.syncCamera();
    }
    setMode(mode) {
        this.mode = mode;
        this.applyFov();
        this.syncCamera();
    }
    setView(yaw, pitch) {
        this.yaw = yaw;
        this.pitch = clamp(pitch, -1.1, 1.1);
        this.syncCamera();
    }
    teleport(x, z, yaw) {
        this.px = x;
        this.pz = z;
        if (typeof yaw === 'number')
            this.yaw = yaw;
        this.ensureValidSpawn();
        this.y = 0;
        this.vy = 0;
        this.syncFloor();
        this.syncCamera();
    }
    toggleNearestDoor() {
        const door = this.nearDoorFlag;
        if (!door)
            return null;
        door.open = !door.open;
        door.target = door.open ? door.maxAngle : 0;
        return door.open ? 'open' : 'closed';
    }
    exit() {
        if (!this.active)
            return;
        this.active = false;
        this.keys.clear();
        this.virtualX = this.virtualZ = 0;
        this.dragging = false;
        this.build = null;
        this.surfaces = undefined;
        this.supportCache.clear();
        this.avatar.group.visible = false;
        this.avatar.group.removeFromParent();
        this.camera.fov = this.savedFov;
        this.camera.updateProjectionMatrix();
    }
    /** 移动端虚拟摇杆（室内） */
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
    update(dt) {
        if (!this.active || !this.build)
            return;
        for (const door of this.build.doors) {
            if (Math.abs(door.target - door.angle) > 0.002) {
                door.angle += (door.target - door.angle) * Math.min(1, dt * 12);
                door.hinge.rotation.y = door.angle;
            }
        }
        dt = Math.max(0, Math.min(.1, dt));
        let f = 0, r = 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))
            f++;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))
            f--;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight'))
            r++;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))
            r--;
        f -= this.virtualZ;
        r += this.virtualX;
        const magnitude = Math.hypot(f, r), running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), speed = running ? 5 : 2.9;
        if (magnitude > 1) {
            f /= magnitude;
            r /= magnitude;
        }
        const localYaw = this.yaw - this.transform.rot, ldx = (-Math.sin(localYaw) * f + Math.cos(localYaw) * r) * speed, ldz = (-Math.cos(localYaw) * f - Math.sin(localYaw) * r) * speed;
        const previousX = this.px, previousZ = this.pz;
        const steps = Math.max(1, Math.ceil(Math.hypot(ldx, ldz) * dt / .08));
        for (let i = 0; i < steps; i++) {
            const nx = this.px + ldx * dt / steps, nz = this.pz + ldz * dt / steps;
            if (this.valid(nx, this.pz) && !this.surfaces?.blocked(this.worldAt(), this.worldAt(nx, this.pz)))
                this.px = nx;
            if (this.valid(this.px, nz) && !this.surfaces?.blocked(this.worldAt(), this.worldAt(this.px, nz)))
                this.pz = nz;
        }
        if (this.keys.has('Space') && this.onGround) {
            this.vy = JUMP;
            this.onGround = false;
        }
        this.vy -= GRAVITY * dt;
        const next = this.y + this.vy * dt;
        if (this.vy <= 0 || !this.surfaces?.blocked(this.worldAt(), this.worldAt(this.px, this.pz, next)))
            this.y = next;
        else
            this.vy = 0;
        const surface = this.floorHeight();
        if (surface !== null && this.transform.baseY + this.y <= surface) {
            this.y = surface - this.transform.baseY;
            this.vy = 0;
            this.onGround = true;
        }
        else
            this.onGround = false;
        const moving = Math.hypot(ldx, ldz) > 0.2;
        if (moving)
            this.walkPhase += dt * (running ? 10 : 6.5);
        const stair = this.build.stairs;
        this.nearStairFlag = !!stair && Math.hypot(this.px - stair.x, this.pz - stair.z) < 1.9;
        let nearest = null;
        let best = 2.4;
        for (const door of this.build.doors) {
            const d = Math.hypot(this.px - door.x, this.pz - door.z);
            if (d < best) {
                best = d;
                nearest = door;
            }
        }
        this.nearDoorFlag = nearest;
        if (this.mode === 'third')
            poseAvatar(this.avatar, Math.hypot(this.px - previousX, this.pz - previousZ) / Math.max(.001, dt), this.walkPhase, this.onGround, dt);
        this.syncCamera();
    }
    applyFov() {
        this.camera.fov = this.mode === 'third' ? FOV_THIRD : FOV_FIRST;
        this.camera.updateProjectionMatrix();
    }
    ensureValidSpawn() {
        if (!this.build)
            return;
        const p = safeSpawn(this.build, this.px, this.pz);
        this.px = p.x;
        this.pz = p.z;
        if (!this.valid(this.px, this.pz)) {
            let best, distance = Infinity;
            for (const r of this.build.walkRects)
                for (let x = r.x - r.hw + .28; x <= r.x + r.hw - .28; x += .18)
                    for (let z = r.z - r.hd + .28; z <= r.z + r.hd - .28; z += .18) {
                        const d = (x - p.x) ** 2 + (z - p.z) ** 2;
                        if (d < distance && this.valid(x, z)) {
                            best = { x, z };
                            distance = d;
                        }
                    }
            if (best) {
                this.px = best.x;
                this.pz = best.z;
            }
        }
    }
    worldAt(x = this.px, z = this.pz, y = this.y) { const t = this.transform, c = Math.cos(t.rot), s = Math.sin(t.rot); return new THREE.Vector3(t.x + x * c + z * s, t.baseY + y, t.z - x * s + z * c); }
    floorHeight(x = this.px, z = this.pz) { const key = x.toFixed(3) + ',' + z.toFixed(3) + ',' + Math.floor(this.y / .3); if (this.supportCache.has(key))
        return this.supportCache.get(key); const p = this.worldAt(x, z), height = this.surfaces?.support(p.x, p.z, p.y, .30)?.y ?? null; if (this.supportCache.size > 60000)
        this.supportCache.clear(); this.supportCache.set(key, height); return height; }
    syncFloor() { const floor = this.floorHeight(); if (floor !== null)
        this.y = floor - this.transform.baseY; }
    valid(x, z) { return !!this.build && canStand(this.build, x, z) && !this.npcBlocked(x, z) && this.floorHeight(x, z) !== null; }
    syncCamera() {
        const { x, z, rot, baseY } = this.transform;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const wx = x + this.px * cos + this.pz * sin;
        const wz = z - this.px * sin + this.pz * cos;
        if (this.mode === 'first') {
            this.camera.position.set(wx, baseY + EYE + this.y, wz);
            this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            this.avatar.group.visible = false;
            return;
        }
        this.avatar.group.visible = true;
        this.avatar.group.position.set(wx, baseY + this.y, wz);
        this.avatar.group.rotation.y = this.yaw;
        const head = new THREE.Vector3(wx, baseY + 1.45 + this.y, wz);
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
        // 第三人称只在当前房间内找机位，避免穿墙看到隔壁
        const build = this.build;
        if (!build)
            return;
        const room = build.rooms.find((r) => Math.abs(this.px - r.x) <= r.hw && Math.abs(this.pz - r.z) <= r.hd) ?? null;
        let dist = 2.6;
        let ok = false;
        const candidate = new THREE.Vector3();
        for (let i = 0; i < 8; i += 1) {
            candidate.copy(head).addScaledVector(forward, -dist).addScaledVector(right, 0.3);
            const localX = (candidate.x - x) * cos - (candidate.z - z) * sin;
            const localZ = (candidate.x - x) * sin + (candidate.z - z) * cos;
            const inside = room
                ? Math.abs(localX - room.x) <= room.hw - 0.12 && Math.abs(localZ - room.z) <= room.hd - 0.12
                : false;
            if (inside) {
                ok = true;
                break;
            }
            dist = Math.max(0.7, dist - 0.3);
        }
        if (!ok) {
            // 房间太小：退回第一人称视点，隐藏人物避免挡视线
            this.avatar.group.visible = false;
            this.camera.position.set(wx, baseY + EYE + this.y, wz);
            this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
            return;
        }
        this.camera.position.copy(this.surfaces?.camera(head, candidate, .16) ?? candidate);
        if (this.camera.position.y < baseY + 0.5)
            this.camera.position.y = baseY + 0.5;
        this.camera.lookAt(head);
    }
    bind() {
        window.addEventListener('keydown', (event) => {
            if (!this.active)
                return;
            const target = event.target;
            if (target?.matches('input,textarea,select') || target?.isContentEditable)
                return;
            this.keys.add(event.code);
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
                event.preventDefault();
            }
        });
        window.addEventListener('keyup', (event) => this.keys.delete(event.code));
        window.addEventListener('blur', () => { this.keys.clear(); this.dragging = false; this.virtualX = this.virtualZ = 0; });
        // 只有按住鼠标拖拽才转向
        document.addEventListener('mousemove', (event) => {
            if (!this.active || !this.dragging)
                return;
            this.yaw -= event.movementX * 0.0023;
            this.pitch = clamp(this.pitch - event.movementY * 0.002, -1.15, 1.15);
        });
        this.dom.addEventListener('pointerdown', (event) => {
            if (this.active && event.button === 0)
                this.dragging = true;
        });
        window.addEventListener('pointerup', () => {
            this.dragging = false;
        });
    }
}
