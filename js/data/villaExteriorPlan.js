import { floorPlanFor } from './interiors.js';
import { villaSchema } from './villaInteriorSchema.js';
import { planOf } from './buildingPlans.js';
export const EXTERIOR_PROFILES = {
    'A-01': { name: '现代轻奢·叠院', style: 'modern', roof: 'flat', eave: 0.48, fin: 0, course: .55, canopy: 1.12, columns: false, roofRise: 0, stone: 0xd9ccba, wood: 0x895d39, metal: 0x97856d, roofColor: 0x847a68 },
    'A-02': { name: '新中式·云檐', style: 'chinese', roof: 'hip', eave: 0.54, fin: 3, course: .55, canopy: 1.12, columns: true, roofRise: 1.45, stone: 0xe9dfca, wood: 0x825538, metal: 0x8f7960, roofColor: 0x62675f },
    'A-03': { name: '法式·香榭石邸', style: 'french', roof: 'hip', eave: 0.38, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 2.15, stone: 0xebd8b9, wood: 0x9c7754, metal: 0xb29a74, roofColor: 0x737b86 },
    'A-04': { name: '现代东方·浮檐', style: 'oriental', roof: 'hip', eave: 0.62, fin: 3, course: .55, canopy: 1.12, columns: false, roofRise: 0.88, stone: 0xcebb9c, wood: 0x856042, metal: 0x9d8160, roofColor: 0x74766a },
    'B-01': { name: '地中海·暖陶拱院', style: 'mediterranean', roof: 'hip', eave: 0.42, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.48, stone: 0xf0d6ad, wood: 0x5f8c91, metal: 0xac956f, roofColor: 0xbd7148 },
    'B-02': { name: '英式·红砖双山', style: 'english', roof: 'gable', eave: 0.3, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 2.35, stone: 0xa25e42, wood: 0x826344, metal: 0x95816a, roofColor: 0x69757b },
    'B-03': { name: '日式·和风深檐', style: 'japanese', roof: 'hip', eave: 0.63, fin: 3, course: .55, canopy: 1.12, columns: true, roofRise: 1.28, stone: 0xe1d7bf, wood: 0x82694d, metal: 0x8c8b77, roofColor: 0x65746f },
    'B-04': { name: '美式·滨湖庄园', style: 'american', roof: 'gable', eave: 0.4, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.85, stone: 0xd4d9c9, wood: 0x9d815b, metal: 0x8b927f, roofColor: 0x718176 },
    'B-05': { name: '日式·木隐双院', style: 'japanese', roof: 'gable', eave: 0.56, fin: 3, course: .55, canopy: 1.12, columns: true, roofRise: 1.7, stone: 0xe4d7bc, wood: 0xa2784a, metal: 0x9c927b, roofColor: 0x687368 },
    'B-06': { name: '美式·乡野廊邸', style: 'american', roof: 'hip', eave: 0.46, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.65, stone: 0xb3c7ca, wood: 0x94774f, metal: 0x9a947c, roofColor: 0x6e777c },
    'C-01': { name: '中式园林·月栖', style: 'garden', roof: 'hip', eave: 0.48, fin: 3, course: .55, canopy: 1.12, columns: true, roofRise: 1.2, stone: 0xe8e1cc, wood: 0x8f6448, metal: 0x978565, roofColor: 0x646b61 },
    'C-02': { name: '现代轻奢·叠光', style: 'modern', roof: 'flat', eave: 0.38, fin: 0, course: .55, canopy: 1.12, columns: false, roofRise: 0, stone: 0xcdb99e, wood: 0x997247, metal: 0xb39a70, roofColor: 0x887f6e },
    'C-03': { name: '新中式·竹影', style: 'chinese', roof: 'gable', eave: 0.44, fin: 3, course: .55, canopy: 1.12, columns: true, roofRise: 1.32, stone: 0xddd0b5, wood: 0x8c6241, metal: 0x9d8c6d, roofColor: 0x6b746b },
    'C-04': { name: '法式·枫丹雅院', style: 'french', roof: 'hip', eave: 0.3, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.85, stone: 0xe4ceac, wood: 0x9c7855, metal: 0xb09a77, roofColor: 0x79858b },
    'C-05': { name: '地中海·蔚蓝陶居', style: 'mediterranean', roof: 'gable', eave: 0.34, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.6, stone: 0xeddcba, wood: 0x56878c, metal: 0xaea080, roofColor: 0xc57c50 },
    'C-06': { name: '英式·石楠联院', style: 'english', roof: 'gable', eave: 0.27, fin: 0, course: .55, canopy: 1.12, columns: true, roofRise: 1.95, stone: 0xb47a56, wood: 0x8b7553, metal: 0x948b76, roofColor: 0x748077 },
};
const bounded = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const outer = (r, b) => [{ axis: 'h', at: r.z + r.d / 2, center: r.x, width: r.w, normal: 1, distance: Math.abs(r.z + r.d / 2 - b.maxZ) }, { axis: 'h', at: r.z - r.d / 2, center: r.x, width: r.w, normal: -1, distance: Math.abs(r.z - r.d / 2 - b.minZ) }, { axis: 'v', at: r.x + r.w / 2, center: r.z, width: r.d, normal: 1, distance: Math.abs(r.x + r.w / 2 - b.maxX) }, { axis: 'v', at: r.x - r.w / 2, center: r.z, width: r.d, normal: -1, distance: Math.abs(r.x - r.w / 2 - b.minX) }].filter(f => f.distance < .04);
export function createVillaExteriorPlan(building) {
    const profile = EXTERIOR_PROFILES[building.id], keys = planOf(building.id).floors, plans = keys.map(f => floorPlanFor(building, f)), schemas = plans.map(p => p.units.map(u => villaSchema(p, u))), entries = [], blockers = [];
    let sequence = 0;
    const floors = plans.map((plan, fi) => {
        const ss = schemas[fi], bounds = { minX: Math.min(...ss.map(s => s.bounds.minX)), maxX: Math.max(...ss.map(s => s.bounds.maxX)), minZ: Math.min(...ss.map(s => s.bounds.minZ)), maxZ: Math.max(...ss.map(s => s.bounds.maxZ)) }, height = plan.height ?? (plans[fi + 1] ? plans[fi + 1].baseY - plan.baseY : 3), parts = [], apertures = [];
        const add = (kind, slot, p, s, detail = 1, bevel = .008, r, shape = 'box') => { if (s.some(v => !Number.isFinite(v) || v <= .001))
            return; parts.push({ id: building.id + '/' + plan.floor + '/' + kind + '/' + sequence++, kind, slot, p, s, detail, bevel, r, shape }); };
        const face = (axis, at, normal, u, y, width, tall, depth, slot, kind, detail = 1, offset = 0, bevel = .008) => { add(kind, slot, axis === 'h' ? [u, y, at + normal * offset] : [at + normal * offset, y, u], axis === 'h' ? [width, tall, depth] : [depth, tall, width], detail, bevel); };
        const carveSlab = (b, y, slot, holes) => { const xs = [b.minX, b.maxX, ...holes.flatMap(h => [bounded(h.minX, b.minX, b.maxX), bounded(h.maxX, b.minX, b.maxX)])].sort((a, b) => a - b), zs = [b.minZ, b.maxZ, ...holes.flatMap(h => [bounded(h.minZ, b.minZ, b.maxZ), bounded(h.maxZ, b.minZ, b.maxZ)])].sort((a, b) => a - b); for (let i = 1; i < xs.length; i++)
            for (let j = 1; j < zs.length; j++) {
                const x = (xs[i - 1] + xs[i]) / 2, z = (zs[j - 1] + zs[j]) / 2;
                if (holes.some(h => x > h.minX + .001 && x < h.maxX - .001 && z > h.minZ + .001 && z < h.maxZ - .001))
                    continue;
                add('roof-slab', slot, [x, y, z], [xs[i] - xs[i - 1], .18, zs[j] - zs[j - 1]], 0, .012);
            } };
        for (const [ui, schema] of ss.entries()) {
            const unit = plan.units[ui], b = schema.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
            const aperturesHere = schema.windows.map(o => ({ ...o, unit: unit.id, floor: plan.floor, sill: .95, kind: 'window', normal: Math.abs(o.at - (o.axis === 'h' ? b.minZ : b.minX)) < .04 ? -1 : 1, source: 'villaInteriorSchema.windows' }));
            for (const o of schema.openings) {
                const ext = o.axis === 'h' ? (Math.abs(o.at - b.minZ) < .04 ? -1 : Math.abs(o.at - b.maxZ) < .04 ? 1 : 0) : (Math.abs(o.at - b.minX) < .04 ? -1 : Math.abs(o.at - b.maxX) < .04 ? 1 : 0);
                if (ext && !aperturesHere.some(w => w.axis === o.axis && Math.abs(w.at - o.at) < .04 && Math.abs(w.center - o.center) < (w.width + o.width) / 2))
                    aperturesHere.push({ ...o, unit: unit.id, floor: plan.floor, sill: 0, kind: 'door', normal: ext, source: 'villaInteriorSchema.openings' });
            }
            if (plan.floor === '1F') {
                const authored = unit.fixed?.entry, room = unit.rooms.find(r => /玄关|门厅|入户/.test(r.name)), fallback = unit.rooms.find(r => r.kind === 'living') ?? unit.rooms[0];
                let axis = 'h', at = b.maxZ, normal = 1, center = authored?.x ?? room?.x ?? fallback.x, width = authored?.width ?? 1.2;
                if (!authored && room) {
                    const f = outer(room, b).sort((a, b) => Number(b.axis === 'h') - Number(a.axis === 'h'))[0];
                    if (f) {
                        axis = f.axis;
                        at = f.at;
                        normal = f.normal;
                        center = f.center;
                        width = Math.min(1.25, f.width - .30);
                    }
                }
                center = bounded(center, (axis === 'h' ? b.minX : b.minZ) + width / 2 + .12, (axis === 'h' ? b.maxX : b.maxZ) - width / 2 - .12);
                const existing = aperturesHere.find(o => o.kind === 'door' && o.axis === axis && Math.abs(o.at - at) < .04 && Math.abs(o.center - center) < .5);
                if (!existing)
                    aperturesHere.push({ axis, at, center, width, height: 2.25, sill: 0, rooms: [room?.name ?? fallback.name], unit: unit.id, floor: plan.floor, kind: 'door', normal, source: authored ? 'fixed.entry' : 'existing entry room' });
                const entry = existing ?? aperturesHere.at(-1);
                entries.push({ unit: unit.id, x: axis === 'h' ? entry.center : at, z: axis === 'v' ? entry.center : at, nx: axis === 'v' ? normal : 0, nz: axis === 'h' ? normal : 0, width: entry.width, source: entry.source });
            }
            if (plan.floor === '1F')
                for (const r of unit.rooms.filter(r => r.kind === 'garage' || r.name === '车库')) {
                    const f = outer(r, b).sort((a, b) => b.width - a.width)[0];
                    if (!f || f.width < 2.5)
                        continue;
                    const width = Math.min(3.1, f.width - .3);
                    const existing = aperturesHere.find(o => o.axis === f.axis && Math.abs(o.at - f.at) < .04 && Math.abs(o.center - f.center) < width / 2);
                    if (existing) {
                        existing.vision = { width: existing.width, sill: existing.sill, head: existing.height };
                        existing.kind = 'garage';
                        existing.sill = 0;
                        existing.width = width;
                        existing.height = 2.4;
                        existing.source += '; garage vision panel';
                    }
                    else
                        aperturesHere.push({ axis: f.axis, at: f.at, center: f.center, width, height: 2.4, sill: 0, rooms: [r.name], unit: unit.id, floor: plan.floor, kind: 'garage', normal: f.normal, source: 'existing garage room' });
                }
            // Slabs use the exact existing room boundary and floor datum.
            add('floor-slab', 'stone', [cx, -.105, cz], [b.maxX - b.minX + .13, .20, b.maxZ - b.minZ + .13], 0, .012);
            const balconies = unit.rooms.filter(r => r.kind === 'balcony' || r.kind === 'terrace');
            const edgeThickness = (at) => ss.some((q, j) => j !== ui && Math.min(Math.abs(at - q.bounds.minX), Math.abs(at - q.bounds.maxX)) < .8) ? .065 : .175;
            const sides = [['h', b.maxZ, 1, b.minX - edgeThickness(b.minX), b.maxX + edgeThickness(b.maxX)], ['h', b.minZ, -1, b.minX - edgeThickness(b.minX), b.maxX + edgeThickness(b.maxX)], ['v', b.minX, -1, b.minZ + .065, b.maxZ - .065], ['v', b.maxX, 1, b.minZ + .065, b.maxZ - .065]];
            for (const [axis, at, normal, lo, hi] of sides) {
                const party = axis === 'v' && ss.some((q, j) => j !== ui && Math.min(Math.abs(at - q.bounds.minX), Math.abs(at - q.bounds.maxX)) < .8), thickness = party ? .13 : .24, offset = party ? 0 : .055;
                const holes = aperturesHere.filter(o => o.axis === axis && Math.abs(o.at - at) < .04).sort((a, b) => a.center - b.center);
                const openBal = balconies.flatMap(r => outer(r, b).filter(e => e.axis === axis && Math.abs(e.at - at) < .04).map(e => ({ lo: e.center - e.width / 2, hi: e.center + e.width / 2 })));
                const cuts = [lo, hi, ...holes.flatMap(o => [o.center - o.width / 2, o.center + o.width / 2]), ...openBal.flatMap(r => [r.lo, r.hi])].map(x => bounded(x, lo, hi)).sort((a, b) => a - b);
                for (let i = 1; i < cuts.length; i++) {
                    const from = cuts[i - 1], to = cuts[i];
                    if (to - from < .005)
                        continue;
                    const u = (from + to) / 2, bal = openBal.some(r => u > r.lo - .001 && u < r.hi + .001);
                    if (bal) {
                        face(axis, at, normal, u, .56, to - from, .88, .025, 'guardGlass', 'balcony-glass', 0, .03, .002);
                        face(axis, at, normal, u, 1.02, to - from, .045, .055, 'metal', 'balcony-handrail', 0, .03, .008);
                        face(axis, at, normal, u, .12, to - from, .05, .06, 'metal', 'balcony-shoe', 1, .03);
                        for (const edge of [from, to])
                            face(axis, at, normal, edge, .52, .035, 1.04, .045, 'metal', 'balcony-post', 1, .03, .005);
                        continue;
                    }
                    const o = holes.find(o => u > o.center - o.width / 2 - .001 && u < o.center + o.width / 2 + .001);
                    const wallSlot = profile.style === 'horizontal' && axis === 'h' && normal === 1 ? (fi === plans.length - 1 ? 'wood' : u > -1.53 ? 'spandrel' : 'stone') : profile.style === 'timber' || (profile.style === 'nordic' && fi > 0) ? 'wood' : 'stone';
                    if (!o)
                        face(axis, at, normal, u, height / 2, to - from, height, thickness, wallSlot, 'wall', 0, offset, .008);
                    else {
                        if (o.sill > .01)
                            face(axis, at, normal, u, o.sill / 2, to - from, o.sill, thickness, wallSlot, 'wall-sill', 0, offset);
                        if (height > o.height)
                            face(axis, at, normal, u, (o.height + height) / 2, to - from, height - o.height, thickness, wallSlot, 'wall-head', 0, offset);
                    }
                }
                for (const o of holes) {
                    if (openBal.some(r => o.center > r.lo && o.center < r.hi))
                        continue;
                    const h = o.height - o.sill, frame = .038, depth = party ? .075 : .145, front = party ? .055 : .14;
                    const put = (kind, slot, u, y, w, t, d, detail = 1, off = front) => face(axis, at, normal, u, y, w, t, d, slot, kind, detail, off);
                    if (o.kind === 'window')
                        put('window-glass', 'glass', o.center, o.sill + h / 2, o.width - .10, h - .10, .028, 0, party ? 0 : .025);
                    else if (o.kind === 'door') {
                        put('entry-door', 'wood', o.center - .10, o.height / 2, o.width - .12, o.height - .05, .075, 0, .045);
                        put('entry-vision', 'glass', o.center + o.width * .26, o.height / 2, o.width * .22, o.height - .22, .03, 1, .095);
                        put('entry-pull', 'metal', o.center + o.width * .04, 1.12, .035, .64, .05, 2, .155);
                    }
                    else {
                        put('garage-door', 'metal', o.center, o.height / 2, o.width - .10, o.height - .10, .055, 0, .03);
                        for (let y = .18; y < o.height; y += .20)
                            put('garage-seam', 'joint', o.center, y, o.width - .18, .014, .012, 2, .064);
                        const vision = o.vision ?? { width: Math.min(1.55, o.width - .4), sill: 1.35, head: 1.75 };
                        put('garage-vision', 'glass', o.center, (vision.sill + vision.head) / 2, vision.width, vision.head - vision.sill, .025, 1, .071);
                    }
                    for (const edge of [o.center - o.width / 2 + .019, o.center + o.width / 2 - .019])
                        put('window-jamb', 'metal', edge, o.sill + h / 2, frame, h, depth, 0);
                    for (const y of [o.sill + .019, o.height - .019])
                        put('window-head-sill', 'metal', o.center, y, o.width, frame, depth, 0);
                    if (o.kind === 'window') {
                        put('window-sill-drip', 'trim', o.center, o.sill - .045, o.width + .12, .065, party ? .10 : .24, 1, party ? .03 : .11);
                        if (o.width > 1.4)
                            put('window-mullion', 'metal', o.center, o.sill + h / 2, .036, h - .10, .08, 1);
                        if (profile.style === 'classical' || profile.style === 'arch') {
                            put('stone-lintel', 'trim', o.center, o.height + .09, o.width + .22, .13, .19, 1, .16);
                            for (const edge of [o.center - o.width / 2 - .07, o.center + o.width / 2 + .07])
                                put('stone-reveal', 'trim', edge, o.sill + h / 2, .075, h + .16, .19, 1, .16);
                        }
                        if (!party && profile.style === 'arch') {
                            const radius = o.width / 2 + .13;
                            add('arched-stone-surround', 'trim', axis === 'h' ? [o.center, o.height + .055, at + normal * .20] : [at + normal * .20, o.height + .055, o.center], [radius * 2, radius * .55, .18], 1, .008, axis === 'v' ? [0, Math.PI / 2, 0] : undefined, 'arch');
                        }
                        if (['lattice', 'japanese', 'bamboo', 'family', 'porch'].includes(profile.style)) {
                            for (const ratio of [.33, .66])
                                put('identity-window-mullion', profile.style === 'porch' ? 'trim' : 'wood', o.center - o.width / 2 + o.width * ratio, o.sill + h / 2, .032, h - .12, .06, 2, .19);
                            if (['family', 'porch'].includes(profile.style))
                                put('identity-window-transom', 'trim', o.center, o.sill + h * .56, o.width - .12, .035, .06, 2, .19);
                        }
                        if (!party && ['lattice', 'japanese', 'timber', 'bamboo', 'nordic', 'industrial', 'bronze', 'stone', 'pergola'].includes(profile.style)) {
                            const edge = o.center + o.width / 2 + .15;
                            if (edge + .12 < hi)
                                for (let k = 0; k < Math.min(profile.fin, 4); k++)
                                    put('window-shade-fin', ['bronze', 'stone', 'industrial'].includes(profile.style) ? 'metal' : 'wood', edge + k * .09, o.sill + h / 2, .038, h + .12, .15, 2, .24);
                        }
                    }
                }
                if (!party && plan.baseY >= 0) {
                    const finish = ['japanese', 'timber', 'bamboo', 'lattice', 'nordic', 'family', 'pergola'].includes(profile.style) ? 'wood' : 'trim';
                    if (['classical', 'porch', 'arch'].includes(profile.style)) {
                        for (const u of [lo + .28, hi - .28])
                            if (!holes.some(o => Math.abs(o.center - u) < o.width / 2 + .17))
                                face(axis, at, normal, u, height / 2, .15, height, .14, 'trim', 'classical-pilaster', 1, .23, .018);
                        for (let i = 0; i < 3; i++)
                            face(axis, at, normal, (lo + hi) / 2, height - .08 - i * .075, hi - lo, .065, .27 - i * .035, 'trim', 'stepped-cornice', 1, .20 + i * .01, .014);
                    }
                    if (['lattice', 'japanese', 'bamboo', 'family'].includes(profile.style))
                        for (const y of [height - .18, height - .34])
                            face(axis, at, normal, (lo + hi) / 2, y, hi - lo, .085, .30, finish, 'timber-eave-returns', 1, .20, .012);
                    if (['bronze', 'stone', 'industrial'].includes(profile.style)) {
                        for (const u of [lo + .20, hi - .20])
                            face(axis, at, normal, u, height / 2, profile.style === 'industrial' ? .095 : .05, height, .12, 'metal', 'vertical-structural-fin', 1, .22, .006);
                        face(axis, at, normal, (lo + hi) / 2, height - .22, hi - lo, .06, .12, 'metal', 'metal-stringcourse', 1, .22, .006);
                    }
                }
                if (profile.style === 'classical' && profile.roof === 'flat' && fi === plans.length - 1 && axis === 'h' && normal === 1) {
                    face(axis, at, normal, (lo + hi) / 2, height + .66, hi - lo, .075, .10, 'trim', 'classical-roof-balustrade', 1, .06, .008);
                    for (let u = lo + .12; u < hi; u += .36)
                        face(axis, at, normal, u, height + .405, .075, .45, .075, 'trim', 'roof-baluster', 2, .06, .012);
                    face(axis, at, normal, (lo + hi) / 2, height + .17, hi - lo, .10, .16, 'trim', 'balustrade-base', 1, .06, .008);
                }
                if (profile.style === 'horizontal' && axis === 'h' && normal === 1 && fi < plans.length - 1 && plan.baseY >= 0) {
                    for (let u = -1.53; u < hi; u += 1.38) {
                        if (holes.some(o => u > o.center - o.width / 2 - .06 && u < o.center + o.width / 2 + .06))
                            continue;
                        face(axis, at, normal, u, height / 2, .045, height - .18, .075, 'metal', 'curtainwall-mullion', 1, .22, .005);
                    }
                    for (const y of [.11, height - .2])
                        face(axis, at, normal, (hi - 1.53) / 2, y, hi + 1.53, .045, .075, 'metal', 'curtainwall-transom', 1, .22, .005);
                }
                if (!party) {
                    face(axis, at, normal, (lo + hi) / 2, height - .10, hi - lo, .13, .24, profile.style === 'bronze' ? 'metal' : 'trim', 'floor-fascia', 0, .16, .015);
                    // True recessed narrow joints and corner caps are limited to high detail.
                    for (let y = profile.course; y < height - .26; y += profile.course)
                        for (let i = 1; i < cuts.length; i++) {
                            const a = cuts[i - 1], b = cuts[i], u = (a + b) / 2;
                            if (openBal.some(r => u > r.lo && u < r.hi) || holes.some(o => u > o.center - o.width / 2 - .01 && u < o.center + o.width / 2 + .01 && y > o.sill - .03 && y < o.height + .03))
                                continue;
                            face(axis, at, normal, u, y, b - a, .009, .003, 'joint', 'stone-joint', 2, .178, .001);
                        }
                }
            }
            apertures.push(...aperturesHere);
            for (const r of balconies) {
                add('balcony-finish', 'wood', [r.x, .012, r.z], [r.w - .10, .022, r.d - .10], 1, .006);
                if (profile.style === 'pergola' && fi === plans.length - 1) {
                    for (const sx of [-1, 1])
                        for (const sz of [-1, 1])
                            add('pergola-column', 'wood', [r.x + sx * (r.w / 2 - .15), 1.18, r.z + sz * (r.d / 2 - .15)], [.11, 2.36, .11], 1, .01);
                    for (const sz of [-1, 1])
                        add('pergola-support-beam', 'wood', [r.x, 2.36, r.z + sz * (r.d / 2 - .15)], [r.w, .12, .11], 1, .01);
                    for (let i = 0; i < 6; i++)
                        add('pergola-rafter', 'wood', [r.x - r.w / 2 + .13 + i * (r.w - .26) / 5, 2.45, r.z], [.07, .12, r.d], 2, .01);
                }
            }
            const isTop = fi === plans.length - 1;
            const next = schemas[fi + 1]?.map(s => s.bounds) ?? [], balconyBounds = balconies.map(r => ({ minX: r.x - r.w / 2, maxX: r.x + r.w / 2, minZ: r.z - r.d / 2, maxZ: r.z + r.d / 2 }));
            if (isTop && profile.roof === 'flat')
                carveSlab(b, height + .04, 'trim', balconyBounds);
            else if (!isTop)
                carveSlab(b, height - .035, 'stone', [...next, ...balconyBounds]);
            if (plan.floor === '1F')
                for (const entry of entries.filter(e => e.unit === unit.id)) {
                    const axis = entry.nx ? 'v' : 'h', at = entry.nx ? entry.x : entry.z, u = entry.nx ? entry.z : entry.x, normal = entry.nx || entry.nz, canopyW = entry.width + .85, canopyY = profile.style === 'arch' ? 3.05 : 2.55, columnH = canopyY - .01, postSlot = ['arch', 'porch', 'classical'].includes(profile.style) ? 'trim' : 'wood';
                    if (profile.style === 'soft')
                        add('rounded-entry-canopy', 'trim', axis === 'h' ? [u, canopyY, at + normal * (profile.canopy / 2 + .07)] : [at + normal * (profile.canopy / 2 + .07), canopyY, u], axis === 'h' ? [canopyW, .14, profile.canopy] : [profile.canopy, .14, canopyW], 0, .015, undefined, 'roundCanopy');
                    else
                        face(axis, at, normal, u, canopyY, canopyW, .14, profile.canopy, 'trim', 'entry-canopy', 0, profile.canopy / 2 + .07, .018);
                    if (profile.style === 'family')
                        add('porch-gable', 'roof', axis === 'h' ? [u, 2.63, at + normal * (profile.canopy / 2 + .07)] : [at + normal * (profile.canopy / 2 + .07), 2.63, u], axis === 'h' ? [canopyW + .1, .32, profile.canopy + .1] : [profile.canopy + .1, .32, canopyW + .1], 1, .012, undefined, 'gable');
                    face(axis, at, normal, u, canopyY - .09, canopyW - .12, .032, profile.canopy - .08, 'wood', 'canopy-soffit', 1, profile.canopy / 2 + .08);
                    for (let i = 0; i < 3; i++)
                        face(axis, at, normal, u, .055 - i * .022, entry.width + .65 + i * .25, .07, 1.05 + i * .25, 'stone', 'entry-step', 0, .55 + i * .17, .016);
                    for (const sign of [-1, 1]) {
                        face(axis, at, normal, u + sign * (entry.width / 2 + .24), 1.65, .085, .36, .07, 'light', 'entry-luminaire', 1, .22);
                        if (profile.columns) {
                            const outside = profile.canopy - .08, along = u + sign * (canopyW / 2 - .10);
                            if (profile.style === 'arch')
                                add('round-porch-column', 'trim', axis === 'h' ? [along, columnH / 2, at + normal * outside] : [at + normal * outside, columnH / 2, along], [.16, columnH, .16], 0, .01, undefined, 'cylinder');
                            else
                                face(axis, at, normal, along, columnH / 2, .12, columnH, .12, postSlot, 'porch-column', 0, outside, .012);
                            face(axis, at, normal, along, columnH - .04, .23, .10, .23, postSlot, 'porch-capital', 1, outside, .015);
                            const x = axis === 'h' ? along : at + normal * outside, z = axis === 'v' ? along : at + normal * outside;
                            blockers.push({ x, z, hw: .085, hd: .085 });
                            face(axis, at, normal, along, .08, .19, .16, .19, 'trim', 'column-base', 1, outside);
                        }
                    }
                    if (['porch', 'family', 'classical'].includes(profile.style))
                        face(axis, at, normal, u, canopyY - .23, canopyW, .18, .12, 'wood', 'porch-beam', 1, profile.canopy - .08);
                }
        }
        // One roof per B building, separate non-overlapping gables for C units.
        if (fi === plans.length - 1 && profile.roof !== 'flat') {
            const roofBounds = profile.roof === 'hip' ? [bounds] : ss.map(s => s.bounds);
            for (const b of roofBounds) {
                const left = b.minX - (profile.roof === 'gable' && Math.abs(b.minX - bounds.minX) > .1 ? .035 : profile.eave), right = b.maxX + (profile.roof === 'gable' && Math.abs(b.maxX - bounds.maxX) > .1 ? .035 : profile.eave);
                const w = right - left, d = b.maxZ - b.minZ + profile.eave * 2, cx = (left + right) / 2, cz = (b.minZ + b.maxZ) / 2;
                add('roof', 'roof', [cx, height + .08, cz], [w, profile.roofRise, d], 0, .008, undefined, profile.roof);
                if (['porch', 'classical'].includes(profile.style)) {
                    for (const sign of [-1, 1]) {
                        const x = cx + sign * w * .23, z = cz - d * .14, roofSurface = height + .08 + profile.roofRise * Math.min(1 - Math.abs(z - cz) / (d / 2), (w / 2 - Math.abs(x - cx)) / (Math.min(w, d) / 2));
                        add('roof-exhaust-stack', 'stone', [x, roofSurface + .34, z], [.46, .90, .48], 1, .014);
                        add('chimney-flashing', 'metal', [x, roofSurface + .05, z], [.60, .12, .64], 1, .01);
                        add('chimney-cap', 'trim', [x, roofSurface + .81, z], [.64, .12, .64], 1, .015);
                        add('chimney-flue', 'joint', [x, roofSurface + .70, z], [.24, .18, .26], 1, .006);
                    }
                }
                // Eaves and gutters are closed around the complete roof footprint.
                for (const sign of [-1, 1]) {
                    add('eave-front-back', 'wood', [cx, height + .035, cz + sign * d / 2], [w, .13, .12], 0, .012);
                    add('gutter', 'metal', [cx, height + .10, cz + sign * (d / 2 + .025)], [w, .075, .09], 1, .012);
                    add('eave-side', 'wood', [cx + sign * w / 2, height + .035, cz], [.12, .13, d - .12], 0, .012);
                }
                add('roof-ridge', 'metal', [cx, height + profile.roofRise + .11, cz], [profile.roof === 'hip' ? Math.max(.6, w - d) : w, .09, .13], 1, .02);
                const rows = Math.ceil(d / .55);
                for (let i = 1; i < rows; i++) {
                    const z = cz - d / 2 + i * d / rows, roofY = profile.roofRise * (1 - Math.abs(z - cz) / (d / 2));
                    if (profile.roof === 'gable')
                        add('roof-course', 'roof', [cx, height + .087 + roofY, z], [w, .022, .04], 2, .006);
                }
            }
        }
        return { key: plan.floor, baseY: plan.baseY, height, parts, apertures, bounds };
    });
    // Segmented downpipes follow each real floor corner, including setbacks.
    for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (f.baseY < 0)
            continue;
        for (const sign of [-1, 1]) {
            const x = sign < 0 ? f.bounds.minX - .19 : f.bounds.maxX + .19, z = f.bounds.minZ - .19;
            f.parts.push({ id: building.id + '/' + f.key + '/drain/' + sign, kind: 'downpipe', slot: 'metal', shape: 'cylinder', p: [x, (f.height + .10) / 2, z], s: [.055, f.height + .10, .055], detail: 1, bevel: .004 });
            if (i > 0 && floors[i - 1].baseY >= 0) {
                const prev = floors[i - 1], px = sign < 0 ? prev.bounds.minX - .19 : prev.bounds.maxX + .19, pz = prev.bounds.minZ - .19;
                const dx = x - px, dz = z - pz, length = Math.hypot(dx, dz);
                if (length > .02)
                    f.parts.push({ id: building.id + '/' + f.key + '/drain-elbow/' + sign, kind: 'drain-elbow', slot: 'metal', shape: 'box', p: [(x + px) / 2, .02, (z + pz) / 2], s: [length + .055, .055, .055], r: [0, -Math.atan2(dz, dx), 0], detail: 1, bevel: .01 });
            }
        }
    }
    for (const f of floors) {
        const seen = new Set();
        f.parts = f.parts.filter(p => { const key = JSON.stringify([p.shape, p.slot, p.p.map(v => +v.toFixed(6)), p.s.map(v => +v.toFixed(6)), p.r]); if (seen.has(key))
            return false; seen.add(key); return true; });
    }
    const top = floors.at(-1);
    return { id: building.id, type: building.type, profile, floors, entries, blockers, height: Math.max(top.baseY + top.height + profile.roofRise + .20, ...top.parts.map(p => top.baseY + p.p[1] + (['hip', 'gable', 'arch'].includes(p.shape) ? p.s[1] : p.s[1] / 2))) + .01, version: 2 };
}
