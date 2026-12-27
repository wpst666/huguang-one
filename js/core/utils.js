/** 通用数学 / 缓动 / 随机 / 几何小工具（不依赖 three，方便单测） */
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inverseLerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));
export function smoothstep(edge0, edge1, x) {
    const t = clamp(inverseLerp(edge0, edge1, x), 0, 1);
    return t * t * (3 - 2 * t);
}
export const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutQuint = (t) => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
/** 帧率无关的指数阻尼 */
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
/** 确定性随机，保证每次刷新布局一致（答辩现场可复现） */
export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
export const rngRange = (rng, min, max) => min + (max - min) * rng();
export function rngPick(rng, items) {
    return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}
export function distToSegment(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const len2 = vx * vx + vz * vz;
    const t = len2 === 0 ? 0 : clamp((wx * vx + wz * vz) / len2, 0, 1);
    const dx = px - (ax + vx * t);
    const dz = pz - (az + vz * t);
    return Math.hypot(dx, dz);
}
/** 射线法：点是否在多边形内（XZ 平面） */
export function pointInPolygon(px, pz, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0];
        const zi = poly[i][1];
        const xj = poly[j][0];
        const zj = poly[j][1];
        const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi;
        if (intersect)
            inside = !inside;
    }
    return inside;
}
export function formatInt(n) {
    return n.toLocaleString('zh-CN');
}
/** 从数组里随机取 count 个不重复元素 */
export function sample(items, count, rng) {
    const pool = items.slice();
    const out = [];
    while (pool.length > 0 && out.length < count) {
        out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    return out;
}
