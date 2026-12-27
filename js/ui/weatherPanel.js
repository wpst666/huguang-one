import { WEATHER_ICONS, WEATHER_LABELS, } from '../features/weather.js';
function el(id) {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`missing element #${id}`);
    return node;
}
const MODE_LABEL = {
    real: '真实',
    forecast: '预报',
    sim: '模拟',
};
/** 真实天气面板：当前 / 7 天 / 逐小时 / 模式切换 */
export class WeatherPanel {
    handlers;
    panel = el('weatherPanel');
    city = el('weatherCity');
    temp = el('weatherTemp');
    kind = el('weatherKind');
    meta = el('weatherMeta');
    modeBadge = el('weatherModeBadge');
    cachedBadge = el('weatherCachedBadge');
    updated = el('weatherUpdated');
    daily = el('weatherDaily');
    hourly = el('weatherHourly');
    error = el('weatherError');
    selectedDate = '';
    constructor(handlers) {
        this.handlers = handlers;
        el('btnWeather').addEventListener('click', () => this.open());
        el('btnWeatherClose').addEventListener('click', () => this.close());
        el('btnWeatherRefresh').addEventListener('click', () => handlers.onRefresh(true));
        el('btnWeatherReal').addEventListener('click', () => handlers.onReal());
        el('btnWeatherSim').addEventListener('click', () => handlers.onSimulate());
    }
    open() {
        this.panel.classList.add('is-on');
        this.panel.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-weather');
    }
    close() {
        this.panel.classList.remove('is-on');
        this.panel.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-weather');
    }
    setMode(mode) {
        this.modeBadge.textContent = MODE_LABEL[mode];
        this.modeBadge.dataset.mode = mode;
    }
    setLoading() {
        this.error.textContent = '正在获取天气…';
    }
    setError(message) {
        this.error.textContent = message;
    }
    setData(response) {
        if (!response.ok || !response.data) {
            this.setError(response.error ?? '天气数据不可用');
            return;
        }
        this.error.textContent = response.stale ? response.error ?? '' : '';
        this.cachedBadge.textContent = response.cached ? '缓存' : '实时';
        this.cachedBadge.dataset.cached = String(response.cached);
        this.updated.textContent = response.fetchedAt
            ? `${new Date(response.fetchedAt).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })} 更新`
            : '';
        this.renderCurrent(response.data);
        if (!this.selectedDate)
            this.selectedDate = response.data.daily[0]?.date ?? '';
        this.renderDaily(response.data);
        this.renderHourly(response.data);
    }
    renderCurrent(data) {
        const current = data.current;
        this.city.textContent = data.location.city;
        this.temp.textContent = String(Math.round(current.temperature));
        this.kind.innerHTML = `${WEATHER_ICONS[current.kind]} ${WEATHER_LABELS[current.kind]}`;
        this.meta.textContent = `体感 ${Math.round(current.apparentTemperature)}° · 湿度 ${current.humidity}% · 风 ${Math.round(current.windSpeed)} km/h`;
    }
    renderDaily(data) {
        this.daily.innerHTML = '';
        for (const day of data.daily) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `weather-day${day.date === this.selectedDate ? ' is-on' : ''}`;
            const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString('zh-CN', { weekday: 'short' });
            button.innerHTML = `
        <span class="weather-day__week">${weekday}</span>
        <span class="weather-day__icon">${WEATHER_ICONS[day.kind]}</span>
        <span class="weather-day__temp">${Math.round(day.tempMax)}° / ${Math.round(day.tempMin)}°</span>
        <span class="weather-day__rain">降水 ${day.precipitationProbability}%</span>
      `;
            button.addEventListener('click', () => {
                this.selectedDate = day.date;
                this.renderDaily(data);
                this.renderHourly(data);
                this.handlers.onPreview(day.kind, day.date, 12);
            });
            this.daily.appendChild(button);
        }
    }
    renderHourly(data) {
        const date = this.selectedDate;
        const hours = data.hourly.filter((item) => item.time.startsWith(date));
        this.hourly.innerHTML = '';
        if (hours.length === 0) {
            this.hourly.innerHTML = '<p class="weather__empty">该日没有逐小时数据</p>';
            return;
        }
        for (const hour of hours) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'weather-hour';
            const time = hour.time.slice(11, 16);
            button.innerHTML = `<span>${time}</span><b>${WEATHER_ICONS[hour.kind]}</b><em>${Math.round(hour.temperature)}°</em><small>${hour.precipitationProbability}%</small>`;
            button.addEventListener('click', () => {
                const hourValue = Number(time.slice(0, 2));
                this.handlers.onPreview(hour.kind, date, hourValue);
            });
            this.hourly.appendChild(button);
        }
    }
}
