import * as THREE from 'three';
/** One owner and one restoration transaction for the entire single-floor session. */
export class FloorIsolation {
    scene;
    renderer;
    saved = [];
    root = null;
    shadow = false;
    background = null;
    fog = null;
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;
    }
    begin(root) {
        this.end();
        this.root = root;
        this.shadow = this.renderer.shadowMap.enabled;
        this.background = this.scene.background;
        this.fog = this.scene.fog;
        this.scene.background = new THREE.Color(0xe3e2db);
        this.scene.fog = null;
        this.renderer.shadowMap.enabled = false;
        for (const object of this.scene.children) {
            if (object === root || object instanceof THREE.Camera)
                continue;
            this.saved.push({ object, visible: object.visible });
            object.visible = false;
        }
        root.visible = true;
    }
    end() { if (!this.root)
        return; for (const s of this.saved)
        s.object.visible = s.visible; this.saved = []; this.renderer.shadowMap.enabled = this.shadow; this.renderer.shadowMap.needsUpdate = true; this.scene.background = this.background; this.scene.fog = this.fog; this.root = null; }
    setShadowOnRestore(enabled) { if (this.root)
        this.shadow = enabled; }
    get active() { return !!this.root; }
    state() { const leaks = this.saved.filter(s => s.object.visible && !(s.object instanceof THREE.Camera)); return { active: this.active, root: this.root?.name, leaks: leaks.map(s => s.object.name || s.object.type), leakDetails: leaks.map(s => ({ type: s.object.type, children: s.object.children.map(o => o.name || o.type) })) }; }
}
