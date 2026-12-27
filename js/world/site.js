import { BUILDINGS, CLUBHOUSE, ENTRANCE, EXTERNAL_ROADS, GARDEN, PARKING, PROMENADE, WORLD, ROADS } from '../data/community.js';
import { SITE_FACILITIES, SITE_ZONES, SITE_FOOTPRINTS, FIXED_FOOTPRINTS } from '../config/siteLayout.js';
import { distToSegment, pointInPolygon } from '../core/utils.js';
import { frontPoint, roadAccessPoint } from './roads.js';
import { plotSize } from './plots.js';
export const DRIVEWAYS = BUILDINGS.map((b) => ({
    from: frontPoint(b),
    to: roadAccessPoint(b),
}));
export function createSite(lake) {
    const inLake = (x, z, pad = 0) => {
        if (pointInPolygon(x, z, lake))
            return true;
        if (pad > 0)
            return distToLakeEdge(x, z) < pad;
        return false;
    };
    const distToLakeEdge = (x, z) => {
        let best = Infinity;
        for (let i = 0; i < lake.length; i += 1) {
            const a = lake[i];
            const b = lake[(i + 1) % lake.length];
            const d = distToSegment(x, z, a[0], a[1], b[0], b[1]);
            if (d < best)
                best = d;
        }
        return best;
    };
    const distToRoad = (x, z) => {
        let best = Infinity;
        for (const road of [...ROADS, ...EXTERNAL_ROADS]) {
            const d = distToSegment(x, z, road.from[0], road.from[1], road.to[0], road.to[1]) - road.width / 2;
            if (d < best)
                best = d;
        }
        // 环岛
        const ring = Math.hypot(x - GARDEN.x, z - GARDEN.z) - GARDEN.ring;
        const ringInner = GARDEN.plaza - Math.hypot(x - GARDEN.x, z - GARDEN.z);
        best = Math.min(best, Math.max(ring, ringInner));
        return best;
    };
    const nearBuilding = (x, z, pad) => BUILDINGS.some((b) => {
        const [w, d] = plotSize(b.type);
        const dx = x - b.x;
        const dz = z - b.z;
        const lx = dx * Math.cos(b.rotation) - dz * Math.sin(b.rotation);
        const lz = dx * Math.sin(b.rotation) + dz * Math.cos(b.rotation);
        return Math.abs(lx) < w / 2 + pad && Math.abs(lz) < d / 2 + pad;
    });
    const nearDriveway = (x, z, pad) => DRIVEWAYS.some((d) => distToSegment(x, z, d.from[0], d.from[1], d.to[0], d.to[1]) < 3.6 + pad);
    const inGarden = (x, z, pad) => Math.hypot(x - GARDEN.x, z - GARDEN.z) < GARDEN.ring + pad;
    const inParking = (x, z, pad) => Math.abs(x - PARKING.x) < PARKING.w / 2 + pad && Math.abs(z - PARKING.z) < PARKING.d / 2 + pad;
    const nearPromenade = (x, z, pad) => {
        for (let i = 0; i < PROMENADE.length - 1; i += 1) {
            const a = PROMENADE[i];
            const b = PROMENADE[i + 1];
            if (distToSegment(x, z, a[0], a[1], b[0], b[1]) < 5 + pad)
                return true;
        }
        return false;
    };
    const canPlant = (x, z, pad = 0) => {
        const buildingRects = [...SITE_FOOTPRINTS, ...FIXED_FOOTPRINTS, CLUBHOUSE, ...SITE_FACILITIES,
            SITE_ZONES.sports, SITE_ZONES.children, SITE_ZONES.senior, SITE_ZONES.pets,
            SITE_ZONES.mainGate, SITE_ZONES.eastGate, SITE_ZONES.rearGate,
            { x: ENTRANCE.x + 22, z: ENTRANCE.z + 5.2, w: 18, d: 5 },
            { x: ENTRANCE.x + 35, z: ENTRANCE.z + 4, w: 7, d: 7 },
            { x: SITE_ZONES.rearGate.x + 11.7, z: SITE_ZONES.rearGate.z + 5.3, w: 5, d: 5 },
            { x: 153, z: -60, w: 18, d: 25 }, { x: 160, z: -174, w: 14, d: 26 },
            { x: -171, z: 120, w: 31, d: 16 }, { x: -170, z: -130, w: 27, d: 19 },
            { x: -225, z: -162, w: 15, d: 9 }];
        if (buildingRects.some((r) => Math.abs(x - r.x) < r.w / 2 + 4 + pad && Math.abs(z - r.z) < r.d / 2 + 4 + pad))
            return false;
        // 环湖四岸新功能区：禁止既有树木/设施穿入
        if (x > -49 && x < -23 && z > -93 && z < -67)
            return false;
        if (x < WORLD.minX + 6 || x > WORLD.maxX - 6 || z < WORLD.minZ + 6 || z > WORLD.maxZ - 6)
            return false;
        if (inLake(x, z, 2.5 + pad))
            return false;
        if (distToRoad(x, z) < 4 + pad)
            return false;
        if (nearBuilding(x, z, 5.5 + pad))
            return false;
        if (nearDriveway(x, z, pad))
            return false;
        if (inGarden(x, z, 2 + pad))
            return false;
        if (inParking(x, z, 1.5 + pad))
            return false;
        if (nearPromenade(x, z, pad))
            return false;
        if (Math.hypot(x - ENTRANCE.x, z - ENTRANCE.z) < 22 + pad)
            return false;
        return true;
    };
    return {
        lake,
        inLake,
        distToLakeEdge,
        distToRoad,
        nearBuilding,
        nearDriveway,
        inGarden,
        inParking,
        nearPromenade,
        canPlant,
    };
}
