const get = (id) => document.getElementById(id);
/** Navigation only delegates to existing scene actions; it owns no scene data. */
export class MinimalNavigation {
    nav = get('mainNavigation');
    settings = get('menu-settings');
    life = get('lifeDrawer');
    context = '';
    menus = [];
    opened = null;
    constructor(actions) {
        const lifeButton = get('btnCommunityLife');
        lifeButton.className = 'nav-primary';
        this.nav.append(lifeButton);
        lifeButton.style.cssText = 'position:static;transform:none';
        this.menus.push(...this.nav.querySelectorAll('.nav-popover'));
        for (const menu of this.menus) {
            document.body.append(menu);
            menu.addEventListener('click', e => { if (e.target.closest('.nav-action'))
                this.closeMenus(); });
        }
        get('performanceContent').append(document.querySelector('.statusbar'));
        const panels = { btnRecommend: ['recommendPanel', 'btnRecommendClose'], btnCompareNav: ['comparePanel', 'btnCompareClose'], btnAnalysis: ['analysisPanel', 'btnAnalysisClose'], btnStats: ['statsPanel', 'btnStatsClose'], btnWeather: ['weatherPanel', 'btnWeatherClose'], btnEnvironmentNav: ['envPanel', 'btnEnvClose'], btnSun: ['sunPanel', 'btnSunClose'], btnCommunity: ['communityPanel', 'btnCommunityClose'], btnPark: ['parkPanel', 'btnParkClose'] };
        for (const menu of this.menus)
            menu.addEventListener('click', e => { const id = e.target.closest('.nav-action')?.id; if (!id || !panels[id])
                return; for (const [key, [panel, close]] of Object.entries(panels))
                if (key !== id && get(panel).getAttribute('aria-hidden') === 'false')
                    get(close).click(); }, true);
        this.nav.querySelectorAll('.nav-primary:not(#btnCommunityLife)').forEach(b => b.addEventListener('click', () => this.toggle(b)));
        this.nav.addEventListener('click', e => { if (e.target.closest('.nav-action'))
            this.closeMenus(); });
        document.addEventListener('keydown', e => { const focus = document.activeElement; if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key))
            return; const primary = focus.classList.contains('nav-primary'); const buttons = primary ? [...this.nav.querySelectorAll('.nav-primary')].filter(b => !b.parentElement?.hidden) : [...focus.closest('.nav-popover')?.querySelectorAll('button') ?? []]; if (!buttons.length)
            return; e.preventDefault(); if (primary && e.key === 'ArrowDown') {
            if (this.opened !== focus)
                this.toggle(focus);
            get(focus.getAttribute('aria-controls')).querySelector('button,select,a')?.focus();
            return;
        } const i = buttons.indexOf(focus), delta = ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1; buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + delta + buttons.length) % buttons.length].focus(); });
        document.addEventListener('pointerdown', e => { const target = e.target; if (!this.nav.contains(target) && !this.settings.contains(target) && !this.menus.some(menu => menu.contains(target)))
            this.closeMenus(); if (!get('communityLife').contains(target) && !get('btnCommunityLife').contains(target))
            this.setLife(false); });
        document.addEventListener('keydown', e => { if (e.key !== 'Escape')
            return; if (this.opened || !this.life.hidden || !get('projectInfo').hidden) {
            e.preventDefault();
            e.stopImmediatePropagation();
            const previous = this.opened;
            this.closeMenus();
            this.setLife(false);
            get('projectInfo').hidden = true;
            previous?.focus();
        } }, true);
        this.settings.querySelector('[data-close-settings]')?.addEventListener('click', () => { this.closeMenus(); get('nav-settings').focus(); });
        get('displayQuality').addEventListener('change', e => actions.quality(e.target.value));
        get('lifeDensity').addEventListener('change', e => actions.quality(e.target.value));
        get('btnFilterNav').addEventListener('click', () => { document.body.classList.toggle('filter-expanded'); get('filterPanel').querySelector('button')?.focus(); });
        get('btnCompareNav').addEventListener('click', () => actions.compare());
        get('btnCommercialNav').addEventListener('click', () => actions.region('commercial'));
        get('btnEnvironmentNav').addEventListener('click', () => get('btnWeatherSim').click());
        // Capture the existing overview action so it also exits a shop or an active walk correctly.
        get('btnOverview').addEventListener('click', e => { e.stopImmediatePropagation(); this.closeMenus(); actions.overview(); }, true);
        get('btnWalk').addEventListener('click', e => { e.stopImmediatePropagation(); this.closeMenus(); actions.walk('first'); }, true);
        get('btnWalkThird').addEventListener('click', () => actions.walk('third'));
        get('btnProjectInfo').addEventListener('click', () => { get('projectInfo').hidden = false; get('projectInfo').querySelector('button')?.focus(); });
        document.querySelector('[data-close-project]')?.addEventListener('click', () => { get('projectInfo').hidden = true; });
        get('btnCommunityLife').addEventListener('click', () => { const open = this.life.hidden; this.closeMenus(); this.setLife(open); });
        get('btnLifeClose').addEventListener('click', () => this.setLife(false));
        get('lifeEnabled').addEventListener('change', e => { const on = e.target.checked; actions.enabled(on); get('communityLife').classList.toggle('is-paused', !on); });
        get('btnLifeDay').addEventListener('click', () => actions.day());
        get('btnLifeObserve').addEventListener('click', () => { actions.observe(); this.setLife(false); });
        get('lifeRegion').addEventListener('change', e => { actions.region(e.target.value); this.setLife(false); });
        new MutationObserver(() => this.syncContext()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        // A newly opened information or shopping panel always has priority over life controls.
        new MutationObserver(records => { if (this.life.hidden)
            return; if (records.some(r => { const target = r.target; return target.matches('.panel,.shop-ui section,.urban-card,.place-card,.facility-card') && !target.hidden && (target.classList.contains('is-open') || target.classList.contains('is-on') || target.closest('.shop-ui')); }))
            this.setLife(false); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
        window.addEventListener('resize', () => { this.closeMenus(); this.layoutChrome(); if (!this.life.hidden)
            this.placeLife(); });
        this.syncContext();
    }
    setQuality(q) { get('displayQuality').value = q; get('lifeDensity').value = q; }
    closeMenus() { if (this.opened) {
        get(this.opened.getAttribute('aria-controls')).hidden = true;
        this.opened.setAttribute('aria-expanded', 'false');
        this.opened = null;
    } }
    toggle(button) { const reopen = this.opened !== button; this.closeMenus(); this.setLife(false); get('projectInfo').hidden = true; if (reopen) {
        this.opened = button;
        const menu = get(button.getAttribute('aria-controls'));
        menu.hidden = false;
        if (menu.classList.contains('nav-popover')) {
            const r = button.getBoundingClientRect();
            menu.style.top = (r.bottom + 12) + 'px';
            menu.style.left = (innerWidth <= 760 ? 10 : Math.max(12, Math.min(innerWidth - 222, r.right - 210))) + 'px';
            menu.style.right = innerWidth <= 760 ? '10px' : 'auto';
        }
        button.setAttribute('aria-expanded', 'true');
    } }
    setLife(on) { document.body.classList.toggle('life-focus', on); this.life.hidden = !on; get('btnCommunityLife').setAttribute('aria-expanded', String(on)); if (on)
        this.placeLife(); }
    placeLife() { const w = this.life.offsetWidth, h = this.life.offsetHeight; const occupied = [...document.querySelectorAll('.panel,.shop-ui__product,.shop-ui__cart,.shop-ui__catalog,.urban-card,.place-card,.facility-card')].filter(p => !p.hidden && getComputedStyle(p).visibility !== 'hidden' && getComputedStyle(p).display !== 'none' && (p.classList.contains('is-open') || p.classList.contains('is-on') || p.closest('.shop-ui') || p.id === 'filterPanel' || p.matches('.facility-card,.urban-card,.place-card'))).map(p => p.getBoundingClientRect()); const positions = [innerWidth - w - 20, (innerWidth - w) / 2, 20]; const top = this.life.getBoundingClientRect().top; let best = positions[0], cost = Infinity; for (const left of positions) {
        let area = 0;
        for (const r of occupied)
            area += Math.max(0, Math.min(left + w, r.right) - Math.max(left, r.left)) * Math.max(0, Math.min(top + h, r.bottom) - Math.max(top, r.top));
        if (area < cost) {
            cost = area;
            best = left;
        }
    } this.life.style.left = Math.max(10, best) + 'px'; }
    layoutChrome() { this.nav.style.top = ''; this.settings.style.top = ''; this.settings.style.maxHeight = ''; if (this.context === 'shop') {
        const header = document.querySelector('.shop-ui__header');
        if (header) {
            const top = header.getBoundingClientRect().bottom + 10;
            this.nav.style.top = top + 'px';
            const settingsTop = top + this.nav.offsetHeight + 12;
            this.settings.style.top = settingsTop + 'px';
            this.settings.style.maxHeight = Math.max(120, innerHeight - settingsTop - 16) + 'px';
        }
    } }
    syncContext() { const b = document.body.classList; const context = b.contains('is-shop') ? 'shop' : b.contains('is-inside') ? 'inside' : b.contains('is-planning') ? 'planning' : b.contains('is-walking') ? 'walking' : b.contains('is-selecting') ? 'selecting' : 'overview'; if (context === this.context)
        return; this.context = context; document.body.dataset.uiContext = context; this.closeMenus(); this.setLife(false); get('projectInfo').hidden = true; for (const item of this.nav.querySelectorAll('[data-contexts]'))
        item.hidden = !item.dataset.contexts.split(' ').includes(context); const inside = ['inside', 'shop', 'planning'].includes(context); get('lifeOutdoor').hidden = inside; get('lifeTitle').textContent = context === 'shop' ? '商铺生活' : inside ? '住宅生活' : '社区生活'; get('lifeSceneLabel').textContent = context === 'shop' ? 'SHOP LIFE' : inside ? 'HOME LIFE' : 'COMMUNITY LIFE'; get('lifeDensity').parentElement.hidden = inside; get('lifeDensity').parentElement.nextElementSibling?.toggleAttribute('hidden', inside); this.layoutChrome(); }
}
