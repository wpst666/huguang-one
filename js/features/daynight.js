import * as THREE from 'three';
import { dateToDayOfYear, solarPosition } from './analysis/solar.js';
import { SITE_ZONES } from '../config/siteLayout.js';
import { LAKE_OUTLINE, WORLD, CLUBHOUSE, CLUB_POOL, GARDEN, PARKING } from '../data/community.js';
const NIGHT_COLORS = { top: 0x050a18, horizon: 0x0d1624, bottom: 0x04070b, fog: 0x0a1018 };
const DAY_COLORS = { top: 0x2a5a8e, horizon: 0xb9d4e8, bottom: 0x8a9a8c, fog: 0xd5dfe2 };
const DUSK_HORIZON = 0xff8a5a;
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function smoothstep(edge0, edge1, value) {
    const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}
function lerpColor(a, b, t) {
    return new THREE.Color(a).lerp(new THREE.Color(b), t);
}
export function phaseOf(hour, date = '2026-06-21') {
    const altitude = solarPosition(dateToDayOfYear(date), hour).altitude;
    if (altitude < -6)
        return 'night';
    if (altitude < 6)
        return hour < 12 ? 'dawn' : 'dusk';
    return 'day';
}
export class DayNightController {
    options;
    hour = 12;
    date = '2026-06-21';
    weather = 'clear';
    auto = true;
    lightsEnabled = true;
    current;
    target;
    elapsed = 0;
    outdoorEffects = new THREE.Group();
    moon;
    pointSources = [];
    lightSelectionTimer = 1;
    lightSelectionPosition = new THREE.Vector3(Infinity, 0, Infinity);
    pointLights = [];
    lampPools = null;
    stars;
    rain;
    snow;
    rainPositions;
    snowPositions;
    lampHeadMaterial;
    wet;
    flash = 0;
    flashTimer = 10;
    constructor(options) {
        this.options = options;
        this.outdoorEffects.name = 'outdoor-weather-lighting';
        options.scene.add(this.outdoorEffects);
        this.current = this.computeTarget();
        this.target = this.computeTarget();
        this.moon = new THREE.DirectionalLight(0x9db7e8, 0);
        this.moon.position.set(-120, 160, -80);
        this.outdoorEffects.add(this.moon);
        const lightSpots = [
            { x: SITE_ZONES.mainGate.x, z: SITE_ZONES.mainGate.z, color: 0xffcf9a, intensity: 55, distance: 40 },
            { x: GARDEN.x, z: GARDEN.z, color: 0xffd9a0, intensity: 45, distance: 60 },
            { x: CLUBHOUSE.x, z: CLUBHOUSE.z, color: 0xffd9a0, intensity: 40, distance: 55 },
            { x: 148, z: 94, color: 0xeaf4ff, intensity: 35, distance: 45 },
            { x: -36, z: 40, color: 0xffcf9a, intensity: 30, distance: 50 },
            { x: PARKING.x, z: PARKING.z, color: 0xffe2b0, intensity: 30, distance: 45 },
            { x: -36, z: -20, color: 0xffcf9a, intensity: 25, distance: 45 },
            { x: CLUB_POOL.x, z: CLUB_POOL.z, color: 0x9fe6ff, intensity: 30, distance: 35 },
            ...[SITE_ZONES.eastGate, SITE_ZONES.northGate, SITE_ZONES.rearGate].map(g => ({ x: g.x, z: g.z, y: 6, color: 0xffd2a0, intensity: 28, distance: 25 })),
            ...(options.extraSpots ?? []),
        ];
        this.pointSources.push(...lightSpots);
        // Six reusable real lights; all source locations remain visible through instanced glow pools.
        for (let i = 0; i < 6; i++) {
            const light = new THREE.PointLight(0xffd2a0, 0, 40, 2);
            light.castShadow = false;
            light.visible = false;
            this.outdoorEffects.add(light);
            this.pointLights.push({ light, base: 0 });
        }
        const lampSites = [...(options.lamps ?? []), ...lightSpots];
        if (lampSites.length > 0) {
            const geometry = new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2);
            const material = new THREE.MeshBasicMaterial({
                color: 0xffc07a,
                map: lightPoolTexture(),
                transparent: true,
                opacity: 0,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            });
            this.lampPools = new THREE.InstancedMesh(geometry, material, lampSites.length);
            const matrix = new THREE.Matrix4();
            lampSites.forEach((lamp, index) => {
                matrix.makeTranslation(lamp.x, 0.12, lamp.z);
                this.lampPools?.setMatrixAt(index, matrix);
            });
            this.lampPools.instanceMatrix.needsUpdate = true;
            this.lampPools.renderOrder = 3;
            this.outdoorEffects.add(this.lampPools);
        }
        this.stars = this.createStars();
        this.outdoorEffects.add(this.stars);
        // 雨天地面湿润反光层（带湖面缺口）
        const wetShape = new THREE.Shape();
        wetShape.moveTo(WORLD.minX, -WORLD.minZ);
        wetShape.lineTo(WORLD.maxX, -WORLD.minZ);
        wetShape.lineTo(WORLD.maxX, -WORLD.maxZ);
        wetShape.lineTo(WORLD.minX, -WORLD.maxZ);
        wetShape.closePath();
        const wetHole = new THREE.Path();
        LAKE_OUTLINE.forEach(([x, z], index) => {
            if (index === 0)
                wetHole.moveTo(x, -z);
            else
                wetHole.lineTo(x, -z);
        });
        wetHole.closePath();
        wetShape.holes.push(wetHole);
        this.wet = new THREE.Mesh(new THREE.ShapeGeometry(wetShape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
            color: 0x17242c,
            roughness: 0.18,
            metalness: 0.35,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: THREE.DoubleSide,
        }));
        this.wet.position.y = 0.05;
        this.wet.renderOrder = 2;
        this.wet.visible = false;
        this.outdoorEffects.add(this.wet);
        const rainCount = 1500;
        this.rainPositions = new Float32Array(rainCount * 6);
        for (let i = 0; i < rainCount; i += 1) {
            const x = -120 + Math.random() * 260;
            const y = 5 + Math.random() * 70;
            const z = -110 + Math.random() * 280;
            this.rainPositions[i * 6] = x;
            this.rainPositions[i * 6 + 1] = y;
            this.rainPositions[i * 6 + 2] = z;
            this.rainPositions[i * 6 + 3] = x + 0.15;
            this.rainPositions[i * 6 + 4] = y - 2.6;
            this.rainPositions[i * 6 + 5] = z;
        }
        const rainGeometry = new THREE.BufferGeometry();
        rainGeometry.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
        this.rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: 0xbcd8f0, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
        this.rain.frustumCulled = false;
        this.outdoorEffects.add(this.rain);
        const snowCount = 1800;
        this.snowPositions = new Float32Array(snowCount * 3);
        for (let i = 0; i < snowCount; i += 1) {
            this.snowPositions[i * 3] = -120 + Math.random() * 260;
            this.snowPositions[i * 3 + 1] = Math.random() * 70;
            this.snowPositions[i * 3 + 2] = -110 + Math.random() * 280;
        }
        const snowGeometry = new THREE.BufferGeometry();
        snowGeometry.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
        this.snow = new THREE.Points(snowGeometry, new THREE.PointsMaterial({
            size: 2.6,
            color: 0xffffff,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            sizeAttenuation: false,
            fog: false,
        }));
        this.snow.frustumCulled = false;
        this.outdoorEffects.add(this.snow);
        this.lampHeadMaterial = options.lampHeadMaterial;
        this.apply();
    }
    createStars() {
        const count = 600;
        const positions = new Float32Array(count * 3);
        let seed = 9137;
        const random = () => {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
        };
        for (let i = 0; i < count; i += 1) {
            const theta = random() * Math.PI * 2;
            const phi = Math.acos(0.05 + random() * 0.9);
            const radius = 2400;
            positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
            positions[i * 3 + 1] = Math.cos(phi) * radius;
            positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
            color: 0xdfeaff,
            size: 1.8,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            fog: false,
            sizeAttenuation: false,
        });
        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        points.onBeforeRender = (_r, _s, camera) => { points.position.copy(camera.position); points.updateMatrixWorld(); };
        return points;
    }
    computeTarget() {
        const doy = dateToDayOfYear(this.date);
        const position = solarPosition(doy, this.hour);
        const altitude = position.altitude;
        const dayFactor = smoothstep(-6, 8, altitude);
        const night = 1 - smoothstep(-6, 4, altitude);
        const factorMap = {
            clear: 1,
            partlyCloudy: 0.82,
            cloudy: 0.55,
            overcast: 0.35,
            fog: 0.3,
            drizzle: 0.5,
            rain: 0.25,
            heavyRain: 0.12,
            snow: 0.55,
            thunder: 0.1,
        };
        const weatherFactor = factorMap[this.weather] ?? 1;
        let colors = {
            top: lerpColor(NIGHT_COLORS.top, DAY_COLORS.top, dayFactor).getHex(),
            horizon: lerpColor(NIGHT_COLORS.horizon, DAY_COLORS.horizon, dayFactor).getHex(),
            bottom: lerpColor(NIGHT_COLORS.bottom, DAY_COLORS.bottom, dayFactor).getHex(),
            fog: lerpColor(NIGHT_COLORS.fog, DAY_COLORS.fog, dayFactor).getHex(),
        };
        // 低太阳时把地平线染暖（黄昏/黎明）
        const warmth = clamp(1 - Math.abs(altitude) / 12, 0, 1) * (1 - night * 0.6);
        colors = {
            ...colors,
            horizon: lerpColor(colors.horizon, DUSK_HORIZON, warmth * 0.75).getHex(),
        };
        // 天气把天空压灰
        const grayMap = {
            clear: 0,
            partlyCloudy: 0.2,
            cloudy: 0.55,
            overcast: 0.75,
            fog: 0.8,
            drizzle: 0.55,
            rain: 0.7,
            heavyRain: 0.85,
            snow: 0.5,
            thunder: 0.9,
        };
        const weatherGray = grayMap[this.weather] ?? 0;
        const gray = this.weather === 'snow' ? 0xcfd8de : 0x6a747c;
        colors = {
            top: lerpColor(colors.top, gray, weatherGray * 0.7).getHex(),
            horizon: lerpColor(colors.horizon, gray, weatherGray * 0.8).getHex(),
            bottom: lerpColor(colors.bottom, gray, weatherGray * 0.6).getHex(),
            fog: lerpColor(colors.fog, gray, weatherGray * 0.7).getHex(),
        };
        const fogExtra = {
            clear: 0,
            partlyCloudy: 0,
            cloudy: 0.00025,
            overcast: 0.0004,
            fog: 0.0028,
            drizzle: 0.0005,
            rain: 0.0009,
            heavyRain: 0.0016,
            snow: 0.0006,
            thunder: 0.0012,
        };
        const fogDensity = 0.00055 + night * 0.00045 + (fogExtra[this.weather] ?? 0);
        return {
            sunIntensity: altitude <= 0 ? 0 : 3.1 * Math.pow(Math.sin(altitude * Math.PI / 180), .35) * weatherFactor,
            sunColor: new THREE.Color(0xffb070).lerp(new THREE.Color(0xfff4e2), clamp(altitude / 60, 0, 1)).getHex(),
            moonIntensity: night * 0.35,
            hemiIntensity: 0.18 + dayFactor * 0.42 - (this.weather === 'rain' ? 0.08 : 0),
            exposure: 0.92 + dayFactor * 0.28,
            fogDensity,
            colors,
            night: this.lightsEnabled ? night : 0,
            weather: this.weather,
        };
    }
    setHour(hour) {
        this.hour = ((hour % 24) + 24) % 24;
        this.target = this.computeTarget();
    }
    setWeather(weather) {
        this.weather = weather;
        this.target = this.computeTarget();
    }
    setDate(date) {
        this.date = date;
        this.target = this.computeTarget();
    }
    setAuto(auto) {
        this.auto = auto;
    }
    setLights(enabled) {
        this.lightsEnabled = enabled;
        this.target = this.computeTarget();
    }
    /** 立即收敛到目标状态（截图/验收用，不改变用户侧的平滑过渡） */
    snap() {
        this.current = this.computeTarget();
        this.target = this.current;
        this.apply();
        this.updateWeather(0);
    }
    state() {
        const position = solarPosition(dateToDayOfYear(this.date), this.hour);
        return {
            hour: Math.round(this.hour * 100) / 100,
            weather: this.weather,
            phase: phaseOf(this.hour, this.date),
            sunAltitude: Math.round(position.altitude * 10) / 10,
            lights: Math.round(this.current.night * 100) / 100,
            auto: this.auto,
            date: this.date,
        };
    }
    update(dt) {
        this.elapsed += dt;
        if (this.auto) {
            // 真实时间 2 倍：真实 1 天 = 场景 2 天
            this.hour += (dt * 48) / 86400;
            if (this.hour >= 24) {
                this.hour -= 24;
                this.date = advanceDate(this.date, 1);
            }
            this.target = this.computeTarget();
        }
        if (this.weather === 'thunder') {
            this.flashTimer -= dt;
            if (this.flashTimer <= 0) {
                this.flash = 1;
                this.flashTimer = 8 + Math.random() * 8;
            }
        }
        if (this.flash > 0)
            this.flash = Math.max(0, this.flash - dt * 5);
        this.lightSelectionTimer += dt;
        const alpha = 1 - Math.exp(-dt * 2.6);
        this.current.sunIntensity += (this.target.sunIntensity - this.current.sunIntensity) * alpha;
        this.current.moonIntensity += (this.target.moonIntensity - this.current.moonIntensity) * alpha;
        this.current.hemiIntensity += (this.target.hemiIntensity - this.current.hemiIntensity) * alpha;
        this.current.exposure += (this.target.exposure - this.current.exposure) * alpha;
        this.current.fogDensity += (this.target.fogDensity - this.current.fogDensity) * alpha;
        this.current.night += (this.target.night - this.current.night) * alpha;
        this.current.colors.top = this.lerpHex(this.current.colors.top, this.target.colors.top, alpha);
        this.current.colors.horizon = this.lerpHex(this.current.colors.horizon, this.target.colors.horizon, alpha);
        this.current.colors.bottom = this.lerpHex(this.current.colors.bottom, this.target.colors.bottom, alpha);
        this.current.colors.fog = this.lerpHex(this.current.colors.fog, this.target.colors.fog, alpha);
        this.current.sunColor = this.lerpHex(this.current.sunColor, this.target.sunColor, alpha);
        this.apply();
        this.updateWeather(dt);
    }
    lerpHex(current, target, alpha) {
        return new THREE.Color(current).lerp(new THREE.Color(target), alpha).getHex();
    }
    apply() {
        const env = this.options.env;
        const position = solarPosition(dateToDayOfYear(this.date), this.hour);
        const altitude = (position.altitude * Math.PI) / 180;
        const azimuth = (position.azimuth * Math.PI) / 180;
        const dir = new THREE.Vector3(-Math.sin(azimuth) * Math.cos(altitude), Math.sin(altitude), -Math.cos(azimuth) * Math.cos(altitude)).normalize();
        env.sun.position.copy(dir).multiplyScalar(320);
        env.sun.color.setHex(this.current.sunColor);
        env.sun.intensity = this.current.sunIntensity;
        if (this.options.scene.fog instanceof THREE.FogExp2) {
            this.options.scene.fog.density = this.current.fogDensity;
            this.options.scene.fog.color.setHex(this.current.colors.fog);
        }
        this.options.renderer.toneMappingExposure = this.current.exposure;
        this.options.scene.environmentIntensity = 0.18 + (1 - this.current.night) * 0.44;
        this.moon.intensity = this.current.moonIntensity;
        this.moon.position.set(-dir.x * 220, 180, -dir.z * 220);
        env.hemi.intensity = this.current.hemiIntensity + this.flash * 2.2;
        env.synchronize({ direction: dir, weather: this.weather, time: this.elapsed, flash: this.flash });
        const wetAmount = this.weather === 'drizzle'
            ? 0.1
            : this.weather === 'rain'
                ? 0.22
                : this.weather === 'heavyRain' || this.weather === 'thunder'
                    ? 0.34
                    : 0;
        this.wet.material.opacity = wetAmount;
        this.wet.visible = wetAmount > 0.01;
        for (const villa of this.options.villas) {
            const glass = villa.materials.glass;
            if (glass?.emissive) {
                glass.emissive.setHex(0xffb066);
                glass.emissiveIntensity = this.current.night * 1.35;
            }
        }
        if (this.lampHeadMaterial) {
            this.lampHeadMaterial.emissiveIntensity = 0.6 + this.current.night * 2.4;
        }
        const camera = this.options.camera;
        if (camera && (this.lightSelectionTimer > .4 || camera.position.distanceToSquared(this.lightSelectionPosition) > 225)) {
            this.lightSelectionTimer = 0;
            this.lightSelectionPosition.copy(camera.position);
            const closest = this.pointSources.map((source, index) => ({ source, index, distance: Math.hypot(source.x - camera.position.x, source.z - camera.position.z) })).sort((a, b) => a.distance - b.distance).slice(0, this.pointLights.length);
            closest.forEach(({ source }, i) => { const slot = this.pointLights[i]; slot.light.position.set(source.x, source.y ?? 9, source.z); slot.light.color.setHex(source.color); slot.light.distance = source.distance; slot.base = source.intensity; });
        }
        for (const item of this.pointLights) {
            item.light.intensity = item.base * this.current.night;
            item.light.visible = this.current.night > 0.02;
        }
        if (this.lampPools) {
            const material = this.lampPools.material;
            material.opacity = this.current.night * 0.32;
            this.lampPools.visible = this.current.night > 0.02;
        }
        this.stars.material.opacity =
            this.current.night * (this.weather === 'clear' ? 0.9 : this.weather === 'partlyCloudy' ? 0.55 : this.weather === 'cloudy' ? 0.08 : 0);
        this.stars.visible = this.current.night > 0.03;
        for (const water of this.options.waterMaterials) {
            water.color.setHex(0x2f5f78);
            water.color.lerp(new THREE.Color(0x8fc4d8), 1 - this.current.night * 0.6);
            if (water.emissive) {
                water.emissive.setHex(0x1a3a4a);
                water.emissiveIntensity = this.current.night * 0.25;
            }
        }
    }
    updateWeather(dt) {
        const isRain = ['drizzle', 'rain', 'heavyRain', 'thunder'].includes(this.weather);
        const isSnow = this.weather === 'snow';
        this.rain.visible = isRain;
        this.snow.visible = isSnow;
        const rainMaterial = this.rain.material;
        rainMaterial.opacity =
            this.weather === 'drizzle' ? 0.28 : this.weather === 'heavyRain' || this.weather === 'thunder' ? 0.75 : 0.55;
        if (isRain) {
            for (let i = 0; i < this.rainPositions.length; i += 6) {
                const fall = 42 * dt;
                this.rainPositions[i + 1] -= fall;
                this.rainPositions[i + 4] -= fall;
                if (this.rainPositions[i + 4] < 0.3) {
                    const y = 55 + Math.random() * 20;
                    this.rainPositions[i + 1] = y;
                    this.rainPositions[i + 4] = y - 2.6;
                }
            }
            this.rain.geometry.attributes.position.needsUpdate = true;
        }
        if (isSnow) {
            for (let i = 0; i < this.snowPositions.length; i += 3) {
                this.snowPositions[i + 1] -= 1.8 * dt;
                this.snowPositions[i] += Math.sin(this.elapsed * 0.8 + i) * 0.12 * dt;
                if (this.snowPositions[i + 1] < 0.3) {
                    this.snowPositions[i + 1] = 55 + Math.random() * 20;
                }
            }
            this.snow.geometry.attributes.position.needsUpdate = true;
        }
    }
}
function advanceDate(date, days) {
    const value = new Date(`${date}T12:00:00`);
    value.setDate(value.getDate() + days);
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
let poolMap;
function lightPoolTexture() {
    if (poolMap)
        return poolMap;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,240,220,.65)');
    gradient.addColorStop(.4, 'rgba(255,225,170,.2)');
    gradient.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    poolMap = new THREE.CanvasTexture(canvas);
    return poolMap;
}
