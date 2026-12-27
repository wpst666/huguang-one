import { BUILDINGS, EXTERNAL_ROADS, LAKE_OUTLINE, ROADS } from '../data/community.js';
import { pointInPolygon } from '../core/utils.js';
// Calibrated to the existing lake centre (-107, 0), west/east perimeter roads
// (-280, 192), and north/south perimeter roads (205, -205). The piecewise
// mapping absorbs the drawing's non-uniform perspective without mirroring it.
const xAnchors = [[0.09, -301], [0.37, -107], [0.75, 225]];
const zAnchors = [[0.12, 225], [0.39, 0], [0.77, -225]];
function interpolate(value, anchors) {
    for (let i = 0; i < anchors.length - 1; i++) {
        if (value <= anchors[i + 1][0]) {
            const [a, av] = anchors[i], [b, bv] = anchors[i + 1];
            return av + (value - a) * (bv - av) / (b - a);
        }
    }
    const [a, av] = anchors[anchors.length - 2], [b, bv] = anchors[anchors.length - 1];
    return av + (value - a) * (bv - av) / (b - a);
}
export function planToWorld(u, v) {
    return [interpolate(u, xAnchors), interpolate(v, zAnchors)];
}
function facility(id, name, subtitle, purpose, district, kind, u, v, w, d, h) {
    const [x, z] = planToWorld(u, v);
    const front = district === 'south' ? 'north' : district === 'north' ? 'south' :
        district === 'east' ? 'west' : 'east';
    const xScale = Math.abs(planToWorld(u + 0.001, v)[0] - x) * 1000;
    const zScale = Math.abs(planToWorld(u, v + 0.001)[1] - z) * 1000;
    const rotation = front === 'north' ? 0 : front === 'south' ? Math.PI :
        front === 'east' ? Math.PI / 2 : -Math.PI / 2;
    return {
        id, name, subtitle, function: purpose, district, kind, front,
        plan: { u, v, uw: w / xScale, vh: d / zScale, rotation },
        x, z, w, d, h,
    };
}
export const SITE_FACILITIES = [
    // A: south entrance commercial frontage, west to east.
    facility('a1-cafe', '精品咖啡馆', 'BOUTIQUE CAFE', '户外座位、咖啡与轻食', 'south', 'coffee', .16, .77, 18, 12, 7),
    facility('a2-shop', '便利店', 'CONVENIENCE', '日常零售与玻璃橱窗', 'south', 'market', .28, .77, 15, 11, 6),
    facility('a3-food', '轻餐饮店', 'LIGHT DINING', '简餐与室外休憩', 'south', 'food', .58, .77, 17, 12, 7),
    facility('a4-visitor', '访客服务中心', 'VISITOR SERVICE', '访客登记、咨询与引导', 'south', 'service', .64, .77, 18, 12, 7),
    facility('a5-property', '物业客户服务中心', 'PROPERTY SERVICE', '物业咨询与客户服务', 'south', 'service', .69, .77, 17, 12, 7),
    // B: east living services, north to south.
    facility('b1-market', '生鲜超市', 'FRESH MARKET', '生鲜采购与便民零售', 'east', 'market', .75, .24, 18, 17, 8),
    facility('b2-bakery', '烘焙店', 'BAKERY', '现烤面包与饮品', 'east', 'bakery', .75, .34, 14, 12, 6),
    facility('b3-shop', '社区便利店', 'DAILY MARKET', '日用品与快购', 'east', 'market', .75, .45, 12, 11, 5.5),
    facility('b4-cafe', '咖啡馆', 'COFFEE HOUSE', '咖啡与邻里会客', 'east', 'coffee', .75, .55, 14, 12, 6),
    facility('b5-food', '轻餐饮店', 'LIGHT DINING', '简餐与小食', 'east', 'food', .75, .65, 14, 12, 6),
    // C: north cultural services, west to east.
    facility('c1-tea', '茶室', 'TEA HOUSE', '新中式茶饮与会客', 'north', 'tea', .24, .12, 18, 13, 6),
    facility('c2-book', '精品书店', 'BOOKSTORE', '阅读、文创与交流', 'north', 'book', .36, .12, 18, 13, 6),
    facility('c3-culture', '文化生活馆', 'CULTURE HOUSE', '社区展览与文化活动', 'north', 'book', .52, .12, 20, 13, 7),
    facility('c4-flower', '花店', 'FLORIST', '鲜花展示与花艺', 'north', 'flower', .64, .12, 14, 12, 5.5),
    facility('c5-health', '社区健康服务站', 'HEALTH STATION', '健康咨询与基础服务', 'north', 'health', .70, .12, 18, 13, 6),
    // D: west convenience services, north to south.
    facility('d1-pet', '宠物用品店', 'PET SUPPLIES', '宠物用品与咨询', 'west', 'pet', .09, .24, 12, 15, 6),
    facility('d2-groom', '宠物洗护店', 'PET GROOMING', '宠物洗护服务', 'west', 'pet', .09, .34, 12, 15, 6),
    facility('d3-laundry', '洗衣店', 'LAUNDRY', '衣物洗护', 'west', 'laundry', .09, .44, 12, 14, 5.5),
    facility('d4-parcel', '快递驿站', 'PARCEL STATION', '快递收发与智能柜', 'west', 'parcel', .09, .54, 12, 14, 5.5),
    facility('d5-police', '社区警务室', 'POLICE OFFICE', '社区警务与求助', 'west', 'police', .09, .64, 12, 14, 6),
    facility('d6-logistics', '物业后勤服务点', 'LOGISTICS', '独立后勤出入口与设施维护', 'west', 'service', .09, .69, 12, 13, 5.5),
];
// V7: paired courts, staggered setbacks and landscaped openings between clusters.
const V7_POSITIONS = [
    [-247, -229], [-215, -234], [70, -230], [102, -234], [135, -228],
    [226, 122], [232, 81], [225, 44], [231, -69], [224, -108],
    [-204, 228], [-172, 234], [-30, 229], [0, 234], [111, 229],
    [-307, 127], [-311, 94], [-306, 28], [-312, -7], [-306, -88], [-311, -120],
];
SITE_FACILITIES.forEach((f, i) => {
    [f.x, f.z] = V7_POSITIONS[i];
    if (f.id === 'b1-market') {
        f.w = 22;
        f.d = 25;
    }
    // Frontages remain toward the public streets; local +Z is always the entrance.
});
// Complete the south-side daily-life mix without replacing visitor/property services.
for (const [id, name, subtitle, kind, x, z, w, d] of [
    ['a6-bakery', '精品烘焙坊', 'ARTISAN BAKERY', 'bakery', -165, -230, 16, 12],
    ['a7-flower', '南苑花房', 'GARDEN FLORIST', 'flower', -134, -234, 13, 11],
]) {
    const f = facility(id, name, subtitle, kind === 'bakery' ? '手作烘焙、橱窗展示与下午茶' : '鲜花、绿植与花艺', 'south', kind, .2, .77, w, d, 6);
    f.x = x;
    f.z = z;
    SITE_FACILITIES.push(f);
}
export const SITE_ZONES = {
    children: { x: 150, z: -92, w: 26, d: 40, plan: { u: .665, v: .55, uw: .035, vh: .05, rotation: 0 } },
    sports: { x: 150, z: -48, w: 24, d: 28, plan: { u: .665, v: .47, uw: .035, vh: .045, rotation: 0 } },
    senior: { x: 150, z: 0, w: 26, d: 18, plan: { u: .665, v: .39, uw: .038, vh: .03, rotation: 0 } },
    pets: { x: 150, z: 56, w: 22, d: 16, plan: { u: .665, v: .32, uw: .032, vh: .027, rotation: 0 } },
    mainGate: { x: 35, z: -193, w: 34, d: 14, plan: { u: .5, v: .72, uw: .04, vh: .025, rotation: Math.PI } },
    eastGate: { x: 175, z: -25, w: 14, d: 34, plan: { u: .7, v: .44, uw: .021, vh: .04, rotation: Math.PI / 2 } },
    rearGate: { x: -245, z: -193, w: 34, d: 14, plan: { u: .17, v: .72, uw: .04, vh: .025, rotation: Math.PI } },
    northGate: { x: 60, z: 190, w: 34, d: 14, plan: { u: .56, v: .16, uw: .04, vh: .025, rotation: 0 } },
};
export const GARDEN_ZONES = [
    { id: 'north-arrival-garden', name: '北苑迎宾景观草坪', x: 120, z: 172, w: 66, d: 24, theme: 'arrival' },
    { id: 'south-arrival-court', name: '南苑休闲前庭', x: 81, z: -128, w: 42, d: 16, theme: 'arrival' },
    { id: 'shared-garden', name: '中央会客花园', x: 36, z: -10, w: 36, d: 44, theme: 'garden' },
    { id: 'family-lawn', name: '亲子探索草坪', x: 35, z: 40, w: 34, d: 24, theme: 'family' },
    { id: 'woodland-lounge', name: '林荫社交花园', x: 35, z: -63, w: 34, d: 24, theme: 'woodland' },
    { id: 'pocket-square', name: '北苑邻里小广场', x: 146, z: 124, w: 26, d: 22, theme: 'square' },
    { id: 'quiet-lawn', name: '湖东观景草坪', x: -15, z: 6, w: 22, d: 40, theme: 'lawn' },
];
export function overlaps(a, b, pad = 0) {
    return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + pad;
}
export function roadFootprint(r) {
    return { id: r.id, x: (r.from[0] + r.to[0]) / 2, z: (r.from[1] + r.to[1]) / 2,
        w: Math.abs(r.to[0] - r.from[0]) + r.width, d: Math.abs(r.to[1] - r.from[1]) + r.width, kind: 'road' };
}
export function forecourt(f) {
    const nx = Math.sin(f.plan.rotation), nz = Math.cos(f.plan.rotation);
    const side = f.front === 'east' || f.front === 'west';
    return { id: f.id + '-court', x: f.x + nx * ((side ? f.w : f.d) / 2 + 3.8), z: f.z + nz * ((side ? f.w : f.d) / 2 + 3.8),
        w: side ? 6.4 : f.w, d: side ? f.d : 6.4, kind: 'forecourt', parent: f.id };
}
export const FIXED_FOOTPRINTS = [
    { id: 'legacy-play-south', x: 35, z: -92, w: 20, d: 14, kind: 'activity' },
    { id: 'legacy-play-family', x: 35, z: 40, w: 20, d: 15, kind: 'activity', parent: 'family-lawn' },
    { id: 'legacy-play-north', x: 146, z: 118, w: 18, d: 14, kind: 'activity', parent: 'pocket-square' },
    ...BUILDINGS.map(b => {
        const w = b.type === 'A' ? 28.4 : b.type === 'B' ? 25.4 : 23.4;
        const d = w - 4;
        const c = Math.abs(Math.cos(b.rotation)), s = Math.abs(Math.sin(b.rotation));
        return { id: b.id, x: b.x, z: b.z, w: w * c + d * s, d: w * s + d * c, kind: 'villa' };
    }),
    { id: 'clubhouse', x: 86, z: 124, w: 26, d: 16, kind: 'building' },
    { id: 'club-pool', x: 86, z: 105, w: 22, d: 13, kind: 'pool' },
    { id: 'tennis', x: 148, z: 94, w: 18, d: 28, kind: 'sports' },
    { id: 'parking', x: -205, z: -178, w: 30, d: 18, kind: 'parking' },
    { id: 'garage', x: 160, z: -174, w: 14, d: 28, kind: 'parking' },
];
export const SITE_FOOTPRINTS = [
    { id: 'market-loading', x: 242.5, z: 119, w: 7, d: 9, kind: 'loading' },
    ...SITE_FACILITIES.map(f => ({ ...f, kind: 'building' })), ...SITE_FACILITIES.map(forecourt),
    ...['children', 'sports', 'senior', 'pets'].map(id => ({ id, ...SITE_ZONES[id], kind: 'activity' })),
    ...GARDEN_ZONES.map(z => ({ ...z, kind: 'garden' })),
];
export const PLANT_RECORDS = [];
export const LANDSCAPE_RECORDS = [];
export function validateSiteLayout() {
    const issues = [];
    const roads = [...ROADS, ...EXTERNAL_ROADS].map(roadFootprint);
    for (let i = 0; i < SITE_FOOTPRINTS.length; i++) {
        const a = SITE_FOOTPRINTS[i];
        for (const b of SITE_FOOTPRINTS.slice(i + 1))
            if (a.parent !== b.id && b.parent !== a.id && overlaps(a, b, .5))
                issues.push(a.id + '/' + b.id);
        for (const b of [...FIXED_FOOTPRINTS, ...roads])
            if (b.parent !== a.id && overlaps(a, b, .5))
                issues.push(a.id + '/' + b.id);
        // Sample the full footprint, including the inside, against the preserved lake outline.
        for (let x = a.x - a.w / 2; x <= a.x + a.w / 2; x += 2)
            for (let z = a.z - a.d / 2; z <= a.z + a.d / 2; z += 2)
                if (pointInPolygon(x, z, LAKE_OUTLINE)) {
                    issues.push(a.id + '/lake');
                    x = Infinity;
                    break;
                }
    }
    for (const t of PLANT_RECORDS)
        for (const b of [...SITE_FOOTPRINTS.filter(f => f.kind !== 'garden'), ...FIXED_FOOTPRINTS, ...roads, ...LANDSCAPE_RECORDS])
            if (overlaps(t, b))
                issues.push(t.id + '/' + b.id);
    return [...new Set(issues)];
}
