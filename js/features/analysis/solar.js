import { BUILDINGS, CLUBHOUSE } from '../../data/community.js';
/** Beijing, China Standard Time. +X east, +Z north, +Y up.
 * NOAA fractional-year equations; azimuth is south=0, west positive.
 * https://gml.noaa.gov/grad/solcalc/solareqns.PDF */
export const PROJECT_GEO = { name: '北京', latitude: 39.9042, longitude: 116.4074, utcOffset: 8 };
export const LATITUDE = PROJECT_GEO.latitude;
export function setProjectGeo(name, latitude, longitude, utcOffset) { if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(utcOffset))
    throw Error('Invalid geography'); Object.assign(PROJECT_GEO, { name, latitude, longitude, utcOffset }); }
export const SEASONS = [
    { key: 'spring', label: '春分', month: 3, day: 21 },
    { key: 'summer', label: '夏至', month: 6, day: 21 },
    { key: 'autumn', label: '秋分', month: 9, day: 23 },
    { key: 'winter', label: '冬至', month: 12, day: 21 },
];
export function seasonOf(season) {
    return SEASONS.find((item) => item.key === season) ?? SEASONS[1];
}
export function dayOfYear(month, day) {
    const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let total = 0;
    for (let i = 0; i < month - 1; i += 1)
        total += days[i];
    return total + day;
}
export function dateToDayOfYear(date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match)
        return 172;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    return Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000) + 1;
}
function terms(doy, hour = 12) { const g = 2 * Math.PI / 365 * (doy - 1 + (hour - 12) / 24); return { decl: .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g), eq: 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)) }; }
export function declinationOf(doy) { return terms(doy).decl * 180 / Math.PI; }
export function solarPosition(doy, hour, latitude = PROJECT_GEO.latitude, longitude = PROJECT_GEO.longitude, utcOffset = PROJECT_GEO.utcOffset) {
    const rad = Math.PI / 180, lat = latitude * rad, { decl: dec, eq } = terms(doy, hour);
    const hourAngle = (hour * 60 + eq + 4 * longitude - 60 * utcOffset) / 4 - 180, H = hourAngle * rad;
    const east = -Math.cos(dec) * Math.sin(H), north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat), up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
    return { altitude: Math.asin(Math.max(-1, Math.min(1, up))) / rad, azimuth: Math.atan2(-east, -north) / rad, declination: dec / rad, hourAngle };
}
export function sunDirection(doy, hour, latitude = PROJECT_GEO.latitude) {
    const { altitude, azimuth } = solarPosition(doy, hour, latitude);
    const alt = (altitude * Math.PI) / 180;
    const az = (azimuth * Math.PI) / 180;
    return {
        x: -Math.sin(az) * Math.cos(alt),
        y: Math.sin(alt),
        z: -Math.cos(az) * Math.cos(alt),
    };
}
export function sunriseSunset(doy, latitude = PROJECT_GEO.latitude) {
    const lat = (latitude * Math.PI) / 180;
    const dec = (declinationOf(doy) * Math.PI) / 180;
    const cosH0 = -Math.tan(lat) * Math.tan(dec);
    const h0 = (Math.acos(Math.max(-1, Math.min(1, cosH0))) * 180) / Math.PI;
    const noon = 12 - (terms(doy).eq + 4 * PROJECT_GEO.longitude - 60 * PROJECT_GEO.utcOffset) / 60;
    const sunrise = noon - h0 / 15;
    const sunset = noon + h0 / 15;
    return {
        sunrise: Math.max(0, Math.min(24, sunrise)),
        sunset: Math.max(0, Math.min(24, sunset)),
        dayLength: Math.max(0, (h0 * 2) / 15),
    };
}
export function orientationNormal(orientation) { const x = orientation.includes('东') ? 1 : orientation.includes('西') ? -1 : 0, z = orientation.includes('北') ? 1 : orientation.includes('南') ? -1 : 0; const n = Math.hypot(x, z) || 1; return { x: x / n, z: z / n }; }
/** 主朝向有效日照小时数（太阳高度 > 12° 且照射到主立面） */
export function effectiveSunHours(orientation, doy, latitude = PROJECT_GEO.latitude) {
    const normal = orientationNormal(orientation);
    const { sunrise, sunset } = sunriseSunset(doy, latitude);
    let hours = 0;
    for (let hour = sunrise; hour <= sunset; hour += 0.5) {
        const { altitude, azimuth } = solarPosition(doy, hour, latitude);
        if (altitude <= 12)
            continue;
        const az = (azimuth * Math.PI) / 180;
        const hx = -Math.sin(az);
        const hz = -Math.cos(az);
        if (hx * normal.x + hz * normal.z > 0.05)
            hours += 0.5;
    }
    return Math.round(hours * 10) / 10;
}
const FOOTPRINTS = {
    A: [18, 14],
    B: [15, 12],
    C: [13, 11],
};
function buildingFootprint(building) {
    const [w, d] = FOOTPRINTS[building.type];
    return { x: building.x, z: building.z, hw: w / 2 + 0.3, hd: d / 2 + 0.3, rot: building.rotation };
}
function blockersOf(building) {
    const list = [buildingFootprint(building)];
    for (const other of BUILDINGS) {
        if (other.id !== building.id)
            list.push(buildingFootprint(other));
    }
    list.push({ x: CLUBHOUSE.x, z: CLUBHOUSE.z, hw: CLUBHOUSE.w / 2, hd: CLUBHOUSE.d / 2, rot: 0 });
    return list;
}
/** 线段与旋转矩形是否相交（2D） */
export function segmentHitsBox(x0, z0, x1, z1, box) {
    const cos = Math.cos(-box.rot);
    const sin = Math.sin(-box.rot);
    const toLocal = (x, z) => {
        const dx = x - box.x;
        const dz = z - box.z;
        return [dx * cos + dz * sin, -dx * sin + dz * cos];
    };
    const [ax, az] = toLocal(x0, z0);
    const [bx, bz] = toLocal(x1, z1);
    let t0 = 0;
    let t1 = 1;
    const dx = bx - ax;
    const dz = bz - az;
    const clip = (p, q) => {
        if (Math.abs(p) < 1e-9)
            return q >= 0;
        const r = q / p;
        if (p < 0) {
            if (r > t1)
                return false;
            if (r > t0)
                t0 = r;
        }
        else {
            if (r < t0)
                return false;
            if (r < t1)
                t1 = r;
        }
        return true;
    };
    return (clip(-dx, ax + box.hw) &&
        clip(dx, box.hw - ax) &&
        clip(-dz, az + box.hd) &&
        clip(dz, box.hd - az));
}
/** 楼栋周边庭院/花园的阴影覆盖率（0–1，越大越晒不到） */
export function shadowCoverage(building, doy, stepHours = 0.5, grid = 5, latitude = PROJECT_GEO.latitude) {
    const blockers = blockersOf(building);
    const radius = 12;
    const points = [];
    for (let ix = 0; ix < grid; ix += 1) {
        for (let iz = 0; iz < grid; iz += 1) {
            points.push([
                building.x - radius + (ix / (grid - 1)) * radius * 2,
                building.z - radius + (iz / (grid - 1)) * radius * 2,
            ]);
        }
    }
    const { sunrise, sunset } = sunriseSunset(doy, latitude);
    let total = 0;
    let shadowed = 0;
    const perHour = [];
    for (let hour = sunrise; hour <= sunset; hour += stepHours) {
        const dir = sunDirection(doy, hour, latitude);
        if (dir.y <= 0.05)
            continue;
        let hourShadow = 0;
        for (const [x, z] of points) {
            if (segmentHitsBox(x, z, x, z, blockers[0]))
                continue;
            const length = 80;
            const tx = x + dir.x * length;
            const tz = z + dir.z * length;
            const blocked = blockers.some((box) => segmentHitsBox(x, z, tx, tz, box));
            if (blocked)
                hourShadow += 1;
            total += 1;
        }
        const ratio = hourShadow / points.length;
        shadowed += hourShadow;
        perHour.push({ hour: Math.round(hour * 10) / 10, ratio: Math.round(ratio * 100) / 100 });
    }
    return {
        ratio: total > 0 ? Math.round((shadowed / total) * 100) / 100 : 0,
        samples: total,
        hours: Math.round((sunset - sunrise) * 10) / 10,
        perHour,
    };
}
export function seasonForDate(date) {
    const doy = dateToDayOfYear(date);
    let best = 'summer';
    let bestDistance = Infinity;
    for (const season of SEASONS) {
        const target = dayOfYear(season.month, season.day);
        const diff = Math.abs(target - doy);
        const distance = Math.min(diff, 365 - diff);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = season.key;
        }
    }
    return best;
}
