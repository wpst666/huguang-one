import * as THREE from 'three';
import { CLUBHOUSE, CLUB_POOL } from '../data/community.js';
import { Kit } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
/**
 * 社区会所 + 泳池：入口东侧，作为别墅区公共配套，提升整体完成度。
 * 一层通透玻璃 + 石材柱廊，二层退台，前场无边泳池与躺椅。
 */
export function buildClubhouse(mats) {
    const group = new THREE.Group();
    group.name = 'clubhouse';
    const kit = new Kit();
    const { x, z, w, d } = CLUBHOUSE;
    // 基座
    kit.box(w + 2, 0.45, d + 2, mats.stone, x, 0.22, z);
    // 一层：玻璃盒子 + 石材柱廊
    const glassH = 4.2;
    kit.box(w - 0.6, glassH, d - 0.6, mats.glass, x, 0.45 + glassH / 2, z);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            kit.box(0.7, glassH + 0.2, 0.7, mats.stone, x + sx * (w / 2 - 0.9), 0.45 + glassH / 2, z + sz * (d / 2 - 0.9));
        }
    }
    // 玻璃分格
    for (let i = -2; i <= 2; i += 1) {
        kit.box(0.16, glassH, 0.22, mats.metal, x + i * 4.6, 0.45 + glassH / 2, z + d / 2 - 0.2);
        kit.box(0.16, glassH, 0.22, mats.metal, x + i * 4.6, 0.45 + glassH / 2, z - d / 2 + 0.2);
    }
    for (let i = -1; i <= 1; i += 1) {
        kit.box(0.22, glassH, 0.16, mats.metal, x + w / 2 - 0.2, 0.45 + glassH / 2, z + i * 4.4);
        kit.box(0.22, glassH, 0.16, mats.metal, x - w / 2 + 0.2, 0.45 + glassH / 2, z + i * 4.4);
    }
    // 一层顶板 / 雨棚
    kit.box(w + 1.6, 0.45, d + 1.6, mats.stone, x, 0.45 + glassH + 0.2, z);
    kit.box(9.5, 0.3, 4.4, mats.sidewalk, x - 1, 0.45 + glassH + 0.5, z + d / 2 + 2.0);
    for (const sx of [-1, 1]) {
        kit.box(0.32, glassH + 0.3, 0.32, mats.metal, x - 1 + sx * 3.9, 0.45 + (glassH + 0.3) / 2, z + d / 2 + 3.9);
    }
    // 二层退台
    const w2 = w - 6;
    const d2 = d - 4;
    kit.box(w2 + 0.4, 0.4, d2 + 0.4, mats.stone, x - 1, 0.45 + glassH + 0.4, z - 2);
    const y2 = 0.45 + glassH + 0.4;
    // 二层玻璃体 + 石材竖鳍
    kit.box(w2, 2.6, d2, mats.glass, x - 1, y2 + 1.45, z - 2);
    for (let i = -3; i <= 3; i += 1) {
        kit.box(0.42, 2.9, 0.55, mats.stone, x - 1 + i * 2.55, y2 + 1.45, z - 2 + d2 / 2);
        kit.box(0.42, 2.9, 0.55, mats.stone, x - 1 + i * 2.55, y2 + 1.45, z - 2 - d2 / 2);
    }
    kit.box(w2 + 1.6, 0.45, d2 + 1.6, mats.roofTile, x - 1, y2 + 3.0, z - 2);
    // 屋面栏杆
    for (const sz of [-1, 1]) {
        kit.box(w2 + 1.6, 0.5, 0.14, mats.metal, x - 1, y2 + 3.4, z - 2 + sz * (d2 / 2 + 0.75));
    }
    // 二层露台（前场退台）
    kit.box(w2 + 1.6, 0.2, 3.2, mats.wood, x - 1, y2 + 0.1, z - 2 + d2 / 2 + 1.6);
    for (let i = 0; i <= 6; i += 1) {
        kit.box(0.06, 0.9, 0.06, mats.metal, x - 1 - (w2 + 1.4) / 2 + (i * (w2 + 1.4)) / 6, y2 + 0.55, z - 2 + d2 / 2 + 3.1);
    }
    kit.box(w2 + 1.6, 0.06, 0.06, mats.metal, x - 1, y2 + 1.0, z - 2 + d2 / 2 + 3.1);
    // 会所牌匾
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.68), new THREE.MeshBasicMaterial({ map: signTexture('湖光会所', 'CLUBHOUSE'), transparent: true }));
    sign.position.set(x - 1, 0.45 + glassH + 0.95, z + d / 2 + 2.25);
    group.add(sign);
    // --- 泳池 ------------------------------------------------------------
    const pool = CLUB_POOL;
    kit.box(pool.w + 4.0, 0.12, pool.d + 4.0, mats.sidewalk, pool.x, 0.07, pool.z);
    // 池缘
    kit.box(pool.w + 1.0, 0.35, 0.5, mats.stone, pool.x, 0.24, pool.z - pool.d / 2 - 0.25);
    kit.box(pool.w + 1.0, 0.35, 0.5, mats.stone, pool.x, 0.24, pool.z + pool.d / 2 + 0.25);
    kit.box(0.5, 0.35, pool.d, mats.stone, pool.x - pool.w / 2 - 0.25, 0.24, pool.z);
    kit.box(0.5, 0.35, pool.d, mats.stone, pool.x + pool.w / 2 + 0.25, 0.24, pool.z);
    // 池水
    kit.box(pool.w, 0.06, pool.d, new THREE.MeshStandardMaterial({
        color: 0x2f9fb4,
        roughness: 0.08,
        metalness: 0.1,
        envMapIntensity: 0.8,
    }), pool.x, 0.3, pool.z);
    // 池底
    kit.box(pool.w, 0.08, pool.d, new THREE.MeshStandardMaterial({ color: 0x1f7f92, roughness: 0.35 }), pool.x, 0.12, pool.z);
    // 躺椅
    for (let i = 0; i < 4; i += 1) {
        const lx = pool.x - 6 + i * 4;
        const lz = pool.z + pool.d / 2 + 2.1;
        kit.box(0.75, 0.16, 1.9, mats.wood, lx, 0.3, lz);
        kit.box(0.72, 0.12, 0.8, mats.sidewalk, lx, 0.4, lz - 0.55);
    }
    // 遮阳伞
    for (const ux of [pool.x - 7.5, pool.x + 7.5]) {
        kit.cylinder(0.06, 0.06, 2.6, 8, mats.metal, ux, 1.3, pool.z + pool.d / 2 + 3.2);
        const cone = new THREE.ConeGeometry(2.2, 0.7, 10);
        cone.translate(ux, 2.9, pool.z + pool.d / 2 + 3.2);
        kit.add(cone, mats.sidewalk);
    }
    // 会所前场绿化
    for (const sx of [-1, 1]) {
        kit.box(3.4, 0.5, 1.6, mats.stone, x + sx * (w / 2 + 2.6), 0.25, z + d / 2 + 1.2);
        kit.box(3.1, 0.34, 1.3, mats.hedge, x + sx * (w / 2 + 2.6), 0.62, z + d / 2 + 1.2);
    }
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'clubhouse-kit' });
    return group;
}
