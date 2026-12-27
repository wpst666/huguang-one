import { walkRect, solidBox, route } from './physicsSurfaces.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { BUILDINGS } from '../data/community.js';
import { addCollider } from './colliders.js';
import { registerSpatial, boxRecord } from '../config/spatial.js';
import { planOf } from '../data/buildingPlans.js';
export function buildLuxury(mats) {
    const group = new THREE.Group();
    group.name = 'luxury';
    const kit = new Kit();
    const noGo = [];
    const water = new THREE.MeshStandardMaterial({
        color: 0x3a9fb8,
        roughness: 0.12,
        metalness: 0.5,
        transparent: true,
        opacity: 0.92,
    });
    const teak = new THREE.MeshStandardMaterial({ color: 0xa9825b, roughness: 0.7 });
    const cushion = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.95 });
    const shade = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.9, side: THREE.DoubleSide });
    const fire = new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0xff6a1a, emissiveIntensity: 1.6 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 0.8 });
    // ------------------------------------------------------------ 私家泳池
    for (const b of BUILDINGS) {
        if (b.type !== 'A' || !planOf(b.id).pool)
            continue;
        const cos = Math.cos(b.rotation);
        const sin = Math.sin(b.rotation);
        const g = new THREE.Group();
        g.position.set(b.x - (b.type === 'A' ? 9.7 : 8.6) * sin, 0, b.z - (b.type === 'A' ? 9.7 : 8.6) * cos);
        g.rotation.y = b.rotation;
        const pg = new Kit();
        registerSpatial({ ...boxRecord('private-pool/' + b.id, 'private-pool/' + b.id, 'pool', g.position.x, g.position.z, 7.8, 3.9, b.rotation, 'plot/' + b.id), maxY: .35 });
        // 甲板
        pg.box(10.4, 0.12, 4.6, mats.sidewalk, 0, 0.06, 0);
        // 池体与水面
        pg.box(7.6, 0.08, 3.8, mats.stone, 0, 0.02, 0);
        pg.box(7.0, 0.06, 3.2, water, 0, 0.2, 0);
        pg.box(7.8, 0.1, 0.22, mats.stone, 0, 0.24, 1.94);
        pg.box(7.8, 0.1, 0.22, mats.stone, 0, 0.24, -1.94);
        pg.box(0.22, 0.1, 3.9, mats.stone, 3.84, 0.24, 0);
        pg.box(0.22, 0.1, 3.9, mats.stone, -3.84, 0.24, 0);
        // 躺椅 ×2
        for (const side of [-1, 1]) {
            const lx = side * 3.6;
            pg.box(.7, .16, 2.0, teak, 11.2, .35, lx + 9.7);
            const back = new THREE.BoxGeometry(0.7, 0.14, 0.7);
            back.translate(11.2, .62, lx + 9.2);
            pg.add(back, teak);
            pg.box(.62, .12, 1.9, cushion, 11.2, .45, lx + 9.7);
        }
        // 遮阳伞
        pg.cylinder(0.05, 0.06, 2.5, 8, mats.metal, 11.2, 1.25, 9.7);
        pg.cylinder(0.1, 1.75, 0.3, 14, shade, 11.2, 2.5, 9.7);
        // 小茶几 + 绿植
        pg.box(0.9, 0.35, 0.9, teak, 11.2, 0.18, 13.7);
        for (const side of [-1, 1]) {
            pg.cylinder(0.24, 0.2, 0.42, 10, mats.stone, side * 4.6, 0.21, 0.8);
            pg.cylinder(0.2, 0.3, 0.7, 7, mats.hedge, side * 4.6, 0.8, 0.8);
        }
        pg.build(g, { castShadow: true, receiveShadow: true, name: `pool-${b.id}` });
        group.add(g);
        const wx = b.x - 9.7 * sin;
        const wz = b.z - 9.7 * cos;
        const c = Math.abs(Math.cos(b.rotation));
        const s = Math.abs(Math.sin(b.rotation));
        noGo.push({ x: wx, z: wz, hw: 3.5 * c + 1.6 * s + 0.45, hd: 3.5 * s + 1.6 * c + 0.45 });
    }
    // ------------------------------------------------------------ 庭院差异化：有的泳池、有的花园、有的车棚
    for (const b of BUILDINGS) {
        const cos = Math.cos(b.rotation);
        const sin = Math.sin(b.rotation);
        const g = new THREE.Group();
        g.position.set(b.x - (b.type === 'A' ? 9 : 8.6) * sin, 0, b.z - (b.type === 'A' ? 9 : 8.6) * cos);
        g.rotation.y = b.rotation;
        const pg = new Kit();
        if (b.type === 'A' && !planOf(b.id).pool) {
            // 没有泳池的 A 型：廊架 + 户外会客 + 火盆
            pg.box(8.6, 0.12, 6.2, mats.sidewalk, 0, 0.06, 0);
            for (const sx of [-1, 1])
                for (const sz of [-1, 1])
                    pg.box(0.16, 2.6, 0.16, teak, sx * 3.4, 1.3, sz * 2.4);
            for (const sz of [-1, 1])
                pg.box(7.0, 0.14, 0.14, teak, 0, 2.52, sz * 2.4);
            for (const sx of [-1, 1])
                pg.box(0.14, 0.14, 5.0, teak, sx * 3.4, 2.52, 0);
            for (let i = 0; i < 12; i += 1)
                pg.box(0.1, 0.08, 5.2, teak, -3.3 + i * 0.6, 2.66, 0);
            pg.box(2.8, 0.4, 0.95, cushion, 0, 0.3, 1.1);
            pg.box(1.6, 0.36, 0.9, teak, 0, 0.25, 0.55);
            pg.cylinder(0.62, 0.62, 0.34, 12, mats.stone, 0, 0.2, -1.7);
            pg.cylinder(0.46, 0.46, 0.06, 10, fire, 0, 0.39, -1.7);
            for (const sx of [-1, 1])
                pg.cylinder(0.24, 0.2, 0.42, 10, mats.stone, sx * 3.9, 0.21, 2.6);
        }
        if (b.type === 'B') {
            if (planOf(b.id).pool) {
                // B 型一半带小戏水池
                pg.box(6.0, 0.12, 4.2, mats.sidewalk, 0, 0.06, 0);
                pg.box(4.4, 0.08, 2.6, mats.stone, 0, 0.02, 0);
                pg.box(4.0, 0.06, 2.2, water, 0, 0.2, 0);
                for (const sz of [-1, 1])
                    pg.box(4.6, 0.1, 0.2, mats.stone, 0, 0.24, sz * 1.4);
                pg.box(.7, .16, 2, teak, 10.2, .35, 8.6);
                pg.box(.62, .12, 1.9, cushion, 10.2, .45, 8.6);
            }
            else {
                // B 型另一半：花园廊架 + 餐桌
                pg.box(6.4, 0.12, 4.8, mats.sidewalk, 0, 0.06, 0);
                for (const sx of [-1, 1])
                    for (const sz of [-1, 1])
                        pg.box(0.14, 2.4, 0.14, teak, sx * 2.4, 1.2, sz * 1.9);
                for (const sz of [-1, 1])
                    pg.box(5.0, 0.12, 0.12, teak, 0, 2.34, sz * 1.9);
                for (const sx of [-1, 1])
                    pg.box(0.12, 0.12, 3.8, teak, sx * 2.4, 2.34, 0);
                for (let i = 0; i < 9; i += 1)
                    pg.box(0.09, 0.07, 4.0, teak, -2.4 + i * 0.6, 2.46, 0);
                pg.box(1.4, 0.35, 0.8, teak, 0, 0.25, 0);
                for (const sx of [-1, 1])
                    pg.box(0.4, 0.45, 0.4, teak, sx * 1.2, 0.22, 0);
            }
        }
        if (b.type === 'C') {
            // C 型：车棚 + 入户花池；仅 C-05/C-06 配置小型泳池
            if (planOf(b.id).pool) {
                pg.box(4.8, 0.1, 3.2, mats.sidewalk, 0, 0.05, 0);
                pg.box(3.6, 0.06, 1.8, water, 0, 0.18, 0);
                for (const sz of [-1, 1])
                    pg.box(4.0, 0.1, 0.18, mats.stone, 0, 0.24, sz * 1.05);
            }
            // C-type carports are generated once by signature.ts.
        }
        if (b.type !== 'A' && planOf(b.id).pool)
            registerSpatial({ ...boxRecord('private-pool/' + b.id, 'private-pool/' + b.id, 'pool', g.position.x, g.position.z, b.type === 'B' ? 4.6 : 3.8, b.type === 'B' ? 2.8 : 2, b.rotation, 'plot/' + b.id), maxY: .35 });
        pg.build(g, { castShadow: false, receiveShadow: true, name: 'yard-' + b.id });
        group.add(g);
    }
    // ------------------------------------------------------------ 网球场（会所东侧，长轴南北向）
    const courtX = 148;
    const courtZ = 94;
    const court = new THREE.Group();
    court.position.set(courtX, 0, courtZ);
    court.rotation.y = Math.PI / 2;
    court.userData.hasPhysicsProxy = true;
    walkRect(court, 'tennis-base', 0, .1, 0, 25, 14);
    walkRect(court, 'tennis-playing-surface', 0, .13, 0, 23, 11.6);
    solidBox(court, 'tennis-net', 0, .55, 0, .04, .9, 11.2);
    for (const side of [-1, 1]) {
        if (side === -1) {
            for (const end of [-1, 1])
                solidBox(court, 'tennis-entry-fence/' + end, end * 6.9, .9, side * 6.8, 11.2, 1.8, .06);
        }
        else
            solidBox(court, 'tennis-east-fence', 0, .9, side * 6.8, 25, 1.8, .06);
        solidBox(court, 'tennis-netpost/' + side, 0, .55, side * 5.6, .16, 1.1, .16);
        solidBox(court, 'tennis-bench/' + side, side * 4, .48, 7.6, 1.7, .96, .65);
    }
    solidBox(court, 'tennis-end-fence', 12.5, .9, 0, .06, 1.8, 14);
    const courtKit = new Kit();
    const courtBase = new THREE.MeshStandardMaterial({ color: 0x5c7f6a, roughness: 0.95 });
    const courtInner = new THREE.MeshStandardMaterial({ color: 0x3f6fa8, roughness: 0.9 });
    const netMat = new THREE.MeshStandardMaterial({
        color: 0x2b3136,
        roughness: 0.9,
        transparent: true,
        opacity: 0.75,
    });
    const fenceMat = new THREE.MeshStandardMaterial({
        color: 0x4c5a52,
        roughness: 0.6,
        metalness: 0.3,
        transparent: true,
        opacity: 0.55,
    });
    courtKit.box(25, 0.1, 14, courtBase, 0, 0.05, 0);
    courtKit.box(23, 0.04, 11.6, courtInner, 0, 0.11, 0);
    for (const dx of [-10.6, 10.6])
        courtKit.box(0.1, 0.003, 10.4, lineMat, dx, 0.1325, 0);
    for (const dz of [-5.2, 5.2])
        courtKit.box(21.2, 0.003, 0.1, lineMat, 0, 0.1325, dz);
    for (const dx of [-3.4, 3.4])
        courtKit.box(0.1, 0.003, 4.2, lineMat, dx, 0.1325, 0);
    courtKit.box(6.8, 0.003, 0.1, lineMat, 0, 0.1325, 0);
    // 球网横跨短边，修正了原来的方向
    courtKit.box(0.04, 0.9, 11.2, netMat, 0, 0.55, 0);
    for (const side of [-1, 1]) {
        courtKit.cylinder(0.07, 0.08, 1.1, 8, mats.metal, 0, 0.55, side * 5.6);
    }
    // 围网：两条长边 + 一条端边，靠近会所的一端留门
    for (const dz of [-6.8, 6.8]) {
        if (dz < 0) {
            for (const side of [-1, 1])
                courtKit.box(11.2, 1.8, .06, fenceMat, side * 6.9, .9, dz);
        }
        else
            courtKit.box(25, 1.8, 0.06, fenceMat, 0, 0.9, dz);
        for (let i = -2; i <= 2; i += 1) {
            if (dz < 0 && i === 0)
                continue;
            courtKit.box(0.1, 2.2, 0.1, mats.metal, i * 5.2, 1.1, dz);
        }
    }
    courtKit.box(0.06, 1.8, 14, fenceMat, 12.5, 0.9, 0);
    for (const dz of [-6.8, 6.8])
        courtKit.box(0.16, 2.6, 0.16, mats.metal, 12.5, 1.3, dz);
    // 球员休息椅（围网外）
    for (const side of [-1, 1]) {
        const bx = 4 * side;
        courtKit.box(1.6, 0.1, 0.5, teak, bx, 0.46, 7.6);
        courtKit.box(1.6, 0.45, 0.1, teak, bx, 0.7, 7.8);
        for (const dx of [-0.55, 0.55])
            courtKit.box(0.1, 0.45, 0.45, teak, bx + dx, 0.23, 7.6);
    }
    courtKit.build(court, { castShadow: true, receiveShadow: true, name: 'tennis-court' });
    court.traverse(o => { if (o instanceof THREE.Mesh && [courtBase, courtInner, lineMat].includes(o.material))
        o.castShadow = false; });
    group.add(court);
    route(group, 'tennis-entry-circulation', [new THREE.Vector3(139, .095, 94), new THREE.Vector3(141.7, .1, 94), new THREE.Vector3(141.7, .13, 91.8), new THREE.Vector3(148, .13, 91.8), new THREE.Vector3(148, .13, 83)], 1.0, 'court');
    // 碰撞：把局部坐标换算到世界坐标
    const courtCollider = (lx, lz, hw, hd) => {
        addCollider(courtX + lz, courtZ - lx, hw, hd, Math.PI / 2);
    };
    courtCollider(0, 0, 0.25, 5.6); // 球网
    courtCollider(0, -6.8, 12.5, 0.15);
    courtCollider(0, 6.8, 12.5, 0.15);
    courtCollider(12.5, 0, 0.15, 7);
    for (const side of [-1, 1])
        courtCollider(4 * side, 7.6, 0.85, 0.3);
    // ------------------------------------------------------------ 会所廊架 + 火塘
    const px = 144;
    const pz = 28;
    for (const dx of [-2.6, 2.6]) {
        for (const dz of [-1.8, 1.8]) {
            kit.box(0.18, 2.8, 0.18, teak, px + dx, 1.4, pz + dz);
            addCollider(px + dx, pz + dz, 0.18, 0.18, 0);
        }
    }
    kit.box(6.0, 0.14, 4.4, teak, px, 2.86, pz);
    for (let i = -6; i <= 6; i += 1)
        kit.box(0.1, 0.16, 4.6, teak, px + i * 0.45, 3.0, pz);
    // 沙发
    kit.box(2.6, 0.42, 0.9, cushion, px, 0.35, pz + 1.2);
    kit.box(2.6, 0.4, 0.2, cushion, px, 0.6, pz + 1.62);
    kit.box(0.9, 0.42, 2.2, cushion, px - 2.0, 0.35, pz + 0.1);
    // 火塘
    kit.cylinder(0.9, 1.0, 0.35, 16, mats.stone, px, 0.18, pz - 0.4);
    kit.cylinder(0.55, 0.55, 0.06, 16, fire, px, 0.37, pz - 0.4);
    addCollider(px, pz - 0.4, 1.0, 1.0, 0);
    // 小径
    kit.box(3.2, 0.06, 6, mats.sidewalk, px - 4.2, 0.03, pz + 2.6);
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'luxury-kit' });
    return { group, noGo };
}
