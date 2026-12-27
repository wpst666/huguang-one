import { createCalibratedExterior } from './villaExteriors.js';
import * as THREE from 'three';
import { BUILDINGS, FLOOR_PLAN } from '../data/community.js';
import { Kit } from '../core/kit.js';
const FOOTPRINT = { A: [18, 14], B: [15, 12], C: [13, 11] };
function addSite(kit, mats, type, calibrated = true) {
    const [w, d] = FOOTPRINT[type];
    // 基座
    kit.box(w + 1.2, 0.5, d + 1.2, mats.stone, 0, -0.45, 0);
    // 入口构件由校核后的外立面统一生成。
    if (!calibrated) {
        // 入口台阶
        for (let i = 0; i < 3; i += 1) {
            kit.box(6.4, 0.16, 0.6, mats.stone, 0, 0.1 - i * 0.16, d / 2 + 0.6 + i * 0.55);
        }
        // 入户步道
        kit.box(3.2, 0.08, 7, mats.stone, 0, 0.05, d / 2 + 4);
    }
    if (type === 'A') {
        // 临湖侧木平台
        const deckDepth = 5.4;
        const deckZ = -(d / 2 + deckDepth / 2 - 0.6);
        kit.box(13, 0.18, deckDepth, mats.wood, 0, 0.11, deckZ);
        for (let i = 0; i < 3; i += 1) {
            kit.box(13, 0.14, 0.45, mats.wood, 0, 0.05 - i * 0.13, deckZ - deckDepth / 2 - i * 0.42);
        }
        // 平台栏杆
        const railZ = deckZ - deckDepth / 2 + 0.2;
        for (let i = 0; i <= 9; i += 1) {
            kit.box(0.08, 0.95, 0.08, mats.metal, -6 + i * 1.33, 0.68, railZ);
        }
        kit.box(13, 0.06, 0.06, mats.metal, 0, 1.14, railZ);
        // 两侧花池
        for (const side of [-1, 1]) {
            kit.box(1.6, 0.5, 2.6, mats.stone, side * (w / 2 - 0.9), 0.25, d / 2 + 1.4);
            kit.box(1.4, 0.35, 2.4, mats.hedge, side * (w / 2 - 0.9), 0.66, d / 2 + 1.4);
        }
    }
    else {
        // 门廊花池
        for (const side of [-1, 1]) {
            kit.box(1.3, 0.44, 1.8, mats.stone, side * 3.4, 0.22, d / 2 + 1.1);
            kit.box(1.1, 0.3, 1.6, mats.hedge, side * 3.4, 0.58, d / 2 + 1.1);
        }
    }
}
export function createVilla(type, mats, buildingId) {
    const building = BUILDINGS.find(b => b.id === buildingId);
    if (!building)
        throw Error('别墅必须使用已登记的Blender模型：' + buildingId);
    const model = createCalibratedExterior(building), site = new THREE.Group();
    site.name = 'site';
    const kit = new Kit();
    addSite(kit, mats, type, true);
    kit.build(site, { castShadow: false, receiveShadow: true });
    model.group.add(site);
    return model;
}
export function floorPlan(type) { return FLOOR_PLAN[type]; }
