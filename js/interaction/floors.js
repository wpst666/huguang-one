import { floorPlanFor } from '../data/interiors.js';
import { styleIndexOf } from '../data/styles.js';
import { buildUnifiedVilla } from '../world/unifiedVillaInterior.js';
import * as THREE from 'three';
import { clamp, damp } from '../core/utils.js';
/**
 * 楼层分解控制器（第1周 Cube 原型的正式落地）：
 * 选中楼栋后按层抬升，层间留缝并显示楼层标签；再点一次复位。
 * 第8-9周的完整"楼层分解"会在此基础上扩展。
 */
export class FloorExploder {
    villa = null;
    amount = 0;
    target = 0;
    gap = 6.0;
    lift = 4.3;
    exteriorSnapshot = [];
    layers = new Map();
    get current() {
        return this.villa;
    }
    get exploded() {
        return this.target > 0.5;
    }
    get progress() {
        return this.amount;
    }
    /** 返回切换后是否处于"已分解"状态 */
    toggle(villa) {
        if (this.villa === villa) {
            this.target = this.target > 0.5 ? 0 : 1;
            return this.target > 0.5;
        }
        if (this.villa)
            this.clearImmediate(this.villa);
        this.villa = villa;
        this.amount = 0;
        this.target = 1;
        return true;
    }
    reset() {
        this.target = 0;
    }
    resetImmediate() {
        if (this.villa)
            this.clearImmediate(this.villa);
        this.villa = null;
        this.amount = 0;
        this.target = 0;
    }
    clearImmediate(villa) {
        for (const item of this.exteriorSnapshot)
            item.object.visible = item.visible;
        this.exteriorSnapshot = [];
        const shell = villa.root.getObjectByName('a01-premium-shell');
        if (shell)
            shell.visible = true;
        for (const floor of villa.model.floors) {
            floor.group.position.y = floor.baseY;
            floor.label.visible = false;
            this.sampleCutaway(floor.group, false);
        }
    }
    sampleCutaway(group, on) {
        let layer = this.layers.get(group);
        if (on && !layer && this.villa) {
            const floor = this.villa.model.floors.find(f => f.group === group), plan = floor ? floorPlanFor(this.villa.data, floor.key) : null;
            if (plan) {
                const hidden = group.children.filter(o => !(o instanceof THREE.Sprite) && !o.userData.personParent).map(object => ({ object, visible: object.visible }));
                for (const h of hidden)
                    h.object.visible = false;
                const builds = plan.units.map(u => buildUnifiedVilla(plan, u, styleIndexOf(this.villa.data), true));
                for (const b of builds) {
                    const lights = b.group.getObjectByName('floor-owned-lights');
                    if (lights)
                        lights.visible = false;
                    group.add(b.group);
                }
                layer = { builds, hidden };
                this.layers.set(group, layer);
            }
        }
        if (!on && layer) {
            for (const b of layer.builds)
                b.dispose();
            for (const h of layer.hidden)
                h.object.visible = h.visible;
            this.layers.delete(group);
        }
    }
    state() { return { building: this.villa?.data.id, progress: this.amount, exploded: this.exploded, floors: this.villa?.model.floors.map(f => ({ key: f.key, baseY: f.baseY, y: f.group.position.y, owned: this.layers.get(f.group)?.builds.map(b => b.schema.key) ?? [], oldVisible: this.layers.get(f.group)?.hidden.filter(h => h.object.visible).map(h => h.object.name) ?? [] })), exteriorLeaks: this.exteriorSnapshot.filter(h => h.object.visible).map(h => h.object.name) }; }
    update(dt) {
        if (!this.villa)
            return;
        this.amount = damp(this.amount, this.target, 7.5, dt);
        if (Math.abs(this.amount - this.target) < 0.0012)
            this.amount = this.target;
        const villa = this.villa;
        if (this.amount > .06 && !this.exteriorSnapshot.length) {
            const groups = new Set(villa.model.floors.map(f => f.group));
            this.exteriorSnapshot = villa.root.children.filter(o => !groups.has(o)).map(object => ({ object, visible: object.visible }));
            for (const item of this.exteriorSnapshot)
                item.object.visible = false;
        }
        const shell = villa.data.id === 'A-01' ? villa.root.getObjectByName('a01-premium-shell') : null;
        if (shell)
            shell.visible = this.amount < 0.02;
        villa.model.floors.forEach((floor, index) => {
            floor.group.position.y = floor.baseY + this.amount * (index * this.gap + this.lift);
            floor.label.visible = this.amount > 0.06;
            this.sampleCutaway(floor.group, this.amount > .06);
            const material = floor.label.material;
            material.opacity = clamp((this.amount - 0.06) * 2.4, 0, 1);
        });
        if (this.target === 0 && this.amount === 0) {
            this.clearImmediate(villa);
            this.villa = null;
        }
    }
}
