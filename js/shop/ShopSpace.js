import { rectangle, intersects, inside } from '../config/spatial.js';
export const fixturePolygon = (f) => rectangle(f.x, f.z, f.w, f.d, f.rotation);
export function fixtureIssues(d) {
    const errors = [];
    for (const [i, a] of d.fixtures.entries()) {
        const p = fixturePolygon(a);
        if (p.some(([x, z]) => Math.abs(x) > d.w / 2 - .13 || Math.abs(z) > d.d / 2 - .13))
            errors.push(a.id + ' 穿墙');
        const entry = rectangle(0, d.d / 2 - 1.1, 2.1, 2.0);
        if (intersects(p, entry))
            errors.push(a.id + ' 遮挡入口');
        for (const b of d.fixtures.slice(i + 1))
            if (intersects(p, fixturePolygon(b), .015))
                errors.push(a.id + ' 与 ' + b.id + ' 重叠');
    }
    return errors;
}
export function canWalkPoint(x, z, bounds, colliders, radius = .27) { if (x < bounds.minX + radius || x > bounds.maxX - radius || z < bounds.minZ + radius || z > bounds.maxZ - radius)
    return false; for (const c of colliders) {
    const a = c.rotation ?? 0, u = (x - c.x) * Math.cos(a) - (z - c.z) * Math.sin(a), v = (x - c.x) * Math.sin(a) + (z - c.z) * Math.cos(a);
    if (Math.abs(u) < c.hw + radius && Math.abs(v) < c.hd + radius)
        return false;
} return true; }
export function walkSurvey(d, colliders, spawn) {
    const step = .3, bounds = { minX: -d.w / 2 + .10, maxX: d.w / 2 - .10, minZ: -d.d / 2 + .10, maxZ: d.d / 2 + .65 }, cells = new Map();
    for (let x = bounds.minX; x < bounds.maxX; x += step)
        for (let z = bounds.minZ; z < bounds.maxZ; z += step) {
            if (canWalkPoint(x, z, bounds, colliders))
                cells.set(Math.round((x - bounds.minX) / step) + ',' + Math.round((z - bounds.minZ) / step), [x, z]);
        }
    let nearest = '';
    let dist = Infinity;
    for (const [k, p] of cells) {
        const n = Math.hypot(p[0] - spawn[0], p[1] - spawn[1]);
        if (n < dist) {
            nearest = k;
            dist = n;
        }
    }
    const seen = new Set(), queue = [nearest];
    for (let i = 0; i < queue.length; i++) {
        const k = queue[i];
        if (!k || seen.has(k))
            continue;
        seen.add(k);
        const [x, z] = k.split(',').map(Number);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const n = (x + dx) + ',' + (z + dz);
            if (cells.has(n) && !seen.has(n))
                queue.push(n);
        }
    }
    const blocked = d.fixtures.filter(f => { const p = fixturePolygon(f); return !([...seen].some(k => { const q = cells.get(k); return !inside(q, p) && Math.hypot(q[0] - f.x, q[1] - f.z) < Math.hypot(f.w, f.d) / 2 + 1.2; })); }).map(f => f.id);
    return { freeCells: cells.size, reachableCells: seen.size, reachableRatio: cells.size ? seen.size / cells.size : 0, unreachableFixtures: blocked, spawnClear: canWalkPoint(spawn[0], spawn[1], bounds, colliders) };
}
