import * as THREE from 'three';
import { easeInOutCubic } from './utils.js';
import { WORLD } from '../data/community.js';
/**
 * 镜头导演：负责"平滑飞近 / 返回全景"。
 * 连续点击时直接接管当前补间，不会出现两个镜头动画打架（第6-7周重点）。
 */
export class CameraRig {
    camera;
    fromPos = new THREE.Vector3();
    fromTarget = new THREE.Vector3();
    toPos = new THREE.Vector3();
    toTarget = new THREE.Vector3();
    elapsed = 0;
    duration = 0;
    life = 0;
    lift = 0;
    active = false;
    controls;
    constructor(camera, controls) {
        this.camera = camera;
        this.controls = controls;
    }
    get flying() {
        return this.active;
    }
    /** 平滑飞行；duration 秒后停在 position/target */
    flyTo(position, target, duration = 1.55) {
        this.fromPos.copy(this.camera.position);
        this.fromTarget.copy(this.controls.target);
        this.toPos.copy(position);
        this.toTarget.copy(target);
        this.elapsed = 0;
        this.duration = Math.max(0.001, duration);
        this.life += 1;
        this.active = true;
        this.controls.enabled = false;
        this.lift = Math.min(26, this.fromPos.distanceTo(position) * 0.06);
    }
    /** 立即定位（自检 / 首帧使用） */
    snap(position, target) {
        this.active = false;
        this.life += 1;
        this.camera.position.copy(position);
        this.controls.target.copy(target);
        this.camera.lookAt(target);
        this.controls.enabled = true;
        this.controls.update();
    }
    cancel() {
        if (!this.active)
            return;
        this.active = false;
        this.life += 1;
        this.controls.enabled = true;
        this.controls.update();
    }
    update(dt) {
        if (this.active) {
            const life = this.life;
            this.elapsed += dt;
            const t = Math.min(1, this.elapsed / this.duration);
            const e = easeInOutCubic(t);
            this.camera.position.lerpVectors(this.fromPos, this.toPos, e);
            // 轻微抛物弧线，避免贴地穿楼
            this.camera.position.y += Math.sin(Math.PI * e) * this.lift;
            this.controls.target.lerpVectors(this.fromTarget, this.toTarget, e);
            this.camera.lookAt(this.controls.target);
            if (t >= 1 && life === this.life) {
                this.active = false;
                this.camera.position.copy(this.toPos);
                this.controls.target.copy(this.toTarget);
                this.controls.enabled = true;
                this.controls.update();
            }
            return;
        }
        this.controls.update();
        // 限制平移范围与高度，答辩时不会把镜头拖丢
        const t = this.controls.target;
        t.x = THREE.MathUtils.clamp(t.x, WORLD.minX + 8, WORLD.maxX - 8);
        t.z = THREE.MathUtils.clamp(t.z, WORLD.minZ + 8, WORLD.maxZ - 8);
        t.y = THREE.MathUtils.clamp(t.y, 0, 60);
        if (this.camera.position.y < 4)
            this.camera.position.y = 4;
    }
}
