import { BUILDINGS, GARDEN, } from './community.js';
import { floorPlanFor, isMirrored } from './interiors.js';
import { styleIndexOf, styleNameOf } from './styles.js';
import { effectiveSunHours, dayOfYear } from '../features/analysis/solar.js';
import { pathDistances } from '../features/analysis/distances.js';
import { DEMO } from './demo.js';
function facilitiesOf(building) {
    const distances = pathDistances(building);
    return distances.map((item) => ({
        id: item.id,
        name: item.name,
        distance: item.distance,
        method: item.method === 'path' ? 'path' : 'straight',
    }));
}
function floorPlansOf(building) {
    return building.floors
        .map((floor) => floorPlanFor(building, floor))
        .filter((plan) => Boolean(plan));
}
function roomsOf(floorPlans) {
    return floorPlans.flatMap((plan) => plan.units.flatMap((unit) => unit.rooms.map((room) => ({
        floor: plan.floor,
        unitId: unit.id,
        unitName: unit.name,
        name: room.name,
        kind: room.kind,
        area: Math.round(room.w * room.d * 10) / 10,
    }))));
}
function toRecord(building) {
    const floorPlans = floorPlansOf(building);
    const styleIndex = styleIndexOf(building);
    const summerDoy = dayOfYear(6, 21);
    const winterDoy = dayOfYear(12, 21);
    const summerHours = effectiveSunHours(building.orientation, summerDoy);
    const winterHours = effectiveSunHours(building.orientation, winterDoy);
    return {
        ...building,
        unitPrice: Math.round((building.price * 10000) / building.area),
        totalPrice: building.price,
        style: styleNameOf(building),
        styleIndex,
        mirrored: building.floors.some((floor) => isMirrored(building, floor)),
        floorPlans,
        rooms: roomsOf(floorPlans),
        facilities: facilitiesOf(building),
        daylight: {
            orientation: building.orientation,
            summerHours,
            winterHours,
            estimated: false,
        },
        demo: true,
        saleStatus: building.status === '在售' ? 'on_sale' : building.status === '待售' ? 'pending' : 'sold',
        soldAt: null,
        version: 1,
        updatedAt: '2026-11-22',
    };
}
function statusCounts(records) {
    return {
        在售: records.filter((item) => item.status === '在售').length,
        已售: records.filter((item) => item.status === '已售').length,
        待售: records.filter((item) => item.status === '待售').length,
    };
}
function typeCounts(records) {
    return {
        A: records.filter((item) => item.type === 'A').length,
        B: records.filter((item) => item.type === 'B').length,
        C: records.filter((item) => item.type === 'C').length,
    };
}
class DataStore {
    records = BUILDINGS.map((building) => toRecord(building));
    listeners = new Set();
    currentVersion = 1;
    currentSource = 'static';
    get version() {
        return this.currentVersion;
    }
    get source() {
        return this.currentSource;
    }
    /** 全部记录（只读视图） */
    all() {
        return this.records;
    }
    /** 与现有 HUD/几何代码兼容的 Building 视图 */
    buildings() {
        return this.records;
    }
    building(id) {
        return this.records.find((item) => item.id === id);
    }
    subscribe(listener) {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }
    notify() {
        for (const listener of this.listeners)
            listener(this.records);
    }
    recompute(record) {
        record.totalPrice = record.price;
        record.unitPrice = Math.round((record.totalPrice * 10000) / record.area);
        record.styleIndex = styleIndexOf(record);
        record.style = styleNameOf(record);
        record.updatedAt = new Date().toISOString().slice(0, 10);
    }
    /** 后台数据覆盖（阶段 6 使用；当前无后端时会静默失败） */
    applyPatches(patches) {
        const matched = patches.filter((patch) => this.building(patch.id));
        if (matched.length === 0)
            return 0;
        this.currentVersion += 1;
        for (const patch of matched) {
            const record = this.building(patch.id);
            if (!record)
                continue;
            this.applyPatchToRecord(record, patch);
            record.version = patch.version ?? this.currentVersion;
        }
        this.notify();
        return matched.length;
    }
    /** WebSocket 推送的单条更新；version 幂等，旧事件直接忽略 */
    applyRealtimePatch(patch) {
        const record = this.building(patch.id);
        if (!record)
            return false;
        if (typeof patch.version === 'number' && patch.version <= record.version)
            return false;
        this.applyPatchToRecord(record, patch);
        record.version = patch.version ?? record.version;
        if (typeof patch.version === 'number')
            this.currentVersion = Math.max(this.currentVersion, patch.version);
        this.currentSource = 'api';
        this.notify();
        return true;
    }
    /** 断线重连后的完整快照 */
    applySnapshot(patches, version) {
        if (!Array.isArray(patches) || patches.length === 0)
            return false;
        for (const patch of patches) {
            const record = this.building(patch.id);
            if (!record)
                continue;
            this.applyPatchToRecord(record, patch);
            record.version = patch.version ?? record.version;
        }
        this.currentVersion = Number.isFinite(version) ? version : this.currentVersion;
        this.currentSource = 'api';
        this.notify();
        return true;
    }
    applyPatchToRecord(record, patch) {
        if (typeof patch.area === 'number' && patch.area > 0)
            record.area = patch.area;
        if (typeof patch.totalPrice === 'number' && patch.totalPrice > 0)
            record.price = patch.totalPrice;
        if (patch.status)
            record.status = patch.status;
        if (patch.saleStatus)
            record.saleStatus = patch.saleStatus;
        if (patch.soldAt !== undefined)
            record.soldAt = patch.soldAt;
        if (typeof patch.garden === 'number')
            record.garden = patch.garden;
        if (typeof patch.parking === 'number')
            record.parking = patch.parking;
        if (typeof patch.styleIndex === 'number')
            record.styleIndex = patch.styleIndex;
        if (patch.updatedAt)
            record.updatedAt = patch.updatedAt;
        this.recompute(record);
    }
    async loadFromApi(base = '/api', timeoutMs = 1500) {
        if (typeof fetch !== 'function')
            return false;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(`${base}/buildings?version=${this.currentVersion}`, {
                signal: controller.signal,
                headers: { accept: 'application/json' },
            });
            if (!response.ok)
                return false;
            const data = (await response.json());
            if (!Array.isArray(data) || data.length === 0)
                return false;
            this.currentSource = 'api';
            const headerVersion = Number(response.headers.get('x-data-version'));
            const applied = this.applyPatches(data);
            if (Number.isFinite(headerVersion) && headerVersion > 0)
                this.currentVersion = headerVersion;
            return applied > 0;
        }
        catch {
            return false;
        }
        finally {
            clearTimeout(timer);
        }
    }
    pollTimer = null;
    pollBase = '/api';
    /** 轮询后台版本；版本变化时拉取并通知订阅者 */
    startPolling(base = '/api', intervalMs = 4000) {
        this.pollBase = base;
        if (this.pollTimer)
            return;
        void this.pollOnce();
        this.pollTimer = setInterval(() => void this.pollOnce(), intervalMs);
    }
    stopPolling() {
        if (this.pollTimer)
            clearInterval(this.pollTimer);
        this.pollTimer = null;
    }
    async pollOnce() {
        if (typeof fetch !== 'function')
            return;
        try {
            const response = await fetch(`${this.pollBase}/version`, { cache: 'no-store' });
            if (!response.ok)
                return;
            const payload = (await response.json());
            if (typeof payload.version !== 'number' || payload.version === this.currentVersion)
                return;
            await this.loadFromApi(this.pollBase);
        }
        catch {
            /* 后台不可用时保持静态数据 */
        }
    }
    summary() {
        const prices = this.records.map((item) => item.totalPrice);
        const areas = this.records.map((item) => item.area);
        const unitPrices = this.records.map((item) => item.unitPrice);
        return {
            count: this.records.length,
            byType: typeCounts(this.records),
            byStatus: statusCounts(this.records),
            priceRange: [Math.min(...prices), Math.max(...prices)],
            areaRange: [Math.min(...areas), Math.max(...areas)],
            unitPriceRange: [Math.min(...unitPrices), Math.max(...unitPrices)],
            version: this.currentVersion,
            demo: DEMO.enabled,
            source: this.currentSource,
        };
    }
}
export const store = new DataStore();
/** 便捷函数：给报告/推荐使用 */
export function allRecords() {
    return store.all();
}
export function recordOf(id) {
    return store.building(id);
}
export { GARDEN };
