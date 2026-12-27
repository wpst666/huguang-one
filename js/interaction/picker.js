import * as THREE from 'three';
/** 鼠标 / 触控拾取：只对 16 个不可见的楼栋包围盒做射线相交，稳定且便宜 */
export class Picker {
    camera;
    targets;
    pointer = new THREE.Vector2(0, 0);
    raycaster = new THREE.Raycaster();
    constructor(camera, targets) {
        this.camera = camera;
        this.targets = targets;
    }
    setFromEvent(event, element) {
        const rect = element.getBoundingClientRect();
        this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }
    pick() {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.targets, false);
        for (const hit of hits) {
            const id = hit.object.userData.buildingId;
            if (id)
                return id;
        }
        return null;
    }
}
