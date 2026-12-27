import { lakePolygon } from '../world/terrain.js';
import { BUILDINGS, ROADS, EXTERNAL_ROADS, WORLD, GARDEN } from '../data/community.js';
import { SITE_FACILITIES, SITE_FOOTPRINTS, FIXED_FOOTPRINTS, GARDEN_ZONES, forecourt } from './siteLayout.js';
import { CONTEXT_BLOCKS } from '../data/masterplan.js';
import { WALK_PATHS } from './pedestrian.js';
import { SPATIAL, registerSpatial, boxRecord, rectangle, spatialAudit } from './spatial.js';
export function beginPlanning() {
    SPATIAL.clear();
    for (const b of BUILDINGS) {
        const w = b.type === 'A' ? 18 : b.type === 'B' ? 15 : 13, d = b.type === 'A' ? 14 : b.type === 'B' ? 12 : 11;
        registerSpatial(boxRecord('plot/' + b.id, 'plots', 'zone', b.x, b.z, w + 10.4, d + 10.4, b.rotation));
        registerSpatial({ ...boxRecord('villa/' + b.id, 'villa/' + b.id, 'building', b.x, b.z, w, d, b.rotation, 'plot/' + b.id), maxY: 12 });
    }
    for (const f of SITE_FACILITIES) {
        const side = f.front === 'east' || f.front === 'west';
        registerSpatial({ ...boxRecord('shop/' + f.id, 'shop/' + f.id, 'building', f.x, f.z, side ? f.d : f.w, side ? f.w : f.d, f.plan.rotation), maxY: f.h + 2 });
        const c = forecourt(f);
        registerSpatial(boxRecord(c.id, 'street', 'zone', c.x, c.z, c.w + .2, c.d + .2));
    }
    for (const r of [...ROADS, ...EXTERNAL_ROADS]) {
        const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1];
        registerSpatial({ ...boxRecord(r.id, 'roads', 'road', (r.from[0] + r.to[0]) / 2, (r.from[1] + r.to[1]) / 2, r.width, Math.hypot(dx, dz), Math.atan2(dx, dz)), maxY: .12 });
    }
    for (const z of GARDEN_ZONES)
        registerSpatial(boxRecord(z.id, 'community-gardens', 'zone', z.x, z.z, z.w + .1, z.d + .1));
    registerSpatial(boxRecord('central-plaza', 'garden', 'zone', GARDEN.x, GARDEN.z, 52, 52));
    for (const f of [...FIXED_FOOTPRINTS, ...SITE_FOOTPRINTS.filter(f => f.kind === 'activity')]) {
        if (f.kind === 'villa')
            continue;
        const kind = f.id === 'garage' ? 'zone' : f.kind === 'building' ? 'building' : f.kind === 'pool' ? 'pool' : f.kind === 'parking' ? 'parking' : 'zone';
        registerSpatial(boxRecord(f.id, 'existing/' + f.id, kind, f.x, f.z, f.w, f.d));
    }
    for (const [i, b] of CONTEXT_BLOCKS.entries())
        registerSpatial(boxRecord('city/' + i, 'city/' + i, 'building', b.x, b.z, b.w + 1.4, b.d + 1.4));
    for (const p of WALK_PATHS)
        for (let i = 1; i < p.points.length; i++) {
            const a = p.points[i - 1], b = p.points[i], dx = b[0] - a[0], dz = b[1] - a[1];
            if (!Math.hypot(dx, dz))
                continue;
            registerSpatial({ ...boxRecord('walk/' + p.id + '/' + i, 'paths', 'path', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p.width, Math.hypot(dx, dz), Math.atan2(dx, dz)), maxY: .12 });
        }
}
export function planningReport() { return spatialAudit(rectangle((WORLD.minX + WORLD.maxX) / 2, (WORLD.minZ + WORLD.maxZ) / 2, WORLD.maxX - WORLD.minX, WORLD.maxZ - WORLD.minZ), lakePolygon()); }
/** Keep existing lake amenities in the same registry, without duplicating their models. */
export function registerRetainedLandscape(objects) {
    for (const [i, o] of objects.entries()) {
        if (['path', 'tree', 'shrub', 'rock', 'lamp', 'bench'].includes(o.kind))
            continue;
        const { min, max } = o.box;
        registerSpatial({ ...boxRecord('retained-amenity/' + i, 'retained-amenities', 'zone', (min.x + max.x) / 2, (min.z + max.z) / 2, max.x - min.x + .8, max.z - min.z + .8), reservedForExisting: true });
    }
}
