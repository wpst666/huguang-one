function overlapSpan(a0, a1, b0, b1) {
    const lo = Math.max(a0, b0);
    const hi = Math.min(a1, b1);
    return hi - lo > 0.1 ? [lo, hi] : null;
}
function makeBridge(a, b, blockers = []) {
    const ax0 = a.x - a.w / 2;
    const ax1 = a.x + a.w / 2;
    const az0 = a.z - a.d / 2;
    const az1 = a.z + a.d / 2;
    const bx0 = b.x - b.w / 2;
    const bx1 = b.x + b.w / 2;
    const bz0 = b.z - b.d / 2;
    const bz1 = b.z + b.d / 2;
    const xGap = Math.max(bx0 - ax1, ax0 - bx1);
    const zGap = Math.max(bz0 - az1, az0 - bz1);
    let clearanceCost = 0;
    const choose = (lo, hi, axis, edgeA, edgeB, half) => {
        let best = (lo + hi) / 2, score = Infinity;
        for (let t = lo + half + .05; t <= hi - half - .05 + .001; t += .10) {
            let cost = Math.abs(t - (lo + hi) / 2) * .001;
            for (let j = 0; j <= 8; j++) {
                const c = Math.min(edgeA, edgeB) - .42 + (Math.abs(edgeA - edgeB) + .84) * j / 8, x = axis === 'v' ? c : t, z = axis === 'v' ? t : c;
                for (const b of blockers) {
                    const dx = Math.max(0, Math.abs(x - b.x) - b.hw), dz = Math.max(0, Math.abs(z - b.z) - b.hd);
                    if (dx * dx + dz * dz < .28 * .28)
                        cost += 1;
                }
            }
            if (cost < score) {
                score = cost;
                best = t;
            }
        }
        clearanceCost = Math.floor(score);
        return best;
    };
    if (xGap > zGap) {
        const forward = b.x >= a.x ? 1 : -1;
        const aEdge = a.x + forward * (a.w / 2);
        const bEdge = b.x - forward * (b.w / 2);
        const zs = overlapSpan(az0, az1, bz0, bz1);
        let center = zs ? (zs[0] + zs[1]) / 2 : (a.z + b.z) / 2;
        const half = zs ? Math.min(.58, (zs[1] - zs[0] - .20) / 2) : 0.8;
        if (zs)
            center = choose(zs[0], zs[1], 'v', aEdge, bEdge, half);
        const x0 = Math.min(aEdge, bEdge);
        const x1 = Math.max(aEdge, bEdge);
        return {
            clearanceCost,
            cuts: [
                { axis: 'v', at: aEdge, center, half },
                { axis: 'v', at: bEdge, center, half },
            ],
            rect: { x: (x0 + x1) / 2, z: center, hw: Math.max(0.3, (x1 - x0) / 2 + 0.2), hd: half },
        };
    }
    const forward = b.z >= a.z ? 1 : -1;
    const aEdge = a.z + forward * (a.d / 2);
    const bEdge = b.z - forward * (b.d / 2);
    const xs = overlapSpan(ax0, ax1, bx0, bx1);
    let center = xs ? (xs[0] + xs[1]) / 2 : (a.x + b.x) / 2;
    const half = xs ? Math.min(.58, (xs[1] - xs[0] - .20) / 2) : 0.8;
    if (xs)
        center = choose(xs[0], xs[1], 'h', aEdge, bEdge, half);
    const z0 = Math.min(aEdge, bEdge);
    const z1 = Math.max(aEdge, bEdge);
    return {
        clearanceCost,
        cuts: [
            { axis: 'h', at: aEdge, center, half },
            { axis: 'h', at: bEdge, center, half },
        ],
        rect: { x: center, z: (z0 + z1) / 2, hw: half, hd: Math.max(0.3, (z1 - z0) / 2 + 0.2) },
    };
}
/** 最小生成树式房间连通：保证每间房都能走到，同时门洞数量最少 */
export function connectRooms(rooms, blockers = []) {
    const n = rooms.length;
    const edges = [];
    for (let i = 0; i < n; i += 1) {
        for (let j = i + 1; j < n; j += 1) {
            const a = rooms[i];
            const b = rooms[j];
            const dx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2);
            const dz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2);
            const xGap = Math.abs(a.x - b.x) - (a.w + b.w) / 2, zGap = Math.abs(a.z - b.z) - (a.d + b.d) / 2;
            const span = xGap > zGap ? Math.min(a.z + a.d / 2, b.z + b.d / 2) - Math.max(a.z - a.d / 2, b.z - b.d / 2) : Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
            if (span < .96)
                continue; // A corner touch cannot accommodate a person's body.
            edges.push({ i, j, gap: Math.hypot(dx, dz) + makeBridge(a, b, blockers).clearanceCost * 100 });
        }
    }
    edges.sort((p, q) => p.gap - q.gap);
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const bridges = [];
    for (const edge of edges) {
        const ri = find(edge.i);
        const rj = find(edge.j);
        if (ri === rj)
            continue;
        parent[ri] = rj;
        bridges.push(makeBridge(rooms[edge.i], rooms[edge.j], blockers));
        if (bridges.length === n - 1)
            break;
    }
    return bridges;
}
export function subtractSpans(from, to, cuts) {
    let spans = [[from, to]];
    for (const [c0, c1] of cuts) {
        const next = [];
        for (const [s0, s1] of spans) {
            if (c1 <= s0 || c0 >= s1) {
                next.push([s0, s1]);
                continue;
            }
            if (c0 > s0)
                next.push([s0, c0]);
            if (c1 < s1)
                next.push([c1, s1]);
        }
        spans = next;
    }
    return spans.filter(([a, b]) => b - a > 0.05);
}
