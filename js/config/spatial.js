export const SPATIAL = new Map();
const boundsCache = new WeakMap();
export function polygonBounds(p) { let b = boundsCache.get(p); if (!b) {
    b = p.reduce((v, p) => [Math.min(v[0], p[0]), Math.max(v[1], p[0]), Math.min(v[2], p[1]), Math.max(v[3], p[1])], [Infinity, -Infinity, Infinity, -Infinity]);
    boundsCache.set(p, b);
} return b; }
function boundsMeet(a, b, epsilon = 0) { const x = polygonBounds(a), y = polygonBounds(b); return x[1] > y[0] + epsilon && y[1] > x[0] + epsilon && x[3] > y[2] + epsilon && y[3] > x[2] + epsilon; }
export function rectangle(x, z, w, d, rotation = 0) {
    const c = Math.cos(rotation), s = Math.sin(rotation);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
}
export function inside(p, poly) {
    let result = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        const dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz;
        if (len2 > 1e-12) {
            const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2));
            if (Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz) < .00001)
                return true;
        }
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])
            result = !result;
    }
    return result;
}
/** Separating axis theorem, for convex polygons including arbitrary rotated boxes. */
export function intersects(a, b, epsilon = .025) {
    if (!boundsMeet(a, b, epsilon))
        return false;
    for (const poly of [a, b])
        for (let i = 0; i < poly.length; i++) {
            const p = poly[i], q = poly[(i + 1) % poly.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
            const nx = -(q[1] - p[1]) / length, nz = (q[0] - p[0]) / length;
            const aa = a.map(v => v[0] * nx + v[1] * nz), bb = b.map(v => v[0] * nx + v[1] * nz);
            if (Math.max(...aa) <= Math.min(...bb) + epsilon || Math.max(...bb) <= Math.min(...aa) + epsilon)
                return false;
        }
    return true;
}
export function polygonsMeet(a, b) {
    if (a.some(p => inside(p, b)) || b.some(p => inside(p, a)))
        return true;
    const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (let i = 0; i < a.length; i++)
        for (let j = 0; j < b.length; j++) {
            const p = a[i], q = a[(i + 1) % a.length], r = b[j], s = b[(j + 1) % b.length];
            if (cross(p, q, r) * cross(p, q, s) < 0 && cross(r, s, p) * cross(r, s, q) < 0)
                return true;
        }
    return false;
}
export function registerSpatial(record) {
    if (SPATIAL.has(record.id))
        throw new Error('Duplicate spatial owner: ' + record.id);
    SPATIAL.set(record.id, record);
}
export function boxRecord(id, owner, kind, x, z, w, d, rotation = 0, parent) {
    return { id, owner, kind, polygon: rectangle(x, z, w, d, rotation), parent };
}
function descendant(a, b) {
    let parent = a.parent;
    const visited = new Set();
    while (parent && !visited.has(parent)) {
        if (parent === b.id)
            return true;
        visited.add(parent);
        parent = SPATIAL.get(parent)?.parent;
    }
    return false;
}
export function conflicts(a, b) {
    if (a.reservedForExisting && b.owner.startsWith('land-') || b.reservedForExisting && a.owner.startsWith('land-'))
        return intersects(a.polygon, b.polygon);
    if (a.kind === 'zone' || b.kind === 'zone')
        return false;
    if (!boundsMeet(a.polygon, b.polygon, .025))
        return false;
    if (a.id === b.id || descendant(a, b) || descendant(b, a))
        return false;
    if (a.owner === b.owner)
        return false; // A single assembled model owns its wall/roof/door components.
    // Layered horticulture: a planted understorey may share a tree's canopy envelope.
    if (a.kind === 'planting' && b.kind === 'tree' || b.kind === 'planting' && a.kind === 'tree')
        return false;
    if ((a.maxY ?? 12) <= (b.minY ?? 0) + .02 || (b.maxY ?? 12) <= (a.minY ?? 0) + .02)
        return false;
    const surfaces = new Set(['road', 'path']);
    if (surfaces.has(a.kind) && surfaces.has(b.kind))
        return false;
    if (a.kind === 'canopy' && surfaces.has(b.kind) || b.kind === 'canopy' && surfaces.has(a.kind))
        return false;
    if (a.shared || b.shared)
        return false;
    return intersects(a.polygon, b.polygon);
}
/** Evaluate before creating a mesh. Failed candidates are relocated, never hidden after construction. */
export function canPlace(record) {
    const parent = record.parent ? SPATIAL.get(record.parent) : null;
    if (parent?.kind === 'zone' && record.polygon.some(p => !inside(p, parent.polygon)))
        return false;
    return ![...SPATIAL.values()].some(other => conflicts(record, other));
}
export function spatialAudit(boundary, lake) {
    const issues = [], records = [...SPATIAL.values()];
    for (let i = 0; i < records.length; i++) {
        const a = records[i];
        if (a.kind !== 'road' && a.polygon.some(p => !inside(p, boundary)))
            issues.push({ a: a.id, b: 'site-boundary', reason: 'outside' });
        if (a.kind !== 'zone' && !a.allowLake && a.kind !== 'road' && polygonsMeet(a.polygon, lake))
            issues.push({ a: a.id, b: 'lake', reason: 'shoreline' });
        const parent = a.parent ? SPATIAL.get(a.parent) : null;
        if (parent?.kind === 'zone' && a.polygon.some(p => !inside(p, parent.polygon)))
            issues.push({ a: a.id, b: parent.id, reason: 'outside-parent' });
        for (const b of records.slice(i + 1))
            if (conflicts(a, b))
                issues.push({ a: a.id, b: b.id, reason: 'overlap' });
    }
    return issues;
}
