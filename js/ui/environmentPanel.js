const PHASE_LABEL = {
    night: '夜晚',
    dawn: '黎明',
    day: '白天',
    dusk: '黄昏',
};
function el(id) {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing element #${id}`);
    return node;
}
/** 昼夜与天气面板（阶段 4） */
export class EnvironmentPanel {
    panel = el('envPanel');
    time = el('envTime');
    phase = el('envPhase');
    hour = el('envHour');
    quick = el('envQuick');
    weather = el('envWeather');
    altitude = el('envAltitude');
    lightsLabel = el('envLightsLabel');
    auto = el('envAuto');
    lights = el('envLights');
    constructor(handlers) {
        document.getElementById('btnEnv')?.addEventListener('click', () => this.open());
        el('btnEnvClose').addEventListener('click', () => this.close());
        el('btnEnvBack').addEventListener('click', () => handlers.onBack());
        this.hour.addEventListener('input', () => handlers.onHour(Number(this.hour.value)));
        for (const button of Array.from(this.quick.querySelectorAll('[data-hour]'))) {
            button.addEventListener('click', () => handlers.onHour(Number(button.dataset.hour)));
        }
        for (const button of Array.from(this.weather.querySelectorAll('[data-weather]'))) {
            button.addEventListener('click', () => handlers.onWeather(button.dataset.weather));
        }
        this.auto.addEventListener('change', () => handlers.onAuto(this.auto.checked));
        this.lights.addEventListener('change', () => handlers.onLights(this.lights.checked));
    }
    open() {
        this.panel.classList.add('is-on');
        this.panel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-env');
    }
    close() {
        this.panel.classList.remove('is-on');
        this.panel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-env');
    }
    setState(state) {
        this.hour.value = state.hour.toFixed(2);
        const hours = Math.floor(state.hour);
        const minutes = Math.round((state.hour - hours) * 60) % 60;
        this.time.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        this.phase.textContent = PHASE_LABEL[state.phase];
        this.altitude.textContent = `${state.sunAltitude.toFixed(1)}°`;
        this.lightsLabel.textContent = `${Math.round(state.lights * 100)}%`;
        this.auto.checked = state.auto;
        for (const button of Array.from(this.weather.querySelectorAll('[data-weather]'))) {
            button.classList.toggle('is-on', button.dataset.weather === state.weather);
        }
    }
}
