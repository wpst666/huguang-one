import * as THREE from 'three';
import { inside } from '../config/spatial.js';
/** Exact polygon subtraction for ground surfaces. No sampled/hidden patches across roads. */
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const signed = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0);
function half(poly, a, b, keep) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], cp = cross(a, b, p) * keep, cq = cross(a, b, q) * keep;
        if (cp >= -.00001)
            out.push(p);
        if ((cp > 0 && cq < 0) || (cp < 0 && cq > 0)) {
            const t = cp / (cp - cq);
            out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
    }
    return out;
}
function subtract(poly, obstacle) {
    let remainder = poly;
    const out = [], sign = signed(obstacle) > 0 ? 1 : -1;
    for (let i = 0; i < obstacle.length && remainder.length >= 3; i++) {
        const a = obstacle[i], b = obstacle[(i + 1) % obstacle.length];
        const outside = half(remainder, a, b, -sign);
        if (outside.length >= 3)
            out.push(outside);
        remainder = half(remainder, a, b, sign);
    }
    return out;
}
export function triangulate(p) { const v = p.map(([x, z]) => new THREE.Vector2(x, z)); return THREE.ShapeUtils.triangulateShape(v, []).map(t => t.map(i => p[i])); }
const bound = (p) => [Math.min(...p.map(v => v[0])), Math.max(...p.map(v => v[0])), Math.min(...p.map(v => v[1])), Math.max(...p.map(v => v[1]))];
export function clipSurface(polygon, obstacles) {
    const sign = signed(polygon) > 0 ? 1 : -1;
    const convex = polygon.every((p, i) => cross(p, polygon[(i + 1) % polygon.length], polygon[(i + 2) % polygon.length]) * sign >= -.0001);
    let parts = convex ? [polygon] : triangulate(polygon);
    const b = bound(polygon);
    for (const o of obstacles) {
        const a = bound(o);
        if (a[0] >= b[1] || a[1] <= b[0] || a[2] >= b[3] || a[3] <= b[2])
            continue;
        parts = parts.flatMap(p => subtract(p, o));
    }
    return parts;
}
export function clipInside(parts, boundary) {
    const triangles = triangulate(boundary), result = [];
    for (const part of parts) {
        if (part.every((p, i) => inside(p, boundary) && inside([(p[0] + part[(i + 1) % part.length][0]) / 2, (p[1] + part[(i + 1) % part.length][1]) / 2], boundary))) {
            result.push(part);
            continue;
        }
        for (const t of triangles) {
            let p = part;
            const sign = signed(t) > 0 ? 1 : -1;
            for (let i = 0; i < 3 && p.length >= 3; i++)
                p = half(p, t[i], t[(i + 1) % 3], sign);
            if (p.length >= 3)
                result.push(p);
        }
    }
    return result;
}
export function surfaceGeometry(parts, y = .035) {
    const positions = [], uv = [];
    for (const p of parts)
        for (let i = 1; i < p.length - 1; i++) {
            const tri = [p[0], p[i], p[i + 1]];
            if (signed(tri) > 0)
                tri.reverse();
            for (const [x, z] of tri) {
                positions.push(x, y, z);
                uv.push(x * .16, z * .16);
            }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    g.userData.walkable = true;
    return g;
}
export function ellipse(x, z, rx, rz, rotation = 0, n = 28) { return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * rz; return [x + u * Math.cos(rotation) + v * Math.sin(rotation), z - u * Math.sin(rotation) + v * Math.cos(rotation)]; }); }
export function smooth(points, closed = false, steps = 4) { const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal'); return curve.getPoints(points.length * steps).map(v => [v.x, v.z]); }
export function hull(points) { const ps = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), lower = [], upper = []; for (const p of ps) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
        lower.pop();
    lower.push(p);
} for (const p of ps.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
        upper.pop();
    upper.push(p);
} return [...lower.slice(0, -1), ...upper.slice(0, -1)]; }
