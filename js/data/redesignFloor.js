/** Authored six-zone plans, no seeded subdivision. Envelope and stair axes stay fixed. */
export function redesignFloor(id, type, source) {
    const units = source.units.map((old) => {
        const rs = old.rooms, b = old.fixed?.bounds ?? { minX: Math.min(...rs.map(r => r.x - r.w / 2)), maxX: Math.max(...rs.map(r => r.x + r.w / 2)), minZ: Math.min(...rs.map(r => r.z - r.d / 2)), maxZ: Math.max(...rs.map(r => r.z + r.d / 2)) };
        const original = rs.find(r => r.kind === 'stair'), st = old.fixed?.stair;
        const core = { x: st?.x ?? original.x, z: st?.z ?? original.z, w: st?.w ?? original.w, d: st?.d ?? original.d };
        const front = core.z + core.d / 2, hallEnd = front + 1.25, rooms = [];
        const add = (name, kind, x0, x1, z0, z1) => { if (x1 - x0 < .65 || z1 - z0 < .65)
            return; rooms.push({ name, kind, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }); };
        // Keep service spaces behind the 1.25m landing, and the entire front facade for living/bedrooms.
        add('楼梯厅', 'hall', b.minX, b.maxX, front, hallEnd);
        let split = b.minX + (b.maxX - b.minX) * (type === 'A' ? .61 : .56);
        const ground = source.floor === '1F', basement = source.floor === 'B1';
        if (ground && old.fixed?.entry && Math.abs(old.fixed.entry.x - split) < .8)
            split = Math.max(b.minX + 2.5, Math.min(b.maxX - 2.5, old.fixed.entry.x - .85));
        add(ground ? '客厅' : basement ? '家庭影音厅' : '主卧', '' + (ground ? 'living' : basement ? 'family' : 'bedroom'), b.minX, split, hallEnd, b.maxZ);
        add(ground ? '餐厅' : basement ? '休闲书房' : '次卧', ground ? 'dining' : basement ? 'study' : 'bedroom', split, b.maxX, hallEnd, b.maxZ);
        const left = core.x - core.w / 2, right = core.x + core.w / 2;
        // Select the broad service wing. A narrow remainder becomes a fitted storage recess.
        const wings = [[b.minX, left], [right, b.maxX]];
        for (const [a, c] of wings) {
            const width = c - a;
            if (width < 1.1)
                continue;
            if (width >= 2.8) {
                const mid = c - Math.max(1.4, width * .36);
                add(ground ? '厨房' : basement ? '储藏室' : '书房', ground ? 'kitchen' : basement ? 'storage' : 'study', a, mid, b.minZ, front);
                add('卫生间', 'bath', mid, c, b.minZ, front);
            }
            else
                add(width >= 1.8 ? '衣帽间' : '收纳间', width >= 1.8 ? 'cloak' : 'storage', a, c, b.minZ, front);
        }
        add('独立楼梯', 'stair', left, right, core.z - core.d / 2, front);
        const rear = core.z - core.d / 2;
        // Distinguish service wings without moving any wall, opening or room boundary.
        for (const name of new Set(rooms.map(r => r.name))) {
            const same = rooms.filter(r => r.name === name).sort((a, b) => b.w * b.d - a.w * a.d);
            for (const [i, r] of same.slice(1).entries()) {
                if (r.kind === 'kitchen') {
                    r.name = '家政备餐间' + (i ? ' ' + (i + 1) : '');
                    r.kind = 'laundry';
                }
                else if (r.kind === 'study')
                    r.name = '静读室' + (i ? ' ' + (i + 1) : '');
                else if (r.kind === 'bath')
                    r.name = '客卫' + (i ? ' ' + (i + 1) : '');
                else
                    r.name = name + '·辅助' + (i + 1);
            }
        }
        const openings = [];
        for (let i = 0; i < rooms.length; i++)
            for (let j = i + 1; j < rooms.length; j++) {
                const a = rooms[i], c = rooms[j], publicPair = ground && ['living', 'dining', 'hall'].includes(a.kind) && ['living', 'dining', 'hall'].includes(c.kind);
                for (const axis of ['h', 'v']) {
                    const av = axis === 'h' ? a.z : a.x, cv = axis === 'h' ? c.z : c.x, ah = (axis === 'h' ? a.d : a.w) / 2, ch = (axis === 'h' ? c.d : c.w) / 2;
                    if (Math.abs(Math.abs(av - cv) - ah - ch) > .02)
                        continue;
                    const ac = axis === 'h' ? a.x : a.z, cc = axis === 'h' ? c.x : c.z, as = (axis === 'h' ? a.w : a.d) / 2, cs = (axis === 'h' ? c.w : c.d) / 2, lo = Math.max(ac - as, cc - cs), hi = Math.min(ac + as, cc + cs);
                    if (hi - lo < 1.02)
                        continue;
                    const width = publicPair ? hi - lo - .20 : Math.min(1.05, hi - lo - .16);
                    openings.push({ id: id + '/' + source.floor + '/' + old.id + '/' + i + '-' + j, axis, at: av + Math.sign(cv - av) * ah, center: (lo + hi) / 2, width, height: publicPair ? 2.6 : 2.2, rooms: [a.name, c.name], kind: 'opening' });
                }
            }
        const entry = old.fixed?.entry ?? { x: (b.minX + split) / 2, z: b.maxZ, width: 1.2, spawnZ: b.maxZ - .8 };
        if (ground)
            openings.push({ id: id + '/' + old.id + '/entry', axis: 'h', at: b.maxZ, center: entry.x, width: entry.width, height: 2.25, rooms: ['客厅'], kind: 'entry' });
        return { ...old, rooms, fixed: { buildingId: id, sourcePage: 0, bounds: b, openings, entry, stair: { id: id + '/' + old.id + '/stair', ...core, rise: st?.rise ?? null, drop: st?.drop ?? null, front, back: rear, landing: .65, rearLanding: .55, gap: .18 } } };
    });
    return { ...source, buildingId: id, fixed: true, units, note: id + ' · ' + source.floor + ' · 宽厅开放布局 / 固定楼梯轴线 / 1.25m通行带' };
}
