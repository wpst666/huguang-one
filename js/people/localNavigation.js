/** Small, region-local A*: generated only when an interior is loaded. */
export class LocalNavigation {
    valid;
    rects;
    step;
    cells = new Map();
    searches = 0;
    constructor(valid, rects, step = .38) {
        this.valid = valid;
        this.rects = rects;
        this.step = step;
        this.rebuild();
    }
    rebuild() {
        this.cells.clear();
        const step = this.step;
        for (const r of this.rects)
            for (let ix = Math.ceil((r.x - r.hw) / step); ix <= Math.floor((r.x + r.hw) / step); ix++)
                for (let iz = Math.ceil((r.z - r.hd) / step); iz <= Math.floor((r.z + r.hd) / step); iz++)
                    if (this.valid(ix * step, iz * step))
                        this.cells.set(ix + ',' + iz, { x: ix * step, z: iz * step });
    }
    nearest(x, z, exclude = [], radius = .75) { let best, score = Infinity; for (const n of this.cells.values()) {
        if (exclude.some(p => Math.hypot(p.x - n.x, p.z - n.z) < radius))
            continue;
        const d = (x - n.x) ** 2 + (z - n.z) ** 2;
        if (d < score) {
            score = d;
            best = n;
        }
    } return best; }
    clear(a, b) { const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .10); for (let i = 0; i <= n; i++)
        if (!this.valid(a.x + (b.x - a.x) * i / (n || 1), a.z + (b.z - a.z) * i / (n || 1)))
            return false; return true; }
    route(a, b) {
        this.searches++;
        const start = this.nearest(a.x, a.z), end = this.nearest(b.x, b.z);
        if (!start || !end)
            return [];
        const key = (p) => Math.round(p.x / this.step) + ',' + Math.round(p.z / this.step), s = key(start), e = key(end), queue = [s], seen = new Set([s]), parent = new Map();
        let found = s === e;
        for (let i = 0; i < queue.length && !found; i++) {
            const k = queue[i], [x, z] = k.split(',').map(Number);
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const n = (x + dx) + ',' + (z + dz);
                if (!this.cells.has(n) || seen.has(n) || !this.clear(this.cells.get(k), this.cells.get(n)))
                    continue;
                seen.add(n);
                parent.set(n, k);
                queue.push(n);
                if (n === e) {
                    found = true;
                    break;
                }
            }
        }
        if (!found)
            return [];
        const path = [];
        for (let k = e; k; k = parent.get(k) ?? '')
            path.push(this.cells.get(k));
        path.reverse();
        return path;
    }
}
