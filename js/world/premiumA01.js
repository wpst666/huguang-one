import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { stylePalette } from '../data/styles.js';
function createMats(styleIndex) {
    const pal = stylePalette(styleIndex);
    const make = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    const shade = (hex, factor) => new THREE.Color(hex).multiplyScalar(factor).getHex();
    return {
        marble: make(mix(pal.wall, 0xffffff, 0.55), 0.28),
        wood: make(pal.wood, 0.55),
        darkWood: make(shade(pal.wood, 0.62), 0.6),
        fabric: make(pal.fabric, 0.95),
        darkFabric: make(shade(pal.fabric, 0.45), 0.92),
        white: make(mix(pal.wall, 0xffffff, 0.3), 0.7),
        stone: make(shade(pal.wall, 0.72), 0.5),
        brass: make(styleIndex % 3 === 0 ? 0xc9a25a : styleIndex % 3 === 1 ? 0xb08a62 : 0xd0b48c, 0.32, 0.75),
        glass: new THREE.MeshStandardMaterial({
            color: mix(pal.wall, 0xbfe0e6, 0.55),
            roughness: 0.08,
            metalness: 0.1,
            transparent: true,
            opacity: 0.22,
        }),
        art: make(pal.art, 0.8),
        glow: new THREE.MeshBasicMaterial({ color: styleIndex % 2 === 0 ? 0xffe0b0 : 0xffd2a0 }),
        black: make(0x17191c, 0.4),
        green: make(styleIndex % 3 === 0 ? 0x4f7a4c : 0x5f7f55, 0.85),
        feature: make(mix(pal.art, 0x3c4348, 0.55), 0.62),
    };
}
function addInteriorArch(kit, material, x, y, z, radius) {
    const geometry = new THREE.TorusGeometry(radius, 0.07, 6, 16, Math.PI);
    geometry.rotateY(Math.PI / 2);
    geometry.translate(x, y, z);
    kit.add(geometry, material);
}
function pushBlocker(build, x, z, w, d) {
    build.blockers.push({ x, z, hw: w / 2, hd: d / 2 });
}
export function decoratePremium(build, floorKey, styleIndex, styleName) {
    const kit = new Kit();
    const mats = createMats(styleIndex);
    const isChinese = styleName.includes('新中式');
    const isFrench = styleName.includes('法式');
    const isGarden = styleName.includes('园林') || styleName.includes('园艺');
    const isJapanese = styleName.includes('日式');
    const isMediterranean = styleName.includes('地中海');
    const isAmerican = styleName.includes('美式');
    const isLuxury = styleName.includes('轻奢') || styleName.includes('雅奢');
    const isWood = styleName.includes('原木');
    const isCream = styleName.includes('奶油');
    const isNordic = styleName.includes('北欧');
    const isIndustrial = styleName.includes('工业');
    const isFamily = styleName.includes('亲子');
    const lights = [];
    const addCeiling = (room) => {
        // 吊顶收边 + 筒灯
        const t = 0.06;
        kit.box(room.hw * 2, 0.05, t, mats.white, room.x, 2.68, room.z - room.hd + 0.1);
        kit.box(room.hw * 2, 0.05, t, mats.white, room.x, 2.68, room.z + room.hd - 0.1);
        kit.box(t, 0.05, room.hd * 2, mats.white, room.x - room.hw + 0.1, 2.68, room.z);
        kit.box(t, 0.05, room.hd * 2, mats.white, room.x + room.hw - 0.1, 2.68, room.z);
        if (room.kind !== 'balcony' && room.kind !== 'terrace' && room.kind !== 'stair') {
            const count = Math.max(2, Math.min(4, Math.floor((room.hw * 2) / 2.2)));
            for (let i = 0; i < count; i += 1) {
                const lx = room.hw > 1 ? room.x - room.hw + 0.6 + (i * (room.hw * 2 - 1.2)) / Math.max(1, count - 1) : room.x;
                kit.cylinder(0.09, 0.09, 0.02, 12, mats.glow, lx, 2.69, room.z);
            }
        }
    };
    const addRug = (room, w, d, color) => {
        kit.box(w, 0.02, d, color, room.x, 0.1, room.z);
    };
    const addRoomTrim = (room) => {
        const t = 0.055;
        // 顶角线
        for (const side of [-1, 1]) {
            kit.box(room.hw * 2 - 0.12, t, 0.07, mats.white, room.x, 2.62, room.z + side * (room.hd - 0.035));
            kit.box(0.07, t, room.hd * 2 - 0.12, mats.white, room.x + side * (room.hw - 0.035), 2.62, room.z);
        }
        // 踢脚线
        for (const side of [-1, 1]) {
            kit.box(room.hw * 2 - 0.12, 0.1, 0.05, mats.darkWood, room.x, 0.08, room.z + side * (room.hd - 0.025));
            kit.box(0.05, 0.1, room.hd * 2 - 0.12, mats.darkWood, room.x + side * (room.hw - 0.025), 0.08, room.z);
        }
    };
    const addCeilingLight = (room) => {
        kit.cylinder(0.025, 0.025, 0.5, 6, mats.brass, room.x, 2.42, room.z);
        kit.cylinder(0.24, 0.3, 0.18, 14, mats.glow, room.x, 2.2, room.z);
        kit.cylinder(0.34, 0.34, 0.03, 14, mats.glow, room.x, 2.1, room.z);
    };
    const addLiving = (room) => {
        const back = room.z - room.hd + 0.12;
        // 电视石墙 + 电视 + 电视柜
        kit.box(3.6, 2.3, 0.08, mats.stone, room.x, 1.25, back);
        kit.box(1.9, 1.05, 0.06, mats.black, room.x, 1.55, back + 0.08);
        kit.box(2.6, 0.42, 0.42, mats.darkWood, room.x, 0.21, back + 0.36);
        // 沙发组 + 茶几 + 地毯
        addRug(room, Math.min(4.6, room.hw * 2 - 1.2), Math.min(3.2, room.hd * 2 - 1.4), mats.fabric);
        kit.box(2.9, 0.4, 0.95, mats.darkFabric, room.x, 0.3, room.z + 0.55);
        kit.box(2.9, 0.55, 0.18, mats.darkFabric, room.x, 0.6, room.z + 1.0);
        kit.box(0.18, 0.55, 0.95, mats.darkFabric, room.x - 1.5, 0.32, room.z + 0.55);
        kit.box(0.18, 0.55, 0.95, mats.darkFabric, room.x + 1.5, 0.32, room.z + 0.55);
        for (let i = 0; i < 3; i += 1) {
            kit.box(0.85, 0.16, 0.8, mats.fabric, room.x - 0.95 + i * 0.95, 0.5, room.z + 0.5);
            kit.box(0.8, 0.42, 0.16, mats.fabric, room.x - 0.95 + i * 0.95, 0.72, room.z + 0.94);
        }
        // 沙发腿、抱枕、搭毯
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1])
                kit.box(0.09, 0.16, 0.09, mats.brass, room.x + sx * 1.3, 0.08, room.z + 0.55 + sz * 0.32);
        }
        for (const sx of [-1, 1]) {
            kit.box(0.42, 0.34, 0.12, mats.art, room.x + sx * 0.85, 0.72, room.z + 0.92);
            kit.box(0.28, 0.26, 0.1, mats.brass, room.x + sx * 1.05, 0.7, room.z + 0.75);
        }
        kit.box(0.7, 0.04, 0.96, mats.fabric, room.x - 1.25, 0.62, room.z + 0.55);
        kit.box(1.7, 0.36, 0.9, mats.marble, room.x, 0.28, room.z - 0.55);
        kit.box(1.4, 0.04, 0.7, mats.brass, room.x, 0.49, room.z - 0.55);
        pushBlocker(build, room.x, room.z + 0.7, 3.2, 1.2);
        pushBlocker(build, room.x, room.z - 0.55, 1.8, 1.0);
        // 落地灯 + 挂画 + 绿植
        kit.cylinder(0.03, 0.03, 1.7, 8, mats.brass, room.x + room.hw - 0.7, 0.85, room.z + 0.3);
        kit.cylinder(0.28, 0.34, 0.32, 12, mats.glow, room.x + room.hw - 0.7, 1.78, room.z + 0.3);
        kit.box(0.9, 1.1, 0.06, mats.art, room.x - room.hw + 0.1, 1.7, room.z + room.hd - 0.9);
        kit.cylinder(0.22, 0.26, 0.5, 10, mats.stone, room.x + room.hw - 0.6, 0.25, room.z - room.hd + 0.7);
        kit.cylinder(0.36, 0.22, 0.8, 8, mats.green, room.x + room.hw - 0.6, 0.85, room.z - room.hd + 0.7);
        // 窗帘
        for (const side of [-1, 1]) {
            kit.box(0.18, 2.3, 0.08, mats.fabric, room.x + side * (room.hw - 1.3), 1.35, room.z + room.hd - 0.08);
        }
        // 风格特征
        if (isChinese) {
            // 中式元素集中到电视背景墙，避免侧墙格栅遮挡第一人称视线
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.45, 0.06, 0.16, mats.darkWood, room.x - room.hw + 0.55, 1.4 + i * 0.35, room.z - room.hd + 0.12);
            }
        }
        else if (isFrench) {
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.08, 2.0, 0.04, mats.brass, room.x - room.hw + 0.3 + i * 0.7, 1.2, room.z - room.hd + 0.16);
            }
        }
        else if (isMediterranean) {
            kit.box(2.4, 1.6, 0.05, mats.glass, room.x - room.hw + 1.2, 1.3, room.z - room.hd + 0.18);
        }
        else if (isAmerican) {
            kit.box(2.6, 0.55, 0.95, mats.darkWood, room.x, 0.34, room.z + 0.55);
        }
        else if (isJapanese) {
            kit.box(1.8, 0.16, 1.4, mats.wood, room.x, 0.12, room.z - 0.2);
        }
        else if (isGarden) {
            kit.cylinder(0.3, 0.36, 0.7, 10, mats.stone, room.x + room.hw - 1.0, 0.35, room.z + room.hd - 1.0);
            kit.cylinder(0.4, 0.28, 1.0, 8, mats.green, room.x + room.hw - 1.0, 1.05, room.z + room.hd - 1.0);
        }
        // ---- 16 种风格的客厅特征（叠加在通用客厅之上，不改变房间边界） ----
        if (isLuxury) {
            kit.box(3.2, 2.2, 0.06, mats.stone, room.x - room.hw + 1.9, 1.35, back + 0.02);
            for (let i = 0; i < 4; i += 1)
                kit.box(0.05, 2.2, 0.08, mats.brass, room.x - room.hw + 1.0 + i * 0.6, 1.35, back + 0.08);
            kit.box(1.4, 0.8, 0.4, mats.brass, room.x + room.hw - 1.2, 0.55, room.z + 0.8);
            kit.box(0.9, 1.8, 0.5, mats.darkWood, room.x - room.hw + 0.45, 0.9, room.z + room.hd - 0.7);
        }
        if (isCream) {
            for (const side of [-1, 1]) {
                kit.cylinder(0.5, 0.5, 0.75, 14, mats.fabric, room.x + side * 1.55, 0.42, room.z + 0.55);
                kit.cylinder(0.58, 0.58, 0.22, 14, mats.white, room.x + side * 1.55, 0.86, room.z + 0.55);
            }
            kit.cylinder(0.62, 0.62, 0.32, 18, mats.white, room.x, 0.3, room.z - 0.55);
            kit.cylinder(0.48, 0.48, 0.06, 18, mats.wood, room.x, 0.48, room.z - 0.55);
        }
        if (isNordic) {
            kit.box(2.2, 1.4, 0.28, mats.white, room.x, 0.9, back + 0.18);
            kit.box(2.0, 0.06, 0.24, mats.wood, room.x, 0.7, back + 0.34);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.18, 0.24, 0.16, i % 2 === 0 ? mats.green : mats.art, room.x - 0.7 + i * 0.45, 1.7, back + 0.34);
            }
            kit.cylinder(0.16, 0.2, 0.28, 10, mats.stone, room.x + room.hw - 0.8, 0.16, room.z + room.hd - 0.8);
            kit.cylinder(0.28, 0.18, 0.8, 8, mats.green, room.x + room.hw - 0.8, 0.75, room.z + room.hd - 0.8);
        }
        if (isIndustrial) {
            kit.box(2.8, 2.3, 0.06, mats.stone, room.x - room.hw + 1.8, 1.25, back + 0.03);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.08, 2.2, 0.28, mats.black, room.x - room.hw + 0.7 + i * 0.58, 1.25, back + 0.16);
                kit.box(0.58, 0.06, 0.3, mats.black, room.x - room.hw + 0.7 + i * 0.58, 0.7 + i * 0.45, back + 0.16);
            }
            kit.box(0.6, 2.1, 0.35, mats.black, room.x + room.hw - 0.6, 1.05, room.z - room.hd + 0.5);
            kit.box(0.5, 0.2, 0.3, mats.art, room.x + room.hw - 0.6, 1.4, room.z - room.hd + 0.7);
        }
        if (isFamily) {
            addRug(room, Math.min(3.0, room.hw * 2 - 1.4), 1.8, mats.art);
            kit.box(2.2, 0.12, 1.5, mats.fabric, room.x, 0.16, room.z - 0.9);
            kit.box(1.4, 0.55, 0.45, mats.wood, room.x + room.hw - 1.0, 0.28, room.z + room.hd - 0.8);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.25, 0.16, 0.25, i % 2 === 0 ? mats.art : mats.brass, room.x - 0.5 + i * 0.32, 0.25, room.z - 0.9);
            }
        }
        if (isWood) {
            for (let i = 0; i < 8; i += 1)
                kit.box(0.06, 2.0, 0.12, mats.wood, room.x - room.hw + 0.6, 1.1, room.z - room.hd + 0.6 + i * 0.4);
            kit.box(1.8, 0.18, 0.5, mats.wood, room.x + room.hw - 1.1, 0.45, room.z + room.hd - 0.5);
        }
        if (isAmerican) {
            kit.box(2.6, 1.8, 0.3, mats.stone, room.x, 0.95, back + 0.16);
            kit.box(1.6, 0.95, 0.14, mats.black, room.x, 0.55, back + 0.3);
            kit.box(2.0, 0.12, 0.5, mats.wood, room.x, 1.35, back + 0.34);
            kit.box(2.4, 0.1, 0.4, mats.wood, room.x, 0.3, back + 0.34);
            for (const side of [-1, 1]) {
                kit.box(0.6, 1.6, 0.4, mats.darkWood, room.x + side * (room.hw - 0.8), 1.0, room.z + room.hd - 0.5);
            }
        }
        // 通用墙面软装：两侧挂画、护墙板、壁灯、窗帘、茶几摆件
        const leftX = room.x - room.hw + 0.08;
        const rightX = room.x + room.hw - 0.08;
        for (const side of [-1, 1]) {
            const wallX = side < 0 ? leftX : rightX;
            kit.box(0.07, 1.25, 1.6, mats.art, wallX, 1.65, room.z - 0.5);
            kit.box(0.09, 1.38, 1.72, mats.brass, wallX - side * 0.03, 1.65, room.z - 0.5);
            kit.box(0.04, 0.2, 0.36, mats.glow, wallX, 2.2, room.z + 0.9);
            for (let i = 0; i < 3; i += 1) {
                kit.box(0.04, 0.52, 0.08, mats.wood, wallX, 0.55 + i * 0.2, room.z + 1.45);
            }
        }
        kit.box(2.0, 0.04, 0.6, mats.wood, room.x, 0.4, room.z - 0.55);
        kit.box(0.32, 0.28, 0.18, mats.art, room.x - 0.35, 0.55, room.z - 0.55);
        kit.cylinder(0.12, 0.16, 0.3, 10, mats.stone, room.x + 0.35, 0.55, room.z - 0.55);
        kit.cylinder(0.18, 0.12, 0.45, 8, mats.green, room.x + 0.35, 0.9, room.z - 0.55);
        kit.box(0.06, 1.9, 0.05, mats.fabric, room.x - room.hw + 0.55, 1.55, room.z + room.hd - 0.1);
        kit.box(0.06, 1.9, 0.05, mats.fabric, room.x + room.hw - 0.55, 1.55, room.z + room.hd - 0.1);
        // 电视背景主墙：16 种风格各自的可见材质，避免室内都是白墙
        const feature = isChinese
            ? mats.darkWood
            : isFrench
                ? mats.white
                : isAmerican
                    ? mats.stone
                    : isLuxury
                        ? mats.stone
                        : isJapanese
                            ? mats.wood
                            : isMediterranean
                                ? mats.white
                                : isCream
                                    ? mats.white
                                    : isNordic
                                        ? mats.wood
                                        : isIndustrial
                                            ? mats.stone
                                            : isFamily
                                                ? mats.fabric
                                                : mats.feature;
        kit.box(4.6, 2.45, 0.08, feature, room.x, 1.35, back + 0.04);
        for (let i = 0; i < 6; i += 1) {
            kit.box(0.05, 2.2, 0.04, mats.brass, room.x - 2.0 + i * 0.8, 1.3, back + 0.09);
        }
        kit.box(4.7, 0.1, 0.18, mats.brass, room.x, 2.6, back + 0.08);
        // 侧墙大挂画 + 边柜，第一人称正面可见
        kit.box(0.06, 1.25, 2.0, mats.art, rightX, 1.55, room.z + 0.25);
        kit.box(0.09, 1.38, 2.12, mats.brass, rightX - 0.03, 1.55, room.z + 0.25);
        kit.box(0.38, 0.72, 2.2, mats.darkWood, rightX - 0.25, 0.36, room.z + 0.2);
        kit.cylinder(0.16, 0.2, 0.32, 10, mats.stone, rightX - 0.25, 0.88, room.z - 0.4);
        kit.cylinder(0.25, 0.16, 0.6, 8, mats.green, rightX - 0.25, 1.2, room.z - 0.4);
        // 顶面吊灯/灯带
        kit.box(2.6, 0.06, 0.06, mats.brass, room.x, 2.66, room.z);
        kit.cylinder(0.03, 0.03, 0.45, 6, mats.brass, room.x, 2.45, room.z);
        kit.cylinder(0.38, 0.38, 0.2, 16, mats.glow, room.x, 2.3, room.z);
        if (isChinese) {
            // 电视墙两侧木格栅 + 中式花格
            // 木格栅贴电视墙，不做伸向房间的竖向屏风，避免遮挡第一人称
            for (const side of [-1, 1]) {
                for (let i = 0; i < 6; i += 1) {
                    kit.box(0.06, 2.1, 0.06, mats.darkWood, room.x + side * 2.55, 1.3, back + 0.12);
                }
            }
            for (let i = 0; i < 5; i += 1)
                kit.box(0.9, 0.06, 0.06, mats.darkWood, room.x - 2.2 + i * 0.5, 2.45, back + 0.12);
            kit.cylinder(0.18, 0.22, 0.32, 12, mats.art, room.x + room.hw - 0.45, 0.3, room.z + 0.4);
        }
        else if (isFrench) {
            for (let i = 0; i < 3; i += 1) {
                kit.box(0.04, 1.8, 0.06, mats.white, leftX, 1.25, room.z - 1.2 + i * 0.8);
                kit.box(0.04, 1.8, 0.06, mats.white, rightX, 1.25, room.z - 1.2 + i * 0.8);
            }
            kit.box(0.05, 2.0, 0.9, mats.glass, rightX, 1.5, room.z - 0.5);
            kit.box(0.08, 2.15, 1.0, mats.brass, rightX - 0.04, 1.5, room.z - 0.5);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.06, 2.2, 0.06, mats.white, room.x - 2.2 + i * 1.45, 1.3, back + 0.1);
                kit.box(0.06, 0.06, 2.2, mats.white, room.x, 0.2 + i * 0.55, back + 0.1);
            }
            kit.cylinder(0.5, 0.5, 0.06, 20, mats.glass, room.x, 2.2, back + 0.12);
            kit.cylinder(0.52, 0.52, 0.05, 20, mats.brass, room.x, 2.23, back + 0.12);
        }
        else if (isJapanese) {
            kit.box(0.04, 1.8, 2.2, mats.white, rightX, 1.2, room.z);
            for (let i = 0; i < 5; i += 1)
                kit.box(0.06, 1.7, 0.05, mats.darkWood, rightX - 0.03, 1.15, room.z - 0.9 + i * 0.45);
            kit.box(1.7, 0.18, 0.5, mats.wood, room.x, 0.14, room.z + 1.0);
        }
        else if (isMediterranean) {
            addInteriorArch(kit, mats.stone, rightX, 1.6, room.z - 0.4, 1.0);
            kit.box(0.05, 0.18, 2.0, mats.art, rightX, 2.5, room.z);
            kit.box(1.1, 0.7, 0.04, mats.glass, rightX, 1.5, room.z - 0.4);
        }
        else if (isCream) {
            kit.box(0.06, 1.4, 1.8, mats.fabric, leftX, 1.5, room.z - 0.3);
            kit.cylinder(0.35, 0.35, 0.5, 14, mats.white, room.x + room.hw - 0.8, 0.25, room.z + 1.1);
        }
        else if (isNordic) {
            for (let i = 0; i < 3; i += 1)
                kit.box(0.3, 0.05, 1.4, mats.wood, rightX, 1.1 + i * 0.45, room.z - 0.4);
            for (let i = 0; i < 4; i += 1)
                kit.box(0.16, 0.24, 0.16, i % 2 === 0 ? mats.green : mats.art, rightX - 0.1, 1.25 + i * 0.4, room.z - 0.9 + i * 0.4);
        }
        else if (isIndustrial) {
            for (let i = 0; i < 3; i += 1)
                kit.box(0.35, 0.06, 1.6, mats.black, rightX, 0.9 + i * 0.55, room.z - 0.3);
            kit.box(0.06, 2.0, 1.8, mats.stone, leftX, 1.2, room.z - 0.2);
        }
        else if (isFamily) {
            kit.box(1.0, 0.7, 0.04, mats.art, leftX, 1.35, room.z - 0.2);
            kit.box(0.8, 0.55, 0.04, mats.brass, leftX + 0.02, 0.85, room.z + 0.8);
            kit.box(1.1, 0.35, 0.45, mats.wood, room.x + room.hw - 0.8, 0.25, room.z + 1.1);
        }
    };
    const addDining = (room) => {
        if (isChinese) {
            kit.cylinder(1.1, 1.1, 0.1, 22, mats.darkWood, room.x, 0.76, room.z);
            kit.cylinder(0.18, 0.22, 0.72, 10, mats.darkWood, room.x, 0.4, room.z);
            for (let i = 0; i < 6; i += 1) {
                const angle = (i / 6) * Math.PI * 2;
                const cx = room.x + Math.cos(angle) * 1.55;
                const cz = room.z + Math.sin(angle) * 1.55;
                kit.box(0.48, 0.45, 0.48, mats.darkWood, cx, 0.23, cz);
                kit.box(0.48, 0.55, 0.1, mats.darkWood, cx, 0.55, cz + 0.3);
            }
            kit.cylinder(0.42, 0.42, 0.22, 14, mats.art, room.x, 0.92, room.z);
            kit.cylinder(0.02, 0.02, 0.8, 6, mats.brass, room.x, 2.25, room.z);
            kit.cylinder(0.3, 0.3, 0.18, 14, mats.glow, room.x, 1.9, room.z);
            pushBlocker(build, room.x, room.z, 2.6, 2.6);
            return;
        }
        if (isJapanese) {
            kit.box(2.2, 0.16, 1.2, mats.wood, room.x, 0.25, room.z);
            kit.box(0.16, 0.12, 1.0, mats.darkWood, room.x - 0.6, 0.38, room.z);
            for (const side of [-1, 1]) {
                kit.box(0.9, 0.14, 0.9, mats.fabric, room.x + side * 1.25, 0.16, room.z);
                kit.box(0.7, 0.1, 0.7, mats.wood, room.x + side * 1.25, 0.1, room.z);
            }
            kit.cylinder(0.18, 0.18, 0.22, 10, mats.glow, room.x, 0.45, room.z);
            pushBlocker(build, room.x, room.z, 2.4, 1.4);
            return;
        }
        if (isCream) {
            kit.cylinder(0.95, 0.95, 0.1, 20, mats.white, room.x, 0.76, room.z);
            kit.cylinder(0.16, 0.2, 0.72, 10, mats.wood, room.x, 0.4, room.z);
            for (let i = 0; i < 4; i += 1) {
                const angle = (i / 4) * Math.PI * 2 + 0.4;
                kit.box(0.45, 0.42, 0.45, mats.fabric, room.x + Math.cos(angle) * 1.3, 0.22, room.z + Math.sin(angle) * 1.3);
                kit.box(0.45, 0.5, 0.08, mats.fabric, room.x + Math.cos(angle) * 1.3, 0.52, room.z + Math.sin(angle) * 1.3);
            }
            kit.cylinder(0.04, 0.04, 0.7, 6, mats.brass, room.x, 2.25, room.z);
            kit.cylinder(0.3, 0.3, 0.18, 14, mats.glow, room.x, 1.92, room.z);
            pushBlocker(build, room.x, room.z, 2.4, 2.4);
            return;
        }
        kit.box(2.0, 0.12, 1.0, mats.marble, room.x, 0.75, room.z);
        for (const side of [-1, 1]) {
            kit.box(0.08, 0.72, 0.7, mats.brass, room.x + side * 0.7, 0.36, room.z);
            for (const dz of [-1.1, 0, 1.1]) {
                const chairZ = room.z + dz;
                kit.box(0.44, 0.45, 0.44, mats.wood, room.x + side * 1.35, 0.23, chairZ);
                kit.box(0.44, 0.55, 0.1, mats.wood, room.x + side * 1.55, 0.55, chairZ);
                for (const cx of [-1, 1]) {
                    for (const cz of [-1, 1])
                        kit.box(0.05, 0.42, 0.05, mats.brass, room.x + side * 1.35 + cx * 0.17, 0.11, chairZ + cz * 0.17);
                }
            }
        }
        // 吊灯
        kit.cylinder(0.02, 0.02, 0.8, 6, mats.brass, room.x, 2.25, room.z);
        kit.cylinder(0.36, 0.36, 0.22, 14, mats.brass, room.x, 1.85, room.z);
        // 餐边柜 + 挂画 + 花器
        kit.box(1.8, 0.95, 0.42, mats.darkWood, room.x, 0.48, room.z + room.hd - 0.32);
        kit.box(1.82, 0.06, 0.44, mats.marble, room.x, 0.98, room.z + room.hd - 0.32);
        kit.box(1.2, 0.75, 0.05, mats.art, room.x, 1.7, room.z + room.hd - 0.12);
        kit.cylinder(0.16, 0.2, 0.32, 10, mats.stone, room.x + 0.45, 1.15, room.z + room.hd - 0.32);
        kit.cylinder(0.22, 0.15, 0.5, 8, mats.green, room.x + 0.45, 1.45, room.z + room.hd - 0.32);
        pushBlocker(build, room.x, room.z + room.hd - 0.35, 2.0, 0.6);
        pushBlocker(build, room.x, room.z, 2.2, 1.2);
    };
    const addKitchen = (room) => {
        const left = room.x - room.hw + 0.35;
        kit.box(0.65, 0.9, room.hd * 2 - 0.7, mats.white, left, 0.45, room.z);
        kit.box(0.7, 0.05, room.hd * 2 - 0.6, mats.marble, left, 0.92, room.z);
        kit.box(0.35, 0.7, room.hd * 2 - 1.2, mats.white, left + 0.05, 1.65, room.z);
        // 灶台/水槽/冰箱
        kit.box(0.5, 0.05, 0.6, mats.black, left, 0.96, room.z - 0.7);
        for (let i = 0; i < 5; i += 1) {
            kit.box(0.04, 0.55, 0.04, mats.brass, left + 0.36, 0.72, room.z - room.hd + 0.9 + i * 1.0);
            kit.box(0.05, 0.05, 0.6, mats.marble, left + 0.37, 1.28, room.z - 0.7);
        }
        kit.box(0.06, 0.5, room.hd * 1.7, mats.stone, left + 0.38, 1.25, room.z);
        kit.box(0.45, 0.06, 0.45, mats.stone, left, 0.96, room.z + 0.9);
        kit.box(0.8, 1.9, 0.75, mats.stone, room.x + room.hw - 0.45, 0.95, room.z - room.hd + 0.45);
        // 中岛
        kit.box(1.5, 0.9, 0.9, mats.white, room.x + 0.3, 0.45, room.z + 0.2);
        kit.box(1.6, 0.05, 1.0, mats.marble, room.x + 0.3, 0.93, room.z + 0.2);
        kit.box(0.4, 0.45, 0.4, mats.brass, room.x + 0.3, 1.2, room.z + 0.2);
        // 烟机 / 烤箱 / 水槽龙头 / 冰箱把手 / 中岛吧椅
        kit.box(0.75, 0.12, 0.55, mats.black, left + 0.18, 2.05, room.z - 0.7);
        kit.box(0.2, 0.75, 0.4, mats.black, left + 0.1, 1.65, room.z - 0.7);
        kit.box(0.55, 0.55, 0.06, mats.black, left + 0.04, 1.1, room.z - 0.7);
        kit.cylinder(0.03, 0.03, 0.35, 6, mats.brass, left + 0.12, 1.05, room.z + 0.9);
        kit.box(0.06, 0.06, 0.28, mats.brass, left + 0.24, 1.2, room.z + 0.9);
        for (const side of [-1, 1]) {
            kit.box(0.06, 0.12, 0.9, mats.brass, room.x + room.hw - 0.08, 1.05, room.z - room.hd + 0.45 + side * 0.25);
        }
        for (const side of [-1, 1]) {
            kit.box(0.4, 0.42, 0.4, mats.wood, room.x + 0.3 + side * 0.8, 0.21, room.z + 1.0);
            kit.box(0.4, 0.5, 0.08, mats.wood, room.x + 0.3 + side * 0.8, 0.52, room.z + 1.2);
        }
        pushBlocker(build, left, room.z, 0.8, room.hd * 1.6);
        pushBlocker(build, room.x + 0.3, room.z + 0.2, 1.7, 1.1);
    };
    const addBedroom = (room, child = false) => {
        const head = room.z + room.hd - 0.15;
        kit.box(3.2, 2.2, 0.08, mats.wood, room.x, 1.2, head); // 床头背景墙
        const bedW = child ? 1.5 : 2.0;
        kit.box(bedW, 0.55, 2.2, mats.white, room.x, 0.38, head - 1.25);
        kit.box(bedW, 0.16, 2.2, mats.fabric, room.x, 0.75, head - 1.25);
        kit.box(bedW + 0.1, 1.1, 0.12, mats.darkWood, room.x, 0.9, head - 0.18);
        for (const side of [-1, 1]) {
            kit.box(0.62, 0.16, 0.42, mats.white, room.x + side * 0.45, 0.86, head - 0.55);
        }
        kit.box(bedW - 0.15, 0.12, 1.2, mats.fabric, room.x, 0.84, head - 1.7);
        kit.box(bedW - 0.25, 0.06, 0.5, mats.white, room.x, 0.9, head - 1.1);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1])
                kit.box(0.08, 0.18, 0.08, mats.brass, room.x + sx * bedW * 0.38, 0.09, head - 1.25 + sz * 0.9);
        }
        kit.box(0.04, 0.26, 0.04, mats.brass, room.x - room.hw + 0.75, 1.15, room.z + 0.35);
        kit.box(0.04, 0.26, 0.04, mats.brass, room.x - room.hw + 0.75, 1.15, room.z - 0.35);
        for (const side of [-1, 1]) {
            kit.box(0.5, 0.45, 0.45, mats.darkWood, room.x + side * (bedW / 2 + 0.45), 0.23, head - 0.5);
            kit.cylinder(0.14, 0.16, 0.3, 10, mats.glow, room.x + side * (bedW / 2 + 0.45), 0.6, head - 0.5);
        }
        // 床尾凳 + 地毯 + 衣柜
        kit.box(1.6, 0.4, 0.5, mats.fabric, room.x, 0.3, head - 2.6);
        addRug(room, Math.min(3.8, room.hw * 2 - 1.2), Math.min(2.6, room.hd * 2 - 1.2), mats.fabric);
        kit.box(0.65, 2.3, room.hd * 1.1, mats.white, room.x - room.hw + 0.4, 1.15, room.z);
        kit.box(0.66, 2.28, room.hd * 1.08, mats.darkWood, room.x - room.hw + 0.42, 1.15, room.z);
        pushBlocker(build, room.x, head - 1.2, bedW + 0.4, 2.5);
        pushBlocker(build, room.x - room.hw + 0.5, room.z, 0.9, room.hd * 1.2);
        // 挂画 + 吊灯
        kit.box(1.3, 0.9, 0.06, mats.art, room.x, 1.8, head - 0.02);
        kit.cylinder(0.03, 0.03, 0.6, 6, mats.brass, room.x, 2.4, room.z);
        kit.cylinder(0.22, 0.3, 0.25, 12, mats.glow, room.x, 2.05, room.z);
        if (isFrench) {
            for (let i = 0; i < 5; i += 1)
                kit.box(0.08, 1.9, 0.05, mats.white, room.x - 1.2 + i * 0.6, 1.5, head - 0.02);
            kit.box(2.2, 0.16, 0.55, mats.fabric, room.x, 0.45, head - 2.8);
            kit.cylinder(0.02, 0.02, 0.5, 6, mats.brass, room.x, 2.3, room.z);
            kit.cylinder(0.28, 0.28, 0.16, 12, mats.glow, room.x, 2.0, room.z);
        }
        if (isLuxury) {
            kit.box(bedW + 0.3, 1.45, 0.08, mats.darkFabric, room.x, 0.9, head - 0.12);
            for (let i = 0; i < 6; i += 1)
                kit.box(0.04, 1.3, 0.06, mats.brass, room.x - 0.9 + i * 0.36, 0.9, head - 0.02);
        }
        if (isJapanese) {
            kit.box(bedW + 0.5, 0.18, 2.5, mats.wood, room.x, 0.12, head - 1.35);
            kit.box(room.hw * 2 - 0.8, 1.8, 0.04, mats.white, room.x, 1.0, room.z + room.hd - 0.3);
            for (let i = 0; i < 5; i += 1)
                kit.box(room.hw * 2 - 0.9, 0.05, 0.06, mats.darkWood, room.x, 0.45 + i * 0.35, room.z + room.hd - 0.28);
        }
        if (isIndustrial) {
            for (const side of [-1, 1]) {
                kit.box(0.08, 2.0, 0.08, mats.black, room.x + side * (bedW / 2 + 0.15), 1.0, head - 0.2);
                kit.box(0.08, 1.4, 0.08, mats.black, room.x + side * (bedW / 2 + 0.15), 0.7, head - 2.4);
            }
            kit.box(0.7, 1.6, 0.35, mats.black, room.x + room.hw - 0.6, 0.8, room.z - room.hd + 0.45);
        }
        if (isNordic) {
            kit.box(bedW + 0.2, 0.1, 0.5, mats.white, room.x, 0.95, head - 0.28);
            kit.box(0.6, 0.45, 0.5, mats.wood, room.x - bedW / 2 - 0.5, 0.23, head - 0.5);
            kit.cylinder(0.15, 0.18, 0.3, 10, mats.glow, room.x + bedW / 2 + 0.5, 0.55, head - 0.5);
        }
        if (child) {
            kit.box(1.0, 0.55, 0.5, mats.wood, room.x + room.hw - 0.8, 0.28, room.z - room.hd + 0.6);
            kit.box(0.09, 0.45, 0.09, mats.wood, room.x + room.hw - 0.8, 0.72, room.z - room.hd + 0.6);
            kit.box(0.5, 0.08, 0.35, mats.art, room.x + room.hw - 0.8, 0.58, room.z - room.hd + 0.6);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.18, 0.12, 0.18, i % 2 === 0 ? mats.brass : mats.art, room.x - room.hw + 0.5 + i * 0.35, 0.14, room.z - room.hd + 0.5);
            }
        }
        if (isFamily) {
            kit.box(1.3, 0.1, 1.0, mats.art, room.x, 0.12, room.z + 0.4);
            kit.box(0.8, 0.35, 0.4, mats.wood, room.x - room.hw + 0.6, 0.28, room.z + room.hd - 0.6);
        }
    };
    const addBath = (room) => {
        // 浴缸 + 玻璃淋浴 + 双台盆 + 镜子 + 马桶
        kit.box(1.7, 0.6, 0.8, mats.white, room.x - room.hw + 1.0, 0.3, room.z - room.hd + 0.55);
        kit.box(1.5, 0.1, 0.6, mats.stone, room.x - room.hw + 1.0, 0.62, room.z - room.hd + 0.55);
        for (const side of [-1, 1]) {
            kit.box(0.04, 2.0, 1.2, mats.glass, room.x + side * 0.8 + 0.6, 1.0, room.z + room.hd - 0.7);
        }
        kit.box(1.8, 0.85, 0.55, mats.marble, room.x + room.hw - 1.1, 0.43, room.z + room.hd - 0.45);
        for (const side of [-1, 1]) {
            kit.cylinder(0.16, 0.18, 0.12, 12, mats.stone, room.x + room.hw - 1.1 + side * 0.45, 0.9, room.z + room.hd - 0.45);
        }
        kit.box(1.8, 0.9, 0.04, mats.glass, room.x + room.hw - 1.1, 1.55, room.z + room.hd - 0.16);
        kit.box(0.5, 0.4, 0.65, mats.white, room.x - room.hw + 0.45, 0.3, room.z + room.hd - 0.6);
        // 墙砖、镜柜、毛巾、绿植、花洒
        kit.box(room.hw * 2 - 0.5, 1.2, 0.04, mats.stone, room.x, 1.4, room.z + room.hd - 0.14);
        kit.box(1.2, 0.7, 0.05, mats.glass, room.x + room.hw - 0.9, 1.65, room.z + room.hd - 0.2);
        kit.box(1.3, 0.76, 0.04, mats.brass, room.x + room.hw - 0.9, 1.65, room.z + room.hd - 0.17);
        kit.box(0.55, 0.08, 0.25, mats.brass, room.x - room.hw + 0.8, 1.75, room.z + room.hd - 0.2);
        kit.cylinder(0.03, 0.03, 0.5, 6, mats.brass, room.x - room.hw + 1.2, 2.0, room.z + room.hd - 0.35);
        kit.cylinder(0.14, 0.18, 0.3, 10, mats.stone, room.x + room.hw - 0.5, 0.15, room.z - room.hd + 0.45);
        kit.cylinder(0.2, 0.14, 0.45, 8, mats.green, room.x + room.hw - 0.5, 0.5, room.z - room.hd + 0.45);
        if (isFrench || isLuxury) {
            kit.box(1.5, 0.1, 0.7, mats.stone, room.x - room.hw + 1.0, 0.65, room.z - room.hd + 0.55);
        }
        pushBlocker(build, room.x - room.hw + 1.0, room.z - room.hd + 0.55, 1.9, 1.0);
        pushBlocker(build, room.x + room.hw - 1.1, room.z + room.hd - 0.45, 2.0, 0.8);
    };
    const addCloak = (room) => {
        kit.box(room.hw * 2 - 0.6, 2.4, 0.6, mats.white, room.x, 1.2, room.z - room.hd + 0.4);
        kit.box(room.hw * 2 - 0.62, 2.38, 0.58, mats.darkWood, room.x, 1.2, room.z - room.hd + 0.42);
        kit.box(0.6, 2.4, room.hd * 2 - 1.0, mats.white, room.x + room.hw - 0.4, 1.2, room.z);
        pushBlocker(build, room.x, room.z - room.hd + 0.5, room.hw * 2 - 0.6, 0.8);
        pushBlocker(build, room.x + room.hw - 0.5, room.z, 0.9, room.hd * 1.8);
    };
    const addStudy = (room) => {
        kit.box(2.0, 0.1, 0.75, mats.darkWood, room.x, 0.75, room.z - room.hd + 1.0);
        kit.box(0.6, 0.7, 0.6, mats.fabric, room.x, 0.36, room.z - room.hd + 1.8);
        kit.box(2.2, 2.3, 0.35, mats.wood, room.x, 1.15, room.z + room.hd - 0.35);
        for (let i = 0; i < 4; i += 1) {
            kit.box(0.2, 0.06, 0.3, mats.art, room.x - 0.9 + i * 0.6, 1.6, room.z + room.hd - 0.55);
        }
        kit.cylinder(0.03, 0.03, 0.45, 6, mats.brass, room.x + 0.75, 0.95, room.z - room.hd + 1.05);
        kit.cylinder(0.16, 0.2, 0.18, 10, mats.glow, room.x + 0.75, 1.2, room.z - room.hd + 1.05);
        kit.box(0.25, 0.08, 0.35, mats.art, room.x - 0.45, 0.82, room.z - room.hd + 1.0);
        pushBlocker(build, room.x, room.z - room.hd + 1.0, 2.2, 0.9);
    };
    const addOutdoor = (room, terrace = false) => {
        kit.box(1.8, 0.4, 0.7, mats.fabric, room.x, 0.3, room.z + room.hd - 0.8);
        kit.box(0.8, 0.35, 0.6, mats.darkWood, room.x, 0.25, room.z - 0.2);
        for (const side of [-1, 1]) {
            kit.cylinder(0.28, 0.22, 0.55, 10, mats.stone, room.x + side * (room.hw - 0.6), 0.28, room.z - room.hd + 0.6);
            kit.cylinder(0.36, 0.24, 0.9, 8, mats.green, room.x + side * (room.hw - 0.6), 0.95, room.z - room.hd + 0.6);
        }
        if (terrace) {
            for (const side of [-1, 1]) {
                kit.box(0.12, 2.4, 0.12, mats.wood, room.x + side * (room.hw - 0.5), 1.2, room.z + room.hd - 0.4);
            }
            for (let i = 0; i < 6; i += 1) {
                kit.box(room.hw * 2 - 1.0, 0.06, 0.3, mats.wood, room.x, 2.36, room.z + room.hd - 0.4 - i * 0.35);
            }
        }
        pushBlocker(build, room.x, room.z + room.hd - 0.8, 2.0, 0.9);
    };
    const addTheater = (room) => {
        kit.box(4.2, 2.2, 0.12, mats.black, room.x, 1.4, room.z - room.hd + 0.2);
        kit.box(3.8, 1.9, 0.02, mats.white, room.x, 1.4, room.z - room.hd + 0.28);
        for (let i = 0; i < 3; i += 1) {
            for (let j = 0; j < 2; j += 1) {
                kit.box(0.9, 0.45, 0.9, mats.darkFabric, room.x - 1.0 + j * 2.0, 0.3, room.z - 0.8 + i * 1.15);
            }
        }
        kit.box(2.6, 0.95, 0.6, mats.darkWood, room.x, 0.48, room.z + room.hd - 0.5);
        for (const side of [-1, 1]) {
            kit.box(0.6, 2.2, 0.35, mats.darkWood, room.x + side * (room.hw - 0.6), 1.1, room.z + room.hd - 0.4);
        }
        pushBlocker(build, room.x, room.z - 0.8, 3.2, 3.2);
        pushBlocker(build, room.x, room.z + room.hd - 0.5, 2.8, 0.8);
    };
    const addWine = (room) => {
        for (let i = 0; i < 4; i += 1) {
            kit.box(0.5, 2.2, room.hd * 1.4, mats.darkWood, room.x - room.hw + 0.45 + i * 0.3, 1.1, room.z);
        }
        kit.box(1.2, 0.9, 0.5, mats.marble, room.x + room.hw - 1.0, 0.45, room.z + room.hd - 0.5);
        pushBlocker(build, room.x - room.hw + 0.7, room.z, 1.2, room.hd * 1.4);
    };
    const addGym = (room) => {
        kit.box(2.2, 0.14, 1.2, mats.darkFabric, room.x, 0.08, room.z);
        kit.box(1.7, 0.5, 0.6, mats.darkWood, room.x - room.hw + 1.1, 0.55, room.z - room.hd + 0.8);
        kit.box(0.6, 1.5, 0.6, mats.stone, room.x + room.hw - 0.7, 0.75, room.z + room.hd - 0.7);
        kit.box(0.2, 0.2, 2.2, mats.black, room.x + room.hw - 0.7, 1.55, room.z + room.hd - 0.7);
        pushBlocker(build, room.x - room.hw + 1.1, room.z - room.hd + 0.8, 2.0, 0.8);
    };
    for (const room of build.namedRooms) {
        addCeiling(room);
        if (!['阳台', '露台', '楼梯'].includes(room.name)) {
            addRoomTrim(room);
            addCeilingLight(room);
        }
        if (room.name.includes('客厅'))
            addLiving(room);
        else if (room.name.includes('餐厅'))
            addDining(room);
        else if (room.name.includes('厨房'))
            addKitchen(room);
        else if (room.name === '主卧')
            addBedroom(room);
        else if (room.name === '儿童房' || room.name === '次卧')
            addBedroom(room, true);
        else if (room.name === '客卧' || room.name === '客房')
            addBedroom(room);
        else if (room.name.includes('休闲') || room.name.includes('活动')) {
            addRug(room, Math.min(3.2, room.hw * 2 - 1.0), Math.min(2.4, room.hd * 2 - 1.0), mats.fabric);
            kit.box(2.2, 0.4, 0.9, mats.fabric, room.x, 0.3, room.z + 0.4);
            kit.box(1.2, 0.32, 0.7, mats.wood, room.x, 0.25, room.z - 0.4);
            kit.box(1.4, 0.85, 0.06, mats.black, room.x, 1.35, room.z - room.hd + 0.12);
            pushBlocker(build, room.x, room.z + 0.5, 2.4, 1.0);
        }
        else if (room.name === '车库') {
            // 地下/室内车库：环氧地面、工具墙、储物柜、工作台，不放置车辆
            kit.box(room.hw * 2 - 0.18, 0.025, room.hd * 2 - 0.18, mats.stone, room.x, 0.015, room.z);
            for (const side of [-1, 1]) {
                kit.box(0.06, 1.9, room.hd * 1.6, mats.feature, room.x + side * (room.hw - 0.04), 1.05, room.z);
                for (let i = 0; i < 4; i += 1) {
                    kit.box(0.08, 0.06, room.hd * 0.3, mats.black, room.x + side * (room.hw - 0.08), 0.95 + i * 0.4, room.z);
                }
            }
            kit.box(room.hw * 1.7, 2.0, 0.45, mats.darkWood, room.x, 1.0, room.z - room.hd + 0.35);
            kit.box(room.hw * 1.6, 0.1, 0.4, mats.stone, room.x, 2.05, room.z - room.hd + 0.35);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.5, 1.7, 0.06, mats.white, room.x - room.hw * 0.75 + i * room.hw * 0.5, 1.0, room.z - room.hd + 0.14);
            }
            kit.box(2.0, 0.12, 0.7, mats.stone, room.x, 0.92, room.z + room.hd - 0.55);
            kit.box(0.08, 0.85, 0.08, mats.black, room.x - 0.9, 0.46, room.z + room.hd - 0.55);
            kit.box(0.08, 0.85, 0.08, mats.black, room.x + 0.9, 0.46, room.z + room.hd - 0.55);
            kit.box(1.8, 0.04, 0.6, mats.darkFabric, room.x, 0.06, room.z + 0.4);
            for (let i = 0; i < 6; i += 1) {
                kit.box(0.04, 0.04, 0.55, mats.brass, room.x - 0.7 + i * 0.28, 0.08, room.z + 0.4);
            }
            kit.cylinder(0.14, 0.18, 0.28, 10, mats.stone, room.x + room.hw - 0.55, 0.25, room.z - 0.5);
            kit.cylinder(0.24, 0.14, 0.6, 8, mats.green, room.x + room.hw - 0.55, 0.65, room.z - 0.5);
            pushBlocker(build, room.x, room.z - room.hd + 0.4, room.hw * 1.8, 0.7);
            pushBlocker(build, room.x, room.z + room.hd - 0.55, 2.2, 0.8);
        }
        else if (room.name === '走廊') {
            addRug(room, Math.min(room.hw * 2 - 0.5, 5.5), 0.85, mats.fabric);
            kit.box(1.2, 0.75, 0.28, mats.darkWood, room.x - 1.0, 0.38, room.z + room.hd - 0.25);
            kit.box(1.25, 0.05, 0.3, mats.marble, room.x - 1.0, 0.78, room.z + room.hd - 0.25);
            kit.cylinder(0.14, 0.18, 0.28, 10, mats.stone, room.x + 1.2, 0.18, room.z + room.hd - 0.35);
            kit.cylinder(0.24, 0.14, 0.7, 8, mats.green, room.x + 1.2, 0.6, room.z + room.hd - 0.35);
            for (const side of [-1, 1]) {
                kit.cylinder(0.03, 0.03, 0.55, 6, mats.brass, room.x + side * 1.8, 1.3, room.z + room.hd - 0.1);
                kit.cylinder(0.16, 0.2, 0.16, 10, mats.glow, room.x + side * 1.8, 1.55, room.z + room.hd - 0.1);
            }
            pushBlocker(build, room.x - 1.0, room.z + room.hd - 0.25, 1.4, 0.5);
        }
        else if (room.kind === 'bath')
            addBath(room);
        else if (room.name === '衣帽间')
            addCloak(room);
        else if (room.kind === 'study' && room.name !== '茶室')
            addStudy(room);
        else if (room.name === '阳台')
            addOutdoor(room);
        else if (room.name === '露台')
            addOutdoor(room, true);
        else if (room.name === '影音室')
            addTheater(room);
        else if (room.name === '酒窖')
            addWine(room);
        else if (room.name === '健身房')
            addGym(room);
        else if (room.name.includes('玄关') || room.name.includes('门厅')) {
            kit.box(1.8, 1.1, 0.4, mats.white, room.x, 0.55, room.z - room.hd + 0.25);
            kit.box(1.8, 1.3, 0.04, mats.glass, room.x, 1.8, room.z - room.hd + 0.1);
            kit.box(1.4, 0.05, 0.3, mats.marble, room.x, 1.05, room.z - room.hd + 0.25);
            pushBlocker(build, room.x, room.z - room.hd + 0.3, 2.0, 0.6);
        }
        else if (room.name === '家庭厅') {
            addRug(room, Math.min(3.2, room.hw * 2 - 1.0), Math.min(2.4, room.hd * 2 - 1.0), mats.fabric);
            kit.box(2.1, 0.4, 0.85, mats.fabric, room.x, 0.3, room.z + 0.4);
            kit.box(1.2, 0.32, 0.7, mats.wood, room.x, 0.25, room.z - 0.4);
            kit.box(1.4, 0.85, 0.06, mats.black, room.x, 1.35, room.z - room.hd + 0.12);
            pushBlocker(build, room.x, room.z + 0.5, 2.3, 1.0);
        }
        else if (room.name === '茶室') {
            addRug(room, Math.min(3.6, room.hw * 2 - 1.0), Math.min(2.8, room.hd * 2 - 1.0), mats.fabric);
            kit.box(1.8, 0.32, 0.9, mats.darkWood, room.x, 0.3, room.z);
            for (const sx of [-1, 1]) {
                for (const sz of [-1, 1])
                    kit.box(0.08, 0.28, 0.08, mats.brass, room.x + sx * 0.75, 0.14, room.z + sz * 0.35);
            }
            // 四把茶椅：坐面、靠背、椅腿
            for (const side of [-1, 1]) {
                for (const offset of [-1.15, 1.15]) {
                    const cx = room.x + (offset < 0 ? side * 1.1 : side * 0.72);
                    const cz = room.z + (offset < 0 ? -0.75 : 0.75);
                    kit.box(0.46, 0.14, 0.46, mats.fabric, cx, 0.32, cz);
                    kit.box(0.46, 0.5, 0.08, mats.darkWood, cx, 0.58, cz - 0.2);
                    for (const dx of [-0.17, 0.17]) {
                        for (const dz of [-0.17, 0.17])
                            kit.box(0.05, 0.28, 0.05, mats.darkWood, cx + dx, 0.14, cz + dz);
                    }
                }
            }
            kit.box(0.35, 0.5, 0.35, mats.stone, room.x, 0.55, room.z);
            kit.box(0.26, 0.28, 0.26, mats.art, room.x, 0.8, room.z);
            // 茶柜、茶具、绿植、落地灯
            kit.box(1.8, 0.9, 0.42, mats.darkWood, room.x + room.hw - 1.0, 0.45, room.z + room.hd - 0.3);
            kit.box(1.82, 0.05, 0.44, mats.marble, room.x + room.hw - 1.0, 0.92, room.z + room.hd - 0.3);
            for (let i = 0; i < 4; i += 1) {
                kit.cylinder(0.08, 0.1, 0.18, 8, i % 2 === 0 ? mats.art : mats.stone, room.x + room.hw - 1.7 + i * 0.35, 1.06, room.z + room.hd - 0.3);
            }
            kit.cylinder(0.16, 0.2, 0.32, 10, mats.stone, room.x - room.hw + 0.7, 0.16, room.z + room.hd - 0.6);
            kit.cylinder(0.28, 0.16, 0.8, 8, mats.green, room.x - room.hw + 0.7, 0.7, room.z + room.hd - 0.6);
            kit.cylinder(0.03, 0.03, 1.5, 8, mats.brass, room.x - room.hw + 0.6, 0.75, room.z - 0.4);
            kit.cylinder(0.24, 0.16, 0.3, 12, mats.glow, room.x - room.hw + 0.6, 1.55, room.z - 0.4);
            if (isJapanese) {
                kit.box(room.hw * 2 - 1.2, 0.1, room.hd * 2 - 1.0, mats.wood, room.x, 0.1, room.z);
                for (const side of [-1, 1]) {
                    kit.box(0.06, 2.0, 0.06, mats.darkWood, room.x + side * (room.hw - 0.5), 1.1, room.z + room.hd - 0.4);
                }
                kit.box(room.hw * 2 - 1.2, 1.8, 0.04, mats.white, room.x, 1.1, room.z + room.hd - 0.32);
            }
            pushBlocker(build, room.x, room.z, 2.0, 1.1);
        }
        else if (room.kind === 'storage') {
            kit.box(room.hw * 1.4, 2.0, 0.5, mats.white, room.x, 1.0, room.z - room.hd + 0.35);
            kit.box(room.hw * 1.38, 1.98, 0.48, mats.darkWood, room.x, 1.0, room.z - room.hd + 0.37);
            pushBlocker(build, room.x, room.z - room.hd + 0.4, room.hw * 1.5, 0.7);
        }
        else if (room.name === '活动室') {
            addRug(room, Math.min(3.2, room.hw * 2 - 1.2), Math.min(2.4, room.hd * 2 - 1.2), mats.fabric);
            kit.box(2.2, 0.4, 0.9, mats.fabric, room.x, 0.3, room.z + 0.4);
            kit.box(1.2, 0.32, 0.7, mats.wood, room.x, 0.25, room.z - 0.5);
            pushBlocker(build, room.x, room.z + 0.5, 2.4, 1.1);
        }
        else if (room.kind !== 'stair' && room.name !== '走廊' && room.name !== '露台' && room.name !== '阳台') {
            addRug(room, Math.min(2.8, room.hw * 2 - 1.2), Math.min(2.0, room.hd * 2 - 1.2), mats.fabric);
            kit.box(1.6, 1.8, 0.45, mats.white, room.x, 0.9, room.z - room.hd + 0.35);
            kit.cylinder(0.22, 0.26, 0.45, 10, mats.stone, room.x + room.hw - 0.6, 0.23, room.z + room.hd - 0.7);
            kit.cylinder(0.36, 0.24, 0.8, 8, mats.green, room.x + room.hw - 0.6, 0.85, room.z + room.hd - 0.7);
        }
    }
    // 不要让精装家具堵住门洞：清除门洞中心附近的碰撞体
    for (const walk of build.walkRects) {
        const isRoom = build.rooms.some((room) => Math.abs(room.x - walk.x) < 0.01 && Math.abs(room.z - walk.z) < 0.01);
        if (isRoom)
            continue;
        for (let i = build.blockers.length - 1; i >= 0; i -= 1) {
            const blocker = build.blockers[i];
            if (Math.abs(walk.x - blocker.x) <= blocker.hw + 0.6 && Math.abs(walk.z - blocker.z) <= blocker.hd + 0.6) {
                build.blockers.splice(i, 1);
            }
        }
    }
    kit.build(build.group, { castShadow: false, receiveShadow: true, name: `premium-${floorKey}-${styleIndex}` });
    const lightRooms = build.namedRooms.filter((room) => !['阳台', '露台', 'stair'].includes(room.name) && room.hw * room.hd > 3);
    for (const room of lightRooms.slice(0, 1)) {
        const light = new THREE.PointLight(0xffd9b0, 6.5, 8, 2);
        light.position.set(room.x, 2.5, room.z);
        build.group.add(light);
        lights.push(light);
    }
}
