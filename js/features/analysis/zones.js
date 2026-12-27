import { BUILDINGS, CLUBHOUSE, CLUB_POOL, GARDEN, LAKE_OUTLINE, PARKING, ROADS, } from '../../data/community.js';
export const ZONE_META = {
    residential: { name: '住宅区', color: 0x7fd8e8, opacity: 0.16 },
    green: { name: '绿化区', color: 0x8fd6a4, opacity: 0.14 },
    landscape: { name: '景观区', color: 0x6fa8d8, opacity: 0.2 },
    entertainment: { name: '娱乐区', color: 0xe8c88a, opacity: 0.18 },
    transport: { name: '交通区', color: 0xb9c2c8, opacity: 0.12 },
    parking: { name: '停车区', color: 0xc9a8e8, opacity: 0.18 },
};
const PLOT_MARGIN = 5.2;
const FOOTPRINT = {
    A: [18, 14],
    B: [15, 12],
    C: [13, 11],
};
function rotatedRect(x, z, hw, hd, rot) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const local = [
        [-hw, -hd],
        [hw, -hd],
        [hw, hd],
        [-hw, hd],
    ];
    return local.map(([lx, lz]) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]);
}
function circle(x, z, radius, segments = 20) {
    const points = [];
    for (let i = 0; i < segments; i += 1) {
        const angle = (i / segments) * Math.PI * 2;
        points.push([x + Math.cos(angle) * radius, z + Math.sin(angle) * radius]);
    }
    return points;
}
function plotOf(building) {
    const [w, d] = FOOTPRINT[building.type];
    return rotatedRect(building.x, building.z, w / 2 + PLOT_MARGIN, d / 2 + PLOT_MARGIN, building.rotation);
}
function roadPolygon(from, to, width) {
    const [x1, z1] = from;
    const [x2, z2] = to;
    const length = Math.hypot(x2 - x1, z2 - z1) || 1;
    const nx = (-(z2 - z1) / length) * (width / 2);
    const nz = ((x2 - x1) / length) * (width / 2);
    return [
        [x1 + nx, z1 + nz],
        [x2 + nx, z2 + nz],
        [x2 - nx, z2 - nz],
        [x1 - nx, z1 - nz],
    ];
}
export function zonePolygons() {
    const zones = [];
    for (const building of BUILDINGS) {
        zones.push({
            id: `res-${building.id}`,
            name: `${building.id} 住宅`,
            kind: 'residential',
            color: ZONE_META.residential.color,
            opacity: ZONE_META.residential.opacity,
            points: plotOf(building),
        });
    }
    zones.push({
        id: 'green-garden',
        name: '中央园林',
        kind: 'green',
        color: ZONE_META.green.color,
        opacity: ZONE_META.green.opacity,
        points: circle(GARDEN.x, GARDEN.z, GARDEN.ring),
    });
    zones.push({
        id: 'landscape-lake',
        name: '中央湖区',
        kind: 'landscape',
        color: ZONE_META.landscape.color,
        opacity: ZONE_META.landscape.opacity,
        points: LAKE_OUTLINE,
    });
    zones.push({
        id: 'ent-club',
        name: '会所',
        kind: 'entertainment',
        color: ZONE_META.entertainment.color,
        opacity: ZONE_META.entertainment.opacity,
        points: rotatedRect(CLUBHOUSE.x, CLUBHOUSE.z, CLUBHOUSE.w / 2, CLUBHOUSE.d / 2, 0),
    });
    zones.push({
        id: 'ent-pool',
        name: '会所泳池',
        kind: 'entertainment',
        color: ZONE_META.entertainment.color,
        opacity: ZONE_META.entertainment.opacity,
        points: rotatedRect(CLUB_POOL.x, CLUB_POOL.z, CLUB_POOL.w / 2, CLUB_POOL.d / 2, 0),
    });
    zones.push({
        id: 'ent-tennis',
        name: '网球场',
        kind: 'entertainment',
        color: ZONE_META.entertainment.color,
        opacity: ZONE_META.entertainment.opacity,
        points: rotatedRect(107, 131, 12.5, 7.5, Math.PI / 2),
    });
    for (const [x, z] of [
        [27, 44],
        [35, 12],
        [56, 134],
    ]) {
        zones.push({
            id: `ent-play-${x}-${z}`,
            name: '儿童活动场',
            kind: 'entertainment',
            color: ZONE_META.entertainment.color,
            opacity: ZONE_META.entertainment.opacity,
            points: circle(x, z, 8, 16),
        });
    }
    for (const road of ROADS) {
        zones.push({
            id: `road-${road.id}`,
            name: `道路 ${road.id}`,
            kind: 'transport',
            color: ZONE_META.transport.color,
            opacity: ZONE_META.transport.opacity,
            points: roadPolygon(road.from, road.to, road.width),
        });
    }
    zones.push({
        id: 'parking',
        name: '地面临时停车区',
        kind: 'parking',
        color: ZONE_META.parking.color,
        opacity: ZONE_META.parking.opacity,
        points: rotatedRect(PARKING.x, PARKING.z, PARKING.w / 2, PARKING.d / 2, 0),
    });
    zones.push({
        id: 'garage-ramp',
        name: '地下停车场入口',
        kind: 'parking',
        color: ZONE_META.parking.color,
        opacity: ZONE_META.parking.opacity,
        points: rotatedRect(160, -173, 6, 15, 0),
    });
    return zones;
}
export function pointInPolygon(x, z, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
        const [xi, zi] = polygon[i];
        const [xj, zj] = polygon[j];
        const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
        if (intersect)
            inside = !inside;
    }
    return inside;
}
