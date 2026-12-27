import * as THREE from 'three';
import { BUILDINGS } from '../data/community.js';
import { Kit, ribbonGeometry } from '../core/kit.js';
import { plotSignTexture } from '../core/textures.js';
import { mulberry32, rngRange } from '../core/utils.js';
import { planOf } from '../data/buildingPlans.js';
import { boxRecord, registerSpatial } from '../config/spatial.js';
import { addLocalCollider } from './colliders.js';
/**
 * 每栋别墅的私家花园边界：绿篱围墙 + 门柱 + 门牌 + 花池 + 庭院灯。
 * 以楼栋局部坐标建模，随楼栋旋转，保证街道界面整齐。
 */
const PLOT_MARGIN = 5.2;
const FOOTPRINT = {
    A: [18, 14],
    B: [15, 12],
    C: [13, 11],
};
export function plotSize(type) {
    const [w, d] = FOOTPRINT[type];
    return [w + PLOT_MARGIN * 2, d + PLOT_MARGIN * 2];
}
export function buildPlots(mats) {
    const group = new THREE.Group();
    group.name = 'plots';
    const rng = mulberry32(4477);
    const flowerMats = [0xc0503f, 0xd98fa0, 0xefe4c9, 0xd8b45a].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
    const signMat = new THREE.MeshBasicMaterial({ transparent: true });
    for (const b of BUILDINGS) {
        const [w, d] = plotSize(b.type);
        const g = new THREE.Group();
        g.name = `plot-${b.id}`;
        g.position.set(b.x, 0, b.z);
        g.rotation.y = b.rotation;
        const kit = new Kit();
        const hw = w / 2;
        const hd = d / 2;
        const gate = 4.2;
        // 绿篱围墙（正面留门）
        kit.box(w, 0.62, 0.5, mats.hedge, 0, 0.31, -hd);
        kit.box(0.5, 0.62, d, mats.hedge, -hw, 0.31, 0);
        kit.box(0.5, 0.62, d, mats.hedge, hw, 0.31, 0);
        const frontLen = hw - gate;
        kit.box(frontLen, 0.62, 0.5, mats.hedge, -gate - frontLen / 2, 0.31, hd);
        kit.box(frontLen, 0.62, 0.5, mats.hedge, gate + frontLen / 2, 0.31, hd);
        // 绿篱 / 门柱碰撞
        addLocalCollider(b, 0, -hd, hw, 0.35);
        addLocalCollider(b, -hw, 0, 0.35, hd);
        addLocalCollider(b, hw, 0, 0.35, hd);
        addLocalCollider(b, -gate - frontLen / 2, hd, frontLen / 2, 0.35);
        addLocalCollider(b, gate + frontLen / 2, hd, frontLen / 2, 0.35);
        for (const side of [-1, 1])
            addLocalCollider(b, side * gate, hd, 0.34, 0.34);
        // 门柱 + 灯
        for (const side of [-1, 1]) {
            kit.box(0.52, 1.7, 0.52, mats.stone, side * gate, 0.85, hd);
            kit.box(0.64, 0.14, 0.64, mats.sidewalk, side * gate, 1.74, hd);
            kit.box(0.18, 0.3, 0.18, mats.metal, side * gate, 1.95, hd);
        }
        // 信箱
        kit.box(0.36, 0.5, 0.3, mats.metal, -gate - 0.9, 0.85, hd + 0.2);
        kit.box(0.1, 0.55, 0.1, mats.metal, -gate - 0.9, 0.3, hd + 0.2);
        // 门牌
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), signMat.clone());
        sign.material.map = plotSignTexture(b.id);
        sign.position.set(gate + 0.0, 1.28, hd + 0.27);
        g.add(sign);
        // 入口两侧花池
        for (const side of [-1, 1]) {
            const bx = side * (gate - 1.9);
            kit.box(2.2, 0.34, 0.8, mats.stone, bx, 0.17, hd - 0.9);
            kit.box(2.0, 0.2, 0.62, mats.hedge, bx, 0.4, hd - 0.9);
            for (let i = 0; i < 3; i += 1) {
                kit.box(0.18, 0.2, 0.18, flowerMats[Math.floor(rng() * flowerMats.length)], bx - 0.6 + i * 0.6, 0.56, hd - 0.9);
            }
        }
        // 庭院灯（门旁两盏）
        for (const side of [-1, 1]) {
            kit.box(0.08, 0.75, 0.08, mats.metal, side * (gate + 0.9), 0.38, hd - 0.4);
            kit.box(0.16, 0.16, 0.16, mats.sidewalk, side * (gate + 0.9), 0.85, hd - 0.4);
        }
        // All sixteen plots keep their original boundaries; each type gets its own entrance sequence.
        const houseW = FOOTPRINT[b.type][0], houseD = FOOTPRINT[b.type][1];
        for (const side of [-1, 1])
            kit.box(houseW * .27, .36, .55, mats.hedge, side * houseW * .32, .18, houseD / 2 + .6);
        const localRecord = (id, kind, x, z, rw, rd) => {
            const c = Math.cos(b.rotation), s = Math.sin(b.rotation);
            registerSpatial({ ...boxRecord(b.id + '/' + id, b.id + '/' + id, kind, b.x + x * c + z * s, b.z - x * s + z * c, rw, rd, b.rotation, 'plot/' + b.id), maxY: 1.1 });
        };
        const parkingX = b.type === 'A' ? -11.4 : b.type === 'B' ? -10.2 : -8.8;
        const parkingZ = b.type === 'C' ? -4 : b.id === 'A-02' || b.id === 'A-03' || b.id === 'B-06' ? -4.5 : 0;
        kit.plane(2.7, 5.4, mats.sidewalk, parkingX, .06, parkingZ);
        for (const side of [-1, 1])
            kit.box(.07, .025, 5.1, mats.roadLine, parkingX + side * 1.25, .09, parkingZ);
        kit.box(2, .15, .18, mats.stone, parkingX, .15, parkingZ - 2.1);
        localRecord('parking', 'parking', parkingX, parkingZ, 2.7, 5.4);
        kit.add(ribbonGeometry([[parkingX, parkingZ + 2.5], [parkingX, hd - 2.4], [0, hd - 2.4]], 1.1, .065), mats.plaza);
        if (b.type === 'B') {
            for (const side of [-1, 1])
                kit.add(ribbonGeometry([[0, hd], [0, hd - 1.8], [side * 3.4, houseD / 2 + .55]], 1.2, .073), mats.plaza);
            kit.box(.16, .9, 1.5, mats.wood, 0, .45, houseD / 2 + 1.25);
        }
        else
            kit.plane(2.2, hd - houseD / 2, mats.plaza, 0, .072, (hd + houseD / 2) / 2);
        if (b.type === 'C' && !planOf(b.id).pool) {
            kit.plane(5.1, 2.5, mats.sand, 0, .055, -8.45);
            for (const [x, z, r] of [[-1, -8.7, .45], [.3, -8.9, .32], [1.4, -8.2, .25]])
                kit.cylinder(r, r * 1.2, .4, 7, mats.stone, x, .24, z);
            localRecord('dry-garden', 'furniture', 0, -8.45, 5.1, 2.5);
        }
        for (const x of [-(hw - 1.1), hw - 1.1]) {
            kit.box(.12, .8, .12, mats.metal, x, .4, hd - 2);
            kit.box(.26, .12, .26, mats.waterJet, x, .88, hd - 2);
        }
        kit.build(g, { castShadow: true, receiveShadow: true });
        group.add(g);
    }
    return group;
}
/** 庭院树位置（世界坐标），供实例化树木合并渲染 */
export function plotTreeSpots() {
    const rng = mulberry32(9021);
    const out = [];
    const greens = [0x6f9a4c, 0x5f8a42, 0x82a85c, 0x547c3c];
    for (const b of BUILDINGS) {
        const [w, d] = plotSize(b.type);
        const spots = [
            [-w / 2 + 2.3, -d / 2 + 3.1],
            [w / 2 - 2.3, -d / 2 + 3.1],
            [w / 2 - 1.5, -1.5],
        ];
        for (const [lx, lz] of spots) {
            const cos = Math.cos(b.rotation);
            const sin = Math.sin(b.rotation);
            out.push({
                x: b.x + lx * cos + lz * sin,
                z: b.z - lx * sin + lz * cos,
                scale: rngRange(rng, 0.64, 0.78),
                rot: rng() * Math.PI * 2,
                tint: greens[Math.floor(rng() * greens.length)],
            });
        }
    }
    return out;
}
