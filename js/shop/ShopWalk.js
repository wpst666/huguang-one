import { buildAvatar, poseAvatar } from '../world/avatar.js';
import * as THREE from 'three';
import { canWalkPoint } from './ShopSpace.js';
export class ShopWalk {
    canvas;
    camera;
    onProduct;
    onExitDoor;
    npcBlocked = () => false;
    active = false;
    build = null;
    yaw = 0;
    pitch = -.08;
    third = false;
    x = 0;
    z = 0;
    originalFov = 37;
    focusTarget = null;
    keys = new Set();
    dragging = false;
    last = { x: 0, y: 0 };
    down = { x: 0, y: 0, t: 0 };
    raycaster = new THREE.Raycaster();
    avatar = null;
    clock = 0;
    avatarRig = null;
    constructor(canvas, camera, onProduct, onExitDoor = () => undefined) {
        this.canvas = canvas;
        this.camera = camera;
        this.onProduct = onProduct;
        this.onExitDoor = onExitDoor;
    }
    enter(build) { if (this.active)
        this.exit(); this.build = build; this.active = true; this.x = build.spawn.x; this.z = build.spawn.z; this.yaw = build.spawn.yaw; this.pitch = -.08; this.third = false; this.focusTarget = null; this.keys.clear(); this.originalFov = this.camera.fov; this.camera.fov = 62; this.camera.updateProjectionMatrix(); this.createAvatar(); this.syncCamera(); this.canvas.addEventListener('pointerdown', this.onPointerDown); this.canvas.addEventListener('pointermove', this.onPointerMove); this.canvas.addEventListener('pointerup', this.onPointerUp); window.addEventListener('keydown', this.onKeyDown); window.addEventListener('keyup', this.onKeyUp); window.addEventListener('blur', this.onBlur); }
    exit() { this.active = false; this.focusTarget = null; this.keys.clear(); this.dragging = false; this.canvas.removeEventListener('pointerdown', this.onPointerDown); this.canvas.removeEventListener('pointermove', this.onPointerMove); this.canvas.removeEventListener('pointerup', this.onPointerUp); window.removeEventListener('keydown', this.onKeyDown); window.removeEventListener('keyup', this.onKeyUp); window.removeEventListener('blur', this.onBlur); if (this.avatarRig) {
        this.avatarRig.person.dispose();
        this.avatarRig = null;
    } this.avatar?.removeFromParent(); this.avatar = null; this.build = null; this.camera.fov = this.originalFov; this.camera.updateProjectionMatrix(); }
    createAvatar() { this.avatarRig = buildAvatar(); this.avatar = this.avatarRig.group; this.build.group.add(this.avatar); }
    focusOn(target, rotation = 0) { this.focusTarget = { point: target.clone(), rotation }; this.syncCamera(); }
    clearFocus() { this.focusTarget = null; this.syncCamera(); }
    toggleView() { this.focusTarget = null; this.third = !this.third; this.syncCamera(); }
    get mode() { return this.third ? 'third' : 'first'; }
    canWalk(x, z) { return !!this.build && canWalkPoint(x, z, this.build.bounds, this.build.collisions) && !this.npcBlocked(x, z); }
    state() { return { active: this.active, x: this.x, z: this.z, yaw: this.yaw, pitch: this.pitch, mode: this.mode, focused: !!this.focusTarget, avatarVisible: this.avatar?.visible ?? false }; }
    setPose(x, z, yaw = 0) { if (!this.canWalk(x, z))
        return false; this.x = x; this.z = z; this.yaw = yaw; this.focusTarget = null; this.syncCamera(); return true; }
    update(dt) { if (!this.active || !this.build)
        return; const prevX = this.x, prevZ = this.z; let forward = 0, side = 0; if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))
        forward++; if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))
        forward--; if (this.keys.has('KeyD') || this.keys.has('ArrowRight'))
        side++; if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))
        side--; if (forward || side) {
        this.focusTarget = null;
        const length = Math.hypot(forward, side), speed = 2.4 * dt / length, nx = this.x + (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * side) * speed, nz = this.z + (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * side) * speed;
        if (this.canWalk(nx, this.z))
            this.x = nx;
        if (this.canWalk(this.x, nz))
            this.z = nz;
        this.clock += dt * 8;
    } if (this.z > this.build.bounds.maxZ - .35) {
        this.onExitDoor();
        return;
    } this.syncCamera(); if (this.avatarRig && this.third && !this.focusTarget)
        poseAvatar(this.avatarRig, Math.hypot(this.x - prevX, this.z - prevZ) / Math.max(.001, dt), this.clock, true, dt); }
    syncCamera() {
        if (this.avatar) {
            this.avatar.position.set(this.x, 0, this.z);
            this.avatar.rotation.y = this.yaw;
            this.avatar.visible = this.third && !this.focusTarget;
        }
        if (this.focusTarget) {
            const { point: p, rotation: r } = this.focusTarget;
            this.camera.position.set(p.x + Math.sin(r) * .85, p.y + .22, p.z + Math.cos(r) * .85);
            this.camera.lookAt(p);
            return;
        }
        if (this.third) {
            let distance = .7;
            for (let t = .7; t <= 2.6; t += .12) {
                const px = this.x + Math.sin(this.yaw) * t, pz = this.z + Math.cos(this.yaw) * t;
                if (!this.build || !canWalkPoint(px, pz, this.build.bounds, this.build.collisions, .08))
                    break;
                distance = t;
            }
            this.camera.position.set(this.x + Math.sin(this.yaw) * distance, 2.35, this.z + Math.cos(this.yaw) * distance);
            this.camera.lookAt(this.x - Math.sin(this.yaw) * 2.0, 1.15, this.z - Math.cos(this.yaw) * 2.0);
        }
        else {
            this.camera.position.set(this.x, 1.64, this.z);
            this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
        }
    }
    onBlur = () => { this.keys.clear(); this.dragging = false; };
    onKeyDown = (e) => { if (!this.active)
        return; const t = e.target; if (t?.matches('input,textarea,select') || t?.isContentEditable)
        return; if (e.code === 'KeyV') {
        this.toggleView();
        return;
    } if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        this.keys.add(e.code);
    } };
    onKeyUp = (e) => { this.keys.delete(e.code); };
    onPointerDown = (e) => { if (!this.active)
        return; this.dragging = true; this.last = { x: e.clientX, y: e.clientY }; this.down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.canvas.setPointerCapture?.(e.pointerId); };
    onPointerMove = (e) => { if (!this.active || !this.dragging)
        return; const dx = e.clientX - this.last.x, dy = e.clientY - this.last.y; if (Math.abs(dx) + Math.abs(dy) > 1)
        this.focusTarget = null; this.yaw -= dx * .004; this.pitch = THREE.MathUtils.clamp(this.pitch - dy * .003, -1.1, 1.0); this.last = { x: e.clientX, y: e.clientY }; this.syncCamera(); };
    onPointerUp = (e) => { if (!this.active || !this.build)
        return; this.dragging = false; if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 7 || performance.now() - this.down.t > 650)
        return; const r = this.canvas.getBoundingClientRect(); this.raycaster.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), this.camera); for (const hit of this.raycaster.intersectObjects(this.build.products, false)) {
        const found = this.build.hit(hit);
        if (!found)
            continue;
        const p = this.build.productMap.get(found.id);
        if (p) {
            this.onProduct(p, found.placementId);
            break;
        }
    } };
}
