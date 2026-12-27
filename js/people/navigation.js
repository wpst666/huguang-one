import { SPATIAL, inside, polygonBounds, rectangle } from '../config/spatial.js';
import { WALK_PATHS } from '../config/pedestrian.js';
import { SITE_FACILITIES, SITE_ZONES, forecourt } from '../config/siteLayout.js';
import { WORLD, ROADS, EXTERNAL_ROADS } from '../data/community.js';
const STEP = .8, RADIUS = .34;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Built once after the existing scene has registered its real footprints. */
export class PeopleNavigation {
    width = Math.ceil((WORLD.maxX - WORLD.minX) / STEP) + 1;
    height = Math.ceil((WORLD.maxZ - WORLD.minZ) / STEP) + 1;
    costs = new Float32Array(this.width * this.height);
    levels = new Float32Array(this.costs.length);
    components = new Int32Array(this.costs.length);
    nodes = [];
    seats = [];
    searches = 0;
    failures = 0;
    buildMs = 0;
    g = new Float32Array(this.costs.length);
    parents = new Int32Array(this.costs.length);
    stamps = new Int32Array(this.costs.length);
    searchId = 0;
    hard = new Map();
    constructor(lake, colliders, extra, surfaces = []) {
        const start = performance.now();
        const paint = (poly, cost, y = .10) => this.raster(poly, (id, x, z) => { if (inside([x, z], poly)) {
            this.costs[id] = cost;
            this.levels[id] = Math.max(this.levels[id], y);
        } });
        // Roads are a fallback only; pedestrian paving wins the lower A* cost.
        for (const r of [...ROADS, ...EXTERNAL_ROADS])
            if (r.id !== 'garage-ramp') {
                const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1];
                paint(rectangle((r.from[0] + r.to[0]) / 2, (r.from[1] + r.to[1]) / 2, r.width - .9, Math.hypot(dx, dz), Math.atan2(dx, dz)), 4.5, .13);
            }
        for (const r of SPATIAL.values())
            if (r.kind === 'path')
                paint(r.polygon, 1, Math.max(.075, Math.min(.15, r.maxY ?? .10)));
        for (const s of surfaces)
            paint(s.polygon, 1, s.y);
        // Retained lake park ribbons predate the registry. Add their actual existing paths separately.
        for (const p of WALK_PATHS)
            for (let i = 1; i < p.points.length; i++) {
                const a = p.points[i - 1], b = p.points[i], dx = b[0] - a[0], dz = b[1] - a[1];
                paint(rectangle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p.width - .3, Math.hypot(dx, dz) + .8, Math.atan2(dx, dz)), 1, .11);
            }
        for (const f of SITE_FACILITIES) {
            const c = forecourt(f);
            paint(rectangle(c.x, c.z, c.w - .6, c.d - .6), 1.2, .12);
        }
        for (const k of ['children', 'senior', 'pets']) {
            const z = SITE_ZONES[k];
            paint(rectangle(z.x, z.z, z.w - 1, z.d - 1), 1.4, .12);
        }
        // Inflate true obstacles by the body radius. Canopies do not obstruct walking beneath them.
        const block = (poly) => {
            const bounds = polygonBounds(poly), record = { polygon: poly, bounds };
            for (let z = Math.floor((bounds[2] - RADIUS) / 8); z <= Math.floor((bounds[3] + RADIUS) / 8); z++)
                for (let x = Math.floor((bounds[0] - RADIUS) / 8); x <= Math.floor((bounds[1] + RADIUS) / 8); x++) {
                    const key = x + ',' + z, list = this.hard.get(key) ?? [];
                    list.push(record);
                    this.hard.set(key, list);
                }
            this.raster(poly, (id, x, z) => { if (this.nearPolygon(x, z, poly, RADIUS))
                this.costs[id] = 0; }, RADIUS);
        };
        for (const c of colliders)
            block(rectangle(c.x, c.z, c.hw * 2, c.hd * 2, c.rot));
        for (const c of extra)
            block(rectangle(c.x, c.z, c.hw * 2, c.hd * 2));
        for (const r of SPATIAL.values()) {
            if (r.kind === 'building' || r.kind === 'pool' || r.kind === 'furniture' || r.kind === 'parking')
                block(r.polygon);
            if (r.kind === 'tree') {
                const b = polygonBounds(r.polygon), x = (b[0] + b[1]) / 2, z = (b[2] + b[3]) / 2;
                block(rectangle(x, z, .75, .75));
            }
        }
        block(lake);
        this.labelComponents();
        this.buildMs = performance.now() - start;
    }
    /** Used only by the constructor, before path generation, for retained park ribbons. */
    raster(poly, f, pad = 0) {
        const b = polygonBounds(poly), i0 = Math.max(0, Math.floor((b[0] - pad - WORLD.minX) / STEP)), i1 = Math.min(this.width - 1, Math.ceil((b[1] + pad - WORLD.minX) / STEP));
        const j0 = Math.max(0, Math.floor((b[2] - pad - WORLD.minZ) / STEP)), j1 = Math.min(this.height - 1, Math.ceil((b[3] + pad - WORLD.minZ) / STEP));
        for (let j = j0; j <= j1; j++)
            for (let i = i0; i <= i1; i++)
                f(j * this.width + i, WORLD.minX + i * STEP, WORLD.minZ + j * STEP);
    }
    nearPolygon(x, z, poly, pad) {
        if (inside([x, z], poly))
            return true;
        for (let i = 0; i < poly.length; i++) {
            const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < pad)
                return true;
        }
        return false;
    }
    cell(x, z) { const i = Math.round((x - WORLD.minX) / STEP), j = Math.round((z - WORLD.minZ) / STEP); return i < 0 || j < 0 || i >= this.width || j >= this.height ? -1 : j * this.width + i; }
    point(id) { return { x: WORLD.minX + (id % this.width) * STEP, z: WORLD.minZ + Math.floor(id / this.width) * STEP, y: this.levels[id], cell: id, component: this.components[id] }; }
    neighbours(id, visit) {
        const x = id % this.width, y = Math.floor(id / this.width);
        for (const [dx, dz] of DIRS) {
            const nx = x + dx, nz = y + dz;
            if (nx < 0 || nz < 0 || nx >= this.width || nz >= this.height)
                continue;
            const n = nz * this.width + nx;
            if (!this.costs[n])
                continue;
            if (dx && dz && (!this.costs[y * this.width + nx] || !this.costs[nz * this.width + x]))
                continue;
            visit(n, !!(dx && dz));
        }
    }
    labelComponents() {
        let label = 0;
        const queue = new Int32Array(this.costs.length);
        for (let i = 0; i < this.costs.length; i++)
            if (this.costs[i] && !this.components[i]) {
                let read = 0, write = 0;
                label++;
                queue[write++] = i;
                this.components[i] = label;
                while (read < write) {
                    const n = queue[read++];
                    this.neighbours(n, k => { if (!this.components[k]) {
                        this.components[k] = label;
                        queue[write++] = k;
                    } });
                }
            }
        for (let i = 0; i < this.costs.length; i++)
            if (this.costs[i])
                this.nodes.push(this.point(i));
    }
    nearest(x, z, component = 0, maxDistance = Infinity) {
        let best = null, d = maxDistance * maxDistance;
        for (const n of this.nodes) {
            if (component && n.component !== component)
                continue;
            const dd = (n.x - x) ** 2 + (n.z - z) ** 2;
            if (dd < d) {
                d = dd;
                best = n;
            }
        }
        return best;
    }
    walkable(x, z) {
        const id = this.cell(x, z);
        if (id < 0 || !this.costs[id])
            return false;
        for (const r of this.hard.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) ?? []) {
            const b = r.bounds;
            if (x < b[0] - RADIUS || x > b[1] + RADIUS || z < b[2] - RADIUS || z > b[3] + RADIUS)
                continue;
            if (this.nearPolygon(x, z, r.polygon, RADIUS))
                return false;
        }
        return true;
    }
    heightAt(x, z) { const id = this.cell(x, z); return id >= 0 ? this.levels[id] : .1; }
    clear(a, b) {
        const n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / (.25)));
        for (let i = 0; i <= n; i++)
            if (!this.walkable(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n))
                return false;
        return true;
    }
    route(a, b) {
        this.searches++;
        if (a.component !== b.component) {
            this.failures++;
            return [];
        }
        const stamp = ++this.searchId, heap = [];
        const heuristic = (id) => { const p = this.point(id); return Math.hypot(p.x - b.x, p.z - b.z); };
        const push = (id, f) => { let i = heap.length; heap.push({ id, f }); while (i) {
            const p = (i - 1) >> 1;
            if (heap[p].f <= f)
                break;
            heap[i] = heap[p];
            i = p;
        } heap[i] = { id, f }; };
        const pop = () => { const first = heap[0], last = heap.pop(); if (heap.length) {
            let i = 0;
            while (i * 2 + 1 < heap.length) {
                let child = i * 2 + 1;
                if (child + 1 < heap.length && heap[child + 1].f < heap[child].f)
                    child++;
                if (heap[child].f >= last.f)
                    break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
        } return first.id; };
        this.g[a.cell] = 0;
        this.stamps[a.cell] = stamp;
        this.parents[a.cell] = -1;
        push(a.cell, heuristic(a.cell));
        let found = false, visits = 0;
        while (heap.length && visits++ < 45000) {
            const id = pop();
            if (this.stamps[id] === -stamp)
                continue;
            if (id === b.cell) {
                found = true;
                break;
            }
            this.stamps[id] = -stamp;
            this.neighbours(id, (n, diagonal) => { if (this.stamps[n] === -stamp)
                return; const g = this.g[id] + STEP * (diagonal ? Math.SQRT2 : 1) * this.costs[n]; if (this.stamps[n] !== stamp || g < this.g[n]) {
                this.g[n] = g;
                this.stamps[n] = stamp;
                this.parents[n] = id;
                push(n, g + heuristic(n));
            } });
        }
        if (!found) {
            this.failures++;
            return [];
        }
        const raw = [];
        for (let i = b.cell; i >= 0; i = this.parents[i])
            raw.push(this.point(i));
        raw.reverse();
        // Keep short local corners. Every smoothed segment is sampled against the same blocked grid.
        const result = [raw[0]];
        let i = 0;
        while (i < raw.length - 1) {
            let j = Math.min(raw.length - 1, i + 18);
            while (j > i + 1 && !this.clear(raw[i], raw[j]))
                j--;
            if (!this.clear(raw[i], raw[j])) {
                this.failures++;
                return [];
            }
            result.push(raw[j]);
            i = j;
        }
        return result;
    }
    stats() { return { nodes: this.nodes.length, components: new Set(this.nodes.map(n => n.component)).size, searches: this.searches, failures: this.failures, buildMs: Math.round(this.buildMs), cellSize: STEP }; }
}
