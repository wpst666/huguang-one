import { createLakeTour } from './lakeTour.js';
import { createRallyActivity } from './rallyActivity.js';
import { publicFacilitySpots } from './publicFacilities.js';
import * as THREE from 'three';
/** Physical activities share the walk controller's cancellable lifecycle. */
export function facilityActivities(zones, lake) {
    const spots = publicFacilitySpots();
    const carousel = zones.group.getObjectByName('children-carousel');
    if (carousel) {
        let running = true;
        const p = carousel.getWorldPosition(new THREE.Vector3());
        spots.push({ kind: 'carousel', x: p.x, z: p.z, dx: 0, dz: 1, length: 0, radius: 3, label: '乘坐儿童转台 · F 退出', start: () => { running = zones.state.carousel; if (!running)
                zones.actions.toggleCarousel(); }, finish: () => { if (zones.state.carousel !== running)
                zones.actions.toggleCarousel(); }, motion: () => { carousel.updateWorldMatrix(true, false); const point = new THREE.Vector3(1.25, .05, 0).applyMatrix4(carousel.matrixWorld), centre = carousel.getWorldPosition(new THREE.Vector3()); return { x: point.x, y: point.y, z: point.z, yaw: Math.atan2(point.x - centre.x, point.z - centre.z) }; } });
    }
    const water = zones.group.getObjectByName('rental-boats');
    if (water?.children[0])
        spots.push(createLakeTour(water.children[0], lake));
    spots.push({ kind: 'control', x: -40, z: 88.5, dx: 0, dz: 1, length: 0, radius: 2.5, label: '切换喷泉开关', start: () => { zones.actions.toggleFountain(); } });
    spots.push(createRallyActivity(zones.group, 'tennis', 148, 83, .13));
    return spots;
}
