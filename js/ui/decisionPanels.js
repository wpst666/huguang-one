import { store } from '../data/store.js';
import { recommend, topRecommendations, DEFAULT_WEIGHTS, } from '../features/recommend.js';
import { compareRows, radarData } from '../features/compare.js';
function el(id) {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing element #${id}`);
    return node;
}
const COLORS = ['#7fd8e8', '#e8c88a', '#8fd6a4'];
/**
 * 智能选房 + 多楼栋对比面板（阶段 2）
 * 所有数据来自 store；计算全部为纯函数（features/recommend、features/compare）。
 */
export class DecisionPanels {
    handlers;
    recommendPanel = el('recommendPanel');
    comparePanel = el('comparePanel');
    tray = el('compareTray');
    resultsEl = el('recResults');
    typesEl = el('recTypes');
    viewsEl = el('recViews');
    compareTable = el('compareTable');
    compareRadar = el('compareRadar');
    compareChips = el('compareChips');
    btnCompareAdd = el('btnCompareAdd');
    btnCompareOpen = el('btnCompareOpen');
    budget = el('recBudgetMin');
    budgetMax = el('recBudgetMax');
    area = el('recAreaMin');
    areaMax = el('recAreaMax');
    garden = el('recGarden');
    parking = el('recParking');
    sun = el('recSun');
    orientation = el('recOrientation');
    weights = {
        budget: el('wBudget'),
        sun: el('wSun'),
        view: el('wView'),
        area: el('wArea'),
        facilities: el('wFacilities'),
    };
    weightLabels = {
        budget: el('wBudgetVal'),
        sun: el('wSunVal'),
        view: el('wViewVal'),
        area: el('wAreaVal'),
        facilities: el('wFacilitiesVal'),
    };
    compareList = [];
    selectedId = null;
    lastResults = [];
    constructor(handlers) {
        this.handlers = handlers;
        el('btnRecommend').addEventListener('click', () => this.openRecommend());
        el('btnRecommendClose').addEventListener('click', () => this.closeRecommend());
        el('btnRecCompute').addEventListener('click', () => this.compute());
        el('btnCompareClose').addEventListener('click', () => this.closeCompare());
        this.btnCompareAdd.addEventListener('click', () => this.addSelected());
        this.btnCompareOpen.addEventListener('click', () => this.openCompare());
        el('btnCompareClear').addEventListener('click', () => this.clearCompare());
        this.typesEl.querySelectorAll('button').forEach((button) => {
            button.addEventListener('click', () => button.classList.toggle('is-on'));
        });
        this.viewsEl.querySelectorAll('button').forEach((button) => {
            button.addEventListener('click', () => button.classList.toggle('is-on'));
        });
        for (const [key, input] of Object.entries(this.weights)) {
            input.addEventListener('input', () => this.updateWeightLabels());
            const label = this.weightLabels[key];
            if (label)
                label.textContent = `${input.value}%`;
        }
        this.updateCompareUI();
    }
    openRecommend() {
        this.recommendPanel.classList.add('is-on');
        this.recommendPanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-recommending');
        if (this.lastResults.length === 0)
            this.compute();
    }
    closeRecommend() {
        this.recommendPanel.classList.remove('is-on');
        this.recommendPanel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-recommending');
    }
    updateWeightLabels() {
        for (const [key, input] of Object.entries(this.weights)) {
            const label = this.weightLabels[key];
            if (label)
                label.textContent = `${input.value}%`;
        }
    }
    readCriteria() {
        const readNumber = (input, fallback) => {
            const value = Number(input.value);
            return Number.isFinite(value) ? value : fallback;
        };
        let budgetMin = readNumber(this.budget, 600);
        let budgetMax = readNumber(this.budgetMax, 1600);
        if (budgetMin > budgetMax)
            [budgetMin, budgetMax] = [budgetMax, budgetMin];
        let areaMin = readNumber(this.area, 170);
        let areaMax = readNumber(this.areaMax, 340);
        if (areaMin > areaMax)
            [areaMin, areaMax] = [areaMax, areaMin];
        const types = Array.from(this.typesEl.querySelectorAll('button.is-on')).map((button) => (button.dataset.type ?? 'A'));
        const views = Array.from(this.viewsEl.querySelectorAll('button.is-on')).map((button) => button.dataset.view ?? '');
        const orientation = this.orientation.value;
        return {
            budgetMin,
            budgetMax,
            areaMin,
            areaMax,
            types,
            views: views.filter(Boolean),
            orientations: orientation ? [orientation] : [],
            gardenMin: readNumber(this.garden, 0),
            parkingMin: readNumber(this.parking, 0),
            winterSunMin: readNumber(this.sun, 0),
        };
    }
    readWeights() {
        const raw = {
            budget: Number(this.weights.budget.value),
            sun: Number(this.weights.sun.value),
            view: Number(this.weights.view.value),
            area: Number(this.weights.area.value),
            facilities: Number(this.weights.facilities.value),
        };
        const sum = Object.values(raw).reduce((total, value) => total + Math.max(0, value), 0);
        if (sum <= 0)
            return { ...DEFAULT_WEIGHTS };
        return raw;
    }
    compute() {
        const criteria = this.readCriteria();
        const weights = this.readWeights();
        this.lastResults = recommend(store.all(), criteria, weights);
        this.renderResults(this.lastResults);
    }
    renderResults(results) {
        const top = topRecommendations(results, 3);
        const topIds = new Set(top.map((item) => item.record.id));
        const rank = new Map(top.map((item, index) => [item.record.id, index + 1]));
        this.resultsEl.innerHTML = '';
        if (results.length === 0) {
            this.resultsEl.innerHTML = '<p class="rec__note">没有符合条件的楼栋，请放宽条件。</p>';
            return;
        }
        const matched = results.filter((item) => item.mismatches.length === 0).length;
        const summary = document.createElement('p');
        summary.className = 'rec__note';
        summary.textContent = `匹配到 ${matched} 栋符合全部条件，按综合得分排序；前 3 名已标记。`;
        this.resultsEl.appendChild(summary);
        for (const result of results.slice(0, 8)) {
            const record = result.record;
            const card = document.createElement('article');
            card.className = `rec-card${topIds.has(record.id) ? ' is-top' : ''}${result.mismatches.length > 0 ? ' is-bad' : ''}`;
            card.innerHTML = `
        <div class="rec-card__head">
          <b>${rank.has(record.id) ? `TOP${rank.get(record.id)} · ` : ''}${record.id}</b>
          <span>${result.score.toFixed(1)} 分</span>
        </div>
        <div class="rec-card__bar"><i style="width:${Math.min(100, result.score)}%"></i></div>
        <p class="rec-card__meta">${record.type} 型 · ${record.area}㎡ · ${record.totalPrice} 万 · ${record.orientation} · ${record.viewLabel}</p>
        <ul class="rec-card__reasons">${result.reasons.map((reason) => `<li>${reason}</li>`).join('')}</ul>
        ${result.mismatches.length > 0
                ? `<p class="rec-card__bad">不符合：${result.mismatches.join('；')}</p>`
                : ''}
        <div class="rec-card__actions"><button type="button" data-locate="${record.id}">定位到楼栋</button></div>
      `;
            card.querySelector('[data-locate]')?.addEventListener('click', () => {
                this.handlers.onLocate(record.id);
                this.closeRecommend();
            });
            this.resultsEl.appendChild(card);
        }
    }
    /** 选中楼栋变化时刷新“加入对比”按钮 */
    onSelection(record) {
        this.selectedId = record?.id ?? null;
        this.updateCompareButton();
    }
    addSelected() {
        if (this.selectedId)
            this.addToCompare(this.selectedId);
    }
    addToCompare(id) {
        if (this.compareList.includes(id)) {
            this.handlers.onToast(`${id} 已在对比列表`);
            return false;
        }
        if (this.compareList.length >= 3) {
            this.handlers.onToast('最多同时对比 3 栋，请先移除一栋');
            return false;
        }
        this.compareList.push(id);
        this.updateCompareUI();
        this.handlers.onCompareChange([...this.compareList]);
        this.handlers.onToast(`已加入对比：${id}（${this.compareList.length}/3）`);
        return true;
    }
    removeFromCompare(id) {
        this.compareList = this.compareList.filter((item) => item !== id);
        this.updateCompareUI();
        this.handlers.onCompareChange([...this.compareList]);
    }
    clearCompare() {
        this.compareList = [];
        this.updateCompareUI();
        this.handlers.onCompareChange([]);
        this.closeCompare();
    }
    updateCompareButton() {
        if (!this.selectedId) {
            this.btnCompareAdd.disabled = true;
            this.btnCompareAdd.textContent = '加入对比';
            return;
        }
        const inList = this.compareList.includes(this.selectedId);
        this.btnCompareAdd.disabled = !inList && this.compareList.length >= 3;
        this.btnCompareAdd.textContent = inList ? '已加入对比' : '加入对比';
    }
    updateCompareUI() {
        this.compareChips.innerHTML = '';
        for (const id of this.compareList) {
            const chip = document.createElement('span');
            chip.className = 'compare-chip';
            chip.innerHTML = `<span>${id}</span><button type="button" aria-label="移除 ${id}">×</button>`;
            chip.querySelector('button')?.addEventListener('click', () => this.removeFromCompare(id));
            this.compareChips.appendChild(chip);
        }
        this.tray.classList.toggle('is-on', this.compareList.length > 0);
        this.btnCompareOpen.disabled = this.compareList.length < 2;
        this.btnCompareOpen.textContent =
            this.compareList.length < 2 ? '再选 1 栋对比' : `对比 ${this.compareList.length} 栋`;
        this.updateCompareButton();
    }
    /** 后台数据变化后刷新对比/推荐 */
    refresh() {
        if (this.compareList.length > 0)
            this.updateCompareUI();
        if (this.recommendPanel.classList.contains('is-on'))
            this.compute();
        if (this.comparePanel.classList.contains('is-on'))
            this.openCompare();
    }
    compareIds() {
        return [...this.compareList];
    }
    compareRows() {
        const records = this.compareList
            .map((id) => store.building(id))
            .filter((record) => Boolean(record));
        return compareRows(records);
    }
    openCompare() {
        if (this.compareList.length < 2) {
            this.handlers.onToast('至少选择 2 栋才能对比');
            return;
        }
        const records = this.compareList
            .map((id) => store.building(id))
            .filter((record) => Boolean(record));
        this.renderCompare(records);
        this.comparePanel.classList.add('is-on');
        this.comparePanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-comparing');
    }
    closeCompare() {
        this.comparePanel.classList.remove('is-on');
        this.comparePanel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-comparing');
    }
    renderCompare(records) {
        const rows = compareRows(records);
        const head = `<thead><tr><th>指标</th>${records
            .map((record, index) => `<th style="color:${COLORS[index % COLORS.length]}">${record.id}</th>`)
            .join('')}</tr></thead>`;
        const body = rows
            .map((row) => `<tr><td>${row.label}${row.unit ? `（${row.unit}）` : ''}</td>${row.values
            .map((value, index) => `<td class="${row.best.includes(index) ? 'is-best' : ''}">${value}</td>`)
            .join('')}</tr>`)
            .join('');
        this.compareTable.innerHTML = `${head}<tbody>${body}</tbody>`;
        this.drawRadar(records);
    }
    drawRadar(records) {
        const canvas = this.compareRadar;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);
        const data = radarData(records, store.all());
        const cx = width / 2;
        const cy = height / 2 + 4;
        const radius = Math.min(width, height) / 2 - 42;
        const axes = data.axes;
        const angle = (index) => -Math.PI / 2 + (index * Math.PI * 2) / axes.length;
        // 网格
        for (let ring = 1; ring <= 4; ring += 1) {
            ctx.beginPath();
            for (let index = 0; index < axes.length; index += 1) {
                const r = (radius * ring) / 4;
                const x = cx + Math.cos(angle(index)) * r;
                const y = cy + Math.sin(angle(index)) * r;
                if (index === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(255,255,255,0.10)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        for (let index = 0; index < axes.length; index += 1) {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(angle(index)) * radius, cy + Math.sin(angle(index)) * radius);
            ctx.stroke();
        }
        // 轴标签
        ctx.fillStyle = 'rgba(230,235,238,0.72)';
        ctx.font = '10px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let index = 0; index < axes.length; index += 1) {
            const r = radius + 18;
            ctx.fillText(axes[index], cx + Math.cos(angle(index)) * r, cy + Math.sin(angle(index)) * r);
        }
        // 数据多边形
        for (const series of data.series) {
            ctx.beginPath();
            series.values.forEach((value, index) => {
                const r = radius * Math.max(0.04, value);
                const x = cx + Math.cos(angle(index)) * r;
                const y = cy + Math.sin(angle(index)) * r;
                if (index === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.fillStyle = `${series.color}22`;
            ctx.fill();
            ctx.strokeStyle = series.color;
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }
        // 图例
        ctx.textAlign = 'left';
        ctx.font = '10px "Microsoft YaHei", sans-serif';
        let lx = 8;
        for (const series of data.series) {
            ctx.fillStyle = series.color;
            ctx.fillRect(lx, 8, 9, 3);
            ctx.fillStyle = 'rgba(230,235,238,0.8)';
            ctx.fillText(series.label, lx + 14, 10);
            lx += 58;
        }
    }
}
