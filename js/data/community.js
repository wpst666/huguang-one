/**
 * 第1周交付：统一数据结构
 * ------------------------------------------------------------------
 * 楼栋编号 / 户型 / 建筑面积 / 楼层 / 朝向·景观 / 销售状态 全部收敛到
 * 一个 Building 结构里，后续（选房、筛选、楼层分解、一房一景）都只读它，
 * 避免"场景里一套数据、UI 里一套数据"。
 */
export const WORLD = {
    minX: -380,
    maxX: 310,
    minZ: -280,
    maxZ: 292,
};
export const GARDEN = { x: 5, z: 88, plaza: 26, ring: 35 };
export const ENTRANCE = { x: 35, z: -193 };
export const PARKING = { x: -205, z: -178, w: 30, d: 18 };
export const CLUBHOUSE = { x: 86, z: 124, w: 24, d: 14 };
export const CLUB_POOL = { x: 86, z: 105, w: 15, d: 5.5 };
export const SUN_DIRECTION = [-0.68, 0.52, 0.52];
/** 湖面轮廓（XZ 平面，逆时针），由 CatmullRom 平滑后使用 */
export const LAKE_OUTLINE = [
    [-160, -86],
    [-132, -112],
    [-98, -108],
    [-68, -88],
    [-52, -50],
    [-48, -4],
    [-52, 40],
    [-64, 78],
    [-86, 108],
    [-116, 114],
    [-142, 94],
    [-158, 56],
    [-164, 10],
    [-162, -46],
];
/** 滨湖步道中心线 */
export const PROMENADE = [
    [-36, -92],
    [-33, -56],
    [-34, -20],
    [-37, 14],
    [-43, 48],
    [-52, 76],
    [-66, 96],
];
export const ROADS = [
    { id: 'entry-north-v7', from: [60, 205], to: [60, 145], width: 9 },
    { id: 'entry-southwest', from: [-245, -205], to: [-245, -145], width: 10 },
    { id: 'entry-south-main', from: [35, -205], to: [35, -145], width: 9 },
    { id: 'south-loop', from: [-245, -145], to: [115, -145], width: 8.5 },
    { id: 'west-loop', from: [-205, -145], to: [-205, 145], width: 8 },
    { id: 'north-loop', from: [-205, 145], to: [115, 145], width: 8.5 },
    { id: 'east-loop', from: [115, -145], to: [115, 145], width: 8 },
    { id: 'garden-north', from: [5, 145], to: [5, 123], width: 8 },
    { id: 'garden-south', from: [5, 53], to: [5, -145], width: 8 },
    { id: 'south-services', from: [5, -110], to: [115, -110], width: 7 },
    { id: 'east-service-link', from: [115, -25], to: [192, -25], width: 7 },
    { id: 'garage-spur', from: [115, -145], to: [160, -145], width: 7 },
    { id: 'garage-south', from: [160, -205], to: [160, -188], width: 7 },
    { id: 'garage-ramp', from: [160, -188], to: [160, -158], width: 7 },
    { id: 'garage-north', from: [160, -158], to: [160, -145], width: 7 },
];
/** 项目红线外围的城市道路，与 16 栋内部道路共用同一坐标系。 */
export const EXTERNAL_ROADS = [
    { id: 'city-north', from: [-280, 205], to: [242, 205], width: 13 },
    { id: 'city-east', from: [192, 205], to: [192, -225], width: 14 },
    { id: 'city-south', from: [-280, -205], to: [242, -205], width: 12 },
    { id: 'city-west', from: [-280, 205], to: [-280, -205], width: 11 },
];
export const TYPE_META = {
    A: {
        key: 'A',
        name: '临湖独栋',
        en: 'LAKESIDE VILLA',
        tagline: '三面采光 · 一线湖景',
        area: 286,
        floors: ['B1', '1F', '2F', '3F'],
        color: 0x6fd8ee,
        colorCss: '#6fd8ee',
    },
    B: {
        key: 'B',
        name: '湖景双拼',
        en: 'GARDEN TWIN',
        tagline: '南北双院 · 坡屋顶',
        area: 218,
        floors: ['B1', '1F', '2F'],
        color: 0xe3b96f,
        colorCss: '#e3b96f',
    },
    C: {
        key: 'C',
        name: '林间联排',
        en: 'FOREST TOWNHOUSE',
        tagline: '前后花园 · 轻奢尺度',
        area: 176,
        floors: ['1F', '2F'],
        color: 0x8fd9a8,
        colorCss: '#8fd9a8',
    },
};
export const FLOOR_PLAN = {
    A: [
        { key: 'B1', use: '影音室 · 酒窖' },
        { key: '1F', use: '客厅 · 餐厅 · 厨房' },
        { key: '2F', use: '主卧 · 儿童房' },
        { key: '3F', use: '茶室 · 露台' },
    ],
    B: [
        { key: 'B1', use: '储藏 · 设备间' },
        { key: '1F', use: '客厅 · 餐厅' },
        { key: '2F', use: '主卧 · 书房' },
    ],
    C: [
        { key: '1F', use: '客厅 · 餐厅' },
        { key: '2F', use: '主卧 · 次卧' },
    ],
};
const SEEDS = [
    // V6 西侧濒水组团：只调整位置与朝向，房源身份、户型及交易信息保持原值。
    { id: 'A-01', type: 'A', x: -235, z: 90, rotation: Math.PI / 2, area: 286, price: 1280, garden: 236, parking: 2, status: '在售', viewLabel: '一线湖景', orientation: '南向', note: '样板房 · 精装交付' },
    { id: 'A-02', type: 'A', x: -235, z: 30, rotation: Math.PI / 2, area: 312, price: 1460, garden: 258, parking: 2, status: '已售', viewLabel: '一线湖景', orientation: '南向', note: '端头位置 · 三面环景' },
    { id: 'A-03', type: 'A', x: -235, z: -30, rotation: Math.PI / 2, area: 298, price: 1380, garden: 244, parking: 2, status: '在售', viewLabel: '湖景 / 园林', orientation: '南向', note: '双首层设计' },
    { id: 'A-04', type: 'A', x: -235, z: -90, rotation: Math.PI / 2, area: 326, price: 1520, garden: 268, parking: 3, status: '待售', viewLabel: '湖景 / 园林', orientation: '西南向', note: '临湖端户 · 独立车库' },
    // 北侧四栋 B 型；其余两栋 B 型进入东侧组团，户型仍为 B。
    { id: 'B-01', type: 'B', x: -145, z: 175, rotation: Math.PI, area: 218, price: 880, garden: 132, parking: 2, status: '在售', viewLabel: '湖景 / 园林', orientation: '南向', note: '近中央园林' },
    { id: 'B-02', type: 'B', x: -95, z: 175, rotation: Math.PI, area: 226, price: 920, garden: 138, parking: 2, status: '在售', viewLabel: '湖景 / 园林', orientation: '南向', note: '南北双院' },
    { id: 'B-03', type: 'B', x: -45, z: 175, rotation: Math.PI, area: 232, price: 960, garden: 146, parking: 2, status: '已售', viewLabel: '园林景', orientation: '南向', note: '转角位置' },
    { id: 'B-04', type: 'B', x: 5, z: 175, rotation: Math.PI, area: 219, price: 900, garden: 130, parking: 2, status: '待售', viewLabel: '园林景', orientation: '东南向', note: '带独立院门' },
    { id: 'B-05', type: 'B', x: 80, z: 80, rotation: Math.PI / 2, area: 240, price: 1020, garden: 152, parking: 2, status: '在售', viewLabel: '湖景 / 园林', orientation: '南向', note: '中轴景观位' },
    { id: 'B-06', type: 'B', x: 80, z: 25, rotation: Math.PI / 2, area: 228, price: 980, garden: 140, parking: 2, status: '已售', viewLabel: '园林景', orientation: '南向', note: '近东侧绿廊' },
    // 东侧两栋 C 型，南侧四栋 C 型。
    { id: 'C-01', type: 'C', x: 80, z: -30, rotation: Math.PI / 2, area: 176, price: 620, garden: 74, parking: 1, status: '待售', viewLabel: '园林景', orientation: '东南向', note: '端头单元' },
    { id: 'C-02', type: 'C', x: 80, z: -85, rotation: Math.PI / 2, area: 182, price: 660, garden: 80, parking: 1, status: '在售', viewLabel: '园林景', orientation: '东南向', note: '南北通透' },
    { id: 'C-03', type: 'C', x: -145, z: -175, rotation: 0, area: 188, price: 690, garden: 86, parking: 1, status: '在售', viewLabel: '园林景', orientation: '南向', note: '带前院' },
    { id: 'C-04', type: 'C', x: -95, z: -175, rotation: 0, area: 178, price: 640, garden: 76, parking: 1, status: '已售', viewLabel: '园林景', orientation: '南向', note: '近林间步道' },
    { id: 'C-05', type: 'C', x: -45, z: -175, rotation: 0, area: 192, price: 720, garden: 92, parking: 1, status: '在售', viewLabel: '园林景', orientation: '南向', note: '花园端户' },
    { id: 'C-06', type: 'C', x: 5, z: -175, rotation: 0, area: 185, price: 680, garden: 84, parking: 1, status: '待售', viewLabel: '园林景', orientation: '东南向', note: '近东侧绿廊' },
];
/** V6 的 A/B/C/D 为位置组团，与房源户型 A/B/C 是两个独立概念。 */
export const VILLA_CLUSTER_BY_ID = Object.fromEntries(SEEDS.map((s) => [s.id, s.id.startsWith('A-') ? 'A' : s.id.startsWith('B-') && Number(s.id.slice(2)) <= 4 ? 'B' : s.id.startsWith('C-') && Number(s.id.slice(2)) >= 3 ? 'C' : 'D']));
export const BUILDINGS = SEEDS.map((s) => ({
    ...s,
    orientation: ['北向', '东北向', '东向', '东南向', '南向', '西南向', '西向', '西北向'][((Math.round(s.rotation / (Math.PI / 4)) % 8) + 8) % 8],
    name: `${s.id} · ${TYPE_META[s.type].name}`,
    floors: FLOOR_PLAN[s.type].map((f) => f.key),
    isSample: s.id === 'A-01',
}));
export const BUILDING_BY_ID = new Map(BUILDINGS.map((b) => [b.id, b]));
export function countByType() {
    const out = { A: 0, B: 0, C: 0 };
    for (const b of BUILDINGS)
        out[b.type] += 1;
    return out;
}
export function countByStatus() {
    const out = { 在售: 0, 已售: 0, 待售: 0 };
    for (const b of BUILDINGS)
        out[b.status] += 1;
    return out;
}
export function buildingsOfType(filter) {
    return filter === 'ALL' ? BUILDINGS : BUILDINGS.filter((b) => b.type === filter);
}
