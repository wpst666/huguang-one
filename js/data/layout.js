import { mulberry32 } from '../core/utils.js';
/**
 * 房间布局生成器（走廊式）
 * 参考 OpenPlan3D / floorplan-3d 的组织方式：先有走廊，再由房间围绕走廊排布，
 * 保证每个房间都能通过门洞进入走廊，而不是把所有矩形随机拼在一起。
 */
const WEIGHTS = {
    living: 2.2,
    family: 1.8,
    dining: 1.5,
    kitchen: 1.3,
    bedroom: 1.7,
    bath: 0.8,
    study: 1.2,
    balcony: 0.8,
    terrace: 1.2,
    hall: 0.9,
    stair: 0.8,
    storage: 0.7,
    garage: 1.6,
    cloak: 0.8,
    laundry: 0.7,
    basement: 1.5,
};
function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
const weightOf = (room) => WEIGHTS[room.kind] ?? 1;
export function generateLayout(rooms, width, depth, seedText) {
    if (rooms.length === 0)
        return [];
    const rng = mulberry32(hash(seedText));
    // 中央走廊：所有房间围绕它布置，保证可达性
    const corridorDepth = Math.min(1.5, Math.max(1.15, depth * 0.11));
    const corridorItem = rooms.find((room) => room.name === '走廊');
    const rest = rooms.filter((room) => room.name !== '走廊');
    const corridor = {
        ...(corridorItem ?? { name: '走廊', kind: 'hall' }),
        x: 0,
        z: 0,
        w: width - 0.16,
        d: corridorDepth,
    };
    const result = [corridor];
    const north = rest.slice(0, Math.ceil(rest.length / 2));
    const south = rest.slice(Math.ceil(rest.length / 2));
    const stripDepth = (depth - corridorDepth) / 2;
    const splitStrip = (x, z, w, d, items) => {
        const split = (rx, rz, rw, rd, list) => {
            if (list.length === 1) {
                result.push({ ...list[0], x: rx, z: rz, w: rw, d: rd });
                return;
            }
            const total = list.reduce((sum, item) => sum + weightOf(item), 0);
            let acc = 0;
            let index = 1;
            for (let i = 0; i < list.length - 1; i += 1) {
                acc += weightOf(list[i]);
                index = i + 1;
                if (acc >= total * 0.5)
                    break;
            }
            index = Math.max(1, Math.min(list.length - 1, index));
            const first = list.slice(0, index);
            const second = list.slice(index);
            const share = first.reduce((sum, item) => sum + weightOf(item), 0) / total;
            let ratio = Math.max(0.3, Math.min(0.7, share + (rng() - 0.5) * 0.12));
            let alongX = rw >= rd;
            if (rw / rd > 1.5)
                alongX = true;
            if (rd / rw > 1.5)
                alongX = false;
            if (alongX) {
                const cut = Math.max(2.0, Math.min(rw - 2.0, rw * ratio));
                ratio = cut / rw;
                const firstW = rw * ratio;
                const secondW = rw - firstW;
                split(rx - rw / 2 + firstW / 2, rz, firstW, rd, first);
                split(rx + rw / 2 - secondW / 2, rz, secondW, rd, second);
            }
            else {
                const cut = Math.max(2.0, Math.min(rd - 2.0, rd * ratio));
                ratio = cut / rd;
                const firstD = rd * ratio;
                const secondD = rd - firstD;
                split(rx, rz - rd / 2 + firstD / 2, rw, firstD, first);
                split(rx, rz + rd / 2 - secondD / 2, rw, secondD, second);
            }
        };
        split(x, z, w, d, items);
    };
    if (north.length > 0)
        splitStrip(0, corridorDepth / 2 + stripDepth / 2, width - 0.16, stripDepth, north);
    if (south.length > 0)
        splitStrip(0, -corridorDepth / 2 - stripDepth / 2, width - 0.16, stripDepth, south);
    return result;
}
