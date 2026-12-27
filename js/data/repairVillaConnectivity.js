import { LocalNavigation } from '../people/localNavigation.js';
import { canStand } from '../interaction/interiorCollision.js';
export function repairVillaConnectivity(s) {
    const core = s.stair, blockers = s.furniture.filter(f => f.category === 'furniture').map(f => ({ x: f.x, z: f.z, hw: f.hw, hd: f.hd }));
    blockers.push({ x: core.x, z: core.z - .325, hw: core.w / 2 - .1, hd: (core.d - .65) / 2 - .05 });
    const build = { walkRects: s.walk, solidWalls: s.walls, blockers, doors: [] };
    const nav = new LocalNavigation((x, z) => canStand(build, x, z, .30), s.walk, .10);
    const reach = () => {
        const points = [...nav.cells.values()], key = (p) => Math.round(p.x / nav.step) + ',' + Math.round(p.z / nav.step), seed = nav.nearest(core.x, core.z + core.d / 2 - .2) ?? points[0], seen = new Set(), queue = seed ? [key(seed)] : [];
        for (let i = 0; i < queue.length; i++) {
            const k = queue[i];
            if (seen.has(k))
                continue;
            seen.add(k);
            const [x, z] = k.split(',').map(Number);
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const n = (x + dx) + ',' + (z + dz);
                if (nav.cells.has(n) && !seen.has(n) && nav.clear(nav.cells.get(k), nav.cells.get(n)))
                    queue.push(n);
            }
        }
        return s.rooms.filter(r => points.some(p => seen.has(key(p)) && Math.abs(p.x - r.x) < r.w / 2 - .1 && Math.abs(p.z - r.z) < r.d / 2 - .1));
    };
    let reached = reach();
    let budget = 90;
    while (reached.filter(r => r.kind !== 'stair').length < s.rooms.filter(r => r.kind !== 'stair').length && budget > 0) {
        let improved = false;
        for (const a of s.rooms.filter(r => r.kind !== 'stair' && !reached.includes(r))) {
            for (const b of reached.slice().sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))) {
                const vertical = Math.abs(a.x - b.x) > (Math.abs(a.z - b.z));
                const lo = vertical ? Math.max(a.z - a.d / 2, b.z - b.d / 2) : Math.max(a.x - a.w / 2, b.x - b.w / 2), hi = vertical ? Math.min(a.z + a.d / 2, b.z + b.d / 2) : Math.min(a.x + a.w / 2, b.x + b.w / 2);
                if (hi - lo < 1.02)
                    continue;
                const from = vertical ? (a.x < b.x ? a.x + a.w / 2 : a.x - a.w / 2) : (a.z < b.z ? a.z + a.d / 2 : a.z - a.d / 2), to = vertical ? (a.x < b.x ? b.x - b.w / 2 : b.x + b.w / 2) : (a.z < b.z ? b.z - b.d / 2 : b.z + b.d / 2);
                if (Math.abs(to - from) > 3)
                    continue;
                for (let center = lo + .51; center <= hi - .51 && budget > 0; center += .22) {
                    budget--;
                    const passage = vertical ? { x: (from + to) / 2, z: center, hw: Math.abs(to - from) / 2 + .43, hd: .48 } : { x: center, z: (from + to) / 2, hw: .48, hd: Math.abs(to - from) / 2 + .43 };
                    if (blockers.some(f => Math.abs(f.x - passage.x) < f.hw + passage.hw + .01 && Math.abs(f.z - passage.z) < f.hd + passage.hd + .01))
                        continue;
                    const oldWalls = s.walls.slice(), oldOpen = s.openings.length, oldWalk = s.walk.length;
                    const next = [];
                    for (const wall of s.walls) {
                        const perpendicular = vertical ? wall.hw < .1 : wall.hd < .1;
                        const at = vertical ? wall.x : wall.z, mid = vertical ? wall.z : wall.x, half = vertical ? wall.hd : wall.hw;
                        if (!perpendicular || at < Math.min(from, to) - .12 || at > Math.max(from, to) + .12 || center + .49 < mid - half || center - .49 > mid + half) {
                            next.push(wall);
                            continue;
                        }
                        const axis = vertical ? 'v' : 'h';
                        s.openings.push({ axis, at, center, width: .98, height: 2.15, rooms: [a.name, b.name] });
                        for (const [l, r] of [[mid - half, Math.min(mid + half, center - .49)], [Math.max(mid - half, center + .49), mid + half]])
                            if (r - l > .02)
                                next.push(vertical ? { x: at, z: (l + r) / 2, hw: wall.hw, hd: (r - l) / 2 } : { x: (l + r) / 2, z: at, hw: (r - l) / 2, hd: wall.hd });
                    }
                    s.walls.splice(0, s.walls.length, ...next);
                    s.walk.push(passage);
                    nav.rebuild();
                    const after = reach();
                    if (after.length > reached.length) {
                        reached = after;
                        improved = true;
                        break;
                    }
                    s.walls.splice(0, s.walls.length, ...oldWalls);
                    s.openings.splice(oldOpen);
                    s.walk.splice(oldWalk);
                    nav.rebuild();
                }
                if (improved)
                    break;
            }
            if (improved)
                break;
        }
        if (!improved)
            break;
    }
    return s.rooms.filter(r => r.kind !== 'stair' && !reached.includes(r)).map(r => r.name);
}
