import { redesignFloor } from './redesignFloor.js';
import { normalizeVillaPlan } from './normalizeVillaPlan.js';
import { samplePlan } from './samplePlans.js';
import { planOf } from './buildingPlans.js';
import { generateLayout } from './layout.js';
export const ROOM_COLORS = {
    living: 0xd8c4a0,
    family: 0xd0bb9a,
    dining: 0xcdb894,
    kitchen: 0xe0bb8b,
    bedroom: 0xa9c2d8,
    bath: 0x86c1d3,
    study: 0xbfb79f,
    balcony: 0x9dbd88,
    terrace: 0x8fb37c,
    hall: 0xb9bfc1,
    stair: 0xa9b0b3,
    storage: 0x9aa1a4,
    garage: 0x8f979b,
    cloak: 0xc3b2c7,
    laundry: 0xa8bdb9,
    basement: 0x8b9497,
};
export const ROOM_KIND_LABEL = {
    living: '客厅',
    family: '家庭厅',
    dining: '餐厅',
    kitchen: '厨房',
    bedroom: '卧室',
    bath: '卫生间',
    study: '书房',
    balcony: '阳台',
    terrace: '露台',
    hall: '玄关 / 走廊',
    stair: '楼梯',
    storage: '储藏',
    garage: '车库',
    cloak: '衣帽间',
    laundry: '家政',
    basement: '地下室',
};
const room = (name, kind, x, z, w, d) => ({
    name,
    kind,
    x,
    z,
    w,
    d,
});
export const roomArea = (r) => Math.round(r.w * r.d);
/** 左右镜像（用于双拼/联排的第二户） */
function mirrorRooms(rooms) {
    return rooms.map((r) => ({ ...r, x: -r.x }));
}
// --------------------------------------------------------------- A 型：整栋一户
const A_B1 = [
    room('影音室', 'basement', -3.6, 1.2, 7.0, 6.0),
    room('酒窖', 'basement', 4.4, 1.2, 3.6, 4.2),
    room('健身房', 'basement', -3.2, -4.6, 6.2, 3.6),
    room('设备间', 'storage', 3.6, -4.6, 4.4, 3.6),
    room('楼梯厅', 'stair', 0.2, -1.2, 2.8, 3.0),
];
const A_1F = [
    room('客厅', 'living', -4.6, 1.6, 8.0, 6.2),
    room('餐厅', 'dining', -4.6, -4.2, 5.4, 4.0),
    room('厨房', 'kitchen', 0.2, -4.2, 3.2, 4.0),
    room('玄关', 'hall', -4.6, 5.8, 6.0, 1.6),
    room('家庭厅', 'family', 1.2, 4.4, 3.2, 3.2),
    room('书房', 'study', 6.6, 1.4, 3.4, 4.4),
    room('客卫', 'bath', 6.4, -4.4, 2.6, 2.6),
    room('楼梯', 'stair', 3.1, -4.4, 2.4, 2.8),
];
const A_2F = [
    room('主卧', 'bedroom', -5.0, 1.8, 7.0, 6.4),
    room('主卫', 'bath', 1.4, 4.4, 3.6, 3.0),
    room('衣帽间', 'cloak', 1.4, 1.0, 3.6, 3.2),
    room('次卧', 'bedroom', -4.6, -3.8, 6.0, 4.2),
    room('走廊', 'hall', 1.8, -3.2, 2.2, 4.4),
    room('儿童房', 'bedroom', 5.8, -1.2, 4.4, 4.4),
    room('卫生间', 'bath', 5.8, -5.2, 4.4, 3.0),
    room('阳台', 'balcony', 0.4, 6.4, 5.0, 1.0),
];
const A_3F = [
    room('茶室', 'study', -1.4, -1.7, 6.6, 4.6),
    room('卫生间', 'bath', -4.2, 2.6, 2.2, 2.6),
    room('露台', 'terrace', 2.6, 3.4, 6.6, 2.6),
    room('楼梯', 'stair', 3.8, -3.4, 2.4, 2.6),
];
// --------------------------------------------------------------- B 型：双拼（左右两户）
const B_UNIT_B1 = [
    room('储藏', 'storage', -1.4, 0.4, 3.4, 4.0),
    room('设备间', 'storage', 1.8, 0.4, 2.4, 3.2),
    room('活动室', 'basement', 0.2, -4.2, 5.2, 3.6),
];
const B_UNIT_1F = [
    room('客厅', 'living', 0.8, 0.6, 6.0, 5.0),
    room('餐厅', 'dining', -1.9, -3.8, 3.8, 3.6),
    room('厨房', 'kitchen', 2.0, -3.8, 3.4, 3.6),
    room('玄关', 'hall', 1.0, 4.6, 2.6, 2.4),
    room('客卫', 'bath', -2.6, 4.6, 2.0, 2.4),
    room('楼梯', 'stair', 3.1, 4.4, 1.2, 2.8),
];
const B_UNIT_2F = [
    room('主卧', 'bedroom', 0.5, 1.6, 6.2, 5.2),
    room('主卫', 'bath', 2.6, 5.2, 2.0, 1.6),
    room('衣帽间', 'cloak', 0.4, 5.2, 2.2, 1.6),
    room('次卧', 'bedroom', -1.2, -3.6, 4.6, 4.0),
    room('卫生间', 'bath', 2.4, -3.4, 2.4, 3.0),
    room('阳台', 'balcony', 0.4, 6.1, 5.0, 1.0),
    room('楼梯', 'stair', 3.85, 4.9, 0.9, 1.4),
];
// --------------------------------------------------------------- C 型：联排（左右两户）
const C_UNIT_1F = [
    room('客厅', 'living', 0.0, 1.2, 4.8, 5.0),
    room('餐厅', 'dining', -1.4, -3.4, 3.4, 3.6),
    room('厨房', 'kitchen', 1.8, -3.4, 2.2, 3.6),
    room('玄关', 'hall', -1.6, 4.9, 2.2, 1.6),
    room('客卫', 'bath', 1.8, 4.9, 2.4, 1.6),
    room('楼梯', 'stair', 3.2, -0.6, 1.2, 2.4),
];
const C_UNIT_2F = [
    room('主卧', 'bedroom', 0.0, 1.4, 4.6, 4.8),
    room('主卫', 'bath', 2.2, 4.6, 1.8, 1.4),
    room('衣帽间', 'cloak', 2.9, 1.9, 1.4, 2.0),
    room('次卧', 'bedroom', -1.2, -3.0, 3.8, 3.6),
    room('卫生间', 'bath', 2.0, -3.0, 1.8, 2.4),
    room('阳台', 'balcony', 0.0, 5.8, 4.6, 0.8),
    room('楼梯', 'stair', 3.9, 4.2, 0.8, 1.4),
];
function pairUnits(aId, aName, bId, bName, template, offset) {
    const shift = (rooms, dx, mirror) => (mirror ? mirrorRooms(rooms) : rooms).map((r) => ({ ...r, x: r.x + dx }));
    return [
        { id: aId, name: aName, rooms: shift(template, offset, false) },
        { id: bId, name: bName, rooms: shift(template, -offset, true) },
    ];
}
export const INTERIORS = {
    A: [
        { floor: 'B1', baseY: -3.4, units: [{ id: 'whole', name: '整栋', rooms: A_B1 }], note: '地下娱乐与设备层' },
        { floor: '1F', baseY: 0, units: [{ id: 'whole', name: '整栋', rooms: A_1F }], note: '会客、餐厨与家庭起居' },
        { floor: '2F', baseY: 3.8, units: [{ id: 'whole', name: '整栋', rooms: A_2F }], note: '主卧套房与儿童房' },
        { floor: '3F', baseY: 7.4, units: [{ id: 'whole', name: '整栋', rooms: A_3F }], note: '茶室与环绕露台' },
    ],
    B: [
        { floor: 'B1', baseY: -3.0, units: pairUnits('east', '东户', 'west', '西户', B_UNIT_B1, 3.75), note: '两户独立的地下储藏' },
        { floor: '1F', baseY: 0, units: pairUnits('east', '东户', 'west', '西户', B_UNIT_1F, 3.75), note: '双拼两户，客厅朝南' },
        { floor: '2F', baseY: 3.5, units: pairUnits('east', '东户', 'west', '西户', B_UNIT_2F, 3.75), note: '两户主卧套房' },
    ],
    C: [
        { floor: '1F', baseY: 0, units: pairUnits('a', '01 户', 'b', '02 户', C_UNIT_1F, 3.25), note: '联排两户，前院入户' },
        { floor: '2F', baseY: 3.3, units: pairUnits('a', '01 户', 'b', '02 户', C_UNIT_2F, 3.3), note: '两户卧室层' },
    ],
};
export function floorPlanOf(type, floor) {
    return INTERIORS[type].find((f) => f.floor === floor);
}
export function unitArea(unit) {
    return unit.rooms.reduce((sum, r) => sum + roomArea(r), 0);
}
function hashText(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
const variantCache = new Map();
/** 同一户型在不同楼栋做左右镜像，形成不同的室内布局（平面、室内、面积保持一致） */
const THIRD_NOTE = {
    A: '顶层书房与露台',
    B: '顶层休闲与客卧',
    C: '顶层书房与露台',
};
function thirdFloorBase(type) {
    if (type === 'B') {
        return {
            floor: '3F',
            baseY: 6.7,
            height: 3.0,
            units: pairUnits('east', '东户', 'west', '西户', B_UNIT_2F, 3.75),
            note: THIRD_NOTE.B,
        };
    }
    if (type === 'C') {
        return {
            floor: '3F',
            baseY: 6.3,
            height: 3.0,
            units: pairUnits('a', '01 户', 'b', '02 户', C_UNIT_2F, 3.25),
            note: THIRD_NOTE.C,
        };
    }
    return undefined;
}
function basePlanOf(type, floor) {
    return floorPlanOf(type, floor) ?? (floor === '3F' ? thirdFloorBase(type) : undefined);
}
function applyProgram(_type, buildingId, floor, base) {
    const program = planOf(buildingId).floorsProgram[floor];
    if (!program)
        return base;
    const units = base.units.map((unit) => {
        const rooms = [];
        for (const original of unit.rooms) {
            if (program.remove?.includes(original.name))
                continue;
            rooms.push({ ...original, name: program.rename?.[original.name] ?? original.name });
        }
        if (program.add)
            rooms.push(...program.add.map((room) => ({ ...room })));
        return { ...unit, rooms };
    });
    return { ...base, units };
}
function legacyFloorPlanFor(building, floor) {
    const fixed = samplePlan(building.id, floor);
    if (fixed)
        return normalizeVillaPlan(building.id, building.type, fixed);
    const plan = planOf(building.id);
    if (!plan.floors.includes(floor))
        return undefined;
    const base = basePlanOf(building.type, floor);
    if (!base)
        return undefined;
    const key = building.id + '|' + floor;
    const cachedPlan = variantCache.get(key);
    if (cachedPlan)
        return cachedPlan;
    const programmed = applyProgram(building.type, building.id, floor, base);
    // B1 保留原有地下层布局；地上楼层按每栋独立种子重新切分墙体
    const units = programmed.units.map((unit) => {
        if (floor === 'B1') {
            if (hashText(building.id + unit.id) % 2 === 0)
                return unit;
            return {
                ...unit,
                rooms: unit.rooms.map((room) => ({ ...room, x: -room.x })),
            };
        }
        const isWhole = unit.id === 'whole';
        let width = 17.4;
        let depth = 13.0;
        let anchor = 0;
        if (building.type === 'A') {
            if (floor === '3F') {
                width = 13.2;
                depth = 9.6;
            }
        }
        else if (building.type === 'B') {
            width = 6.9;
            depth = 10.9;
            anchor = unit.id === 'east' ? 3.75 : -3.75;
        }
        else {
            width = 6.0;
            depth = 10.0;
            anchor = unit.id === 'a' ? 3.25 : -3.25;
        }
        const layout = generateLayout(unit.rooms, width, depth, `${building.id}|${floor}|${unit.id}`);
        return {
            ...unit,
            rooms: layout.map((room) => ({ ...room, x: room.x + (isWhole ? 0 : anchor) })),
        };
    });
    const result = normalizeVillaPlan(building.id, building.type, { ...programmed, units });
    variantCache.set(key, result);
    return result;
}
/** 某层是否做了左右镜像（用于统一数据记录） */
export function isMirrored(building, floor) {
    const base = basePlanOf(building.type, floor);
    const plan = floorPlanFor(building, floor);
    if (!base || !plan)
        return false;
    return base.units.some((unit, index) => {
        const other = plan.units[index];
        if (!other || unit.rooms.length === 0 || other.rooms.length === 0)
            return false;
        return Math.abs(unit.rooms[0].x - other.rooms[0].x) > 0.01;
    });
}
const redesigned = new Map();
export function floorPlanFor(building, floor) { const key = building.id + "|" + floor; const cached = redesigned.get(key); if (cached)
    return cached; const source = legacyFloorPlanFor(building, floor); if (!source)
    return; const result = redesignFloor(building.id, building.type, source); const keys = planOf(building.id).floors, index = keys.indexOf(floor); const next = keys[index + 1] ? legacyFloorPlanFor(building, keys[index + 1]) : undefined, prev = keys[index - 1] ? legacyFloorPlanFor(building, keys[index - 1]) : undefined; for (const u of result.units)
    if (u.fixed) {
        u.fixed.stair.rise = next ? next.baseY - source.baseY : null;
        u.fixed.stair.drop = prev ? source.baseY - prev.baseY : null;
    } redesigned.set(key, result); return result; }
