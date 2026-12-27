import { villaSchema } from '../data/villaInteriorSchema.js';
import { FLOOR_PLAN, TYPE_META } from '../data/community.js';
import { floorPlanFor } from '../data/interiors.js';
import { ROOM_COLORS, roomArea, unitArea, } from '../data/interiors.js';
import { styleNameOf } from '../data/styles.js';
import { store } from '../data/store.js';
import { SALE_STATUS_LABEL } from '../data/units.js';
function el(id) {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing element #${id}`);
    return node;
}
const hex = (value) => `#${value.toString(16).padStart(6, '0')}`;
/** 所有 HUD DOM 操作集中在这里，场景与界面解耦 */
export class Hud {
    handlers;
    infoPanel = el('infoPanel');
    planPanel = el('planPanel');
    filterSeg = el('filterSeg');
    legend = el('legend');
    filterNote = el('filterNote');
    infoId = el('infoId');
    infoName = el('infoName');
    infoStatus = el('infoStatus');
    infoSoldWrap = el('infoSoldWrap');
    infoSoldAt = el('infoSoldAt');
    infoMeta = el('infoMeta');
    infoArea = el('infoArea');
    infoFloors = el('infoFloors');
    infoView = el('infoView');
    infoGarden = el('infoGarden');
    infoParking = el('infoParking');
    infoPrice = el('infoPrice');
    floorList = el('floorList');
    btnExplode = el('btnExplode');
    planTitle = el('planTitle');
    planCanvas = el('planCanvas');
    planNote = el('planNote');
    planUnits = el('planUnits');
    planFloors = el('planFloors');
    roomList = el('roomList');
    walkBar = el('walkBar');
    interiorBar = el('interiorBar');
    interiorPrompt = el('interiorPrompt');
    walkPrompt = el('walkPrompt');
    interiorModes = el('interiorModes');
    roomBadgeFloor = el('roomBadgeFloor');
    roomBadgeRoom = el('roomBadgeRoom');
    btnPlanWalk = el('btnPlanWalk');
    salesPanel = el('salesPanel');
    salesTitle = el('salesTitle');
    salesSummary = el('salesSummary');
    salesTable = el('salesTable');
    loanDown = el('loanDown');
    loanYears = el('loanYears');
    loanDownLabel = el('loanDownLabel');
    loanYearsLabel = el('loanYearsLabel');
    loanMonthly = el('loanMonthly');
    loanDownAmount = el('loanDownAmount');
    loanAmount = el('loanAmount');
    loanInterest = el('loanInterest');
    salesDetail = el('salesDetail');
    sunSeasons = el('sunSeasons');
    sunDate = el('sunDate');
    sunTimes = el('sunTimes');
    sunDaylight = el('sunDaylight');
    sunShadow = el('sunShadow');
    sunQuick = el('sunQuick');
    infoUnitPrice = el('infoUnitPrice');
    sunPanel = el('sunPanel');
    sunSlider = el('sunSlider');
    sunTime = el('sunTime');
    sunAltitude = el('sunAltitude');
    sunAzimuth = el('sunAzimuth');
    sunAnalysis = el('sunAnalysis');
    tourBar = el('tourBar');
    tourCaption = el('tourCaption');
    tourIndex = el('tourIndex');
    tourTitle = el('tourTitle');
    tourText = el('tourText');
    btnTourPlay = el('btnTourPlay');
    snowHud = el('snowHud');
    snowDepthLabel = el('snowDepthLabel');
    snowmenCount = el('snowmenCount');
    snowHits = el('snowHits');
    btnSnowReset = el('btnSnowReset');
    statFps = el('statFps');
    statDraw = el('statDraw');
    statTris = el('statTris');
    syncState = el('syncState');
    tooltip = el('tooltip');
    toastEl = el('toast');
    loading = el('loading');
    loadingBar = el('loadingBar');
    loadingText = el('loadingText');
    toastTimer = 0;
    currentId = null;
    activeFilter = 'ALL';
    constructor(handlers) {
        this.handlers = handlers;
        // 把按揭块从旧销控面板移到楼栋信息面板，折叠展示
        const loanBlock = document.querySelector('.sales__loan');
        const infoPanel = document.getElementById('infoPanel');
        if (loanBlock && infoPanel) {
            loanBlock.querySelector('.sales__loan-head')?.remove();
            const details = document.createElement('details');
            details.className = 'info__loan';
            const summary = document.createElement('summary');
            summary.textContent = '按揭测算';
            details.appendChild(summary);
            while (loanBlock.firstChild)
                details.appendChild(loanBlock.firstChild);
            const actions = infoPanel.querySelector('.info__actions');
            infoPanel.insertBefore(details, actions);
        }
        this.buildFilters();
        el('btnOverview').addEventListener('click', () => handlers.onOverview());
        el('btnOverview2').addEventListener('click', () => handlers.onOverview());
        el('btnClearFilter').addEventListener('click', () => handlers.onClearFilter());
        this.btnExplode.addEventListener('click', () => handlers.onExplode());
        el('btnWalk').addEventListener('click', () => handlers.onWalk());
        el('btnPlanBack').addEventListener('click', () => handlers.onPlanBack());
        el('btnPlanWalk').addEventListener('click', () => handlers.onInterior());
        el('btnLeaveHouse').addEventListener('click', () => handlers.onLeaveHouse());
        el('btnShare').addEventListener('click', () => handlers.onShare());
        el('btnLabels').addEventListener('click', () => handlers.onLabels());
        el('btnTour').addEventListener('click', () => handlers.onTourPlay());
        el('btnSun').addEventListener('click', () => handlers.onSunTime(Number(this.sunSlider.value)));
        el('btnSalesClose').addEventListener('click', () => handlers.onSalesClose());
        el('btnSunClose').addEventListener('click', () => handlers.onSunClose());
        el('btnTourPrev').addEventListener('click', () => handlers.onTourPrev());
        el('btnTourNext').addEventListener('click', () => handlers.onTourNext());
        this.btnTourPlay.addEventListener('click', () => handlers.onTourPlay());
        el('btnTourExit').addEventListener('click', () => handlers.onTourExit());
        this.loanDown.addEventListener('input', () => handlers.onLoanChange());
        this.loanYears.addEventListener('input', () => handlers.onLoanChange());
        this.sunSlider.addEventListener('input', () => handlers.onSunTime(Number(this.sunSlider.value)));
        for (const button of Array.from(this.sunSeasons.querySelectorAll('[data-season]'))) {
            button.addEventListener('click', () => {
                const season = button.dataset.season;
                if (season)
                    handlers.onSunSeason(season);
            });
        }
        for (const button of Array.from(this.sunQuick.querySelectorAll('[data-hour]'))) {
            button.addEventListener('click', () => handlers.onSunQuick(Number(button.dataset.hour)));
        }
        this.sunDate.addEventListener('change', () => handlers.onSunDate(this.sunDate.value));
        el('btnSunShadow').addEventListener('click', () => handlers.onSunShadow());
        this.salesTable.addEventListener('click', (event) => {
            const target = event.target.closest('[data-unit]');
            if (target?.dataset.unit)
                handlers.onSalesUnit(target.dataset.unit);
        });
        for (const button of Array.from(this.interiorModes.querySelectorAll('[data-iview]'))) {
            button.addEventListener('click', () => {
                const mode = button.dataset.iview;
                if (mode)
                    handlers.onInteriorView(mode);
            });
        }
        for (const button of Array.from(this.walkBar.querySelectorAll('[data-walkmode]'))) {
            button.addEventListener('click', () => {
                const mode = button.dataset.walkmode;
                if (mode)
                    handlers.onWalkMode(mode);
            });
        }
        this.renderLegend();
    }
    buildFilters() {
        const records = store.all();
        const counts = {
            A: records.filter((item) => item.type === 'A').length,
            B: records.filter((item) => item.type === 'B').length,
            C: records.filter((item) => item.type === 'C').length,
        };
        const total = counts.A + counts.B + counts.C;
        const rows = [
            { filter: 'ALL', label: '全部楼栋', sub: 'ALL', count: total },
            { filter: 'A', label: 'A 型', sub: TYPE_META.A.name, count: counts.A, type: 'A' },
            { filter: 'B', label: 'B 型', sub: TYPE_META.B.name, count: counts.B, type: 'B' },
            { filter: 'C', label: 'C 型', sub: TYPE_META.C.name, count: counts.C, type: 'C' },
        ];
        this.filterSeg.innerHTML = '';
        for (const row of rows) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.filter = row.filter;
            if (row.type)
                button.dataset.type = row.type;
            button.innerHTML = `<span class="label">${row.type ? '<span class="swatch"></span>' : ''}${row.label}<em>${row.sub}</em></span><i>${row.count}</i>`;
            button.addEventListener('click', () => this.handlers.onFilter(row.filter));
            this.filterSeg.appendChild(button);
        }
    }
    renderLegend() {
        const records = store.all();
        const counts = {
            在售: records.filter((item) => item.status === '在售').length,
            已售: records.filter((item) => item.status === '已售').length,
            待售: records.filter((item) => item.status === '待售').length,
        };
        this.legend.innerHTML = '';
        for (const status of ['在售', '已售', '待售']) {
            const div = document.createElement('div');
            div.dataset.status = status;
            div.innerHTML = `<span>${status}</span><b>${counts[status]}</b>`;
            this.legend.appendChild(div);
        }
    }
    setFilterActive(filter) {
        this.activeFilter = filter;
        for (const button of Array.from(this.filterSeg.querySelectorAll('button'))) {
            button.classList.toggle('is-active', button.dataset.filter === filter);
        }
    }
    /** 后台数据变化后刷新筛选统计与当前楼栋面板 */
    refreshData() {
        this.buildFilters();
        this.renderLegend();
        this.setFilterActive(this.activeFilter);
        if (this.currentId) {
            const record = store.building(this.currentId);
            if (record)
                this.showBuilding(record, false);
        }
    }
    setFilterNote(text) {
        this.filterNote.textContent = text;
    }
    showBuilding(b, exploded) {
        const meta = TYPE_META[b.type];
        this.currentId = b.id;
        this.infoId.textContent = b.id;
        this.infoName.textContent = `${b.type} 型 · ${meta.name}`;
        this.infoStatus.textContent = b.status;
        this.infoStatus.dataset.status = b.status;
        const sold = b.status === '已售';
        this.infoSoldWrap.hidden = !sold;
        if (sold) {
            const soldAt = store.building(b.id)?.soldAt ?? null;
            this.infoSoldAt.textContent = soldAt
                ? new Date(soldAt).toLocaleString('zh-CN', { hour12: false })
                : '历史已售';
        }
        const record = store.building(b.id);
        this.infoMeta.textContent = b.note + ' · ' + (record?.style ?? styleNameOf(b));
        this.infoArea.textContent = String(record?.area ?? b.area);
        this.infoFloors.textContent = b.floors.join(' / ');
        this.infoView.textContent = `${b.orientation} · ${b.viewLabel}`;
        this.infoGarden.textContent = String(b.garden);
        this.infoParking.textContent = String(b.parking);
        this.infoPrice.textContent = (record?.totalPrice ?? b.price).toLocaleString('zh-CN');
        this.infoUnitPrice.textContent = (record?.unitPrice ?? Math.round((b.price * 10000) / b.area)).toLocaleString('zh-CN');
        this.floorList.innerHTML = '';
        for (const floor of b.floors) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'floor';
            const plan = floorPlanFor(b, floor);
            const meta = FLOOR_PLAN[b.type].find((item) => item.key === floor);
            const use = plan
                ? plan.units[0].rooms.slice(0, 3).map((room) => room.name).join(' · ')
                : meta?.use ?? '';
            button.dataset.floor = floor;
            button.innerHTML = `<b>${floor}</b><span>${use}</span>`;
            button.addEventListener('click', () => this.handlers.onFloor(floor));
            this.floorList.appendChild(button);
        }
        this.setExplodeState(exploded);
        this.setFloorActive(null);
        this.infoPanel.classList.add('is-open');
        this.infoPanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-selecting');
    }
    hideBuilding() {
        document.body.classList.remove('is-sunning');
        this.currentId = null;
        this.infoPanel.classList.remove('is-open');
        this.infoPanel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-selecting');
    }
    setExplodeState(exploded) {
        this.btnExplode.textContent = exploded ? '复位楼层' : '楼层分解';
        this.btnExplode.classList.toggle('is-on', exploded);
    }
    setFloorActive(floor) {
        for (const button of Array.from(this.floorList.querySelectorAll('.floor'))) {
            button.classList.toggle('is-active', button.dataset.floor === floor);
        }
    }
    // ---------------------------------------------------------------- 户型面板
    drawPlan(_plan, unit) {
        const canvas = this.planCanvas;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const rooms = unit.rooms;
        if (rooms.length === 0)
            return;
        const minX = Math.min(...rooms.map((r) => r.x - r.w / 2));
        const maxX = Math.max(...rooms.map((r) => r.x + r.w / 2));
        const minZ = Math.min(...rooms.map((r) => r.z - r.d / 2));
        const maxZ = Math.max(...rooms.map((r) => r.z + r.d / 2));
        const pad = 12;
        const scale = Math.min((w - pad * 2) / (maxX - minX), (h - pad * 2) / (maxZ - minZ));
        const ox = (w - (maxX - minX) * scale) / 2;
        const oz = (h - (maxZ - minZ) * scale) / 2;
        for (const room of rooms) {
            const x = ox + (room.x - room.w / 2 - minX) * scale;
            const y = oz + (maxZ - room.z - room.d / 2) * scale;
            const rw = room.w * scale;
            const rh = room.d * scale;
            ctx.fillStyle = '#' + ROOM_COLORS[room.kind].toString(16).padStart(6, '0');
            ctx.globalAlpha = 0.82;
            ctx.fillRect(x, y, rw, rh);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = 'rgba(255,255,255,0.32)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, rw - 1, rh - 1);
            if (rw > 38 && rh > 22) {
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = 'rgba(10,16,20,0.88)';
                ctx.font = '600 10px "Microsoft YaHei", sans-serif';
                ctx.fillText(room.name, x + rw / 2, y + rh / 2 - 4);
                ctx.fillStyle = 'rgba(10,16,20,0.6)';
                ctx.font = '400 8px "Microsoft YaHei", sans-serif';
                ctx.fillText(roomArea(room) + '㎡', x + rw / 2, y + rh / 2 + 8);
            }
        }
        const units = unit.id === 'all' ? _plan.units : [unit];
        for (const u of units) {
            const schema = villaSchema(_plan, u), map = (x, z) => [ox + (x - minX) * scale, oz + (maxZ - z) * scale];
            ctx.lineWidth = 3;
            for (const o of schema.openings) {
                ctx.strokeStyle = '#ffffff';
                const a = map(o.axis === 'v' ? o.at : o.center - o.width / 2, o.axis === 'h' ? o.at : o.center - o.width / 2), b = map(o.axis === 'v' ? o.at : o.center + o.width / 2, o.axis === 'h' ? o.at : o.center + o.width / 2);
                ctx.beginPath();
                ctx.moveTo(a[0], a[1]);
                ctx.lineTo(b[0], b[1]);
                ctx.stroke();
            }
            for (const w of schema.windows) {
                ctx.strokeStyle = '#5391a4';
                const a = map(w.axis === 'v' ? w.at : w.center - w.width / 2, w.axis === 'h' ? w.at : w.center - w.width / 2), b = map(w.axis === 'v' ? w.at : w.center + w.width / 2, w.axis === 'h' ? w.at : w.center + w.width / 2);
                ctx.beginPath();
                ctx.moveTo(a[0], a[1]);
                ctx.lineTo(b[0], b[1]);
                ctx.stroke();
            }
            ctx.fillStyle = '#6e665b';
            ctx.globalAlpha = .65;
            for (const f of schema.furniture)
                if (f.category === 'furniture') {
                    const a = map(f.x - f.hw, f.z + f.hd);
                    ctx.fillRect(a[0], a[1], f.hw * 2 * scale, f.hd * 2 * scale);
                }
            ctx.globalAlpha = 1;
        }
    }
    showPlan(building, plan, unit, activeRoom) {
        this.drawPlan(plan, unit);
        this.planTitle.textContent = `${building.id} · ${plan.floor}`;
        this.planNote.textContent = plan.note + ' · ' + styleNameOf(building) + '样板房';
        this.planUnits.innerHTML = '';
        if (plan.units.length > 1) {
            for (const item of [{ id: 'all', name: '整层' }, ...plan.units]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.unit = item.id;
                button.textContent = item.name;
                button.classList.toggle('is-active', item.id === unit.id);
                button.addEventListener('click', () => this.handlers.onUnit(item.id));
                this.planUnits.appendChild(button);
            }
            this.planUnits.style.display = '';
        }
        else {
            this.planUnits.style.display = 'none';
        }
        this.planFloors.innerHTML = '';
        for (const floorKey of building.floors) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.floor = floorKey;
            button.textContent = floorKey;
            button.classList.toggle('is-active', floorKey === plan.floor);
            button.addEventListener('click', () => this.handlers.onFloor(floorKey));
            this.planFloors.appendChild(button);
        }
        this.roomList.innerHTML = '';
        for (const room of unit.rooms) {
            const li = document.createElement('li');
            li.dataset.room = room.name;
            li.innerHTML = `<span class="dot" style="background:${hex(ROOM_COLORS[room.kind])}"></span><span class="name">${room.name}</span><span class="area">${roomArea(room)} m²</span>`;
            li.addEventListener('click', () => this.handlers.onRoom(room.name));
            li.classList.toggle('is-active', room.name === activeRoom);
            this.roomList.appendChild(li);
        }
        const footer = document.createElement('li');
        footer.className = 'roomlist__total';
        footer.innerHTML = `<span class="name">套内合计</span><span class="area">${unitArea(unit)} m²</span>`;
        this.roomList.appendChild(footer);
        this.planPanel.classList.add('is-open');
        this.planPanel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-planning');
        this.setFloorActive(plan.floor);
        this.hideBuilding();
    }
    hidePlan() {
        this.btnPlanWalk.textContent = '进入室内';
        this.planPanel.classList.remove('is-open');
        this.planPanel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-planning');
        this.setFloorActive(null);
    }
    setPlanRoom(name) {
        for (const li of Array.from(this.roomList.querySelectorAll('li[data-room]'))) {
            li.classList.toggle('is-active', li.dataset.room === name);
        }
        this.btnPlanWalk.textContent = name ? `进入${name}看景` : '进入室内';
    }
    get planning() {
        return this.planPanel.classList.contains('is-open');
    }
    // ---------------------------------------------------------------- 漫游
    showWalk(mode) {
        this.walkBar.classList.add('is-on');
        this.walkBar.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-walking');
        this.setWalkMode(mode);
    }
    hideWalk() {
        this.setWalkPrompt(null);
        this.walkBar.classList.remove('is-on');
        this.walkBar.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-walking');
    }
    setWalkMode(mode) {
        for (const button of Array.from(this.walkBar.querySelectorAll('[data-walkmode]'))) {
            button.classList.toggle('is-active', button.dataset.walkmode === mode);
        }
    }
    // ---------------------------------------------------------------- 室内
    showInterior(floorLabel, room) {
        this.interiorBar.classList.add('is-on');
        this.interiorBar.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-inside');
        this.roomBadgeFloor.textContent = floorLabel;
        this.roomBadgeRoom.textContent = room;
        this.setInteriorPrompt(null);
        this.setInteriorMode('first');
    }
    hideInterior() {
        this.setInteriorPrompt(null);
        this.interiorBar.classList.remove('is-on');
        this.interiorBar.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-inside');
    }
    setInteriorRoom(room) {
        this.roomBadgeRoom.textContent = room;
    }
    setWalkPrompt(html) {
        if (this.walkPrompt.innerHTML === (html ?? ''))
            return;
        this.walkPrompt.setAttribute('aria-hidden', String(!html));
        if (!html) {
            this.walkPrompt.classList.remove('is-on');
            this.walkPrompt.innerHTML = '';
            return;
        }
        this.walkPrompt.classList.add('is-on');
        this.walkPrompt.innerHTML = html;
    }
    setInteriorPrompt(html) {
        if (this.interiorPrompt.innerHTML === (html ?? ''))
            return;
        this.interiorPrompt.setAttribute('aria-hidden', String(!html));
        if (!html) {
            this.interiorPrompt.classList.remove('is-on');
            this.interiorPrompt.innerHTML = '';
            return;
        }
        this.interiorPrompt.classList.add('is-on');
        this.interiorPrompt.innerHTML = html;
    }
    setInteriorMode(mode) {
        for (const button of Array.from(this.interiorModes.querySelectorAll('[data-iview]'))) {
            button.classList.toggle('is-active', button.dataset.iview === mode);
        }
    }
    // ---------------------------------------------------------------- 销控 / 日照 / 讲解
    showSales(building, units, summary) {
        this.salesTitle.textContent = building.name;
        this.salesSummary.textContent = `在售 ${summary.available} · 锁定 ${summary.reserved} · 已售 ${summary.sold} · ${summary.minTotal}–${summary.maxTotal} 万`;
        this.salesTable.innerHTML = '';
        for (const unit of units) {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'sales__row-btn';
            row.dataset.unit = unit.id;
            row.innerHTML =
                `<span class="sales__unit">${unit.floor} · ${unit.name}</span>` +
                    `<span class="sales__area">${unit.area}㎡</span>` +
                    `<span class="sales__total">${unit.total}万</span>` +
                    `<span class="sales__status" data-s="${unit.status}">${SALE_STATUS_LABEL[unit.status]}</span>`;
            this.salesTable.appendChild(row);
        }
        this.salesPanel.classList.add('is-on');
        this.salesPanel.setAttribute('aria-hidden', 'false');
    }
    hideSales() {
        this.salesPanel.classList.remove('is-on');
        this.salesPanel.setAttribute('aria-hidden', 'true');
    }
    setSalesUnit(id) {
        for (const row of Array.from(this.salesTable.querySelectorAll('[data-unit]'))) {
            row.classList.toggle('is-active', row.dataset.unit === id);
        }
    }
    get loanInput() {
        return { down: Number(this.loanDown.value), years: Number(this.loanYears.value) };
    }
    setLoan(info) {
        this.loanDownLabel.textContent = `${info.down}%`;
        this.loanYearsLabel.textContent = `${info.years} 年`;
        const fmt = (v) => (v > 0 ? Math.round(v).toLocaleString('zh-CN') : '--');
        this.loanDownAmount.textContent = fmt(info.downAmount) + ' 万';
        this.loanAmount.textContent = fmt(info.loanAmount) + ' 万';
        this.loanMonthly.textContent = fmt(info.monthly);
        this.loanInterest.textContent = fmt(info.interest) + ' 万';
    }
    setSaleDetail(unit) {
        if (!unit) {
            this.salesDetail.textContent = '选择一套房查看详情';
            return;
        }
        this.salesDetail.textContent =
            unit.floor +
                ' · ' +
                unit.name +
                ' · ' +
                unit.area +
                '㎡ · ' +
                unit.unitPrice.toLocaleString('zh-CN') +
                ' 元/㎡ · 日照 ' +
                unit.sunHours +
                'h';
    }
    setLabelsActive(on) {
        el('btnLabels').classList.toggle('is-active', on);
        el('btnLabels').setAttribute('aria-pressed', String(on));
        const label = el('btnLabels').querySelector('[data-label-state]');
        if (label)
            label.textContent = on ? '已开启' : '已关闭';
    }
    setSunSeason(season) {
        for (const button of Array.from(this.sunSeasons.querySelectorAll('[data-season]'))) {
            button.classList.toggle('is-active', button.dataset.season === season);
        }
    }
    setSnowState(state, visible) {
        this.snowHud.hidden = !visible;
        if (!visible)
            return;
        this.snowDepthLabel.textContent = `积雪 ${state.centimeters} cm`;
        this.snowmenCount.textContent = String(state.snowmen);
        this.snowHits.textContent = String(state.hits);
        this.btnSnowReset.hidden = state.snowmen === 0;
    }
    setSunHour(hour) {
        this.sunSlider.value = String(hour);
        const h = Math.floor(hour);
        const m = Math.round((hour - h) * 60) % 60;
        this.sunTime.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    setSunDate(date) {
        this.sunDate.value = date;
    }
    setSunTimes(sunrise, sunset, dayLength) {
        const fmt = (value) => {
            const hour = Math.floor(value);
            const minute = Math.round((value - hour) * 60);
            return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        };
        this.sunTimes.textContent = `${fmt(sunrise)} / ${fmt(sunset)}`;
        this.sunDaylight.textContent = `${dayLength.toFixed(1)} h`;
    }
    setSunShadow(text) {
        this.sunShadow.textContent = text;
    }
    showSun() {
        document.body.classList.add('is-sunning');
        this.sunPanel.classList.add('is-on');
        this.sunPanel.setAttribute('aria-hidden', 'false');
    }
    hideSun() {
        document.body.classList.remove('is-sunning');
        this.sunPanel.classList.remove('is-on');
        this.sunPanel.setAttribute('aria-hidden', 'true');
    }
    setSunInfo(hour, altitude, azimuth, analysis) {
        this.sunSlider.value = String(hour);
        const h = Math.floor(hour);
        const m = Math.round((hour - h) * 60);
        this.sunTime.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        this.sunAltitude.textContent = `${altitude.toFixed(0)}°`;
        this.sunAzimuth.textContent = `${azimuth.toFixed(0)}°`;
        this.sunAnalysis.textContent = analysis;
    }
    showTour() {
        this.tourBar.classList.add('is-on');
        this.tourBar.setAttribute('aria-hidden', 'false');
        this.tourCaption.classList.add('is-on');
        this.tourCaption.setAttribute('aria-hidden', 'false');
    }
    hideTour() {
        this.tourBar.classList.remove('is-on');
        this.tourBar.setAttribute('aria-hidden', 'true');
        this.tourCaption.classList.remove('is-on');
        this.tourCaption.setAttribute('aria-hidden', 'true');
    }
    setTourStop(index, total, title, text) {
        this.tourIndex.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        this.tourTitle.textContent = title;
        this.tourText.textContent = text;
    }
    setTourPlaying(playing) {
        this.btnTourPlay.textContent = playing ? '暂停' : '播放';
    }
    // ---------------------------------------------------------------- 通用
    setStats(fps, draws, triangles) {
        this.statFps.textContent = `${fps.toFixed(0)} FPS`;
        this.statDraw.textContent = `${draws} draws`;
        this.statTris.textContent = `${(triangles / 1000).toFixed(0)}k tris`;
    }
    setSyncState(state) {
        this.syncState.textContent =
            state === 'connected' ? '实时同步' : state === 'connecting' ? '实时连接中' : '实时连接断开';
        this.syncState.classList.toggle('is-off', state !== 'connected');
        this.syncState.title =
            state === 'connected' ? 'WebSocket 已连接，房源状态实时同步' : 'WebSocket 未连接，使用轮询兜底';
    }
    toast(message, duration = 2600) {
        this.toastEl.textContent = message;
        this.toastEl.classList.add('is-on');
        window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('is-on'), duration);
    }
    clearToast() {
        window.clearTimeout(this.toastTimer);
        this.toastEl.classList.remove('is-on');
    }
    showTooltip(b, clientX, clientY) {
        this.tooltip.innerHTML = `${b.id}<em>${b.type} 型 · ${b.status}</em>`;
        this.tooltip.classList.add('is-on');
        const pad = 16;
        const rect = this.tooltip.getBoundingClientRect();
        const x = Math.min(window.innerWidth - rect.width - pad, clientX + 18);
        const y = Math.min(window.innerHeight - rect.height - pad, clientY + 18);
        this.tooltip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    hideTooltip() {
        this.tooltip.classList.remove('is-on');
    }
    setLoading(percent, text) {
        this.loadingBar.style.width = `${Math.round(percent * 100)}%`;
        this.loadingText.textContent = text;
    }
    finishLoading() {
        this.loading.classList.add('is-done');
    }
    /** 自检用：把面板当前显示值读回来 */
    panelSnapshot() {
        const firstRoom = this.roomList.querySelector('li[data-room]');
        return {
            id: this.infoId.textContent ?? '',
            status: this.infoStatus.textContent ?? '',
            area: this.infoArea.textContent ?? '',
            floors: this.infoFloors.textContent ?? '',
            view: this.infoView.textContent ?? '',
            price: this.infoPrice.textContent ?? '',
            open: this.infoPanel.classList.contains('is-open') ? '1' : '0',
            current: this.currentId ?? '',
            planOpen: this.planPanel.classList.contains('is-open') ? '1' : '0',
            planTitle: this.planTitle.textContent ?? '',
            firstRoom: firstRoom?.dataset.room ?? '',
            roomCount: String(this.roomList.querySelectorAll('li[data-room]').length),
        };
    }
}
