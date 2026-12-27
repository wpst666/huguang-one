import { buildUnifiedVilla } from './unifiedVillaInterior.js';
export function buildInteriorWalk(plan, unit, _footprint, style = 0, _furnished = true) { return buildUnifiedVilla(plan, unit, style, false); }
