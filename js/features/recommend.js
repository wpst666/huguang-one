export const DEFAULT_CRITERIA = {
    budgetMin: 600,
    budgetMax: 1600,
    areaMin: 170,
    areaMax: 340,
    types: ['A', 'B', 'C'],
    views: [],
    orientations: [],
    gardenMin: 0,
    parkingMin: 0,
    winterSunMin: 0,
};
export const DEFAULT_WEIGHTS = {
    budget: 30,
    sun: 25,
    view: 20,
    area: 15,
    facilities: 10,
};
const VIEW_SCORE = [
    { match: '一线湖景', score: 1, label: '一线湖景' },
    { match: '湖景', score: 0.85, label: '湖景' },
    { match: '园林', score: 0.7, label: '园林' },
];
export function viewScore(viewLabel) {
    for (const item of VIEW_SCORE)
        if (viewLabel.includes(item.match))
            return item.score;
    return 0.6;
}
export function viewLabelOf(viewLabel) {
    for (const item of VIEW_SCORE)
        if (viewLabel.includes(item.match))
            return item.label;
    return viewLabel;
}
function clamp01(value) {
    return Math.max(0, Math.min(1, value));
}
function rangeScore(value, min, max) {
    if (max <= min)
        return value >= min ? 1 : 0.4;
    if (value < min)
        return Math.max(0.3, 1 - (min - value) / Math.max(1, min) * 2);
    if (value > max)
        return Math.max(0.1, 1 - (value - max) / Math.max(1, max) * 3);
    const mid = (min + max) / 2;
    const half = (max - min) / 2;
    return 1 - (Math.abs(value - mid) / half) * 0.25;
}
function facilityScore(record) {
    const ids = ['lake', 'clubhouse', 'entrance'];
    const list = record.facilities.filter((item) => ids.includes(item.id));
    if (list.length === 0)
        return 0.5;
    const avg = list.reduce((sum, item) => sum + item.distance, 0) / list.length;
    return clamp01(1 - avg / 320);
}
export function normalizeWeights(weights) {
    const sum = Math.max(0, weights.budget) +
        Math.max(0, weights.sun) +
        Math.max(0, weights.view) +
        Math.max(0, weights.area) +
        Math.max(0, weights.facilities);
    if (sum <= 0)
        return { ...DEFAULT_WEIGHTS };
    return {
        budget: (Math.max(0, weights.budget) / sum) * 100,
        sun: (Math.max(0, weights.sun) / sum) * 100,
        view: (Math.max(0, weights.view) / sum) * 100,
        area: (Math.max(0, weights.area) / sum) * 100,
        facilities: (Math.max(0, weights.facilities) / sum) * 100,
    };
}
export function scoreBuilding(record, criteria, weights) {
    const mismatches = [];
    const norm = normalizeWeights(weights);
    const budget = rangeScore(record.totalPrice, criteria.budgetMin, criteria.budgetMax);
    if (record.totalPrice > criteria.budgetMax)
        mismatches.push(`总价 ${record.totalPrice} 万超出预算 ${criteria.budgetMax} 万`);
    const area = rangeScore(record.area, criteria.areaMin, criteria.areaMax);
    if (record.area < criteria.areaMin || record.area > criteria.areaMax) {
        mismatches.push(`建筑面积 ${record.area}㎡ 不在 ${criteria.areaMin}–${criteria.areaMax}㎡ 区间`);
    }
    const sun = clamp01(record.daylight.winterHours / 7);
    if (record.daylight.winterHours < criteria.winterSunMin) {
        mismatches.push(`冬季日照 ${record.daylight.winterHours}h 低于要求 ${criteria.winterSunMin}h`);
    }
    const view = viewScore(record.viewLabel);
    if (criteria.views.length > 0 && !criteria.views.some((item) => record.viewLabel.includes(item))) {
        mismatches.push(`景观「${record.viewLabel}」不在所选范围`);
    }
    const facilities = facilityScore(record);
    if (criteria.types.length > 0 && !criteria.types.includes(record.type))
        mismatches.push(`户型 ${record.type} 未被选中`);
    if (criteria.orientations.length > 0 && !criteria.orientations.some((item) => record.orientation.includes(item))) {
        mismatches.push(`朝向「${record.orientation}」不在所选范围`);
    }
    if (record.garden < criteria.gardenMin)
        mismatches.push(`花园 ${record.garden}㎡ 小于要求 ${criteria.gardenMin}㎡`);
    if (record.parking < criteria.parkingMin)
        mismatches.push(`车位 ${record.parking} 个少于要求 ${criteria.parkingMin} 个`);
    const parts = [
        { key: 'budget', label: '预算匹配', score: budget, weight: norm.budget, contribution: budget * norm.budget, detail: `${record.totalPrice} 万` },
        { key: 'sun', label: '日照采光', score: sun, weight: norm.sun, contribution: sun * norm.sun, detail: `冬季 ${record.daylight.winterHours}h` },
        { key: 'view', label: '景观条件', score: view, weight: norm.view, contribution: view * norm.view, detail: viewLabelOf(record.viewLabel) },
        { key: 'area', label: '户型面积', score: area, weight: norm.area, contribution: area * norm.area, detail: `${record.area}㎡` },
        { key: 'facilities', label: '配套距离', score: facilities, weight: norm.facilities, contribution: facilities * norm.facilities, detail: `湖/会所/入口均值` },
    ];
    let score = parts.reduce((sum, part) => sum + part.contribution, 0);
    if (mismatches.length > 0)
        score *= 0.55;
    const reasons = [...parts]
        .sort((a, b) => b.contribution - a.contribution)
        .slice(0, 3)
        .map((part) => `${part.label}：${part.detail}（贡献 ${Math.round(part.contribution)} 分）`);
    return {
        record,
        score: Math.round(score * 10) / 10,
        parts,
        reasons,
        mismatches,
    };
}
export function recommend(records, criteria = DEFAULT_CRITERIA, weights = DEFAULT_WEIGHTS) {
    return records
        .filter((record) => record.saleStatus !== 'sold' && record.status !== '已售')
        .map((record) => scoreBuilding(record, criteria, weights))
        .sort((a, b) => a.mismatches.length - b.mismatches.length || b.score - a.score);
}
export function topRecommendations(results, count = 3) {
    return results.filter((item) => item.mismatches.length === 0).slice(0, count);
}
