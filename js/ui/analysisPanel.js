import { store } from '../data/store.js';
import { ZONE_META, zonePolygons } from '../features/analysis/zones.js';
function el(id) {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing element #${id}`);
    return node;
}
/** 空间分析面板：景观视野 / 配套路线 / 空间分区 / 日照阴影（阶段 3） */
export class AnalysisPanel {
    handlers;
    panel = el('analysisPanel');
    tabs = el('analysisTabs');
    viewSelect = el('analysisViewBuilding');
    facilitySelect = el('analysisFacilityBuilding');
    viewResult = el('analysisViewResult');
    facilityList = el('analysisFacilityList');
    routeResult = el('analysisRouteResult');
    shadowResult = el('analysisShadowResult');
    zoneLegend = el('analysisZoneLegend');
    viewRanking = el('analysisViewRanking');
    sunRanking = el('analysisSunRanking');
    chkZones = el('chkZones');
    btnShadow = el('btnAnalysisShadow');
    constructor(handlers) {
        this.handlers = handlers;
        el('btnAnalysis').addEventListener('click', () => this.open());
        el('btnAnalysisClose').addEventListener('click', () => this.close());
        for (const button of Array.from(this.tabs.querySelectorAll('[data-tab]'))) {
            button.addEventListener('click', () => this.switchTab(button.dataset.tab ?? 'view'));
        }
        el('btnAnalysisView').addEventListener('click', () => this.computeView());
        el('btnAnalysisRouteClear').addEventListener('click', () => {
            this.handlers.onClearRoute();
            this.routeResult.textContent = '路线已清除。';
        });
        this.chkZones.addEventListener('change', () => this.handlers.onZones(this.chkZones.checked));
        this.btnShadow.addEventListener('click', () => this.computeShadow());
        this.viewSelect.addEventListener('change', () => this.computeView());
        this.facilitySelect.addEventListener('change', () => this.renderFacilities());
        this.fillSelects();
        this.renderLegend();
    }
    fillSelects() {
        const options = store
            .all()
            .map((record) => `<option value="${record.id}">${record.id} · ${record.type} 型 · ${record.totalPrice} 万</option>`)
            .join('');
        this.viewSelect.innerHTML = options;
        this.facilitySelect.innerHTML = options;
        const selected = this.handlers.onSelectedId();
        if (selected) {
            this.viewSelect.value = selected;
            this.facilitySelect.value = selected;
        }
    }
    switchTab(tab) {
        for (const button of Array.from(this.tabs.querySelectorAll('[data-tab]'))) {
            button.classList.toggle('is-on', button.dataset.tab === tab);
        }
        for (const section of Array.from(this.panel.querySelectorAll('.analysis__tab'))) {
            section.classList.toggle('is-on', section.dataset.tab === tab);
        }
        if (tab === 'facility')
            this.renderFacilities();
        if (tab === 'view')
            this.computeView();
        if (tab === 'sun')
            this.renderSunRanking();
    }
    open() {
        this.panel.classList.add('is-on');
        this.panel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-analyzing');
        const selected = this.handlers.onSelectedId();
        if (selected) {
            this.viewSelect.value = selected;
            this.facilitySelect.value = selected;
        }
        this.computeView();
    }
    close() {
        this.panel.classList.remove('is-on');
        this.panel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-analyzing');
    }
    computeView() {
        const id = this.viewSelect.value;
        if (!id)
            return;
        const result = this.handlers.onView(id);
        const percent = Math.round(result.ratio * 100);
        this.viewResult.innerHTML =
            `<b>${result.buildingId}</b> 湖岸可视比例 <b>${percent}%</b>（${result.visible}/${result.total} 个采样点）` +
                `<br/>最近可视湖岸约 ${result.nearestVisible} m` +
                (result.blockers.length > 0
                    ? `<br/>主要遮挡：${result.blockers
                        .slice(0, 3)
                        .map((item) => `${item.id}（${item.blocked} 次）`)
                        .join('、')}`
                    : '<br/>无明显楼栋遮挡');
        this.renderViewRanking();
    }
    renderViewRanking() {
        const rows = store
            .all()
            .map((record) => {
            const result = this.handlers.onView(record.id);
            return { id: record.id, ratio: Math.round(result.ratio * 100), near: result.nearestVisible };
        })
            .sort((a, b) => b.ratio - a.ratio || a.near - b.near)
            .slice(0, 6);
        this.viewRanking.innerHTML = rows
            .map((row) => `<li><span>${row.id}</span><b>${row.ratio}%</b><span style="margin-left:auto;opacity:.7">最近 ${row.near} m</span></li>`)
            .join('');
    }
    renderSunRanking() {
        const rows = [...store.all()].sort((a, b) => b.daylight.winterHours - a.daylight.winterHours);
        const top = rows.slice(0, 5);
        const bottom = rows.slice(-2);
        const item = (record) => `<li><span>${record.id} · ${record.orientation}</span><b>${record.daylight.winterHours} h</b></li>`;
        this.sunRanking.innerHTML =
            '<li style="opacity:.6;border:none;padding:0">冬季有效日照 Top5</li>' +
                top.map(item).join('') +
                '<li style="opacity:.6;border:none;padding:0">相对较低</li>' +
                bottom.map(item).join('');
    }
    renderFacilities() {
        const id = this.facilitySelect.value;
        if (!id)
            return;
        const rows = this.handlers.onFacilityList(id);
        this.facilityList.innerHTML = '';
        for (const row of rows) {
            const li = document.createElement('li');
            li.innerHTML = `<span>${row.name}<br/><b>${row.distance} m</b> · ${row.method === 'path' ? '步行' : '直线'}</span><button type="button" data-facility="${row.id}">画路线</button>`;
            const button = li.querySelector('[data-facility]');
            button?.addEventListener('click', () => {
                this.handlers.onRoute(id, row.id);
                this.routeResult.textContent = `${row.name}：步行约 ${row.distance} m（${row.method === 'path' ? '沿道路' : '直线'}）`;
                for (const other of Array.from(this.facilityList.querySelectorAll('button'))) {
                    other.classList.toggle('is-active', other === button);
                }
            });
            this.facilityList.appendChild(li);
        }
    }
    computeShadow() {
        const id = this.handlers.onSelectedId() ?? this.viewSelect.value;
        if (!id) {
            this.handlers.onToast('先选择一栋楼');
            return;
        }
        this.shadowResult.textContent = this.handlers.onShadow(id);
    }
    renderLegend() {
        const kinds = ['residential', 'green', 'landscape', 'entertainment', 'transport', 'parking'];
        const counts = new Map();
        for (const zone of zonePolygons())
            counts.set(zone.kind, (counts.get(zone.kind) ?? 0) + 1);
        this.zoneLegend.innerHTML = kinds
            .map((kind) => {
            const meta = ZONE_META[kind];
            return `<li><i style="background:#${meta.color.toString(16).padStart(6, '0')}"></i>${meta.name}<span style="margin-left:auto">${counts.get(kind) ?? 0} 块</span></li>`;
        })
            .join('');
    }
}
