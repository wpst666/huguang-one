import { ROADS, EXTERNAL_ROADS } from '../data/community.js';
import { SITE_FACILITIES, forecourt, FIXED_FOOTPRINTS, overlaps } from './siteLayout.js';
export const WALK_PATHS = [];
const allRoads = [...ROADS, ...EXTERNAL_ROADS];
// Continuous sidewalks follow the preserved road network. Junctions form shared crossings.
for (const r of allRoads)
    for (const side of [-1, 1]) {
        if (r.id === 'garage-ramp')
            continue; // Vehicle ramp has retaining walls, no through sidewalk.
        const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1], len = Math.hypot(dx, dz);
        const nx = -dz / len, nz = dx / len;
        const off = r.width / 2 + 1.5;
        WALK_PATHS.push({ id: r.id + '-walk-' + side, width: 2.4, points: [[r.from[0] + side * nx * off, r.from[1] + side * nz * off], [r.to[0] + side * nx * off, r.to[1] + side * nz * off]] });
    }
function connect(id, x, z) {
    const r = allRoads.map(r => { const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1]; const t = Math.max(0, Math.min(1, ((x - r.from[0]) * dx + (z - r.from[1]) * dz) / (dx * dx + dz * dz))); const qx = r.from[0] + dx * t, qz = r.from[1] + dz * t; return { qx, qz, dist: Math.hypot(qx - x, qz - z) }; }).sort((a, b) => a.dist - b.dist)[0];
    // Connection reaches the centreline at a marked pedestrian crossing, so both sidewalks connect.
    WALK_PATHS.push({ id, width: 2.4, crossing: true, points: [[x, z], [r.qx, r.qz]] });
}
for (const f of SITE_FACILITIES) {
    const c = forecourt(f);
    connect(f.id + '-entry', c.x, c.z);
}
connect('tennis-entry', 139, 94);
connect('clubhouse-entry', 68, 124);
// Villa doors retain their original plot paths; do not generate offset stubs into lawns.
const obstacles = [...SITE_FACILITIES.map(f => ({ ...f, kind: 'building' })), ...FIXED_FOOTPRINTS.filter(f => f.kind === 'building' || f.kind === 'pool')];
export function walkAudit() { const issues = []; for (const path of WALK_PATHS) {
    for (let i = 1; i < path.points.length; i++) {
        const a = path.points[i - 1], b = path.points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
        for (let j = 0; j <= n; j++) {
            const p = { id: path.id, x: a[0] + (b[0] - a[0]) * j / n, z: a[1] + (b[1] - a[1]) * j / n, w: path.width, d: path.width, kind: 'path' };
            for (const o of obstacles)
                if (overlaps(p, o, .2))
                    issues.push(path.id + '/' + o.id);
        }
    }
} return [...new Set(issues)]; }
WALK_PATHS.push({ id: 'clubhouse-forecourt', width: 2.4, points: [[68, 124], [68, 137], [85, 137], [85, 135]] });
