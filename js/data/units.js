import { floorPlanFor, unitArea } from './interiors.js';
export const SALE_STATUS_LABEL = {
    available: '在售',
    reserved: '锁定',
    sold: '已售',
};
export function orientationSunHours(orientation) {
    if (orientation.includes('东') && orientation.includes('南'))
        return 6.5;
    if (orientation.includes('西') && orientation.includes('南'))
        return 6.0;
    if (orientation.includes('南'))
        return 7.8;
    if (orientation.includes('东'))
        return 5.0;
    if (orientation.includes('西'))
        return 4.8;
    if (orientation.includes('北'))
        return 2.2;
    return 6.0;
}
export function floorSunFactor(floor) {
    return floor === 'B1' ? 0.25 : floor === '1F' ? 0.82 : floor === '2F' ? 0.94 : 1;
}
function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967296;
}
/** 由楼栋 + 户型数据确定性生成每户销控（同一楼盘每次打开结果一致） */
export function saleUnitsOf(building) {
    const floors = [];
    for (const floorKey of building.floors) {
        const plan = floorPlanFor(building, floorKey);
        if (!plan)
            continue;
        for (const unit of plan.units) {
            floors.push({ floor: floorKey, unit, area: Math.round(unitArea(unit)) });
        }
    }
    // 按栋定价：整栋一个单价，各户按面积分摊，合计正好等于楼栋总价
    const totalArea = floors.reduce((sum, item) => sum + item.area, 0);
    const basePrice = totalArea > 0 ? (building.price * 10000) / totalArea : 0;
    const out = [];
    for (const item of floors) {
        const unitPrice = Math.round(basePrice / 100) * 100;
        const total = Math.round((item.area * unitPrice) / 10000 * 10) / 10;
        const r = hash(`${building.id}-${item.floor}-${item.unit.id}`);
        let status = 'available';
        if (building.status === '已售')
            status = r < 0.86 ? 'sold' : 'available';
        else if (building.status === '待售')
            status = r < 0.8 ? 'reserved' : 'available';
        else
            status = r < 0.24 ? 'sold' : r < 0.4 ? 'reserved' : 'available';
        out.push({
            id: `${building.id}-${item.floor}-${item.unit.id}`,
            buildingId: building.id,
            floor: item.floor,
            unitId: item.unit.id,
            name: item.unit.name,
            area: item.area,
            unitPrice,
            total,
            status,
            rooms: item.unit.rooms.length,
            orientation: building.orientation,
            sunHours: Math.round(orientationSunHours(building.orientation) * floorSunFactor(item.floor) * 10) / 10,
        });
    }
    // 抹平四舍五入误差，保证合计等于楼栋总价
    if (out.length > 0) {
        const sum = out.reduce((s, u) => s + u.total, 0);
        const diff = Math.round((building.price - sum) * 10) / 10;
        if (Math.abs(diff) > 0) {
            const last = out[out.length - 1];
            last.total = Math.round((last.total + diff) * 10) / 10;
        }
    }
    const order = { '1F': 0, '2F': 1, '3F': 2, B1: 3 };
    out.sort((a, b) => (order[a.floor] ?? 9) - (order[b.floor] ?? 9) || a.unitId.localeCompare(b.unitId));
    return out;
}
export function salesSummaryOf(units) {
    if (units.length === 0) {
        return { count: 0, available: 0, reserved: 0, sold: 0, minTotal: 0, maxTotal: 0, avgUnitPrice: 0 };
    }
    const totals = units.map((u) => u.total);
    return {
        count: units.length,
        available: units.filter((u) => u.status === 'available').length,
        reserved: units.filter((u) => u.status === 'reserved').length,
        sold: units.filter((u) => u.status === 'sold').length,
        minTotal: Math.min(...totals),
        maxTotal: Math.max(...totals),
        avgUnitPrice: Math.round(units.reduce((sum, u) => sum + u.unitPrice, 0) / units.length),
    };
}
