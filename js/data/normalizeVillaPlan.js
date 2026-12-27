/** Align the generic stair core in source data so every consumer sees the same footprint. */
export function normalizeVillaPlan(id, type, plan) {
    if (plan.fixed)
        return { ...plan, buildingId: id };
    const units = plan.units.map(unit => {
        let rooms = unit.rooms.map(r => ({ ...r, kind: /书房|书斋/.test(r.name) ? 'study' : /客房|客卧|儿童房/.test(r.name) ? 'bedroom' : r.kind }));
        const sign = unit.id === 'east' || unit.id === 'b' ? 1 : unit.id === 'west' || unit.id === 'a' ? -1 : 0;
        if (sign) {
            const mean = (Math.min(...rooms.map(r => r.x - r.w / 2)) + Math.max(...rooms.map(r => r.x + r.w / 2))) / 2;
            if (mean * sign < 0)
                rooms = rooms.map(r => ({ ...r, x: -r.x }));
        }
        const x = type === 'A' ? 4.5 : type === 'B' ? (sign > 0 ? 5.6 : -1.9) : (sign > 0 ? 4.7 : -1.8), z = type === 'A' ? -2.65 : -2.5, w = type === 'A' ? 2.4 : 1.8, d = type === 'A' ? 3.6 : 3.4;
        const core = { x, z, w, d };
        const out = [];
        // Keep each original room's principal remainder, without letting rooms cross the common core.
        for (const r of rooms) {
            if (r.kind === 'stair')
                continue;
            const ox = Math.min(r.x + r.w / 2, x + w / 2) - Math.max(r.x - r.w / 2, x - w / 2), oz = Math.min(r.z + r.d / 2, z + d / 2) - Math.max(r.z - r.d / 2, z - d / 2);
            if (ox <= .02 || oz <= .02) {
                out.push(r);
                continue;
            }
            const bounds = { a: r.x - r.w / 2, b: r.x + r.w / 2, c: r.z - r.d / 2, e: r.z + r.d / 2 };
            const candidates = [{ ...r, x: (bounds.a + x - w / 2) / 2, w: x - w / 2 - bounds.a }, { ...r, x: (x + w / 2 + bounds.b) / 2, w: bounds.b - x - w / 2 }, { ...r, z: (bounds.c + z - d / 2) / 2, d: z - d / 2 - bounds.c }, { ...r, z: (z + d / 2 + bounds.e) / 2, d: bounds.e - z - d / 2 }].filter(c => c.w >= .78 && c.d >= .72 && c.w <= r.w + .01 && c.d <= r.d + .01).sort((a, b) => b.w * b.d - a.w * a.d);
            const comfortable = candidates.find(c => Math.min(c.w, c.d) >= (r.kind === 'bath' ? 1.12 : r.kind === 'bedroom' ? 1.1 : .9));
            if (comfortable) {
                candidates.splice(candidates.indexOf(comfortable), 1);
                candidates.unshift(comfortable);
            }
            const oldCore = rooms.find(s => s.kind === 'stair' && Math.min(s.x + s.w / 2, x + w / 2) - Math.max(s.x - s.w / 2, x - w / 2) < .05);
            if (r.kind === 'bedroom' && candidates[0] && Math.min(candidates[0].w, candidates[0].d) < 1.05 && oldCore) {
                const left = oldCore.x - oldCore.w / 2, right = oldCore.x + oldCore.w / 2;
                const a = oldCore.x < x ? left : x + w / 2 + .14, b = oldCore.x < x ? x - w / 2 - .14 : right;
                out.push({ ...r, x: (a + b) / 2, z: oldCore.z, w: b - a, d: oldCore.d });
            }
            else if (candidates.length)
                out.push(candidates[0]);
            else if (r.kind === 'hall')
                out.push(r);
            else
                out.push({ ...r, x: r.x < x ? x - w / 2 - r.w / 2 - .08 : x + w / 2 + r.w / 2 + .08 });
        }
        // Reclaim the former stair strip for usable C-home service rooms, rather than leaving a narrow residual bath.
        if (type === 'C')
            for (const r of out) {
                if (r.z + r.d / 2 > -.5 || r.kind === 'stair')
                    continue;
                const left = Math.min(...rooms.map(q => q.x - q.w / 2)), right = Math.max(...rooms.map(q => q.x + q.w / 2));
                if (r.x < x) {
                    const edge = x - w / 2;
                    r.x = (left + edge) / 2;
                    r.w = edge - left;
                }
                else if (r.x > x) {
                    const edge = x + w / 2;
                    r.x = (edge + right) / 2;
                    r.w = right - edge;
                }
            }
        out.push({ name: '独立楼梯厅', kind: 'stair', ...core });
        return { ...unit, rooms: out };
    });
    return { ...plan, buildingId: id, units };
}
