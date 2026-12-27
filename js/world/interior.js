import * as THREE from 'three';
import { buildUnifiedVilla } from './unifiedVillaInterior.js';
export class InteriorOverlay {
    group = new THREE.Group();
    builds = new Map();
    active = 'all';
    highlight = null;
    constructor() { this.group.name = 'isolated-floor-cutaway'; this.group.userData.noMerge = true; }
    clear() { this.group.removeFromParent(); for (const b of this.builds.values())
        b.dispose(); this.builds.clear(); this.group.clear(); this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.setScalar(1); this.highlight = null; }
    build(parent, units, active, _footprint, style = 0, plan) { this.clear(); if (!plan)
        throw new Error('Floor plan required'); for (const unit of units) {
        const b = buildUnifiedVilla(plan, unit, style, true);
        this.builds.set(unit.id, b);
        this.group.add(b.group);
    } this.group.userData.floorId = plan.floor; this.group.userData.buildingId = plan.buildingId; parent.add(this.group); this.setUnit(active); }
    setUnit(id) { this.active = id; for (const [key, b] of this.builds)
        b.group.visible = id === 'all' || key === id; }
    setHighlight(name) { if (this.highlight) {
        this.highlight.geometry.dispose();
        this.highlight.material.dispose();
        this.highlight.removeFromParent();
        this.highlight = null;
    } if (!name)
        return; for (const [id, b] of this.builds) {
        if (this.active !== 'all' && id !== this.active)
            continue;
        const r = b.schema.rooms.find(r => r.name === name);
        if (r) {
            const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w, .05, r.d));
            this.highlight = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb88a45 }));
            this.highlight.position.set(r.x, .14, r.z);
            this.group.add(this.highlight);
            break;
        }
    } }
    update(_dt) { }
    get activeBuild() { return this.builds.get(this.active) ?? this.builds.values().next().value; }
    bounds() { const visible = [...this.builds.values()].filter(b => b.group.visible); return { minX: Math.min(...visible.map(b => b.schema.bounds.minX)), maxX: Math.max(...visible.map(b => b.schema.bounds.maxX)), minZ: Math.min(...visible.map(b => b.schema.bounds.minZ)), maxZ: Math.max(...visible.map(b => b.schema.bounds.maxZ)) }; }
    state() { return { floor: this.group.userData.floorId, activeUnit: this.active, units: [...this.builds].map(([id, b]) => ({ id, visible: b.group.visible, wallsHeight: b.group.getObjectByName('walls')?.scale.y, objects: b.group.children.length, issues: b.schema.issues })), bounds: this.bounds() }; }
}
