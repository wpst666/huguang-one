import { furnitureUsable, FRONT_ACCESS_MODELS } from './furnitureClearance.js';
import { residentialFamily, styleIndexOf } from './styles.js';
import { RESIDENTIAL_MODEL_METRICS } from './residentialModelMetrics.js';
import { LocalNavigation } from '../people/localNavigation.js';
import { canStand } from '../interaction/interiorCollision.js';
const overlap = (a, b, g = .05) => Math.abs(a.x - b.x) < a.hw + b.hw + g && Math.abs(a.z - b.z) < a.hd + b.hd + g;
/** Furniture and details only: this pass never moves a wall, opening, stair or room boundary. */
export function decorateVilla(s) {
    const style = styleIndexOf({ id: s.buildingId }), family = residentialFamily(style), extras = [], removed = [];
    const reservations = s.openings.map(o => ({ x: o.axis === 'v' ? o.at : o.center, z: o.axis === 'h' ? o.at : o.center, hw: o.axis === 'v' ? .64 : o.width / 2 + .12, hd: o.axis === 'h' ? .64 : o.width / 2 + .12 }));
    const core = s.stair, stairBlock = { x: core.x, z: core.z - .325, hw: core.w / 2 - .1, hd: (core.d - .65) / 2 - .05 };
    let serial = 0;
    const resolve = (id, w) => ['sofa', 'bed', 'wardrobe', 'chair', 'console'].includes(id) ? id + '-' + family : id === 'dining' ? (w > 2.1 ? 'dining-large-' : 'dining-') + family : id === 'pendant' ? 'pendant-' + family : id === 'kitchen' ? (w > 2.5 ? 'kitchen-large' : 'kitchen-upgrade') : id;
    const placement = (room, model, w, d, x, z, rotation = 0, category = 'furniture', y = .004) => { const side = Math.abs(Math.sin(rotation)) > .5; return { id: s.key + '/' + room.name + '/residential-' + serial++, room: room.name, model, x, z, rotation, w, d, hw: (side ? d : w) / 2, hd: (side ? w : d) / 2, y, category }; };
    const roomItems = (r) => s.furniture.filter(f => f.room === r.name && f.category === 'furniture');
    const blocksViewing = (r, p) => { if (['coffee', 'television'].includes(p.model))
        return false; const items = roomItems(r), sofa = items.find(f => f.model === 'sofa'), tv = items.find(f => f.model === 'television'); if (!sofa || !tv)
        return false; const nx = Math.sin(sofa.rotation), nz = Math.cos(sofa.rotation), a = { x: sofa.x + nx * (sofa.d / 2 + .1), z: sofa.z + nz * (sofa.d / 2 + .1) }, b = { x: tv.x - nx * (tv.d / 2 + .1), z: tv.z - nz * (tv.d / 2 + .1) }, zone = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hw: Math.abs(a.x - b.x) / 2 + (Math.abs(nx) < .5 ? .42 : 0), hd: Math.abs(a.z - b.z) / 2 + (Math.abs(nz) < .5 ? .42 : 0) }; return overlap(p, zone, .02); };
    const accessClear = (r, p) => { if (FRONT_ACCESS_MODELS.has(p.model))
        orientCandidate(p, r); const all = [...s.furniture.filter(f => f.category === 'furniture'), p], blockers = [...all, stairBlock]; return all.every(f => furnitureUsable(f, s.walk, s.walls, blockers)); };
    const orientCandidate = (p, target) => { if (Math.sin(p.rotation) * (target.x - p.x) + Math.cos(p.rotation) * (target.z - p.z) < 0)
        p.rotation += Math.PI; };
    const valid = (r, p) => !blocksViewing(r, p) && Math.abs(p.x - r.x) + p.hw < r.w / 2 - .085 && Math.abs(p.z - r.z) + p.hd < r.d / 2 - .085 && ![...reservations, ...s.walls, stairBlock, ...s.furniture.filter(f => f.category === 'furniture')].some(b => overlap(p, b, .065)) && accessClear(r, p);
    const add = (r, model, w, d, preferred) => {
        const choices = [];
        if (preferred)
            choices.push(placement(r, model, w, d, preferred.x, preferred.z, preferred.rotation ?? 0));
        for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
            const side = Math.abs(Math.sin(rot)) > .5, hw = (side ? d : w) / 2, hd = (side ? w : d) / 2;
            const xs = [r.x - r.w / 2 + hw + .18, r.x + r.w / 2 - hw - .18, r.x], zs = [r.z - r.d / 2 + hd + .18, r.z + r.d / 2 - hd - .18, r.z];
            for (const x of xs)
                for (const z of zs)
                    choices.push(placement(r, model, w, d, x, z, rot));
            for (const x of xs.slice(0, 2))
                for (let z = zs[0]; z <= zs[1]; z += .32)
                    choices.push(placement(r, model, w, d, x, z, rot));
            for (const z of zs.slice(0, 2))
                for (let x = xs[0]; x <= xs[1]; x += .32)
                    choices.push(placement(r, model, w, d, x, z, rot));
        }
        if (preferred)
            choices.sort((a, b) => Math.hypot(a.x - preferred.x, a.z - preferred.z) - Math.hypot(b.x - preferred.x, b.z - preferred.z));
        for (const p of choices)
            if (valid(r, p)) {
                s.furniture.push(p);
                extras.push(p);
                return p;
            }
        return null;
    };
    const orient = (p, target) => { if (Math.sin(p.rotation) * (target.x - p.x) + Math.cos(p.rotation) * (target.z - p.z) < 0)
        p.rotation += Math.PI; };
    for (const r of s.rooms) {
        if (r.kind === 'stair')
            continue;
        const area = r.w * r.d;
        for (const p of roomItems(r))
            if (['bed', 'wardrobe', 'sofa', 'desk', 'kitchen', 'vanity', 'double-vanity', 'bookshelf', 'utility-shelf', 'television', 'console'].includes(p.model))
                orient(p, p.model === 'television' ? (roomItems(r).find(f => f.model === 'sofa') ?? r) : r);
        if (r.kind === 'bedroom') {
            const bed = roomItems(r).find(f => f.model === 'bed');
            if (bed)
                for (const sign of [-1, 1]) {
                    const dx = sign * (bed.w / 2 + .34), dz = -bed.d / 2 + .35, c = Math.cos(bed.rotation), t = Math.sin(bed.rotation);
                    add(r, 'bedside', .48, .40, { x: bed.x + dx * c + dz * t, z: bed.z - dx * t + dz * c, rotation: bed.rotation });
                }
            if (area > 16)
                add(r, 'console', 1.05, .40);
            if (area > 25) {
                add(r, 'chair', .65, .68);
                add(r, 'coffee', .48, .48);
                add(r, 'wardrobe', 1.5, .60);
            }
            if (area > 40) {
                add(r, 'desk', 1.30, 1.15);
                add(r, 'ottoman', .65, .48);
            }
        }
        if (['living', 'family', 'basement'].includes(r.kind)) {
            if (!roomItems(r).some(f => f.model === 'coffee'))
                add(r, 'coffee', .75, .70);
            if (!roomItems(r).some(f => f.model === 'television'))
                add(r, 'television', area > 25 ? 1.8 : 1.15, .38);
            if (area > 14)
                add(r, 'chair', .66, .70);
            if (area > 25) {
                add(r, 'chair', .66, .70);
                add(r, 'console', 1.40, .42);
                add(r, 'lamp', .32, .32);
            }
            if (area > 40) {
                add(r, 'sofa', 1.9, .95);
                add(r, 'bookshelf', 1.6, .36);
                add(r, 'bistro', .8, 1.45);
            }
        }
        if (r.kind === 'dining' && area > 14) {
            add(r, 'console', area > 25 ? 1.8 : 1.2, .42);
            if (area > 25)
                add(r, 'plant', .45, .45);
        }
        if (r.kind === 'kitchen') {
            add(r, 'fridge', .66, .68);
            if (!s.rooms.some(q => q.kind === 'laundry'))
                add(r, 'washer', .60, .65);
            if (area > 25) {
                add(r, 'kitchen-island', 1.60, .90);
                add(r, 'console', 1.20, .42);
                add(r, 'bistro', .80, 1.45);
            }
        }
        if (r.kind === 'laundry') {
            add(r, 'utility-shelf', .85, .38);
            add(r, 'storage-baskets', .50, .35);
        }
        if (r.kind === 'study') {
            if (area > 12)
                add(r, 'chair', .65, .70);
            if (area > 20) {
                add(r, 'sofa', 1.85, .88);
                add(r, 'coffee', .65, .65);
                add(r, 'bookshelf', 1.4, .34);
            }
            if (area > 32) {
                add(r, 'dining', 1.55, 2.05);
                add(r, 'console', 1.1, .40);
            }
        }
        if (r.kind === 'storage') {
            for (let i = 0; i < Math.min(4, Math.floor(area / 8)); i++)
                add(r, 'utility-shelf', 1.1, .40);
        }
        if (r.kind === 'cloak') {
            add(r, 'wardrobe', 1.2, .60);
            add(r, 'shoe-bench', .90, .38);
        }
        if (r.kind === 'bath') {
            if (!roomItems(r).some(f => f.model === 'shower') && area > 5 && Math.min(r.w, r.d) > 1.65)
                add(r, 'shower', .86, .86);
            if (area > 12 && Math.min(r.w, r.d) > 2.4) {
                add(r, 'bath', 1.6, .80);
                add(r, 'console', .9, .36);
            }
        }
        if (r.kind === 'hall' && Math.min(r.w, r.d) > 1.8) {
            add(r, 'shoe-bench', .90, .38);
            if (area > 12)
                add(r, 'console', 1.0, .36);
        }
        if (!['storage', 'bath', 'laundry', 'hall'].includes(r.kind))
            add(r, 'plant', area > 25 ? .45 : .32, area > 25 ? .45 : .32);
    }
    // Keep original circulation. Remove optional additions if they disconnect any room; never cut a new door.
    const accessible = () => {
        const blockers = s.furniture.filter(f => f.category === 'furniture' || (f.category === 'wallDecoration' && f.y < 1.75)).map(f => ({ x: f.x, z: f.z, hw: f.hw, hd: f.hd }));
        blockers.push(stairBlock);
        const build = { walkRects: s.walk, solidWalls: s.walls, blockers, doors: [] };
        const nav = new LocalNavigation((x, z) => canStand(build, x, z, .30), s.walk, .16), key = (x, z) => Math.round(x / nav.step) + ',' + Math.round(z / nav.step), seed = nav.nearest(core.x, core.z + core.d / 2 - .2);
        if (!seed)
            return false;
        const queue = [key(seed.x, seed.z)], seen = new Set();
        for (let i = 0; i < queue.length; i++) {
            const k = queue[i];
            if (seen.has(k))
                continue;
            seen.add(k);
            const [x, z] = k.split(',').map(Number);
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const next = (x + dx) + ',' + (z + dz);
                if (nav.cells.has(next) && !seen.has(next) && nav.clear(nav.cells.get(k), nav.cells.get(next)))
                    queue.push(next);
            }
        }
        const frontReachable = s.furniture.filter(f => f.category === 'furniture' && FRONT_ACCESS_MODELS.has(f.model)).every(f => { const nx = Math.sin(f.rotation), nz = Math.cos(f.rotation); for (const gap of [.38, .5, .65, .8])
            for (const offset of [0, -f.w * .25, f.w * .25]) {
                const x = f.x + nx * (f.d / 2 + gap) + nz * offset, z = f.z + nz * (f.d / 2 + gap) - nx * offset;
                if (seen.has(key(x, z)) && canStand(build, x, z, .30))
                    return true;
            } return false; });
        const points = [...seen].map(k => nav.cells.get(k));
        return frontReachable && s.rooms.filter(r => r.kind !== 'stair').every(r => points.some(p => Math.abs(p.x - r.x) < r.w / 2 - .15 && Math.abs(p.z - r.z) < r.d / 2 - .15));
    };
    if (extras.length && !accessible()) {
        for (let i = extras.length - 1; i >= 0; i--) {
            const p = extras[i], index = s.furniture.indexOf(p);
            if (index >= 0)
                s.furniture.splice(index, 1);
            removed.push(p.id);
            if (accessible())
                break;
        }
    }
    const detail = (r, model, w, d, x, z, y, rotation = 0, category = 'surfaceDecoration') => { const p = placement(r, model, w, d, x, z, rotation, category, y); s.furniture.push(p); return p; };
    const top = (host) => { const m = RESIDENTIAL_MODEL_METRICS[resolve(host.model, host.w)], a = m?.anchors; return host.y + (a?.top?.y ?? a?.counter?.y ?? a?.table?.y ?? { coffee: .435, desk: .805, vanity: .77, television: .46, bistro: .80 }[host.model] ?? .72); };
    const at = (host, x, z) => ({ x: host.x + x * Math.cos(host.rotation) + z * Math.sin(host.rotation), z: host.z - x * Math.sin(host.rotation) + z * Math.cos(host.rotation) });
    for (const r of s.rooms) {
        if (r.kind === 'stair')
            continue;
        const area = r.w * r.d, items = roomItems(r);
        for (const p of items)
            if (['bed', 'wardrobe', 'sofa', 'chair', 'desk', 'kitchen', 'kitchen-island', 'vanity', 'double-vanity', 'bookshelf', 'utility-shelf', 'television', 'console', 'fridge', 'washer', 'bedside'].includes(p.model))
                orient(p, p.model === 'television' ? (items.find(f => f.model === 'sofa') ?? r) : r);
        for (const host of items) {
            let model = '', w = .4, d = .25;
            if (host.model === 'dining') {
                model = 'tableware';
                w = Math.min(host.w * .70, 1.1);
                d = .76;
            }
            if (host.model === 'bistro') {
                model = 'tea-set';
                w = .42;
                d = .30;
            }
            if (host.model === 'coffee') {
                model = ['chinese', 'japanese'].includes(family) ? 'tea-set' : 'media-life';
                w = Math.min(.50, host.w * .68);
                d = Math.min(.38, host.d * .55);
            }
            if (host.model === 'desk') {
                model = 'desk-life';
                w = Math.min(.72, host.w * .7);
                d = .34;
            }
            if (host.model === 'kitchen') {
                model = 'kitchen-life';
                w = .65;
                d = .19;
            }
            if (host.model === 'kitchen-island') {
                model = 'tea-set';
                w = .45;
                d = .28;
            }
            if (host.model === 'bedside') {
                model = 'bedside-life';
                w = .36;
                d = .26;
            }
            if (host.model === 'console') {
                model = ['bath', 'laundry'].includes(r.kind) ? 'bath-life' : 'tea-set';
                w = Math.min(.45, host.w * .55);
                d = Math.min(.28, host.d * .7);
            }
            if (host.model === 'television') {
                model = 'media-life';
                w = .35;
                d = .22;
            }
            if (host.model === 'washer') {
                model = 'storage-baskets';
                w = .40;
                d = .33;
            }
            if (model) {
                const offsets = host.model === 'dining' && host.w > 2.1 ? [-.65, .65] : [0];
                for (const dx of offsets) {
                    const p = at(host, host.model === 'kitchen' ? .35 : dx, host.model === 'desk' ? -host.d * .15 : host.model === 'kitchen' ? -.20 : 0);
                    detail(r, model, w, d, p.x, p.z, top(host) + (host.model === 'kitchen' ? .31 : .006), host.rotation);
                }
            }
        }
        if (!['bath', 'kitchen', 'laundry', 'storage'].includes(r.kind)) {
            const host = items.find(f => f.model === 'bed') ?? items.find(f => f.model === 'sofa') ?? items.find(f => f.model === 'dining') ?? items.find(f => f.model === 'desk');
            if (host) {
                const w = Math.min(r.w - .35, host.hw * 2 + (r.kind === 'bedroom' ? 1.1 : 1.0)), d = Math.min(r.d - .35, host.hd * 2 + (r.kind === 'bedroom' ? .90 : ['living', 'family'].includes(r.kind) ? 2.0 : 1.0)), forward = host.model === 'sofa' ? .65 : 0, x = Math.max(r.x - r.w / 2 + w / 2 + .08, Math.min(r.x + r.w / 2 - w / 2 - .08, host.x + Math.sin(host.rotation) * forward)), z = Math.max(r.z - r.d / 2 + d / 2 + .08, Math.min(r.z + r.d / 2 - d / 2 - .08, host.z + Math.cos(host.rotation) * forward));
                detail(r, 'rug', w, d, x, z, .012, 0, 'floorDecoration');
            }
            else if (r.kind === 'hall')
                detail(r, 'rug', Math.min(1.2, r.w - .4), Math.min(2.6, r.d - .4), r.x, r.z, .005, 0, 'floorDecoration');
        }
        if (r.kind === 'bedroom') {
            const host = items.find(f => f.model === 'bed');
            if (host) {
                const p = at(host, host.w / 2 + .18, host.d / 2 - .20);
                if (Math.abs(p.x - r.x) < r.w / 2 - .16 && Math.abs(p.z - r.z) < r.d / 2 - .16)
                    detail(r, 'slippers', .25, .30, p.x, p.z, .005, host.rotation, 'floorDecoration');
            }
        }
        const walls = s.walls.filter(w => Math.abs(w.x - r.x) <= r.w / 2 + .07 && Math.abs(w.z - r.z) <= r.d / 2 + .07 && (w.hw * 2 > .75 || w.hd * 2 > .75));
        if (r.kind === 'bath' && !r.name.includes('客卫') && !items.some(f => f.model === 'shower')) {
            let done = false;
            for (const wall of walls) {
                if (done)
                    break;
                const vertical = wall.hw < .1, length = (vertical ? wall.hd : wall.hw) * 2;
                if (length < .80)
                    continue;
                const lo = (vertical ? wall.z : wall.x) - length / 2 + .40, hi = (vertical ? wall.z : wall.x) + length / 2 - .40;
                for (let center = lo; center <= hi && !done; center += .28) {
                    const x = vertical ? wall.x + Math.sign(r.x - wall.x) * .48 : center, z = vertical ? center : wall.z + Math.sign(r.z - wall.z) * .48, rotation = vertical ? (r.x > wall.x ? Math.PI / 2 : -Math.PI / 2) : (r.z > wall.z ? 0 : Math.PI), p = placement(r, 'wetroom-shower', .74, .86, x, z, rotation, 'floorDecoration');
                    if (Math.abs(x - r.x) + p.hw > r.w / 2 - .04 || Math.abs(z - r.z) + p.hd > r.d / 2 - .04 || items.some(f => overlap(p, f, .015)))
                        continue;
                    s.furniture.push(p);
                    done = true;
                }
            }
        }
        let art = 0;
        for (const wall of walls.sort((a, b) => Math.max(b.hw, b.hd) - Math.max(a.hw, a.hd))) {
            const vertical = wall.hw < .1, atWall = vertical ? wall.x : wall.z, center = vertical ? wall.z : wall.x;
            if (s.windows.some(w => w.axis === (vertical ? 'v' : 'h') && Math.abs(w.at - atWall) < .04 && Math.abs(w.center - center) < w.width / 2 + .5))
                continue;
            const x = vertical ? wall.x + Math.sign(r.x - wall.x) * .10 : center, z = vertical ? center : wall.z + Math.sign(r.z - wall.z) * .10, rotation = vertical ? (r.x > wall.x ? Math.PI / 2 : -Math.PI / 2) : (r.z > wall.z ? 0 : Math.PI);
            const model = ['bath', 'laundry'].includes(r.kind) ? (art % 2 ? 'towel-rack' : 'bath-life') : r.kind === 'cloak' ? 'mirror' : 'wall-art', mountY = model === 'mirror' ? .15 : model === 'towel-rack' ? .85 : model === 'bath-life' ? 1.10 : 1.30;
            const p = placement(r, model, model === 'towel-rack' || model === 'bath-life' ? .50 : .85, model === 'bath-life' ? .16 : .045, x, z, rotation, 'wallDecoration', mountY);
            if (reservations.some(b => overlap(p, b, .08)))
                continue;
            if (items.some(f => { const height = RESIDENTIAL_MODEL_METRICS[resolve(f.model, f.w)]?.height ?? { bookshelf: 1.82, television: 1.41, vanity: 1.72, shower: 2.05, plant: .9, lamp: 1.45 }[f.model] ?? 1.0; return height + f.y > mountY && overlap(p, f, .03); }))
                continue;
            s.furniture.push(p);
            if (++art >= (area > 25 ? 2 : 1))
                break;
        }
        if (!['storage', 'hall', 'cloak'].includes(r.kind)) {
            const m = RESIDENTIAL_MODEL_METRICS['pendant-' + family], w = Math.min(Math.min(r.w, r.d) * .28, area > 25 ? .85 : .55);
            const anchor = items.find(f => f.model === 'dining') ?? items.find(f => f.model === 'kitchen-island') ?? items.find(f => f.model === 'coffee');
            detail(r, 'pendant', w, w, anchor?.x ?? r.x, anchor?.z ?? r.z, Math.max(1.95, s.height - m.height - .12), 0, 'ceilingDecoration');
        }
    }
    // Mounted accessories also participate in capsule clearance, just like the walk renderer.
    if (!accessible())
        for (const p of s.furniture.filter(f => f.category === 'wallDecoration' && f.y < 1.75).reverse()) {
            s.furniture.splice(s.furniture.indexOf(p), 1);
            removed.push(p.id);
            if (accessible())
                break;
        }
    const counts = {};
    for (const f of s.furniture)
        counts[f.model] = (counts[f.model] ?? 0) + 1;
    s.decoration = { family, optionalRemoved: removed, counts, rooms: s.rooms.map(r => ({ name: r.name, kind: r.kind, area: r.w * r.d, items: s.furniture.filter(f => f.room === r.name).map(f => f.model) })) };
}
