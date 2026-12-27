import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { addCollider } from './colliders.js';
let amenityParent = null;
const FLOWERS = [0xc0503f, 0xd98fa0, 0xefe4c9, 0xd8b45a, 0xb56aa0];
/** 单个活动场：cx/cz 为中心，scale 控制尺寸 */
function playground(_kit, _mats, cx, cz, spots, scale) {
    // Models share the same anchors as the interaction controller.
    publicFacility(amenityParent, 'playground', cx, cz, scale);
    for (const dx of [-1.1, 1.1])
        spots.push({ kind: 'swing', x: cx + (-4 + dx) * scale, z: cz - 1.4 * scale, dx: 0, dz: 1, length: 1.6 * scale, label: '荡秋千' });
    spots.push({ kind: 'slide', x: cx + 4 * scale, z: cz - .8 * scale, dx: 0, dz: -1, length: 3.4 * scale, label: '滑滑梯' });
}
export function buildAmenities(mats) {
    const group = new THREE.Group();
    group.name = 'amenities';
    amenityParent = group;
    const kit = new Kit();
    const spots = [];
    // 3 处儿童活动场
    playground(kit, mats, 35, 40, spots, 1);
    playground(kit, mats, 35, -92, spots, 0.85);
    playground(kit, mats, 146, 118, spots, 0.85);
    // --- 入口花箱 ---
    const flowerMats = FLOWERS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    for (const side of [-1, 1]) {
        const bx = 5 + side * 10;
        kit.box(5.6, 0.5, 1.6, mats.stone, bx, 0.25, 146.4);
        kit.box(5.2, 0.3, 1.3, mats.hedge, bx, 0.6, 146.4);
        for (let i = 0; i < 7; i += 1) {
            kit.box(0.22, 0.24, 0.22, flowerMats[i % flowerMats.length], bx - 2.2 + i * 0.72, 0.82, 146.4);
        }
        addCollider(bx, 146.4, 2.9, 0.9, 0);
    }
    // --- 垃圾桶 ---
    const bins = [
        [24, 88],
        [-14, 88],
        [5, 69],
        [5, 107],
        [-37, -10],
        [-36, 36],
        [-44, 66],
        [26, 128],
        [46, 88],
        [60, 122],
    ];
    for (const [bx, bz] of bins) {
        kit.cylinder(0.26, 0.24, 0.85, 12, mats.metal, bx, 0.43, bz);
        kit.cylinder(0.28, 0.28, 0.08, 12, mats.concrete, bx, 0.9, bz);
        kit.cylinder(0.2, 0.2, 0.06, 12, mats.metal, bx, 0.95, bz);
        addCollider(bx, bz, 0.32, 0.32, 0);
    }
    // 湖边旧装饰小船已移除：公园水面不保留无用途的漂浮物。
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'amenities-kit' });
    return { group, spots };
}
