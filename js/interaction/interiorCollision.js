export const BODY_RADIUS = .30;
const samples = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
/** Erode the union of floor surfaces, never each room separately at a doorway. */
export function canStand(build, x, z, radius = BODY_RADIUS) {
    const inside = (x, z) => build.walkRects.some(r => Math.abs(x - r.x) <= r.hw + .0001 && Math.abs(z - r.z) <= r.hd + .0001);
    if (!Number.isFinite(x) || !Number.isFinite(z) || !inside(x, z))
        return false;
    for (const [a, b] of samples)
        if (!inside(x + a * radius, z + b * radius))
            return false;
    for (const list of [build.solidWalls, build.blockers])
        for (const b of list) {
            const dx = Math.max(0, Math.abs(x - b.x) - b.hw), dz = Math.max(0, Math.abs(z - b.z) - b.hd);
            if (dx * dx + dz * dz < radius * radius - 1e-8)
                return false;
        }
    for (const b of build.doors) {
        if (Math.abs(b.angle) > .55)
            continue;
        const dx = Math.max(0, Math.abs(x - b.x) - b.hw), dz = Math.max(0, Math.abs(z - b.z) - b.hd);
        if (dx * dx + dz * dz < radius * radius)
            return false;
    }
    return true;
}
export function safeSpawn(build, x, z) {
    if (canStand(build, x, z))
        return { x, z };
    let best, distance = Infinity;
    for (const r of build.rooms)
        for (let a = r.x - r.hw + BODY_RADIUS + .02; a <= r.x + r.hw - BODY_RADIUS; a += .20)
            for (let b = r.z - r.hd + BODY_RADIUS + .02; b <= r.z + r.hd - BODY_RADIUS; b += .20) {
                const d = (a - x) ** 2 + (b - z) ** 2;
                if (d < distance && canStand(build, a, b)) {
                    best = { x: a, z: b };
                    distance = d;
                }
            }
    if (!best)
        throw new Error('该楼层没有安全出生点');
    return best;
}
