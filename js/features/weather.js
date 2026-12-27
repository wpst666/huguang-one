export const WEATHER_ICONS = {
    clear: '☀',
    partlyCloudy: '⛅',
    cloudy: '☁',
    overcast: '☁',
    fog: '🌫',
    drizzle: '🌦',
    rain: '🌧',
    heavyRain: '🌧',
    snow: '❄',
    thunder: '⛈',
};
export const WEATHER_LABELS = {
    clear: '晴',
    partlyCloudy: '多云',
    cloudy: '多云',
    overcast: '阴',
    fog: '雾',
    drizzle: '毛毛雨',
    rain: '雨',
    heavyRain: '大雨',
    snow: '雪',
    thunder: '雷暴',
};
export async function fetchWeather(base = '/api', force = false) {
    const response = await fetch(`${base}/weather${force ? '?force=1' : ''}`, { cache: 'no-store' });
    if (!response.ok)
        throw new Error(`天气接口 HTTP ${response.status}`);
    return (await response.json());
}
