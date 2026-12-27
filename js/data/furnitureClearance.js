import { canStand } from '../interaction/interiorCollision.js';
export const FRONT_ACCESS_MODELS = new Set(['wardrobe', 'kitchen', 'fridge', 'washer', 'desk', 'vanity', 'double-vanity', 'toilet', 'bookshelf']);
/** Check a real standing capsule in front of doors, drawers, appliances and desk chairs. */
export function furnitureUsable(p, walk, walls, blockers) { if (!FRONT_ACCESS_MODELS.has(p.model))
    return true; const nx = Math.sin(p.rotation), nz = Math.cos(p.rotation), build = { walkRects: walk, solidWalls: walls, blockers, doors: [] }; for (const gap of [.38, .5, .65, .8])
    for (const offset of [0, -p.w * .25, p.w * .25])
        if (canStand(build, p.x + nx * (p.d / 2 + gap) + nz * offset, p.z + nz * (p.d / 2 + gap) - nx * offset, .30))
            return true; return false; }
