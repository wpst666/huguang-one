import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
import { ENTRANCE } from '../data/community.js';
import { COMMUNITY_NAME, COMMERCIAL, CONVENIENCE, SERVICE_CENTER, COMMERCIAL_SHOPS, COMMUNITY_PLACES, } from '../data/communityEnvironment.js';
/**
 * 社区商业与生活配套
 * ------------------------------------------------------------------
 * 规划依据：16 栋坐标 / WORLD 边界 / 现有入口、道路、停车、会所和中央园林。
 * 商业中心放在入口西侧空地，便利店放在入口东侧，服务放在商业中心南侧；
 * 不改动任何别墅坐标，也不覆盖原有室内与楼层功能。
 */
const LIGHT_GLASS = new THREE.MeshStandardMaterial({
    color: 0xbcd8df,
    roughness: 0.12,
    metalness: 0.12,
    transparent: true,
    opacity: 0.38,
    envMapIntensity: 0.7,
});
const WARM_GLOW = new THREE.MeshBasicMaterial({
    color: 0xffd39a,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false,
});
function addSign(parent, name, sub, x, y, z, w, h, ry = 0) {
    const material = new THREE.MeshBasicMaterial({
        map: signTexture(name, sub),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.renderOrder = 4;
    parent.add(mesh);
    return mesh;
}
function addShelfRun(kit, mats, x, z, w, d, levels = 3) {
    for (let i = 0; i < levels; i += 1) {
        kit.box(w, 0.08, d, mats.wood, x, 0.45 + i * 0.48, z);
    }
    for (const side of [-1, 1]) {
        kit.box(0.08, 1.5, d, mats.metal, x + side * (w / 2 - 0.04), 0.75, z);
    }
    for (let i = 0; i < 5; i += 1) {
        kit.box(0.16, 0.28, 0.18, i % 2 === 0 ? mats.roadLine : mats.stone, x - w / 2 + 0.4 + i * (w - 0.8) / 4, 0.7, z);
    }
}
function addShopInterior(kit, mats, type, x, z, w, d) {
    const back = z - d / 2 + 0.45;
    if (type === 'supermarket') {
        for (let i = 0; i < 3; i += 1) {
            addShelfRun(kit, mats, x - w / 3 + i * (w / 3), -0.3, 1.4, Math.min(4.4, d - 1.6), 3);
        }
        kit.box(2.2, 0.85, 0.6, mats.stone, x + w / 2 - 1.4, 0.43, back + 0.5);
        kit.box(2.2, 0.08, 0.62, mats.metal, x + w / 2 - 1.4, 0.89, back + 0.5);
        for (const side of [-1, 1]) {
            kit.box(0.18, 1.6, 3.0, LIGHT_GLASS, x + side * (w / 2 - 0.7), 1.0, z);
        }
    }
    else if (type === 'cafe') {
        kit.box(1.7, 0.95, 0.55, mats.wood, x, 0.48, back + 0.5);
        kit.box(1.7, 0.05, 0.57, mats.stone, x, 0.98, back + 0.5);
        kit.cylinder(0.1, 0.14, 0.35, 8, mats.metal, x - 0.5, 1.16, back + 0.55);
        kit.cylinder(0.16, 0.2, 0.22, 10, mats.waterJet, x + 0.55, 1.14, back + 0.55);
        for (const side of [-1, 1]) {
            kit.box(0.6, 0.72, 0.6, mats.wood, x + side * 1.25, 0.36, z - 0.5);
            kit.box(0.55, 0.06, 0.55, mats.stone, x + side * 1.25, 0.75, z - 0.5);
        }
    }
    else if (type === 'restaurant') {
        for (let i = 0; i < 3; i += 1) {
            const tx = x - w / 2 + 1.2 + i * 1.9;
            kit.box(1.2, 0.08, 0.7, mats.wood, tx, 0.78, z - 0.3);
            for (const side of [-1, 1]) {
                kit.box(0.55, 0.72, 0.55, mats.wood, tx + side * 0.85, 0.36, z - 0.3);
            }
        }
        kit.box(w - 1.0, 0.9, 0.5, mats.stone, x, 0.45, back + 0.45);
    }
    else if (type === 'bakery') {
        kit.box(1.5, 0.75, 0.55, mats.wood, x - 0.4, 0.38, back + 0.5);
        kit.box(1.5, 0.05, 0.57, mats.stone, x - 0.4, 0.78, back + 0.5);
        for (let i = 0; i < 4; i += 1) {
            kit.box(0.3, 0.12, 0.3, mats.roofTile, x - 1.0 + i * 0.45, 0.9, back + 0.5);
        }
        kit.box(0.7, 1.8, 0.6, LIGHT_GLASS, x + 1.1, 0.9, back + 0.35);
    }
    else if (type === 'pharmacy') {
        kit.box(w - 1.1, 1.9, 0.4, mats.sidewalk, x, 0.95, back + 0.35);
        for (let i = 0; i < 4; i += 1) {
            kit.box(w - 1.2, 0.05, 0.42, mats.stone, x, 0.45 + i * 0.42, back + 0.35);
        }
        kit.box(0.8, 0.85, 0.55, mats.stone, x + 1.2, 0.43, z - 0.3);
    }
    else {
        kit.box(w - 1.2, 0.75, 0.55, mats.wood, x, 0.38, back + 0.45);
        kit.box(0.7, 1.4, 0.5, mats.sidewalk, x + w / 2 - 0.7, 0.7, z);
    }
}
export function buildCommercial(mats) {
    const group = new THREE.Group();
    group.name = 'commercial-center';
    const kit = new Kit();
    const { x, z, w, d } = COMMERCIAL;
    const lightSpots = [];
    const front = z + d / 2;
    // 基座 / 两层主体 / 屋面
    kit.box(w + 2.4, 0.4, d + 3.2, mats.stone, x, 0.2, z);
    kit.box(w, 4.2, 0.26, mats.stone, x, 2.5, z - d / 2);
    kit.box(0.26, 4.2, d, mats.stone, x - w / 2, 2.5, z);
    kit.box(0.26, 4.2, d, mats.stone, x + w / 2, 2.5, z);
    kit.box(w + 0.4, 0.35, d + 0.4, mats.stone, x, 4.75, z);
    kit.box(w - 3.6, 3.4, d - 2.4, LIGHT_GLASS, x - 1.2, 6.75, z - 1.0);
    kit.box(w - 3.0, 0.4, d - 1.8, mats.roofTile, x - 1.2, 8.55, z - 1.0);
    // 竖向石材/金属柱列
    for (let i = 0; i <= 8; i += 1) {
        const px = x - w / 2 + 0.7 + i * (w - 1.4) / 8;
        kit.box(0.38, 4.3, 0.34, mats.stone, px, 2.5, front - 0.15);
        kit.box(0.22, 3.6, 0.22, mats.metal, px, 6.6, front - 1.3);
    }
    kit.box(w + 1.0, 0.22, 2.4, mats.metal, x, 4.35, front + 1.2);
    for (const sx of [-1, 1]) {
        kit.box(0.28, 3.6, 0.28, mats.metal, x + sx * (w / 2 - 2.0), 2.0, front + 2.3);
    }
    // 一层连续门面：每间独立玻璃、门头、招牌、货架/吧台
    let cursor = x - w / 2 + 1.0;
    for (const shop of COMMERCIAL_SHOPS) {
        const sx = cursor + shop.width / 2;
        const bayW = shop.width - 0.5;
        kit.box(bayW, 3.0, 0.08, LIGHT_GLASS, sx, 2.0, front + 0.18);
        kit.box(bayW, 0.12, 0.16, mats.metal, sx, 3.55, front + 0.22);
        for (const side of [-1, 1])
            kit.box(0.08, 3.0, 0.12, mats.metal, sx + side * bayW / 2, 2.0, front + 0.24);
        kit.box(bayW - 0.2, 0.9, 0.22, mats.stone, sx, 4.55, front + 2.02);
        addSign(group, shop.name, shop.subtitle, sx, 4.55, front + 2.14, Math.min(bayW - 0.1, 5.2), 0.72);
        kit.box(bayW - 0.5, 0.06, 0.3, WARM_GLOW, sx, 3.75, front - 0.2);
        addShopInterior(kit, mats, shop.interior, sx, z + d / 2 - 2.0, shop.width, d - 2.0);
        kit.box(bayW - 0.55, 0.08, 0.35, WARM_GLOW, sx, 3.45, z - d / 2 + 0.55);
        kit.box(bayW - 0.55, 0.05, 0.5, WARM_GLOW, sx, 0.08, front + 0.85);
        kit.box(bayW, 0.08, 0.6, mats.sidewalk, sx, 0.08, front + 0.85);
        cursor += shop.width;
    }
    // 商业中心主招牌/雨棚
    addSign(group, COMMUNITY_NAME, 'COMMUNITY LIFE CENTER', x, 8.1, front + 1.25, 13.5, 1.5);
    kit.box(12.0, 0.22, 3.0, mats.metal, x, 5.0, front + 2.2);
    for (const sx of [-1, 1])
        kit.box(0.18, 4.4, 0.18, mats.metal, x + sx * 5.2, 2.2, front + 3.6);
    // 二层休闲/健身/生活服务玻璃与标识
    for (let i = 0; i < 3; i += 1) {
        const sx = x - 9.0 + i * 9.0;
        addSign(group, ['休闲咖啡', '社区健身', '生活服务'][i], 'UPPER LEVEL', sx, 6.9, front - 1.2, 5.6, 0.7);
    }
    for (let i = 0; i < 5; i += 1) {
        kit.box(0.1, 1.4, 0.2, mats.metal, x - 10 + i * 5, 6.7, front - 1.4);
    }
    // 前场硬景
    kit.box(w + 4.0, 0.06, 6.5, mats.sidewalk, x, 0.03, front + 3.8);
    for (let i = 0; i < 5; i += 1) {
        kit.box(1.8, 0.5, 0.65, mats.stone, x - 10 + i * 5, 0.25, front + 3.1);
        kit.cylinder(0.16, 0.2, 0.5, 8, mats.trunk, x - 10 + i * 5, 0.55, front + 3.1);
        kit.cylinder(0.3, 0.18, 0.9, 8, mats.leaf, x - 10 + i * 5, 1.1, front + 3.1);
    }
    for (const sx of [-1, 1]) {
        kit.box(0.6, 0.75, 0.6, mats.wood, x + sx * 7.0, 0.38, front + 3.3);
        kit.box(0.6, 0.08, 0.6, mats.stone, x + sx * 7.0, 0.8, front + 3.3);
    }
    lightSpots.push({ x, z: front + 2.0, y: 5.2, color: 0xffd6a0, intensity: 42, distance: 38 });
    lightSpots.push({ x: x - 11, z: front + 1.0, y: 4.0, color: 0xffe3b2, intensity: 26, distance: 24 });
    for (const lx of [-12, 0, 12])
        lightSpots.push({ x: x + lx, z: front - 0.5, y: 3.4, color: 0xffc27a, intensity: 14, distance: 14 });
    // 屋面栏杆/露台
    for (const sx of [-1, 1]) {
        kit.box(w - 2.6, 0.75, 0.08, LIGHT_GLASS, x - 1.2, 8.9, z - 1 + sx * (d - 1.8) / 2);
    }
    kit.box(w - 2.4, 0.08, 0.1, mats.metal, x - 1.2, 9.3, z - 1 + (d - 1.8) / 2);
    for (const shop of COMMERCIAL_SHOPS) {
        lightSpots.push({ x: x - 14 + COMMERCIAL_SHOPS.indexOf(shop) * 4.7, z: z + 2, color: 0xffcf9a, intensity: 8, distance: 10 });
    }
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'commercial-kit' });
    return { group, lightSpots };
}
export function buildConvenience(mats) {
    const group = new THREE.Group();
    group.name = 'convenience-store';
    const kit = new Kit();
    const lightSpots = [];
    const { x, z, w, d } = CONVENIENCE;
    const front = z + d / 2;
    kit.box(w + 1.2, 0.3, d + 1.2, mats.stone, x, 0.15, z);
    kit.box(w, 3.8, 0.26, mats.stone, x, 2.2, z - d / 2);
    kit.box(0.26, 3.8, d, mats.stone, x - w / 2, 2.2, z);
    kit.box(0.26, 3.8, d, mats.stone, x + w / 2, 2.2, z);
    kit.box(w - 1.0, 3.2, 0.12, LIGHT_GLASS, x, 2.0, z + d / 2 - 0.06);
    kit.box(w - 1.4, 0.08, 0.35, WARM_GLOW, x, 3.45, z + d / 2 - 0.3);
    kit.box(w - 1.4, 0.05, 0.5, WARM_GLOW, x, 0.08, z + d / 2 + 0.55);
    kit.box(w + 0.8, 0.3, d + 0.8, mats.roofTile, x, 4.2, z);
    kit.box(w + 2.0, 0.18, 2.6, mats.metal, x, 3.9, front + 1.0);
    for (const sx of [-1, 1])
        kit.box(0.16, 3.8, 0.16, mats.metal, x + sx * 4.2, 1.95, front + 2.1);
    kit.box(w - 1.0, 2.0, 0.12, LIGHT_GLASS, x, 1.8, front + 0.18);
    kit.box(w - 1.2, 0.06, 0.7, mats.sidewalk, x, 0.06, front + 0.7);
    addSign(group, '悦境便利店', '24H CONVENIENCE', x, 4.55, front + 0.35, 7.2, 0.9);
    // 内部货架、冷柜、收银
    addShelfRun(kit, mats, x - 2.0, z - 0.5, 1.2, 3.0, 3);
    addShelfRun(kit, mats, x + 0.1, z - 0.5, 1.2, 3.0, 3);
    kit.box(1.4, 1.8, 0.7, mats.sidewalk, x + 3.4, 0.9, z + 0.8);
    kit.box(1.2, 1.7, 0.04, LIGHT_GLASS, x + 3.4, 0.95, z + 1.16);
    kit.box(1.4, 0.9, 0.55, mats.wood, x + 2.9, 0.45, z - 0.5);
    kit.box(0.55, 0.8, 0.55, mats.stone, x + 1.8, 0.4, z + 1.8);
    for (const side of [-1, 1]) {
        kit.box(0.55, 0.08, 0.55, mats.stone, x + side * 5.6, 0.45, front + 0.8);
        kit.box(0.06, 0.8, 0.06, mats.metal, x + side * 5.6, 0.4, front + 0.8);
    }
    kit.box(0.7, 0.72, 0.6, mats.wood, x - 5.7, 0.36, front + 1.4);
    kit.box(0.6, 0.06, 0.55, mats.stone, x - 5.7, 0.72, front + 1.4);
    lightSpots.push({ x, z: front + 1.5, y: 3.2, color: 0xffd09a, intensity: 28, distance: 20 });
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'convenience-kit' });
    return { group, lightSpots };
}
export function buildService(mats) {
    const group = new THREE.Group();
    group.name = 'community-service';
    const kit = new Kit();
    const lightSpots = [];
    const { x, z, w, d } = SERVICE_CENTER;
    kit.box(w + 1.4, 0.3, d + 1.4, mats.stone, x, 0.15, z);
    kit.box(w, 3.7, 0.26, mats.stone, x, 2.0, z - d / 2);
    kit.box(0.26, 3.7, d, mats.stone, x - w / 2, 2.0, z);
    kit.box(0.26, 3.7, d, mats.stone, x + w / 2, 2.0, z);
    kit.box(w - 1.0, 3.1, 0.12, LIGHT_GLASS, x, 1.9, z + d / 2 - 0.06);
    kit.box(w - 1.5, 0.08, 0.3, WARM_GLOW, x, 3.35, z + d / 2 - 0.3);
    kit.box(w + 0.8, 0.3, d + 0.8, mats.roofTile, x, 4.0, z);
    kit.box(w + 2.0, 0.18, 2.2, mats.metal, x, 3.7, z + d / 2 + 0.9);
    for (const sx of [-1, 1])
        kit.box(0.14, 3.6, 0.14, mats.metal, x + sx * 3.7, 1.8, z + d / 2 + 1.8);
    kit.box(w - 1.2, 2.0, 0.12, LIGHT_GLASS, x, 1.8, z + d / 2 + 0.2);
    kit.box(w - 1.2, 0.06, 0.8, mats.sidewalk, x, 0.06, z + d / 2 + 0.8);
    addSign(group, '社区服务中心', 'COMMUNITY SERVICE', x, 4.4, z + d / 2 + 0.45, 6.8, 0.9);
    // 接待台 / 办公 / 等候椅
    kit.box(w - 2.0, 0.85, 0.55, mats.stone, x, 0.43, z - 0.8);
    kit.box(w - 2.0, 0.05, 0.57, mats.wood, x, 0.88, z - 0.8);
    for (let i = 0; i < 3; i += 1) {
        kit.box(0.55, 0.7, 0.55, mats.wood, x - 2.0 + i * 2.0, 0.35, z + 1.5);
        kit.box(0.55, 0.08, 0.55, mats.wood, x - 2.0 + i * 2.0, 0.73, z + 1.5);
    }
    lightSpots.push({ x, z: z + 2.0, y: 3.2, color: 0xffe0b0, intensity: 22, distance: 18 });
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'service-kit' });
    return { group, lightSpots };
}
function buildLandscape(mats) {
    const group = new THREE.Group();
    group.name = 'community-landscape';
    const kit = new Kit();
    // Four live streets own their landscaping in plannedDistrict; no planting at retired shop coordinates.
    // 路灯：共享几何 + InstancedMesh
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8);
    const poleMat = mats.metal;
    const lampGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const lampHeadMaterial = new THREE.MeshStandardMaterial({
        color: 0xffe1b0,
        emissive: 0xffb864,
        emissiveIntensity: 0.3,
        roughness: 0.35,
    });
    const lampPositions = [
        [-60, 137], [-48, 137], [-36, 137], [-26, 138],
        [42, 139], [58, 139], [70, 139],
        [-32, 114], [-32, 104], [5, 103], [5, 73],
    ];
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const heads = new THREE.InstancedMesh(lampGeo, lampHeadMaterial, lampPositions.length);
    const matrix = new THREE.Matrix4();
    lampPositions.forEach(([lx, lz], i) => {
        matrix.makeTranslation(lx, 1.8, lz);
        poles.setMatrixAt(i, matrix);
        matrix.makeTranslation(lx, 3.65, lz);
        heads.setMatrixAt(i, matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    poles.castShadow = false;
    heads.castShadow = false;
    poles.receiveShadow = false;
    heads.receiveShadow = false;
    group.add(poles, heads);
    const lightSpots = [
        { x: -46, z: 138, color: 0xffd09a, intensity: 28, distance: 30 },
        { x: 56, z: 140, color: 0xffd09a, intensity: 24, distance: 24 },
        { x: -32, z: 108, color: 0xffe0b0, intensity: 20, distance: 20 },
    ];
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'landscape-kit' });
    return { group, lampHeadMaterial, lightSpots };
}
export function buildPlazaDetails(mats) {
    const group = new THREE.Group();
    group.name = 'community-plaza';
    const kit = new Kit();
    const { x, z } = COMMUNITY_PLACES.find((p) => p.id === 'plaza');
    // 广场边座椅、花池、灯柱（不覆盖已有喷泉）
    for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const bx = x + Math.cos(a) * 19.5;
        const bz = z + Math.sin(a) * 19.5;
        kit.box(2.2, 0.12, 0.65, mats.wood, bx, 0.55, bz, -a);
        for (const side of [-1, 1]) {
            kit.box(0.12, 0.5, 0.45, mats.metal, bx + Math.cos(a + Math.PI / 2) * side, 0.28, bz + Math.sin(a + Math.PI / 2) * side);
        }
        kit.box(1.4, 0.35, 1.0, mats.stone, bx + Math.cos(a) * 2.0, 0.18, bz + Math.sin(a) * 2.0);
        kit.box(1.2, 0.4, 0.8, mats.hedge, bx + Math.cos(a) * 2.0, 0.42, bz + Math.sin(a) * 2.0);
    }
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'plaza-kit' });
    return group;
}
export function buildCommunityGateSign(mats) {
    const group = new THREE.Group();
    group.name = 'community-gate-sign';
    const kit = new Kit();
    // 入口西侧新增社区精神堡垒，不替换原有“湖光壹号”门楼
    kit.box(1.0, 4.8, 1.0, mats.stone, ENTRANCE.x - 17.5, 2.4, ENTRANCE.z + 4.5);
    kit.box(0.18, 4.0, 0.18, mats.metal, ENTRANCE.x - 15.8, 2.4, ENTRANCE.z + 4.5);
    kit.box(6.4, 2.8, 0.35, mats.stone, ENTRANCE.x - 11.8, 3.4, ENTRANCE.z + 4.5);
    addSign(group, COMMUNITY_NAME, 'YUEJING LIVING', ENTRANCE.x - 11.8, 3.5, ENTRANCE.z + 4.75, 5.8, 1.7);
    // 现有门卫房升级为物业服务处，增加独立门头
    kit.box(4.2, 0.8, 0.14, mats.stone, ENTRANCE.x + 9.4, 3.55, ENTRANCE.z - 0.3);
    addSign(group, '物业服务处', 'PROPERTY OFFICE', ENTRANCE.x + 9.4, 3.55, ENTRANCE.z - 0.21, 4.0, 0.62);
    kit.build(group, { castShadow: true, receiveShadow: true, name: 'community-gate-kit' });
    return group;
}
export function buildCommunityEnvironment(mats) {
    const group = new THREE.Group();
    group.name = 'community-environment';
    const categories = {
        commercial: new THREE.Group(),
        service: new THREE.Group(),
        retail: new THREE.Group(),
        plaza: new THREE.Group(),
        roads: new THREE.Group(),
        landscape: new THREE.Group(),
        lighting: new THREE.Group(),
    };
    for (const [key, child] of Object.entries(categories)) {
        child.name = `community-${key}`;
        group.add(child);
    }
    const landscape = buildLandscape(mats);
    categories.landscape.add(landscape.group);
    const plaza = new THREE.Group(); // garden.ts owns all central-plaza furniture.
    categories.plaza.add(plaza);
    // 标注 + 不可见点击盒
    const labelGroup = new THREE.Group();
    labelGroup.name = 'community-labels';
    group.add(labelGroup);
    const places = [];
    const pickTargets = [];
    for (const config of COMMUNITY_PLACES.filter(p => p.kind === 'plaza' || p.kind === 'parking')) {
        const material = new THREE.SpriteMaterial({
            map: signTexture(config.name, config.subtitle),
            transparent: true,
            depthTest: false,
            depthWrite: false,
            toneMapped: false,
        });
        const label = new THREE.Sprite(material);
        const scale = config.kind === 'plaza' || config.kind === 'parking' ? 10 : 8;
        label.scale.set(scale, scale * 0.31, 1);
        label.position.set(config.x, config.h + 3.0, config.z);
        label.renderOrder = 50;
        labelGroup.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(config.w + 2, config.h + 4, config.d + 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        pick.position.set(config.x, (config.h + 4) / 2, config.z);
        pick.userData.communityPlace = config.id;
        pick.userData.placeName = config.name;
        pickTargets.push(pick);
        group.add(pick);
        places.push({ config, label, pick });
    }
    const lampHeadMaterial = landscape.lampHeadMaterial;
    const lightSpots = [
        ...landscape.lightSpots,
    ];
    return {
        group,
        categories,
        places,
        labelGroup,
        pickTargets,
        lightSpots,
        lampHeadMaterial,
        setCategoryVisible(category, visible) {
            categories[category].visible = visible;
        },
        setLabelsVisible(visible) {
            labelGroup.visible = visible;
        },
        dispose() {
            group.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    child.geometry.dispose();
                    if (Array.isArray(child.material))
                        child.material.forEach((m) => m.dispose());
                    else
                        child.material.dispose();
                }
                if (child instanceof THREE.Sprite)
                    child.material.map?.dispose();
                if (child instanceof THREE.InstancedMesh)
                    child.dispose();
            });
        },
    };
}
