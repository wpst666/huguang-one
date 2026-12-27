import { furnitureUsable, FRONT_ACCESS_MODELS } from './furnitureClearance.js';
import { decorateVilla } from './decorateVilla.js';
import { floorPlanFor } from './interiors.js';
import { BUILDINGS } from './community.js';
import { planOf } from './buildingPlans.js';
import { connectRooms, subtractSpans } from './interiorTopology.js';
import { repairVillaConnectivity } from './repairVillaConnectivity.js';
const cache = new Map();
const overlap = (a, b, g = .035) => Math.abs(a.x - b.x) < a.hw + b.hw + g && Math.abs(a.z - b.z) < a.hd + b.hd + g;
export function villaSchema(plan, unit) {
    const key = (plan.buildingId ?? unit.fixed?.buildingId ?? 'villa') + '/' + plan.floor + '/' + unit.id;
    const existing = cache.get(key);
    if (existing)
        return existing;
    const rooms = unit.rooms, rects = rooms.map(r => ({ x: r.x, z: r.z, hw: r.w / 2, hd: r.d / 2 }));
    const bounds = unit.fixed?.bounds ?? { minX: Math.min(...rooms.map(r => r.x - r.w / 2)), maxX: Math.max(...rooms.map(r => r.x + r.w / 2)), minZ: Math.min(...rooms.map(r => r.z - r.d / 2)), maxZ: Math.max(...rooms.map(r => r.z + r.d / 2)) };
    const bridges = unit.fixed ? [] : connectRooms(rooms.filter(r => r.kind !== 'stair')), openings = unit.fixed ? unit.fixed.openings.map(o => ({ ...o })) : bridges.flatMap(b => b.cuts.map(c => ({ axis: c.axis, at: c.at, center: c.center, width: c.half * 2, height: 2.15, rooms: rooms.filter(r => Math.abs(r.x - b.rect.x) < r.w / 2 + b.rect.hw + .2 && Math.abs(r.z - b.rect.z) < r.d / 2 + b.rect.hd + .2).map(r => r.name) })));
    if (plan.buildingId === 'C-05' && plan.floor === '2F' && unit.id === 'a')
        for (const o of openings)
            if (o.axis === 'v' && o.rooms.includes('次卧')) {
                o.center = 3.40;
                o.width = .94;
            }
    if (!unit.fixed)
        for (const o of openings) {
            o.width = Math.min(o.width, .94);
            const bedroom = rooms.find(r => r.kind === 'bedroom' && o.rooms.includes(r.name)), hall = rooms.find(r => r.kind === 'hall' && o.rooms.includes(r.name));
            if (bedroom && hall && o.axis === 'h' && Math.abs(Math.abs(o.at - bedroom.z) - bedroom.d / 2) < .04)
                o.center = bedroom.x + bedroom.w / 2 - o.width / 2 - .16;
        }
    if (!unit.fixed) {
        const core = rooms.find(r => r.kind === 'stair');
        if (core) {
            const front = core.z + core.d / 2, width = Math.min(1.0, core.w - .2);
            openings.push({ axis: 'h', at: front, center: core.x, width, height: 2.15, rooms: [core.name] });
            const target = rooms.filter(r => r !== core && core.x > r.x - r.w / 2 + .48 && core.x < r.x + r.w / 2 - .48 && r.z + r.d / 2 > front).sort((a, b) => Math.abs(a.z - a.d / 2 - front) - Math.abs(b.z - b.d / 2 - front))[0];
            if (target) {
                const edge = Math.max(front, target.z - target.d / 2);
                openings.push({ axis: 'h', at: edge, center: core.x, width, height: 2.15, rooms: [core.name, target.name] });
                bridges.push({ cuts: [], clearanceCost: 0, rect: { x: core.x, z: (front + edge) / 2, hw: width / 2, hd: Math.abs(edge - front) / 2 + .36 } });
            }
        }
    }
    // Bathrooms and bedrooms enter from circulation, without redundant doors into kitchens or stairs.
    for (let i = openings.length - 1; i >= 0; i--) {
        const o = openings[i], a = rooms.find(r => r.name === o.rooms[0]), b = rooms.find(r => r.name === o.rooms[1]);
        if (!a || !b)
            continue;
        const bath = a.kind === 'bath' ? a : b.kind === 'bath' ? b : null, other = bath === a ? b : a;
        if (bath && ['kitchen', 'stair'].includes(other.kind) && openings.some(q => q !== o && q.rooms.includes(bath.name) && q.rooms.some(name => rooms.some(r => r.name === name && r.kind === 'hall'))))
            openings.splice(i, 1);
    }
    // Public rooms share a full-height opening; avoid leftover sliver walls and isolated jambs.
    const common = (o) => o.rooms.length === 2 && o.rooms.every(name => ['living', 'dining', 'hall', 'family'].includes(rooms.find(r => r.name === name)?.kind ?? ''));
    for (const o of openings.filter(common)) {
        const a = rooms.find(r => r.name === o.rooms[0]), b = rooms.find(r => r.name === o.rooms[1]), lo = o.axis === 'v' ? Math.max(a.z - a.d / 2, b.z - b.d / 2) : Math.max(a.x - a.w / 2, b.x - b.w / 2), hi = o.axis === 'v' ? Math.min(a.z + a.d / 2, b.z + b.d / 2) : Math.min(a.x + a.w / 2, b.x + b.w / 2);
        if (hi > lo) {
            o.center = (lo + hi) / 2;
            o.width = hi - lo + .14;
        }
    }
    const lines = new Map();
    const line = (axis, at, lo, hi) => { const k = axis + at.toFixed(3), r = lines.get(k) ?? { axis, at, spans: [] }; r.spans.push([lo, hi]); lines.set(k, r); };
    for (const r of rooms) {
        line('v', r.x - r.w / 2, r.z - r.d / 2, r.z + r.d / 2);
        line('v', r.x + r.w / 2, r.z - r.d / 2, r.z + r.d / 2);
        line('h', r.z - r.d / 2, r.x - r.w / 2, r.x + r.w / 2);
        line('h', r.z + r.d / 2, r.x - r.w / 2, r.x + r.w / 2);
    }
    const walls = [];
    for (const l of lines.values()) {
        const spans = [];
        for (const s of l.spans.sort((a, b) => a[0] - b[0])) {
            const last = spans.at(-1);
            if (last && s[0] < last[1] + .025)
                last[1] = Math.max(last[1], s[1]);
            else
                spans.push([...s]);
        }
        const cuts = openings.filter(o => o.axis === l.axis && Math.abs(o.at - l.at) < .03).map(o => [o.center - o.width / 2, o.center + o.width / 2]);
        for (const s of spans)
            for (const [a, b] of subtractSpans(s[0], s[1], cuts))
                walls.push({ x: l.axis === 'v' ? l.at : (a + b) / 2, z: l.axis === 'h' ? l.at : (a + b) / 2, hw: l.axis === 'v' ? .065 : (b - a) / 2, hd: l.axis === 'h' ? .065 : (b - a) / 2 });
    }
    const windows = [];
    for (const r of rooms) {
        if (['stair', 'hall', 'storage', 'garage'].includes(r.kind))
            continue;
        const faces = [];
        for (const side of [-1, 1]) {
            if (Math.abs(r.x + side * r.w / 2 - (side < 0 ? bounds.minX : bounds.maxX)) < .04)
                faces.push({ axis: 'v', at: r.x + side * r.w / 2, center: r.z, width: Math.min(1.65, r.d - .6), height: 2.15, rooms: [r.name] });
            if (Math.abs(r.z + side * r.d / 2 - (side < 0 ? bounds.minZ : bounds.maxZ)) < .04)
                faces.push({ axis: 'h', at: r.z + side * r.d / 2, center: r.x, width: Math.min(1.65, r.w - .6), height: 2.15, rooms: [r.name] });
        }
        const win = faces.filter(w => w.width > .65 && !openings.some(o => o.axis === w.axis && Math.abs(o.at - w.at) < .04 && Math.abs(o.center - w.center) < (o.width + w.width) / 2 + .12)).sort((a, b) => b.width - a.width)[0];
        if (win)
            windows.push(win);
    }
    const roomStair = rooms.find(r => r.kind === 'stair'), s = unit.fixed?.stair;
    const building = BUILDINGS.find(b => b.id === plan.buildingId), keys = building ? planOf(building.id).floors : [plan.floor], index = keys.indexOf(plan.floor), next = building && keys[index + 1] ? floorPlanFor(building, keys[index + 1]) : null, previous = building && keys[index - 1] ? floorPlanFor(building, keys[index - 1]) : null;
    const height = plan.height ?? (next ? next.baseY - plan.baseY : 3.0);
    for (const o of openings.filter(common))
        o.height = height - .09;
    const stair = { x: s?.x ?? roomStair?.x ?? (bounds.minX + 1), z: s?.z ?? roomStair?.z ?? 0, w: s?.w ?? Math.min(2.0, roomStair?.w ?? 1.8), d: s?.d ?? Math.min(3.6, roomStair?.d ?? 3.4), rise: s ? s.rise : next ? next.baseY - plan.baseY : null, drop: s ? s.drop : previous ? plan.baseY - previous.baseY : null };
    const issues = [], furniture = [];
    const reservations = openings.map(o => ({ x: o.axis === 'v' ? o.at : o.center, z: o.axis === 'h' ? o.at : o.center, hw: o.axis === 'v' ? .55 : Math.min(o.width, 1.2) / 2 + .08, hd: o.axis === 'h' ? .55 : Math.min(o.width, 1.2) / 2 + .08 }));
    const programs = { bedroom: [['bed', 1.65, 2.10], ['wardrobe', 1.05, .56]], living: [['sofa', 2.25, .94], ['television', 1.35, .40], ['coffee', .7, .7]], family: [['sofa', 2.1, .9], ['television', 1.35, .4], ['coffee', .7, .7]], basement: [['sofa', 2.1, .9], ['television', 1.35, .4], ['coffee', .7, .7]], dining: [['dining', 1.55, 2.1]], kitchen: [['kitchen', 1.8, .66]], bath: [['vanity', .65, .52], ['toilet', .46, .72]], study: [['desk', 1.2, 1.12], ['bookshelf', .75, .32]], cloak: [['wardrobe', 1.2, .56]], storage: [['bookshelf', .85, .32]], garage: [['console', 1.0, .36]], laundry: [['washer', .60, .65], ['vanity', .65, .5]], balcony: [['chair', .55, .6], ['plant', .32, .32]], terrace: [['chair', .55, .6], ['plant', .32, .32]], hall: [], stair: [] };
    for (const room of rooms) {
        const specs = (programs[room.kind] ?? [['console', 1.0, .35]]).map(s => [...s]);
        if (room.kind === 'dining' && Math.min(room.w, room.d) < 3.6)
            specs.splice(0, 1, ['bistro', .70, 1.35]);
        if (room.kind === 'bedroom' && room.w * room.d < 7)
            specs[1] = ['wardrobe', .95, .48];
        const area = room.w * room.d;
        if (room.kind === 'bedroom' && area > 20) {
            specs[0] = ['bed', area > 35 ? 2.0 : 1.8, 2.15];
            specs[1] = ['wardrobe', area > 35 ? 2.4 : 1.7, .60];
        }
        if (['living', 'family', 'basement'].includes(room.kind) && area > 25) {
            specs[0] = ['sofa', area > 40 ? 3.1 : 2.6, 1.04];
            if (room.kind === 'living') {
                specs[1] = ['television', area > 40 ? 2.0 : 1.65, .43];
                specs[2] = ['coffee', area > 40 ? 1.1 : .85, .75];
            }
        }
        if (room.kind === 'dining')
            specs[0] = ['dining', area > 25 ? 2.8 : area > 16 ? 2.0 : 1.55, 2.15];
        if (room.kind === 'kitchen')
            specs[0] = ['kitchen', area > 25 ? 3.0 : area > 12 ? 2.3 : 1.8, .69];
        if (room.kind === 'bath' && area > 12 && Math.min(room.w, room.d) > 2.3)
            specs[0] = ['double-vanity', 1.5, .56];
        if (room.kind === 'study' && area > 15) {
            specs[0] = ['desk', 1.5, 1.20];
            specs[1] = ['bookshelf', 1.5, .33];
        }
        if (room.kind === 'storage')
            specs[0] = ['utility-shelf', Math.min(1.2, room.w - .3), .40];
        const placed = [];
        let dense = false;
        const choices = (spec, index) => {
            const [model, sw, sd] = spec, result = [];
            const factors = model === 'bed' ? [1, .85, .61] : model === 'wardrobe' ? [1, .8, .6, .5] : [1, .85, .7];
            for (const factor of factors)
                for (const rotation of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
                    const w = Math.max(model === 'bed' ? .95 : model === 'toilet' ? .42 : .3, sw * factor), d = model === 'bed' ? (factor < .8 ? 1.78 : Math.max(1.85, sd * .96)) : sd * Math.max(.8, factor);
                    const side = Math.abs(Math.sin(rotation)) > .5, hw = (side ? d : w) / 2, hd = (side ? w : d) / 2;
                    if (hw * 2 > room.w - .20 || hd * 2 > room.d - .20)
                        continue;
                    const xs = [room.x - room.w / 2 + hw + .11, room.x + room.w / 2 - hw - .11, room.x], zs = [room.z - room.d / 2 + hd + .11, room.z + room.d / 2 - hd - .11, room.z];
                    if (model === 'television') {
                        const sofa = placed.find(p => p.model === 'sofa');
                        if (sofa) {
                            if (Math.abs(Math.sin(sofa.rotation)) > .5)
                                zs.push(sofa.z);
                            else
                                xs.push(sofa.x);
                        }
                    }
                    if (model === 'coffee') {
                        const sofa = placed.find(p => p.model === 'sofa'), tv = placed.find(p => p.model === 'television');
                        if (sofa) {
                            const dx = (tv?.x ?? room.x) - sofa.x, dz = (tv?.z ?? room.z) - sofa.z, n = Math.hypot(dx, dz) || 1;
                            xs.push(Math.max(xs[0], Math.min(xs[1], sofa.x + dx / n * 1.20)));
                            zs.push(Math.max(zs[0], Math.min(zs[1], sofa.z + dz / n * 1.20)));
                        }
                    }
                    if (dense) {
                        for (let x = xs[0]; x < xs[1]; x += .16)
                            xs.push(x);
                        for (let z = zs[0]; z < zs[1]; z += .16)
                            zs.push(z);
                    }
                    for (const x of xs)
                        for (const z of zs) {
                            const a = { id: key + '/' + room.name + '/' + index, room: room.name, model, x, z, hw, hd, rotation, w, d, y: .004, category: 'furniture' };
                            if (model === 'sofa' || FRONT_ACCESS_MODELS.has(model)) {
                                if (Math.sin(rotation) * (room.x - x) + Math.cos(rotation) * (room.z - z) < 0)
                                    a.rotation += Math.PI;
                            }
                            if (model === 'television') {
                                const sofa = placed.find(p => p.model === 'sofa');
                                if (sofa) {
                                    const dx = x - sofa.x, dz = z - sofa.z, forward = dx * Math.sin(sofa.rotation) + dz * Math.cos(sofa.rotation), lateral = Math.abs(dx * Math.cos(sofa.rotation) - dz * Math.sin(sofa.rotation));
                                    if (forward < Math.max(1.45, sofa.d / 2 + a.d / 2 + .85) || lateral > .12 || Math.abs(Math.sin(a.rotation - sofa.rotation)) > .01)
                                        continue;
                                    a.rotation = sofa.rotation + Math.PI;
                                }
                            }
                            if (!reservations.some(b => overlap(a, b, .01)) && !walls.some(b => overlap(a, b, .005)))
                                result.push(a);
                        }
                }
            const score = (p) => {
                let value = 0;
                const sideways = Math.abs(Math.sin(p.rotation)) > .5;
                if (['bed', 'sofa', 'desk'].includes(model))
                    value = sideways ? Math.abs(p.z - room.z) + Math.min(Math.abs(p.x - (room.x - room.w / 2 + p.hw + .11)), Math.abs(p.x - (room.x + room.w / 2 - p.hw - .11))) * 2 : Math.abs(p.x - room.x) + Math.min(Math.abs(p.z - (room.z - room.d / 2 + p.hd + .11)), Math.abs(p.z - (room.z + room.d / 2 - p.hd - .11))) * 2;
                else if (model === 'dining' || model === 'bistro')
                    value = Math.hypot(p.x - room.x, p.z - room.z);
                else if (model === 'television') {
                    const sofa = placed.find(p => p.model === 'sofa');
                    if (sofa) {
                        const dx = room.x - sofa.x, dz = room.z - sofa.z, n = Math.hypot(dx, dz) || 1;
                        value = -((p.x - sofa.x) * dx / n + (p.z - sofa.z) * dz / n) + Math.abs((p.x - sofa.x) * dz / n - (p.z - sofa.z) * dx / n) * 2;
                    }
                }
                else if (model === 'coffee') {
                    const sofa = placed.find(p => p.model === 'sofa'), tv = placed.find(p => p.model === 'television');
                    if (sofa) {
                        const dx = (tv?.x ?? room.x) - sofa.x, dz = (tv?.z ?? room.z) - sofa.z, n = Math.hypot(dx, dz) || 1;
                        value = Math.hypot(p.x - sofa.x - dx / n * 1.20, p.z - sofa.z - dz / n * 1.20);
                    }
                }
                return value + Math.max(0, sw - p.w) * .15;
            };
            return result.sort((a, b) => score(a) - score(b));
        };
        const throughRoom = () => {
            const doors = openings.filter(o => (o.axis === 'h' ? Math.abs(Math.abs(o.at - room.z) - room.d / 2) < .04 && Math.abs(o.center - room.x) < room.w / 2 : Math.abs(Math.abs(o.at - room.x) - room.w / 2) < .04 && Math.abs(o.center - room.z) < room.d / 2));
            if (doors.length < 2)
                return true;
            const points = [], map = new Map(), step = .13, minX = room.x - room.w / 2 + .325, minZ = room.z - room.d / 2 + .325;
            for (let x = minX; x < room.x + room.w / 2 - .32; x += step)
                for (let z = minZ; z < room.z + room.d / 2 - .32; z += step) {
                    if (placed.some(b => Math.max(0, Math.abs(x - b.x) - b.hw) ** 2 + Math.max(0, Math.abs(z - b.z) - b.hd) ** 2 < .30 ** 2))
                        continue;
                    map.set(Math.round((x - minX) / step) + ',' + Math.round((z - minZ) / step), points.length);
                    points.push({ x, z });
                }
            if (!points.length)
                return false;
            const goals = doors.map(o => ({ x: o.axis === 'v' ? o.at + Math.sign(room.x - o.at) * .40 : o.center, z: o.axis === 'h' ? o.at + Math.sign(room.z - o.at) * .40 : o.center })).map(g => points.reduce((best, p, i) => Math.hypot(p.x - g.x, p.z - g.z) < Math.hypot(points[best].x - g.x, points[best].z - g.z) ? i : best, 0));
            if (doors.some((o, i) => { const g = { x: o.axis === 'v' ? o.at + Math.sign(room.x - o.at) * .40 : o.center, z: o.axis === 'h' ? o.at + Math.sign(room.z - o.at) * .40 : o.center }; return Math.hypot(points[goals[i]].x - g.x, points[goals[i]].z - g.z) > .21; }))
                return false;
            const seen = new Set(), queue = [goals[0]];
            for (let n = 0; n < queue.length; n++) {
                const id = queue[n];
                if (seen.has(id))
                    continue;
                seen.add(id);
                const p = points[id], ix = Math.round((p.x - minX) / step), iz = Math.round((p.z - minZ) / step);
                for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    const next = map.get((ix + dx) + ',' + (iz + dz));
                    if (next !== undefined && !seen.has(next))
                        queue.push(next);
                }
            }
            return goals.every(g => seen.has(g));
        };
        const solve = (i) => { if (i === specs.length)
            return placed.every(p => furnitureUsable(p, [...rects, ...bridges.map(b => b.rect)], walls, [...furniture.filter(f => f.category === 'furniture'), ...placed])) && throughRoom(); for (const a of choices(specs[i], i)) {
            if ([...furniture, ...placed].some(b => b.category === 'furniture' && overlap(a, b, .025)))
                continue;
            placed.push(a);
            if (solve(i + 1))
                return true;
            placed.pop();
        } return false; };
        let fitted = solve(0);
        if (!fitted) {
            dense = true;
            placed.length = 0;
            fitted = solve(0);
        }
        if (!fitted && room.kind === 'bedroom') {
            const wardrobe = specs.pop();
            placed.length = 0;
            fitted = solve(0);
            if (fitted && wardrobe)
                placed.push({ id: key + '/' + room.name + '/upper-wardrobe', model: 'wardrobe', room: room.name, x: room.x, z: room.z - room.d / 2 + .27, hw: .35, hd: .17, w: .7, d: .34, y: 1.93, rotation: 0, category: 'wallFurniture' });
        }
        if (!fitted)
            issues.push('furniture-fit/' + room.name + '/' + specs.map(s => s[0]).join(','));
        else
            furniture.push(...placed);
        // Non-obstructive wall and ceiling decorations have their own ownership and height.
        const win = windows.find(w => w.rooms.includes(room.name));
        if (win && room.kind !== 'bath')
            furniture.push({ id: key + '/' + room.name + '/curtain', room: room.name, model: 'curtain', x: win.axis === 'v' ? win.at + Math.sign(room.x - win.at) * .11 : win.center, z: win.axis === 'h' ? win.at + Math.sign(room.z - win.at) * .11 : win.center, hw: win.axis === 'h' ? win.width / 2 : .055, hd: win.axis === 'v' ? win.width / 2 : .055, w: win.width, d: .11, rotation: win.axis === 'v' ? Math.PI / 2 : 0, y: .02, category: 'curtain' });
        if (room.kind === 'bath' && room.w * room.d > 5 && Math.min(room.w, room.d) > 1.65) {
            const a = { id: key + '/' + room.name + '/shower', room: room.name, model: 'shower', x: room.x + room.w / 2 - .56, z: room.z + room.d / 2 - .56, hw: .43, hd: .43, w: .86, d: .86, rotation: 0, y: .004, category: 'furniture' };
            if (![...reservations, ...furniture.filter(f => f.category === 'furniture')].some(b => overlap(a, b, .04)))
                furniture.push(a);
        }
    }
    const schema = { key, buildingId: plan.buildingId ?? unit.fixed?.buildingId ?? '', floor: plan.floor, unit: unit.id, rooms, walls, openings, windows, walk: [...rects, ...bridges.map(b => b.rect), ...openings.map(o => ({ x: o.axis === 'v' ? o.at : o.center, z: o.axis === 'h' ? o.at : o.center, hw: o.axis === 'v' ? .22 : o.width / 2, hd: o.axis === 'h' ? .22 : o.width / 2 }))], furniture, bounds, stair, height, issues };
    cache.set(key, schema);
    const inaccessible = repairVillaConnectivity(schema);
    for (const name of inaccessible)
        schema.issues.push('unreachable/' + name);
    decorateVilla(schema);
    return schema;
}
export function villaSchemas() { return [...cache.values()]; }
