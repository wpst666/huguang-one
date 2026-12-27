const el = (id) => {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing #${id}`);
    return node;
};
const fmt = (value) => Math.round(value).toLocaleString('zh-CN');
/** 数据统计中心：全部来自 /api/stats 与 /api/buildings 动态计算 */
export class StatsPanel {
    base;
    panel = el('statsPanel');
    cards = el('statsCards');
    statusEl = el('statsStatus');
    typeEl = el('statsType');
    priceEl = el('statsPrice');
    areaEl = el('statsArea');
    buildingsEl = el('statsBuildings');
    historyEl = el('statsHistory');
    loadedAt = 0;
    constructor(base = '/api') {
        this.base = base;
        el('btnStats').addEventListener('click', () => this.open());
        el('btnStatsClose').addEventListener('click', () => this.close());
    }
    open() {
        this.panel.classList.add('is-on');
        this.panel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-stats');
        void this.refresh(true);
    }
    close() {
        this.panel.classList.remove('is-on');
        this.panel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-stats');
    }
    async refresh(force = false) {
        if (!this.panel.classList.contains('is-on'))
            return;
        if (!force && Date.now() - this.loadedAt < 8000)
            return;
        try {
            const [stats, buildings] = await Promise.all([
                fetch(`${this.base}/stats`, { cache: 'no-store' }).then((response) => response.json()),
                fetch(`${this.base}/buildings`, { cache: 'no-store' }).then((response) => response.json()),
            ]);
            this.render(stats, buildings);
            this.loadedAt = Date.now();
        }
        catch {
            this.historyEl.textContent = '统计暂不可用';
        }
    }
    render(stats, buildings) {
        const total = stats.count;
        this.cards.innerHTML = [
            ['楼栋总数', total],
            ['在售', stats.byStatus['在售'] ?? 0],
            ['待售', stats.byStatus['待售'] ?? 0],
            ['已售', stats.byStatus['已售'] ?? 0],
            ['销售率', `${stats.salesRate}%`],
        ]
            .map(([label, value]) => `<div class="stats-card"><b>${value}</b><span>${label}</span></div>`)
            .join('');
        const statusColors = { 在售: '#8fd6a4', 已售: '#e09a94', 待售: '#e8c88a' };
        this.statusEl.innerHTML = ['在售', '待售', '已售']
            .map((status) => {
            const count = stats.byStatus[status] ?? 0;
            const percent = total > 0 ? (count / total) * 100 : 0;
            return `<div class="stats-bar"><span>${status}</span><div class="stats-bar__track"><i style="width:${percent}%;background:${statusColors[status]}"></i></div><b>${count}</b><em>${percent.toFixed(0)}%</em></div>`;
        })
            .join('');
        this.typeEl.innerHTML = ['A', 'B', 'C']
            .map((type) => {
            const counts = stats.statusByType[type] ?? {};
            return `<div class="stats-type"><b>${type} 型</b><span>在售 ${counts['在售'] ?? 0}</span><span>待售 ${counts['待售'] ?? 0}</span><span>已售 ${counts['已售'] ?? 0}</span></div>`;
        })
            .join('');
        this.priceEl.innerHTML = stats.priceBuckets
            .map((bucket) => this.bar(bucket.label, bucket.count, total))
            .join('');
        this.areaEl.innerHTML = stats.areaBuckets
            .map((bucket) => this.bar(bucket.label, bucket.count, total))
            .join('');
        const sorted = [...buildings].sort((a, b) => (b.totalPrice ?? 0) - (a.totalPrice ?? 0));
        const maxPrice = Math.max(...sorted.map((item) => item.totalPrice ?? 0), 1);
        this.buildingsEl.innerHTML = sorted
            .map((building) => {
            const price = building.totalPrice ?? 0;
            return `<div class="stats-line"><b>${building.id}</b><div class="stats-line__track"><i style="width:${(price / maxPrice) * 100}%"></i></div><span>${fmt(price)} 万</span></div>`;
        })
            .join('');
        this.historyEl.innerHTML =
            stats.recentSales.length === 0
                ? '<p class="stats__empty">暂无状态变化记录</p>'
                : stats.recentSales
                    .map((item) => `<div class="stats-history"><b>${item.buildingId}</b><span>${item.from} → ${item.to}</span><em>${new Date(item.ts).toLocaleString('zh-CN', { hour12: false })}</em></div>`)
                    .join('');
    }
    bar(label, count, total) {
        const percent = total > 0 ? (count / total) * 100 : 0;
        return `<div class="stats-bar"><span>${label}</span><div class="stats-bar__track"><i style="width:${percent}%"></i></div><b>${count}</b><em>${percent.toFixed(0)}%</em></div>`;
    }
}
