import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { stylePalette } from '../data/styles.js';
import { decoratePremiumSample } from './premiumSampleInterior.js';
import { premiumAssetReady } from './premiumAssets.js';
/** One fixed coordinate source for cutaway, walk geometry and collision. */
export function buildSampleInterior(plan, unit, style = 0, cutaway = false) {
    const f = unit.fixed, b = f.bounds, s = f.stair, p = stylePalette(style), group = new THREE.Group();
    group.name = 'sample-fixed-' + f.buildingId + '-' + plan.floor + '-' + unit.id;
    group.userData.noMerge = true;
    const premiumBuilding = ['A-01', 'B-02', 'C-05'].includes(f.buildingId);
    const usePremium = premiumBuilding && premiumAssetReady();
    const k = new Kit(), walls = [], blockers = [], mats = [];
    const mat = (color) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .76 }); mats.push(m); return m; };
    const wall = mat(p.wall), floor = mat(p.floor), wood = mat(p.wood), stone = mat(0xd2c9b8), metal = mat(0x66695f), fabric = mat(p.fabric);
    const h = Math.min(3.2, (plan.height ?? 3.2) - .16), thick = .14;
    const slab = (kit, x0, x1, z0, z1, y) => { if (x1 > x0 + .01 && z1 > z0 + .01)
        kit.box(x1 - x0, .08, z1 - z0, floor, (x0 + x1) / 2, y, (z0 + z1) / 2); };
    const slabs = (kit, y, hole) => { if (!hole) {
        slab(kit, b.minX, b.maxX, b.minZ, b.maxZ, y);
        return;
    } const x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, z0 = s.back, z1 = s.front; slab(kit, b.minX, x0, b.minZ, b.maxZ, y); slab(kit, x1, b.maxX, b.minZ, b.maxZ, y); slab(kit, x0, x1, b.minZ, z0, y); slab(kit, x0, x1, z1, b.maxZ, y); };
    slabs(k, -.04, s.drop !== null);
    const ceil = new THREE.Group();
    ceil.name = 'sample-ceiling';
    const ck = new Kit();
    slabs(ck, h, s.rise !== null);
    ck.build(ceil, { castShadow: false, receiveShadow: false });
    ceil.visible = !cutaway;
    ceil.userData.keepHiddenForPlan = cutaway;
    group.add(ceil);
    const lines = new Map();
    const line = (axis, at, lo, hi) => { const key = axis + at.toFixed(4), v = lines.get(key) ?? { axis, at, spans: [] }; v.spans.push([lo, hi]); lines.set(key, v); };
    for (const r of unit.rooms) {
        line('v', r.x - r.w / 2, r.z - r.d / 2, r.z + r.d / 2);
        line('v', r.x + r.w / 2, r.z - r.d / 2, r.z + r.d / 2);
        line('h', r.z - r.d / 2, r.x - r.w / 2, r.x + r.w / 2);
        line('h', r.z + r.d / 2, r.x - r.w / 2, r.x + r.w / 2);
    }
    line('v', b.minX, b.minZ, b.maxZ);
    line('v', b.maxX, b.minZ, b.maxZ);
    line('h', b.minZ, b.minX, b.maxX);
    line('h', b.maxZ, b.minX, b.maxX);
    for (const l of lines.values()) {
        const merged = [];
        for (const a of l.spans.sort((a, b) => a[0] - b[0])) {
            const last = merged.at(-1);
            if (last && a[0] <= last[1] + .001)
                last[1] = Math.max(last[1], a[1]);
            else
                merged.push([...a]);
        }
        const doors = f.openings.filter(o => o.axis === l.axis && Math.abs(o.at - l.at) < .001);
        for (const [lo, hi] of merged) {
            let spans = [[lo, hi]];
            for (const d of doors) {
                const a = d.center - d.width / 2, c = d.center + d.width / 2;
                spans = spans.flatMap(([x, y]) => c <= x || a >= y ? [[x, y]] : [[x, Math.min(y, a)], [Math.max(x, c), y]].filter(([x, y]) => y > x + .001));
                if (c > lo && a < hi) {
                    const len = Math.min(hi, c) - Math.max(lo, a), mid = (Math.max(lo, a) + Math.min(hi, c)) / 2;
                    if (h > d.height)
                        k.box(l.axis === 'h' ? len : thick, h - d.height, l.axis === 'v' ? len : thick, wall, l.axis === 'v' ? l.at : mid, (h + d.height) / 2, l.axis === 'h' ? l.at : mid);
                }
            }
            for (const [a, c] of spans) {
                const len = c - a, mid = (a + c) / 2, x = l.axis === 'v' ? l.at : mid, z = l.axis === 'h' ? l.at : mid;
                k.box(l.axis === 'h' ? len : thick, h, l.axis === 'v' ? len : thick, wall, x, h / 2, z);
                walls.push({ x, z, hw: l.axis === 'h' ? len / 2 : thick / 2, hd: l.axis === 'v' ? len / 2 : thick / 2 });
            }
        }
    }
    for (const d of f.openings) {
        for (const side of [-1, 1]) {
            const c = d.center + side * (d.width / 2 + .025);
            k.box(d.axis === 'v' ? .17 : .05, d.height, d.axis === 'h' ? .17 : .05, wood, d.axis === 'v' ? d.at : c, d.height / 2, d.axis === 'h' ? d.at : c);
        }
    }
    // Furniture stays in clear corners and never occupies a door or its approach.
    const collides = (a, c, g = .05) => Math.abs(a.x - c.x) < a.hw + c.hw + g && Math.abs(a.z - c.z) < a.hd + c.hd + g;
    const routes = [];
    for (const r of unit.rooms)
        for (const d of f.openings.filter(d => d.rooms.includes(r.name))) {
            const x = d.axis === 'v' ? d.at : d.center, z = d.axis === 'h' ? d.at : d.center;
            routes.push({ x: r.x, z: (z + r.z) / 2, hw: .48, hd: Math.abs(z - r.z) / 2 + .48 }, { x: (x + r.x) / 2, z, hw: Math.abs(x - r.x) / 2 + .48, hd: .48 });
        }
    const object = (r, w, d, height, type) => {
        w = Math.min(w, r.w - .6);
        d = Math.min(d, r.d - .6);
        if (w < .35 || d < .3)
            return;
        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                const a = { x: r.x + sx * (r.w / 2 - w / 2 - .19), z: r.z + sz * (r.d / 2 - d / 2 - .19), hw: w / 2, hd: d / 2 };
                if (routes.some(c => collides(a, c)) || blockers.some(c => collides(a, c, .08)))
                    continue;
                if (type === 'table') {
                    k.box(w, .07, d, wood, a.x, height, a.z);
                    for (const x of [-1, 1])
                        for (const z of [-1, 1])
                            k.box(.045, height, .045, metal, a.x + x * (w / 2 - .1), height / 2, a.z + z * (d / 2 - .1));
                }
                else {
                    k.box(w, height, d, type === 'seat' || type === 'bed' ? fabric : wood, a.x, height / 2, a.z);
                    if (type === 'bed')
                        k.box(w, .08, Math.min(.35, d * .25), stone, a.x, height + .04, a.z - d / 2 + .2);
                }
                blockers.push(a);
                return;
            }
    };
    if (!usePremium)
        for (const r of unit.rooms) {
            if (['hall', 'stair', 'balcony', 'terrace'].includes(r.kind))
                continue;
            if (r.kind === 'bedroom')
                object(r, 1.4, 1.95, .5, 'bed');
            else if (['living', 'family', 'basement'].includes(r.kind)) {
                object(r, 1.8, .72, .70, 'seat');
                object(r, .72, .48, .42, 'table');
            }
            else if (r.kind === 'dining')
                object(r, 1.15, .72, .76, 'table');
            else if (r.kind === 'kitchen')
                object(r, 1.8, .55, .90, 'cabinet');
            else if (r.kind === 'bath')
                object(r, .85, .48, .82, 'cabinet');
            else if (r.kind === 'study')
                object(r, 1.2, .58, .76, 'table');
            else
                object(r, 1.0, .45, 1.5, 'cabinet');
        }
    // Identical U-shaped stairwell XZ on every floor. Riser count follows actual rise.
    const flightW = (s.w - s.gap) / 2, run = s.d - s.landing - s.rearLanding, front = s.front - s.landing, rear = s.back + s.rearLanding;
    const stairsKit = new Kit();
    const flight = (rise, offset) => {
        const n = Math.ceil(rise / .18 / 2), tread = run / n;
        for (let i = 0; i < n; i++) {
            stairsKit.box(flightW, .06, tread + .006, stone, s.x - s.gap / 2 - flightW / 2, offset + (i + 1) * rise / 2 / n, front - (i + .5) * tread);
            stairsKit.box(flightW, .06, tread + .006, stone, s.x + s.gap / 2 + flightW / 2, offset + rise / 2 + (i + 1) * rise / 2 / n, rear + (i + .5) * tread);
        }
        stairsKit.box(s.w, .08, s.rearLanding, stone, s.x, offset + rise / 2, s.back + s.rearLanding / 2);
        stairsKit.box(flightW, .08, s.landing, stone, s.x + s.gap / 2 + flightW / 2, offset + rise, s.front - s.landing / 2);
        for (const side of [-1, 1])
            for (let i = 0; i <= n; i++) {
                const z = front - i * tread, y = side < 0 ? rise * i / 2 / n : rise - rise * i / 2 / n;
                stairsKit.box(.035, .82, .035, metal, s.x + side * (s.w / 2 - .07), offset + y + .41, z);
            }
    };
    if (s.rise !== null)
        flight(s.rise, 0);
    if (s.drop !== null && !cutaway)
        flight(s.drop, -s.drop);
    stairsKit.box(s.w, .08, s.landing, stone, s.x, 0, s.front - s.landing / 2);
    stairsKit.build(group, { castShadow: false, receiveShadow: false, name: 'fixed-stair-flights' });
    // The walk landing remains accessible; solid flights cannot be walked through.
    blockers.push({ x: s.x, z: (s.back + s.front - s.landing) / 2, hw: s.w / 2 - .10, hd: (s.d - s.landing) / 2 });
    if (!cutaway) {
        group.add(new THREE.HemisphereLight(0xfff4df, 0xa9ad9c, 2));
        const l = new THREE.PointLight(0xffe8ce, 25, 20, 2);
        l.position.set((b.minX + b.maxX) / 2, h - .3, 0);
        group.add(l);
    }
    for (const mesh of k.build(group, { castShadow: false, receiveShadow: false, name: 'fixed-room-shell' }))
        if (mesh.material === floor)
            mesh.userData.keepPlanFloor = true;
    const rooms = unit.rooms.map(r => ({ x: r.x, z: r.z, hw: r.w / 2, hd: r.d / 2 }));
    const walkRects = [...rooms];
    if (plan.floor === '1F') {
        const e = f.entry;
        walkRects.push({ x: e.x, z: (b.maxZ + e.z + .15) / 2, hw: e.width / 2, hd: (e.z + .15 - b.maxZ) / 2 + .05 });
        slab(k, e.x - e.width / 2, e.x + e.width / 2, b.maxZ, e.z + .15, -.04);
        k.build(group, { castShadow: false, receiveShadow: false });
    }
    const portalRects = f.openings.map(d => ({ x: d.axis === 'v' ? d.at : d.center, z: d.axis === 'h' ? d.at : d.center, hw: d.axis === 'v' ? .20 : d.width / 2, hd: d.axis === 'h' ? .20 : d.width / 2 }));
    walkRects.push(...portalRects);
    let disposed = false;
    const result = { group, rooms, walkRects, namedRooms: unit.rooms.map((r, i) => ({ ...rooms[i], name: r.name, kind: r.kind })), blockers, solidWalls: walls, portals: portalRects, doors: [], stairs: { x: s.x, z: s.front - .16 }, spawn: { x: f.entry.x, z: plan.floor === '1F' ? f.entry.spawnZ : 0 }, finalizeNavigation() { }, dispose() { if (disposed)
            return; disposed = true; const geos = new Set(); group.traverse(o => { if (o instanceof THREE.Mesh && !o.userData.keepGeometry)
            geos.add(o.geometry); }); for (const g of geos)
            g.dispose(); for (const m of mats)
            m.dispose(); group.removeFromParent(); } };
    if (usePremium)
        decoratePremiumSample(result, unit, f.buildingId, plan.floor);
    return result;
}
export function fixedSpawn(f) { return { x: f.stair.x, z: f.stair.front + .34 }; }
