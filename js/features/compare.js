import { viewScore } from './recommend.js';
export function mortgageMonthly(totalWan, downRatio = 0.3, years = 30, annualRate = 0.031) {
    const principal = totalWan * 10000 * (1 - downRatio);
    const monthlyRate = annualRate / 12;
    const months = years * 12;
    if (monthlyRate <= 0)
        return principal / months;
    const factor = Math.pow(1 + monthlyRate, months);
    return (principal * monthlyRate * factor) / (factor - 1);
}
const fmtInt = (value) => Math.round(value).toLocaleString('zh-CN');
const fmt1 = (value) => (Math.round(value * 10) / 10).toLocaleString('zh-CN');
const saleStatusLabel = (record) => record.saleStatus === 'sold' || record.status === '已售'
    ? '已售'
    : record.saleStatus === 'pending' || record.status === '待售'
        ? '待售'
        : '在售';
export const COMPARE_METRICS = [
    { key: 'saleStatus', label: '销售状态', unit: '', best: 'none', value: () => 0, format: (r) => saleStatusLabel(r) },
    { key: 'total', label: '整栋总价', unit: '万', best: 'min', value: (r) => r.totalPrice, format: (r) => `${fmtInt(r.totalPrice)}` },
    { key: 'unit', label: '整栋单价', unit: '元/㎡', best: 'min', value: (r) => r.unitPrice, format: (r) => fmtInt(r.unitPrice) },
    { key: 'area', label: '建筑面积', unit: '㎡', best: 'max', value: (r) => r.area, format: (r) => `${fmtInt(r.area)}` },
    { key: 'garden', label: '花园面积', unit: '㎡', best: 'max', value: (r) => r.garden, format: (r) => `${fmtInt(r.garden)}` },
    { key: 'type', label: '户型', unit: '', best: 'none', value: (r) => r.type.charCodeAt(0), format: (r) => `${r.type} 型 · ${r.name.split('·')[1]?.trim() ?? ''}` },
    { key: 'orientation', label: '朝向', unit: '', best: 'none', value: (_r) => 0, format: (r) => r.orientation },
    { key: 'view', label: '景观', unit: '', best: 'none', value: (r) => viewScore(r.viewLabel), format: (r) => r.viewLabel },
    { key: 'parking', label: '车位', unit: '个', best: 'max', value: (r) => r.parking, format: (r) => `${r.parking}` },
    { key: 'sun', label: '冬季日照', unit: 'h', best: 'max', value: (r) => r.daylight.winterHours, format: (r) => `${fmt1(r.daylight.winterHours)}` },
    { key: 'lake', label: '到湖区', unit: 'm', best: 'min', value: (r) => r.facilities.find((f) => f.id === 'lake')?.distance ?? 0, format: (r) => `${fmtInt(r.facilities.find((f) => f.id === 'lake')?.distance ?? 0)}` },
    { key: 'club', label: '到会所', unit: 'm', best: 'min', value: (r) => r.facilities.find((f) => f.id === 'clubhouse')?.distance ?? 0, format: (r) => `${fmtInt(r.facilities.find((f) => f.id === 'clubhouse')?.distance ?? 0)}` },
    { key: 'loan', label: '按揭月供', unit: '元', best: 'min', value: (r) => mortgageMonthly(r.totalPrice), format: (r) => fmtInt(mortgageMonthly(r.totalPrice)) },
];
export function compareRows(records) {
    return COMPARE_METRICS.map((metric) => {
        const raw = records.map((record) => metric.value(record));
        const best = [];
        if (metric.best !== 'none') {
            const target = metric.best === 'min' ? Math.min(...raw) : Math.max(...raw);
            raw.forEach((value, index) => {
                if (Math.abs(value - target) < 0.05)
                    best.push(index);
            });
        }
        return {
            key: metric.key,
            label: metric.label,
            unit: metric.unit,
            values: records.map((record) => metric.format(record)),
            best,
        };
    });
}
const RADAR_COLORS = ['#7fd8e8', '#e8c88a', '#8fd6a4'];
function normalize(value, min, max) {
    if (max <= min)
        return 0.5;
    return Math.max(0, Math.min(1, (value - min) / (max - min)));
}
export function radarData(records, all) {
    const axes = ['价格优势', '建筑面积', '花园面积', '冬季日照', '景观条件', '配套便利'];
    const prices = all.map((r) => r.totalPrice);
    const areas = all.map((r) => r.area);
    const gardens = all.map((r) => r.garden);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const minArea = Math.min(...areas);
    const maxArea = Math.max(...areas);
    const minGarden = Math.min(...gardens);
    const maxGarden = Math.max(...gardens);
    const series = records.map((record, index) => {
        const lake = record.facilities.find((f) => f.id === 'lake')?.distance ?? 300;
        const club = record.facilities.find((f) => f.id === 'clubhouse')?.distance ?? 300;
        const entrance = record.facilities.find((f) => f.id === 'entrance')?.distance ?? 300;
        const facility = 1 - Math.min(1, (lake + club + entrance) / 3 / 320);
        const values = [
            (maxPrice - record.totalPrice) / Math.max(1, maxPrice - minPrice),
            normalize(record.area, minArea, maxArea),
            normalize(record.garden, minGarden, maxGarden),
            Math.min(1, record.daylight.winterHours / 8),
            viewScore(record.viewLabel),
            facility,
        ].map((value) => Math.max(0, Math.min(1, value)));
        return {
            id: record.id,
            label: record.id,
            color: RADAR_COLORS[index % RADAR_COLORS.length],
            values,
        };
    });
    return { axes, series };
}
