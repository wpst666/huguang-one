import * as THREE from 'three';
import { registerSpatial, boxRecord } from '../config/spatial.js';
import { Kit, gableRoofGeometry } from '../core/kit.js';
const DESIGNS = {
    'A-01': { facade: 'modern', courtyard: 'poolside', roof: 'terrace', note: '横向悬挑 · 玻璃幕 · 泳池平台' },
    'A-02': { facade: 'chinese', courtyard: 'tea', roof: 'pavilion', note: '木格栅 · 中式庭院 · 茶亭' },
    'A-03': { facade: 'french', courtyard: 'fountain', roof: 'balustrade', note: '对称立面 · 法式线脚 · 喷泉' },
    'A-04': { facade: 'luxury', courtyard: 'fire', roof: 'skylight', note: '金属线条 · 玻璃栏板 · 火塘' },
    'B-01': { facade: 'japanese', courtyard: 'dryGarden', roof: 'ridge', note: '日式深檐 · 枯山水 · 石灯笼' },
    'B-02': { facade: 'mediterranean', courtyard: 'bluePots', roof: 'chimney', note: '拱窗 · 百叶 · 蓝白庭院' },
    'B-03': { facade: 'american', courtyard: 'porchDining', roof: 'chimney', note: '门廊柱式 · 壁炉烟囱 · 家庭餐桌' },
    'B-04': { facade: 'french', courtyard: 'flowerGarden', roof: 'dormer', note: '法式窗套 · 花架 · 老虎窗' },
    'B-05': { facade: 'wood', courtyard: 'woodDeck', roof: 'skylight', note: '原木外墙 · 遮阳构件 · 木平台' },
    'B-06': { facade: 'garden', courtyard: 'swing', roof: 'ridge', note: '花架 · 爬藤 · 秋千庭院' },
    'C-01': { facade: 'garden', courtyard: 'bamboo', roof: 'ridge', note: '竹林 · 景石 · 车棚木构' },
    'C-02': { facade: 'cream', courtyard: 'creamRound', roof: 'ridge', note: '圆角线条 · 奶油花池 · 圆凳' },
    'C-03': { facade: 'nordic', courtyard: 'nordicDeck', roof: 'ridge', note: '原木格栅 · 采光窗 · 北欧平台' },
    'C-04': { facade: 'industrial', courtyard: 'industrialYard', roof: 'ridge', note: '黑钢窗框 · 金属雨棚 · 工业庭院' },
    'C-05': { facade: 'modernLuxury', courtyard: 'stoneLounge', roof: 'skylight', note: '石材立面 · 金属线条 · 雅奢水景' },
    'C-06': { facade: 'family', courtyard: 'familyPlay', roof: 'ridge', note: '木质门廊 · 儿童活动区 · 亲子庭院' },
};
const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3a9fb8,
    roughness: 0.12,
    metalness: 0.45,
    transparent: true,
    opacity: 0.9,
});
const leafMat = new THREE.MeshStandardMaterial({ color: 0x5f8a4c, roughness: 0.9 });
const flowerMat = new THREE.MeshStandardMaterial({ color: 0xd98fa0, roughness: 0.85 });
const bloomMat = new THREE.MeshStandardMaterial({ color: 0xe8c88a, roughness: 0.82 });
function addArch(kit, material, x, y, z, radius) {
    const geometry = new THREE.TorusGeometry(radius, 0.1, 6, 18, Math.PI);
    geometry.translate(x, y, z);
    kit.add(geometry, material);
}
function addWindowFrame(kit, mats, x, y, z, width, height) {
    kit.box(width + 0.35, 0.12, 0.18, mats.trim, x, y + height / 2, z);
    kit.box(width + 0.35, 0.12, 0.18, mats.trim, x, y - height / 2, z);
    kit.box(0.14, height, 0.18, mats.trim, x - width / 2, y, z);
    kit.box(0.14, height, 0.18, mats.trim, x + width / 2, y, z);
    kit.box(width + 0.55, 0.1, 0.28, mats.trim, x, y - height / 2 - 0.08, z);
}
function addSlats(kit, material, x, z, fromY, toY, width, count, depth = 0.16) {
    for (let i = 0; i < count; i += 1) {
        const px = x - width / 2 + (i * width) / Math.max(1, count - 1);
        kit.box(0.09, toY - fromY, depth, material, px, (fromY + toY) / 2, z);
    }
}
function addPlanter(kit, mats, x, z, width, depth, flowers = true) {
    kit.box(width, 0.46, depth, mats.stone, x, 0.23, z);
    kit.box(width + 0.08, 0.1, depth + 0.08, mats.trim, x, 0.5, z);
    kit.box(width - 0.24, 0.22, depth - 0.24, mats.hedge, x, 0.62, z);
    if (flowers) {
        for (let i = 0; i < 3; i += 1) {
            kit.box(0.16, 0.16, 0.16, flowerMat, x - width / 3 + (i * width) / 3, 0.78, z);
        }
    }
}
function addPergola(kit, mats, x, z, width, depth, height = 2.5) {
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            kit.box(0.16, height, 0.16, mats.wood, x + sx * (width / 2 - 0.2), height / 2, z + sz * (depth / 2 - 0.2));
        }
    }
    for (const sz of [-1, 1])
        kit.box(width, 0.14, 0.14, mats.wood, x, height, z + sz * (depth / 2 - 0.2));
    for (let i = 0; i < 7; i += 1) {
        kit.box(0.1, 0.08, depth, mats.wood, x - width / 2 + 0.3 + (i * (width - 0.6)) / 6, height + 0.12, z);
    }
    for (const sx of [-1, 1]) {
        kit.box(0.3, 0.4, depth * 0.7, mats.hedge, x + sx * (width / 2 - 0.05), 0.22, z);
    }
}
function addOutdoorTable(kit, mats, x, z) {
    kit.box(2.2, 0.1, 1.0, mats.wood, x, 0.74, z);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            kit.box(0.08, 0.72, 0.08, mats.wood, x + sx * 0.9, 0.36, z + sz * 0.36);
        }
    }
    for (const sx of [-1, 1]) {
        kit.box(0.5, 0.45, 0.5, mats.wood, x + sx * 1.45, 0.23, z);
        kit.box(0.5, 0.55, 0.08, mats.wood, x + sx * 1.68, 0.55, z);
    }
}
function addBench(kit, mats, x, z, width = 1.8) {
    kit.box(width, 0.12, 0.55, mats.wood, x, 0.46, z);
    kit.box(width, 0.1, 0.1, mats.wood, x, 0.48, z - 0.22);
    for (const sx of [-1, 1])
        kit.box(0.1, 0.45, 0.5, mats.metal, x + sx * (width / 2 - 0.15), 0.23, z);
}
function addPavilion(kit, mats, x, z, width = 3.0, depth = 2.6) {
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1])
            kit.box(0.16, 2.35, 0.16, mats.wood, x + sx * (width / 2 - 0.15), 1.18, z + sz * (depth / 2 - 0.15));
    }
    kit.add(gableRoofGeometry(width + 0.7, depth + 0.7, 0.65).translate(x, 2.35, z), mats.roof);
    kit.box(width - 0.5, 0.18, depth - 0.4, mats.wood, x, 0.3, z);
    addOutdoorTable(kit, mats, x, z);
}
function addFountain(kit, mats, x, z) {
    kit.cylinder(1.4, 1.5, 0.36, 20, mats.stone, x, 0.18, z);
    kit.cylinder(1.2, 1.2, 0.06, 20, waterMat, x, 0.39, z);
    kit.cylinder(0.16, 0.22, 1.2, 10, mats.stone, x, 0.9, z);
    kit.cylinder(0.5, 0.35, 0.16, 16, mats.stone, x, 1.5, z);
    kit.cylinder(0.34, 0.34, 0.05, 16, waterMat, x, 1.59, z);
    for (const side of [-1, 1])
        addPlanter(kit, mats, x + side * 2.2, z, 1.0, 1.0, true);
}
function addDryGarden(kit, mats, x, z) {
    kit.box(4.2, 0.06, 3.0, mats.stone, x, 0.06, z);
    kit.box(4.0, 0.05, 2.8, bloomMat, x, 0.1, z);
    for (const [dx, dz, radius] of [
        [-1.2, -0.5, 0.4],
        [0.5, 0.5, 0.3],
        [1.2, -0.3, 0.45],
    ]) {
        const rock = new THREE.DodecahedronGeometry(radius, 0);
        rock.translate(x + dx, radius * 0.7, z + dz);
        kit.add(rock, mats.stone);
    }
    kit.cylinder(0.16, 0.18, 1.4, 8, mats.stone, x + 1.5, 0.7, z + 0.9);
    kit.cylinder(0.28, 0.3, 0.16, 10, mats.stone, x + 1.5, 1.42, z + 0.9);
    kit.box(0.3, 0.05, 0.3, mats.roof, x + 1.5, 1.52, z + 0.9);
    addPlanter(kit, mats, x - 1.5, z + 1.0, 0.8, 0.8, false);
}
function addSwing(kit, mats, x, z) {
    for (const sx of [-1, 1])
        kit.box(0.14, 2.5, 0.14, mats.wood, x + sx * 1.1, 1.25, z);
    kit.box(2.5, 0.14, 0.14, mats.wood, x, 2.5, z);
    for (const sx of [-1, 1])
        kit.box(0.05, 1.7, 0.05, mats.metal, x + sx * 0.7, 1.6, z);
    kit.box(1.7, 0.14, 0.5, mats.wood, x, 0.72, z);
    kit.box(1.6, 0.14, 0.45, mats.hedge, x, 0.84, z);
}
function addPlay(kit, mats, x, z) {
    kit.box(2.6, 0.06, 2.0, mats.stone, x, 0.06, z);
    kit.box(2.5, 0.04, 1.9, bloomMat, x, 0.1, z);
    for (const sx of [-1, 1])
        kit.box(0.12, 1.9, 0.12, mats.wood, x + sx * 0.9, 1.0, z + 0.6);
    kit.box(2.0, 0.12, 0.12, mats.wood, x, 1.95, z + 0.6);
    const slide = new THREE.BoxGeometry(0.65, 0.08, 2.2);
    slide.rotateX(-0.42);
    slide.translate(x - 0.7, 0.85, z - 0.3);
    kit.add(slide, mats.metal);
    kit.box(0.8, 0.6, 0.8, mats.wood, x + 0.9, 0.3, z - 0.7);
    kit.box(0.9, 0.08, 0.9, mats.roof, x + 0.9, 0.63, z - 0.7);
    addBench(kit, mats, x + 2.1, z + 0.5, 1.2);
}
function addCarportDetail(kit, mats, x, z) {
    for (const sx of [-1, 1]) {
        kit.box(0.2, 2.6, 0.2, mats.frame, x + sx * 2.0, 1.3, z);
        kit.box(0.32, 0.12, 0.32, mats.stone, x + sx * 2.0, 0.06, z);
    }
    kit.box(4.5, 0.16, 6.2, mats.roof, x, 2.66, z);
    for (let i = 0; i < 8; i += 1) {
        kit.box(4.3, 0.07, 0.08, mats.wood, x, 2.78, z - 2.8 + i * 0.8);
    }
    kit.box(0.12, 2.2, 5.8, mats.wood, x - 2.15, 1.1, z);
}
function addFacade(kit, mats, design, w, d, h, entryX) {
    const front = d / 2 + 0.06;
    const side = w / 2 + 0.06;
    switch (design.facade) {
        case 'modern': {
            for (const y of [3.45, 7.05])
                kit.box(w + 0.8, 0.18, 0.55, mats.trim, 0, y, front + 0.2);
            for (let i = 0; i < 6; i += 1)
                kit.box(0.1, 6.8, 0.2, mats.metal, -w / 2 + 0.8 + i * 2.6, 3.6, front + 0.32);
            kit.box(5.4, 0.16, 2.6, mats.metal, entryX + 1.6, 3.15, front + 1.2);
            for (let i = 0; i <= 5; i += 1)
                kit.box(0.08, 1.0, 0.08, mats.metal, entryX - 1.0 + i * 1.03, 3.7, front + 2.3);
            kit.box(5.2, 0.06, 0.06, mats.glass, entryX + 1.6, 4.2, front + 2.3);
            addPlanter(kit, mats, side - 1.5, front + 0.8, 1.0, 0.9, false);
            break;
        }
        case 'chinese': {
            addSlats(kit, mats.frame, entryX + 2.6, front + 0.28, 0.2, 3.35, 3.0, 10, 0.14);
            for (let i = 0; i < 4; i += 1) {
                kit.box(3.4, 0.08, 0.12, mats.frame, 1.4, 4.1 + i * 0.55, front + 0.3);
            }
            for (let i = 0; i < 5; i += 1)
                kit.box(0.08, 2.0, 0.12, mats.frame, -0.2 + i * 0.85, 4.8, front + 0.3);
            kit.box(3.2, 2.2, 0.3, mats.stone, -side + 2.4, 1.2, front + 0.2);
            kit.box(2.8, 1.8, 0.04, mats.glass, -side + 2.4, 1.25, front + 0.38);
            for (const x of [-w / 2 + 1.2, w / 2 - 1.2])
                kit.box(0.2, 0.24, 1.0, mats.frame, x, 3.32, front + 0.6);
            addPlanter(kit, mats, side - 1.4, front + 0.7, 1.0, 1.0, true);
            break;
        }
        case 'french': {
            for (const y of [3.45, 7.0])
                kit.box(w + 0.7, 0.14, 0.42, mats.trim, 0, y, front + 0.16);
            for (const x of [-4.8, -1.2, 2.6])
                addWindowFrame(kit, mats, x, 1.9, front + 0.2, 1.8, 1.8);
            for (const x of [-4.6, -1.0, 2.8])
                addWindowFrame(kit, mats, x, 5.4, front + 0.2, 1.8, 1.7);
            addArch(kit, mats.trim, entryX, 2.55, front + 0.28, 1.2);
            for (const sx of [-1, 1]) {
                for (let i = 0; i < 6; i += 1)
                    kit.box(0.55, 0.3, 0.16, mats.trim, sx * (w / 2 - 0.1), 0.5 + i * 0.62, front + 0.1);
            }
            for (let i = 0; i <= 7; i += 1)
                kit.box(0.1, 1.0, 0.1, mats.trim, -3.5 + i * 1.0, 4.05, front + 1.35);
            kit.box(7.2, 0.08, 0.1, mats.trim, 0, 4.55, front + 1.35);
            break;
        }
        case 'luxury': {
            for (const x of [-side + 0.8, side - 0.8])
                kit.box(0.12, 6.8, 0.2, mats.metal, x, 3.5, front + 0.3);
            for (let i = 0; i < 5; i += 1)
                kit.box(0.08, 6.4, 0.12, mats.metal, -w / 2 + 2.2 + i * 2.8, 3.4, front + 0.32);
            kit.box(4.2, 2.4, 0.2, mats.stone, side - 2.4, 1.3, front + 0.22);
            kit.box(4.0, 2.2, 0.04, mats.glass, side - 2.4, 1.3, front + 0.36);
            kit.box(5.4, 0.14, 2.6, mats.metal, entryX + 1.4, 3.2, front + 1.1);
            for (let i = 0; i <= 5; i += 1)
                kit.box(0.07, 1.0, 0.07, mats.metal, entryX - 0.9 + i * 0.95, 3.75, front + 2.2);
            kit.box(5.0, 0.05, 0.05, mats.glass, entryX + 1.4, 4.25, front + 2.2);
            break;
        }
        case 'japanese': {
            addSlats(kit, mats.wood, 1.2, front + 0.26, 0.2, 3.1, 4.0, 12, 0.12);
            for (let i = 0; i < 3; i += 1)
                kit.box(w + 1.2, 0.12, 0.65, mats.roof, 0, 3.3 + i * 0.16, front + 0.5 + i * 0.12);
            kit.box(3.2, 0.16, 1.2, mats.wood, -side + 2.4, 0.55, front + 0.5);
            for (const x of [-2.6, 1.2]) {
                kit.box(1.7, 1.8, 0.05, mats.trim, x, 1.7, front + 0.3);
                for (let i = 0; i < 4; i += 1)
                    kit.box(1.5, 0.06, 0.08, mats.wood, x, 1.0 + i * 0.45, front + 0.34);
            }
            addPlanter(kit, mats, side - 1.4, front + 0.9, 0.9, 0.9, false);
            break;
        }
        case 'mediterranean': {
            addArch(kit, mats.trim, entryX, 2.3, front + 0.28, 1.35);
            addArch(kit, mats.trim, 2.8, 2.1, front + 0.28, 1.0);
            addArch(kit, mats.trim, -2.6, 2.1, front + 0.28, 1.0);
            for (const x of [-4.2, 1.4, 4.2]) {
                for (const sx of [-1, 1])
                    kit.box(0.5, 1.8, 0.1, mats.frame, x + sx * 1.2, 1.6, front + 0.22);
            }
            for (let i = 0; i < 7; i += 1)
                kit.box(0.14, 2.3, 0.14, mats.wood, entryX - 2.4 + i * 0.8, 1.15, front + 1.5);
            kit.box(5.6, 0.14, 2.2, mats.wood, entryX, 2.32, front + 1.1);
            for (let i = 0; i < 8; i += 1)
                kit.box(5.4, 0.07, 0.08, mats.wood, entryX, 2.42, front + 0.1 + i * 0.3);
            addPlanter(kit, mats, side - 1.4, front + 0.9, 0.9, 0.9, true);
            break;
        }
        case 'american': {
            for (const x of [entryX - 2.2, entryX + 2.2]) {
                kit.box(0.32, 3.1, 0.32, mats.trim, x, 1.55, front + 1.7);
                kit.box(0.5, 0.16, 0.5, mats.trim, x, 0.08, front + 1.7);
            }
            kit.box(5.8, 0.18, 3.2, mats.trim, entryX, 3.2, front + 1.4);
            const pediment = new THREE.Shape();
            pediment.moveTo(-3.0, 0);
            pediment.lineTo(3.0, 0);
            pediment.lineTo(0, 1.2);
            pediment.closePath();
            kit.add(new THREE.ShapeGeometry(pediment).translate(entryX, 3.3, front + 1.4), mats.trim);
            for (const x of [-4.2, -1.2, 3.4]) {
                for (const sx of [-1, 1])
                    kit.box(0.42, 1.7, 0.08, mats.trim, x + sx * 1.3, 1.6, front + 0.2);
            }
            addBench(kit, mats, entryX + 3.6, front + 1.0, 2.0);
            break;
        }
        case 'wood': {
            for (let i = 0; i < 14; i += 1)
                kit.box(0.16, 3.2, 0.12, mats.wood, 0.2 + i * 0.36, 1.8, front + 0.28);
            kit.box(3.4, 0.16, 2.4, mats.wood, entryX + 1.8, 3.0, front + 1.1);
            for (const x of [entryX - 1.6, entryX + 4.6])
                kit.box(0.14, 2.9, 0.14, mats.wood, x, 1.45, front + 2.0);
            kit.box(w + 1.0, 0.12, 0.5, mats.wood, 0, 3.5, front + 0.2);
            addPlanter(kit, mats, side - 1.4, front + 0.8, 0.9, 0.9, true);
            break;
        }
        case 'garden': {
            kit.box(6.2, 0.12, 2.2, mats.wood, entryX, 2.9, front + 1.2);
            for (const x of [entryX - 2.4, entryX + 2.4])
                kit.box(0.14, 2.8, 0.14, mats.wood, x, 1.4, front + 2.1);
            for (let i = 0; i < 8; i += 1)
                kit.box(6.0, 0.07, 0.08, mats.wood, entryX, 3.0, front + 0.2 + i * 0.27);
            for (let i = 0; i < 5; i += 1) {
                kit.box(0.9, 0.3, 0.5, mats.stone, -w / 2 + 2.0 + i * 1.2, 2.2, front + 0.3);
                kit.box(0.8, 0.18, 0.4, leafMat, -w / 2 + 2.0 + i * 1.2, 2.4, front + 0.3);
                kit.box(0.1, 0.18, 0.1, flowerMat, -w / 2 + 2.0 + i * 1.2, 2.55, front + 0.3);
            }
            for (let i = 0; i < 6; i += 1)
                kit.box(0.06, 1.8, 0.06, leafMat, side - 1.0, 1.0, front - 2.5 + i * 0.7);
            break;
        }
        case 'cream': {
            const canopy = new THREE.CylinderGeometry(2.1, 2.1, 0.28, 18, 1, false, 0, Math.PI);
            canopy.rotateZ(Math.PI / 2);
            canopy.translate(entryX, 2.85, front + 1.3);
            kit.add(canopy, mats.trim);
            for (const y of [3.4, 6.9])
                kit.box(w + 0.6, 0.12, 0.3, mats.trim, 0, y, front + 0.14);
            for (const x of [-4.4, -1.2, 3.0])
                addWindowFrame(kit, mats, x, 1.8, front + 0.18, 1.7, 1.7);
            for (const sideX of [-1, 1]) {
                kit.cylinder(0.65, 0.75, 0.5, 16, mats.trim, sideX * (w / 2 - 1.6), 0.25, front + 0.8);
                kit.cylinder(0.55, 0.55, 0.22, 16, leafMat, sideX * (w / 2 - 1.6), 0.6, front + 0.8);
            }
            break;
        }
        case 'nordic': {
            addSlats(kit, mats.wood, 2.0, front + 0.26, 0.3, 6.4, 5.0, 14, 0.12);
            for (const x of [-4.0, -0.4, 3.2])
                addWindowFrame(kit, mats, x, 1.8, front + 0.2, 1.7, 1.7);
            kit.box(7.0, 0.14, 0.5, mats.wood, 0, 3.45, front + 0.2);
            kit.box(3.0, 0.16, 1.5, mats.wood, entryX - 2.8, 0.55, front + 0.8);
            for (const sx of [-1, 1])
                kit.box(0.1, 0.5, 1.4, mats.metal, entryX - 2.8 + sx * 1.4, 0.28, front + 0.8);
            break;
        }
        case 'industrial': {
            for (let i = 0; i < 5; i += 1)
                kit.box(w + 0.5, 0.09, 0.14, mats.metal, 0, 4.0 + i * 0.55, front + 0.3);
            for (const x of [-3.8, -1.2, 2.6]) {
                kit.box(2.0, 1.8, 0.08, mats.metal, x, 1.8, front + 0.28);
                kit.box(1.7, 1.5, 0.03, mats.glass, x, 1.8, front + 0.33);
            }
            kit.box(5.6, 0.14, 2.4, mats.metal, entryX + 1.2, 3.1, front + 1.1);
            for (const x of [entryX - 1.6, entryX + 4.0])
                kit.box(0.14, 2.9, 0.14, mats.metal, x, 1.45, front + 2.05);
            kit.box(3.2, 2.0, 0.2, mats.stone, side - 2.3, 1.1, front + 0.2);
            break;
        }
        case 'modernLuxury': {
            kit.box(4.6, 2.8, 0.24, mats.stone, side - 2.6, 1.5, front + 0.22);
            for (const x of [-side + 1.0, side - 1.0, -w / 2 + 2.0, w / 2 - 2.0]) {
                kit.box(0.1, 6.6, 0.14, mats.metal, x, 3.4, front + 0.3);
            }
            for (const y of [3.35, 6.8])
                kit.box(w + 0.5, 0.12, 0.4, mats.trim, 0, y, front + 0.16);
            kit.box(5.2, 0.14, 2.5, mats.metal, entryX + 1.2, 3.15, front + 1.1);
            for (let i = 0; i <= 5; i += 1)
                kit.box(0.07, 1.0, 0.07, mats.metal, entryX - 1.0 + i * 0.95, 3.7, front + 2.2);
            addPlanter(kit, mats, side - 1.4, front + 0.8, 0.9, 0.9, true);
            break;
        }
        case 'family': {
            for (const y of [3.4, 6.9])
                kit.box(w + 0.5, 0.12, 0.35, mats.wood, 0, y, front + 0.16);
            kit.box(4.8, 0.14, 2.2, mats.wood, entryX, 3.0, front + 1.0);
            for (const x of [entryX - 2.0, entryX + 2.0])
                kit.box(0.12, 2.9, 0.12, mats.wood, x, 1.45, front + 1.9);
            for (let i = 0; i < 5; i += 1) {
                kit.box(0.7, 0.3, 0.45, mats.stone, -w / 2 + 2.0 + i * 1.1, 1.95, front + 0.3);
                kit.box(0.6, 0.15, 0.35, leafMat, -w / 2 + 2.0 + i * 1.1, 2.12, front + 0.3);
            }
            addBench(kit, mats, side - 1.6, front + 0.8, 1.5);
            break;
        }
    }
    // 通长腰线/檐口带：从四个方向都能辨认每栋的材质语言
    const bandMat = design.facade === 'chinese' || design.facade === 'japanese' || design.facade === 'wood' || design.facade === 'garden' || design.facade === 'family'
        ? mats.wood
        : design.facade === 'french' || design.facade === 'cream' || design.facade === 'american' || design.facade === 'mediterranean'
            ? mats.trim
            : design.facade === 'industrial'
                ? mats.metal
                : design.facade === 'luxury' || design.facade === 'modernLuxury'
                    ? mats.metal
                    : mats.stone;
    const bandYs = h > 10 ? [3.55, 7.05] : [3.25, 6.15];
    for (const y of bandYs) {
        kit.box(w + 0.7, 0.16, 0.22, bandMat, 0, y, d / 2 + 0.12);
        kit.box(w + 0.7, 0.16, 0.22, bandMat, 0, y, -d / 2 - 0.12);
        kit.box(0.22, 0.16, d + 0.7, bandMat, w / 2 + 0.12, y, 0);
        kit.box(0.22, 0.16, d + 0.7, bandMat, -w / 2 - 0.12, y, 0);
    }
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            kit.box(0.24, h > 10 ? 7.0 : 6.0, 0.24, bandMat, sx * (w / 2 + 0.08), h > 10 ? 3.9 : 3.4, sz * (d / 2 + 0.08));
        }
    }
    // 两侧山墙/侧立面语言：保证从任意观察角度都能看出 16 栋的不同
    const accent = design.facade === 'chinese' || design.facade === 'japanese' || design.facade === 'nordic'
        ? mats.wood
        : design.facade === 'french' || design.facade === 'cream' || design.facade === 'american'
            ? mats.trim
            : design.facade === 'mediterranean'
                ? mats.trim
                : design.facade === 'industrial'
                    ? mats.metal
                    : design.facade === 'garden' || design.facade === 'family'
                        ? mats.wood
                        : mats.stone;
    for (const sgn of [-1, 1]) {
        const x = sgn * (w / 2 + 0.07);
        kit.box(0.1, 2.3, 2.6, accent, x, 1.25, 0.7);
        kit.box(0.13, 0.12, 2.8, mats.trim, x, 2.45, 0.7);
        if (design.facade === 'chinese' || design.facade === 'japanese' || design.facade === 'nordic' || design.facade === 'wood') {
            for (let i = 0; i < 6; i += 1)
                kit.box(0.13, 2.0, 0.07, mats.frame, x + sgn * 0.01, 1.25, -0.45 + i * 0.44);
        }
        else if (design.facade === 'industrial') {
            for (let i = 0; i < 4; i += 1)
                kit.box(0.14, 0.07, 2.3, mats.metal, x + sgn * 0.01, 0.5 + i * 0.55, 0.7);
        }
        else if (design.facade === 'garden' || design.facade === 'family') {
            for (let i = 0; i < 5; i += 1)
                kit.box(0.08, 1.8, 0.08, leafMat, x + sgn * 0.02, 1.1, -0.35 + i * 0.5);
        }
        else if (design.facade === 'mediterranean') {
            for (const z of [-0.1, 1.1])
                kit.box(0.14, 1.5, 0.55, mats.frame, x + sgn * 0.02, 1.35, z);
        }
        else if (design.facade === 'french' || design.facade === 'cream' || design.facade === 'american') {
            for (let i = 0; i < 3; i += 1)
                kit.box(0.14, 0.08, 2.2, mats.trim, x + sgn * 0.01, 0.7 + i * 0.6, 0.7);
        }
        else {
            for (let i = 0; i < 3; i += 1)
                kit.box(0.13, 2.0, 0.06, mats.metal, x + sgn * 0.01, 1.2, -0.2 + i * 0.9);
        }
    }
}
function addRoof(kit, mats, design, w, d, h) {
    if (design.roof === 'terrace' || design.roof === 'pavilion') {
        const size = design.roof === 'pavilion' ? 4.2 : 5.4;
        // 真正的屋顶露台：木平台 + 玻璃栏板 + 顶部廊架/亭
        kit.box(size + 1.2, 0.18, 4.4, mats.wood, 0, h + 0.09, 0);
        kit.box(size + 1.4, 0.08, 4.6, mats.trim, 0, h + 0.2, 0);
        for (let i = 0; i <= 8; i += 1) {
            kit.box(0.07, 0.9, 0.07, mats.metal, -size / 2 - 0.4 + (i * (size + 0.8)) / 8, h + 0.65, 2.1);
            kit.box(0.07, 0.9, 0.07, mats.metal, -size / 2 - 0.4 + (i * (size + 0.8)) / 8, h + 0.65, -2.1);
        }
        kit.box(size + 0.8, 0.05, 0.05, mats.glass, 0, h + 1.1, 2.1);
        kit.box(size + 0.8, 0.05, 0.05, mats.glass, 0, h + 1.1, -2.1);
        for (const sx of [-1, 1]) {
            for (const sz of [-1, 1])
                kit.box(0.14, 2.2, 0.14, mats.wood, sx * size / 2, h + 1.3, sz * 1.7);
        }
        kit.box(size, 0.16, 0.18, mats.wood, 0, h + 2.4, -1.7);
        kit.box(size, 0.16, 0.18, mats.wood, 0, h + 2.4, 1.7);
        for (let i = 0; i < 7; i += 1) {
            kit.box(0.1, 0.08, 3.4, mats.wood, -size / 2 + 0.3 + (i * (size - 0.6)) / 6, h + 2.5, 0);
        }
        if (design.roof === 'pavilion') {
            kit.add(gableRoofGeometry(size + 0.5, 3.8, 0.6).translate(0, h + 2.55, 0), mats.roof);
        }
        return;
    }
    if (design.roof === 'balustrade') {
        for (let i = 0; i <= 9; i += 1)
            kit.box(0.1, 1.0, 0.1, mats.trim, -w / 2 + 0.7 + i * ((w - 1.4) / 9), h + 0.5, d / 2 - 0.3);
        kit.box(w - 0.4, 0.08, 0.1, mats.trim, 0, h + 1.0, d / 2 - 0.3);
        return;
    }
    if (design.roof === 'skylight') {
        if (w >= 17) {
            kit.box(3.4, 0.2, 2.0, mats.frame, 2.2, h + 0.12, 0);
            kit.box(3.0, 0.08, 1.6, mats.glass, 2.2, h + 0.24, 0);
        }
        else {
            // 坡屋顶天窗做成屋面老虎窗/采光窗，避免悬空
            kit.box(2.2, 1.0, 1.4, mats.wall, 1.6, h - 1.7, d / 2 - 2.0);
            kit.add(gableRoofGeometry(2.6, 2.0, 0.6).translate(1.6, h - 1.2, d / 2 - 1.8), mats.roof);
            kit.box(1.5, 0.65, 0.07, mats.glass, 1.6, h - 1.7, d / 2 - 1.3);
        }
        return;
    }
    // 坡屋顶：屋脊 + 烟囱 / 老虎窗
    kit.cylinder(0.12, 0.12, w + 0.6, 8, mats.roof, 0, h - 0.22, 0);
    const chimneyX = design.roof === 'dormer' ? w / 2 - 2.2 : -w / 2 + 2.2;
    kit.box(0.9, 2.4, 0.9, mats.stone, chimneyX, h - 1.8, -d / 2 + 2.2);
    kit.box(1.1, 0.16, 1.1, mats.roof, chimneyX, h - 0.55, -d / 2 + 2.2);
    if (design.roof === 'dormer') {
        kit.box(2.0, 1.1, 1.2, mats.wall, 1.2, h - 1.5, d / 2 - 1.6);
        kit.add(gableRoofGeometry(2.4, 2.0, 0.8).translate(1.2, h - 1.0, d / 2 - 1.2), mats.roof);
        kit.box(1.2, 0.7, 0.08, mats.glass, 1.2, h - 1.5, d / 2 - 0.95);
    }
}
function addWaterBasin(kit, mats, x, z, width = 2.6, depth = 1.5) {
    kit.box(width + 0.4, 0.28, depth + 0.4, mats.stone, x, 0.14, z);
    kit.box(width, 0.05, depth, waterMat, x, 0.3, z);
    for (let i = 0; i < 3; i += 1) {
        kit.box(0.42, 0.28, 0.42, i % 2 === 0 ? mats.stone : leafMat, x - width / 2 - 0.4, 0.14, z - depth / 2 + i * 0.6);
    }
}
function addCourtyard(kit, mats, design, w, d) {
    const sideX = w / 2 + 3.0;
    const frontZ = d / 2 + 2.2;
    if (w <= 13.5)
        addCarportDetail(kit, mats, -sideX + .7, -4);
    if (w > 16 && design.courtyard === 'tea') {
        addWaterBasin(kit, mats, -sideX + 1.4, 2.0);
    }
    switch (design.courtyard) {
        case 'poolside':
            addPlanter(kit, mats, sideX - 0.2, frontZ, 1.2, 1.2, false);
            addPlanter(kit, mats, -sideX + 0.2, frontZ, 1.2, 1.2, false);
            addBench(kit, mats, sideX - 1.0, frontZ + 1.6, 1.8);
            break;
        case 'tea':
            addPavilion(kit, mats, sideX - 1.0, 1.8);
            for (let i = 0; i < 7; i += 1) {
                kit.cylinder(0.05, 0.06, 2.6, 6, leafMat, sideX - 2.8, 1.3, -2.6 + i * 0.7);
            }
            kit.cylinder(0.5, 0.45, 0.4, 10, mats.stone, sideX - 2.8, 0.2, 2.2);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, false);
            break;
        case 'fountain':
            addFountain(kit, mats, -sideX + 1.4, 1.2);
            addPlanter(kit, mats, sideX - 1.2, 1.4, 1.0, 1.0, false);
            addBench(kit, mats, sideX - 1.0, frontZ, 1.6);
            break;
        case 'fire':
            kit.cylinder(1.0, 1.0, 0.35, 16, mats.stone, sideX - 1.4, 0.18, 1.2);
            kit.cylinder(0.7, 0.7, 0.06, 12, mats.glass, sideX - 1.4, 0.4, 1.2);
            addBench(kit, mats, sideX - 1.4, 2.8, 2.0);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, true);
            break;
        case 'dryGarden':
            addDryGarden(kit, mats, sideX - 1.2, 1.0);
            break;
        case 'bluePots':
            for (const [x, z] of [[sideX - 1.4, 0.4], [sideX - 2.8, 2.2], [-sideX + 1.2, frontZ]]) {
                kit.cylinder(0.55, 0.4, 0.7, 12, mats.stone, x, 0.35, z);
                kit.cylinder(0.48, 0.48, 0.2, 12, waterMat, x, 0.72, z);
                kit.cylinder(0.4, 0.3, 0.8, 8, leafMat, x, 1.2, z);
            }
            addPergola(kit, mats, sideX - 1.2, 1.4, 3.0, 2.4);
            break;
        case 'porchDining':
            addOutdoorTable(kit, mats, sideX - 1.2, 1.2);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.1, 1.1, true);
            kit.box(2.8, 0.35, 1.0, mats.wood, sideX - 1.2, 0.3, 2.6);
            break;
        case 'flowerGarden':
            addPergola(kit, mats, sideX - 1.2, 0.8, 3.0, 2.2);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.2, 1.2, true);
            for (let i = 0; i < 8; i += 1)
                kit.box(0.2, 0.35, 0.2, i % 2 === 0 ? leafMat : flowerMat, sideX - 2.6 + i * 0.35, 0.3, -1.8 + i * 0.4);
            addBench(kit, mats, sideX - 1.2, 2.6, 1.6);
            break;
        case 'woodDeck':
            kit.box(4.6, 0.12, 5.2, mats.wood, sideX - 1.2, 0.1, 1.2);
            addOutdoorTable(kit, mats, sideX - 1.2, 1.2);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, false);
            break;
        case 'swing':
            addSwing(kit, mats, sideX - 1.4, 1.0);
            addPergola(kit, mats, -sideX + 1.4, 0.8, 2.8, 2.2);
            for (let i = 0; i < 6; i += 1)
                kit.box(0.35, 0.4, 0.35, flowerMat, -sideX + 0.8 + i * 0.4, 0.2, 2.8);
            break;
        case 'bamboo':
            for (let i = 0; i < 9; i += 1)
                kit.cylinder(0.05, 0.07, 2.8, 6, leafMat, sideX - 2.6 + (i % 3) * 0.4, 1.4, -1.0 + i * 0.42);
            addPlanter(kit, mats, sideX - 0.8, 2.0, 1.0, 1.0, false);
            kit.cylinder(0.7, 0.8, 0.4, 14, mats.stone, -sideX + 1.2, 0.2, 1.0);
            kit.cylinder(0.62, 0.62, 0.05, 14, waterMat, -sideX + 1.2, 0.4, 1.0);
            break;
        case 'creamRound':
            for (const x of [sideX - 1.2, -sideX + 1.2]) {
                kit.cylinder(0.8, 0.9, 0.5, 16, mats.trim, x, 0.25, 1.0);
                kit.cylinder(0.7, 0.7, 0.2, 16, leafMat, x, 0.55, 1.0);
            }
            kit.cylinder(0.7, 0.7, 0.42, 16, mats.wood, 0, frontZ + 0.6, 0);
            kit.cylinder(0.55, 0.55, 0.1, 16, mats.trim, 0, 0.5, 0);
            break;
        case 'nordicDeck':
            kit.box(4.4, 0.12, 4.2, mats.wood, sideX - 1.2, 0.1, 1.0);
            for (let i = 0; i < 2; i += 1) {
                kit.box(0.7, 0.35, 1.6, mats.trim, sideX - 1.8 + i * 1.2, 0.3, 1.0);
                kit.box(0.7, 0.35, 0.1, mats.trim, sideX - 1.8 + i * 1.2, 0.5, 0.3);
            }
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, false);
            break;
        case 'industrialYard':
            kit.box(3.6, 0.06, 3.0, mats.stone, sideX - 1.2, 0.06, 1.0);
            addBench(kit, mats, sideX - 1.2, 1.6, 1.8);
            for (let i = 0; i < 3; i += 1) {
                kit.box(0.7, 0.9, 0.7, mats.metal, -sideX + 1.0 + i * 0.9, 0.45, 0.8);
                kit.box(0.6, 0.2, 0.6, leafMat, -sideX + 1.0 + i * 0.9, 0.95, 0.8);
            }
            break;
        case 'stoneLounge':
            kit.cylinder(1.2, 1.3, 0.4, 18, mats.stone, sideX - 1.4, 0.2, 1.0);
            kit.cylinder(1.0, 1.0, 0.05, 18, waterMat, sideX - 1.4, 0.41, 1.0);
            addBench(kit, mats, sideX - 1.4, 2.8, 2.2);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, true);
            break;
        case 'familyPlay':
            addPlay(kit, mats, sideX - 1.6, 1.0);
            addPlanter(kit, mats, -sideX + 1.2, frontZ, 1.0, 1.0, true);
            break;
    }
}
export function decorateSignature(root, data, model, materials, facadeOwned = false) {
    const design = DESIGNS[data.id];
    if (!design)
        return;
    // Existing signature gardens are protected occupancies, separate from the house interiors.
    const bodyW = data.type === 'A' ? 18 : data.type === 'B' ? 15 : 13;
    const sx = bodyW / 2 + 3;
    const fixtures = [];
    if (data.type === 'A') {
        if (data.id === 'A-02')
            fixtures.push(['tea', sx - 1, 1.8, 4, 4], ['water', -sx + 1.4, 2, 3, 2]);
        if (data.id === 'A-03')
            fixtures.push(['fountain', -sx + 1.4, 1.2, 2.8, 2.8], ['planter', sx - 1.2, 1.4, 1, 1]);
        if (data.id === 'A-04')
            fixtures.push(['fire', sx - 1.4, 1.2, 2.2, 2.2], ['seat', sx - 1.4, 2.8, 2, 1]);
    }
    else if (data.type === 'B') {
        fixtures.push(['side-garden', sx - 1.2, 1.2, 3.4, 4]);
        if (data.id === 'B-06')
            fixtures.push(['privacy-pergola', -sx + 1.4, .8, 2.8, 2.2]);
    }
    else {
        fixtures.push(['carport', -sx + .7, -4, 4, 5.8, 2.4], ['side-garden', sx - 1.4, 1, 3.3, 4.5]);
        if (data.id === 'C-01' || data.id === 'C-02')
            fixtures.push(['left-water-or-planter', -sx + 1.2, 1, 1.8, 1.8]);
    }
    for (const [id, x, z, w, d, minY] of fixtures) {
        const c = Math.cos(data.rotation), sn = Math.sin(data.rotation);
        registerSpatial({ ...boxRecord('signature/' + data.id + '/' + id, 'villa/' + data.id, minY ? 'canopy' : 'furniture', data.x + x * c + z * sn, data.z - x * sn + z * c, w, d, data.rotation, 'plot/' + data.id), minY: minY ?? 0, maxY: minY ? 2.8 : 2 });
    }
    const kit = new Kit();
    const entryX = data.type === 'A' ? -4.6 : data.type === 'B' ? -1.6 : -3.0;
    if (!facadeOwned)
        addFacade(kit, materials, design, model.width, model.depth, model.height, entryX);
    if (!facadeOwned)
        addRoof(kit, materials, design, model.width, model.depth, model.height);
    addCourtyard(kit, materials, design, model.width, model.depth);
    const group = new THREE.Group();
    group.name = `signature-${data.id}`;
    group.userData.design = design.note;
    kit.build(group, { castShadow: true, receiveShadow: true, name: `signature-mesh-${data.id}` });
    root.add(group);
}
export function signatureNote(id) {
    return DESIGNS[id]?.note ?? '';
}
