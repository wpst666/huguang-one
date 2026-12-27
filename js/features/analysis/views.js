import { BUILDINGS, LAKE_OUTLINE } from '../../data/community.js';
import { segmentHitsBox } from './solar.js';
const FOOTPRINTS = {
    A: [18, 14],
    B: [15, 12],
    C: [13, 11],
};
function boxOf(building) {
    const [w, d] = FOOTPRINTS[building.type];
    return { x: building.x, z: building.z, hw: w / 2, hd: d / 2, rot: building.rotation };
}
function lakeTargets() {
    const points = [];
    for (let i = 0; i < LAKE_OUTLINE.length; i += 1) {
        const [x1, z1] = LAKE_OUTLINE[i];
        const [x2, z2] = LAKE_OUTLINE[(i + 1) % LAKE_OUTLINE.length];
        points.push([x1, z1], [(x1 + x2) / 2, (z1 + z2) / 2]);
    }
    return points;
}
const TARGETS = lakeTargets();
export function lakeVisibility(building) {
    const blockers = BUILDINGS.filter((item) => item.id !== building.id).map((item) => boxOf(item));
    const blockersWithId = BUILDINGS.filter((item) => item.id !== building.id);
    const counts = new Map();
    let visible = 0;
    let nearest = Infinity;
    let bestTarget = null;
    for (const [tx, tz] of TARGETS) {
        let blocked = false;
        for (let index = 0; index < blockers.length; index += 1) {
            if (segmentHitsBox(building.x, building.z, tx, tz, blockers[index])) {
                blocked = true;
                const id = blockersWithId[index].id;
                counts.set(id, (counts.get(id) ?? 0) + 1);
            }
        }
        if (!blocked) {
            visible += 1;
            const distance = Math.hypot(tx - building.x, tz - building.z);
            if (distance < nearest) {
                nearest = distance;
                bestTarget = [tx, tz];
            }
        }
    }
    return {
        buildingId: building.id,
        ratio: Math.round((visible / TARGETS.length) * 1000) / 1000,
        visible,
        total: TARGETS.length,
        nearestVisible: Number.isFinite(nearest) ? Math.round(nearest) : 0,
        blockers: [...counts.entries()]
            .map(([id, blocked]) => ({ id, blocked }))
            .sort((a, b) => b.blocked - a.blocked),
        bestTarget,
    };
}
