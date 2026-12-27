import { WALK_ROUTES, routeDistance } from './physicsSurfaces.js';
import { BOARDING } from './boatLanding.js';
import * as THREE from 'three';
import { EXTERNAL_ROADS } from '../data/community.js';
import { CONTEXT_BLOCKS, LAKE_ISLANDS } from '../data/masterplan.js';
import { Kit } from '../core/kit.js';
import { pointInPolygon } from '../core/utils.js';
import { landscapeTree, flowerDrift } from './outdoorAssets.js';
import { buildCivicArchitecture } from './civicArchitecture.js';
/** 外围街道、绿化缓冲带和湖面细节。结构件按材质合并以控制 draw call。 */
export function buildSiteUpgrade(mats, lake) {
    const group = new THREE.Group();
    group.name = 'site-upgrade';
    const kit = new Kit();
    const planting = new Kit();
    const flower = new THREE.MeshStandardMaterial({ color: 0xc38487, roughness: 0.95, flatShading: true });
    const flowerGold = new THREE.MeshStandardMaterial({ color: 0xe4c470, roughness: 0.95, flatShading: true });
    const clearWaterPlant = (x, z, padding) => !WALK_ROUTES.some(r => routeDistance(x, z, r) < r.width / 2 + padding) && Math.hypot(x - BOARDING.x, z - BOARDING.boatZ) > 3.2;
    const reed = new THREE.MeshStandardMaterial({ color: 0x8a9b56, roughness: 1, flatShading: true });
    // 外围街区保持低密度：建筑之间留出树阵、开放绿地与步行空间。
    for (const [index, block] of CONTEXT_BLOCKS.entries()) {
        const { x, z, w, d } = block;
        kit.plane(w + 9, d + 10, mats.plaza, x, 0.026, z);
        group.add(buildCivicArchitecture(block, index, mats));
        for (const side of [-1, 1]) {
            kit.box(2.0, 0.44, d + 7, mats.hedge, x + side * (w / 2 + 3.2), 0.3, z);
        }
    }
    // Four-sided shop forecourts and door paths are now owned by plannedDistrict.
    // Perimeter fencing and all four gate openings are owned by entrance.ts.
    // 外部道路有连续行道树，入口与路口处留空，远景也能看出道路网络。
    let treeIndex = 0;
    const tree = (x, z, scale = 1, baseY = 0) => {
        if (baseY === 0) {
            landscapeTree('city-tree/' + treeIndex++, x, z, scale, 0);
            flowerDrift(x, z, 3, 2);
            return;
        }
        planting.cylinder(0.2 * scale, 0.27 * scale, 2.8 * scale, 6, mats.trunk, x, baseY + 1.4 * scale, z);
        planting.cylinder(1.45 * scale, 2.1 * scale, 3.2 * scale, 7, mats.leafDark, x, baseY + 3.9 * scale, z);
        planting.cylinder(1.2 * scale, 1.65 * scale, 2.4 * scale, 7, mats.leaf, x, baseY + 5.5 * scale, z);
    };
    for (const [x, z] of [[-253, -241], [-175, -240], [-5, -240], [40, -242], [189, -241], [-253, 235], [-120, 238], [-77, 235], [58, 239], [155, 236], [-318, 176], [-318, 63], [-318, -42], [-316, -162], [238, 177], [240, 2], [240, -148]])
        for (const [dx, dz, scale] of [[0, 0, .9], [4.2, 2.4, .72], [-3.4, 3.7, .78]])
            tree(x + dx, z + dz, scale);
    // 路侧小型花岛、座椅与低矮植被，填补建筑之间的大面积空地。
    for (const [i, z] of [91, 39, -33, -145].entries()) {
        const x = 174;
        planting.cylinder(3.2, 3.45, 0.18, 16, mats.stone, x, 0.1, z);
        planting.cylinder(2.9, 3.0, 0.2, 16, mats.hedge, x, 0.25, z);
        for (let j = 0; j < 7; j += 1) {
            const a = j * Math.PI * 2 / 7;
            planting.cylinder(0.34, 0.48, 0.6, 6, j % 2 ? flower : flowerGold, x + Math.cos(a) * 1.7, 0.66, z + Math.sin(a) * 1.7);
        }
        kit.box(2.8, 0.16, 0.65, mats.wood, x + 5.2, 0.6, z + (i % 2 ? -2 : 2));
        kit.box(0.16, 0.5, 0.5, mats.metal, x + 4.1, 0.3, z + (i % 2 ? -2 : 2));
        kit.box(0.16, 0.5, 0.5, mats.metal, x + 6.3, 0.3, z + (i % 2 ? -2 : 2));
    }
    // 湖中两处自然小岛和浅水植物，增加地形层次，避开喷泉与游船航线。
    for (const island of LAKE_ISLANDS) {
        planting.cylinder(island.radius - 0.8, island.radius + 0.7, 0.8, 18, mats.sand, island.x, -0.96, island.z);
        planting.cylinder(island.radius - 1.6, island.radius - 0.7, 0.28, 18, mats.lawn, island.x, -0.48, island.z);
        tree(island.x - 2.0, island.z + 1.0, 0.65, -0.34);
        tree(island.x + 2.7, island.z - 1.8, 0.52, -0.34);
        for (let j = 0; j < 10; j += 1) {
            const a = j * Math.PI * 2 / 10;
            planting.cylinder(0.55, 0.75, 0.55, 6, j % 3 ? mats.leafDark : flower, island.x + Math.cos(a) * (island.radius - 2.2), -0.18, island.z + Math.sin(a) * (island.radius - 2.2));
        }
    }
    const cx = -107;
    const cz = 3;
    for (let i = 0; i < lake.length; i += 5) {
        const [x, z] = lake[i];
        const dx = cx - x;
        const dz = cz - z;
        const len = Math.hypot(dx, dz) || 1;
        const rx = x + dx / len * 2.0;
        const rz = z + dz / len * 2.0;
        if (!pointInPolygon(rx, rz, lake))
            continue;
        for (let j = 0; j < 3; j += 1) {
            const a = (i + j * 2.4) * 2.4;
            const px = rx + Math.cos(a) * .65, pz = rz + Math.sin(a) * .65;
            if (!clearWaterPlant(px, pz, 1.0))
                continue;
            planting.cylinder(0.07, 0.11, 1.1 + j * 0.22, 5, reed, px, -0.52, pz);
        }
    }
    for (const island of LAKE_ISLANDS) {
        for (let j = 0; j < 18; j += 1) {
            const a = j * 2.399;
            const r = island.radius + 4 + j % 4 * 1.6;
            const x = island.x + Math.cos(a) * r;
            const z = island.z + Math.sin(a) * r;
            if (!pointInPolygon(x, z, lake) || !clearWaterPlant(x, z, 1.0))
                continue;
            planting.cylinder(0.78, 0.82, 0.06, 9, mats.leaf, x, -1.06, z);
            if (j % 4 === 0)
                planting.cylinder(0.18, 0.25, 0.25, 7, flowerGold, x, -0.9, z);
        }
    }
    // 外部路口的过街标线，与总平面图使用同一组道路坐标。
    for (const road of EXTERNAL_ROADS) {
        if (road.id === 'city-north' || road.id === 'city-south') {
            for (const x of [-245, -80, 80, 160])
                for (let j = 0; j < 7; j += 1) {
                    kit.plane(0.65, road.width - 1.2, mats.roadLine, x - 3.6 + j * 1.2, 0.09, road.from[1]);
                }
        }
    }
    kit.build(group, { castShadow: false, receiveShadow: true, name: 'perimeter-architecture' });
    planting.build(group, { castShadow: false, receiveShadow: true, name: 'landscape-detail' });
    return group;
}
