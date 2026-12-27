import * as THREE from 'three';
import { mulberry32 } from './utils.js';
/**
 * 全程序化贴图：不依赖任何外部图片资源。
 * 好处是项目可以离线运行、包体小，也不会出现贴图路径丢失。
 */
const cache = new Map();
function makeCanvas(width, height = width) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        throw new Error('2D canvas unavailable');
    return [canvas, ctx];
}
function toTexture(canvas, opts = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.anisotropy = opts.aniso ?? 8;
    tex.needsUpdate = true;
    return tex;
}
function cached(key, factory) {
    const hit = cache.get(key);
    if (hit)
        return hit;
    const tex = factory();
    cache.set(key, tex);
    return tex;
}
function speckle(ctx, rng, count, colors, size = 2) {
    for (let i = 0; i < count; i += 1) {
        ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
        ctx.globalAlpha = 0.15 + rng() * 0.5;
        const s = 1 + rng() * size;
        ctx.fillRect(rng() * ctx.canvas.width, rng() * ctx.canvas.height, s, s);
    }
    ctx.globalAlpha = 1;
}
/** 草地：大块色斑 + 细碎噪点 */
export function grassTexture() {
    return cached('grass', () => {
        const size = 512;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(77);
        ctx.fillStyle = '#7b9a56';
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 46; i += 1) {
            const x = rng() * size;
            const y = rng() * size;
            const r = 24 + rng() * 90;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            const warm = rng() > 0.55;
            g.addColorStop(0, warm ? 'rgba(126,151,84,0.55)' : 'rgba(78,106,56,0.5)');
            g.addColorStop(1, 'rgba(107,138,74,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        speckle(ctx, rng, 16000, ['#5d7d3f', '#7d9b54', '#89a864', '#4f6c38', '#93ae6c'], 2.4);
        // 少量落叶 / 土色斑
        for (let i = 0; i < 260; i += 1) {
            ctx.fillStyle = rng() > 0.5 ? 'rgba(120,108,70,0.35)' : 'rgba(150,142,96,0.22)';
            const s = 1 + rng() * 2.5;
            ctx.fillRect(rng() * size, rng() * size, s, s);
        }
        // 割草纹理：与 11 米贴图尺度配合，形成宽窄相间的草坪条带
        for (let y = 0; y < size; y += 64) {
            ctx.fillStyle = 'rgba(255,255,255,0.012)';
            ctx.fillRect(0, y, size, 32);
            ctx.fillStyle = 'rgba(0,0,0,0.008)';
            ctx.fillRect(0, y + 32, size, 32);
        }
        const tex = toTexture(canvas);
        tex.repeat.set(0.09, 0.09);
        return tex;
    });
}
/** 沥青路面 */
export function asphaltTexture() {
    return cached('asphalt', () => {
        const size = 256;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(913);
        ctx.fillStyle = '#484d53';
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 30; i += 1) {
            const x = rng() * size;
            const y = rng() * size;
            const r = 8 + rng() * 40;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, rng() > 0.5 ? 'rgba(66,71,77,0.5)' : 'rgba(88,94,100,0.35)');
            g.addColorStop(1, 'rgba(72,77,83,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        speckle(ctx, rng, 9000, ['#5a6066', '#3c4147', '#6b7177', '#525a60'], 1.6);
        const tex = toTexture(canvas);
        return tex;
    });
}
/** 广场石材铺装 */
export function plazaTexture() {
    return cached('plaza', () => {
        const size = 512;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(421);
        ctx.fillStyle = '#cbc3b3';
        ctx.fillRect(0, 0, size, size);
        const cell = 64;
        for (let y = 0; y < size; y += cell) {
            for (let x = 0; x < size; x += cell) {
                const shade = 0.92 + rng() * 0.13;
                const r = Math.round(203 * shade);
                const g = Math.round(195 * shade);
                const b = Math.round(179 * shade);
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
                // 石材细纹
                ctx.strokeStyle = 'rgba(255,255,255,0.12)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x + 4, y + cell * 0.4);
                ctx.lineTo(x + cell - 4, y + cell * 0.55);
                ctx.stroke();
            }
        }
        // 填缝
        ctx.strokeStyle = 'rgba(150,141,124,0.75)';
        ctx.lineWidth = 3;
        for (let i = 0; i <= size; i += cell) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, size);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(size, i);
            ctx.stroke();
        }
        speckle(ctx, rng, 3000, ['#b7ae9c', '#d9d2c3', '#a89f8c'], 1.5);
        return toTexture(canvas);
    });
}
/** 木平台 / 木饰面 */
export function woodTexture() {
    return cached('wood', () => {
        const size = 512;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(1207);
        ctx.fillStyle = '#a9794c';
        ctx.fillRect(0, 0, size, size);
        const plank = 64;
        for (let y = 0; y < size; y += plank) {
            const shade = 0.88 + rng() * 0.22;
            ctx.fillStyle = `rgba(${Math.round(169 * shade)},${Math.round(121 * shade)},${Math.round(76 * shade)},1)`;
            ctx.fillRect(0, y + 2, size, plank - 4);
            // 木纹
            for (let i = 0; i < 26; i += 1) {
                ctx.strokeStyle = `rgba(104,72,44,${0.08 + rng() * 0.16})`;
                ctx.lineWidth = 0.7 + rng();
                ctx.beginPath();
                const yy = y + 4 + rng() * (plank - 8);
                ctx.moveTo(0, yy);
                for (let x = 0; x <= size; x += 32) {
                    ctx.lineTo(x, yy + Math.sin(x * 0.02 + i) * 1.6);
                }
                ctx.stroke();
            }
            ctx.fillStyle = 'rgba(84,56,32,0.55)';
            ctx.fillRect(0, y, size, 2);
            // 板缝错位
            ctx.fillRect((y * 3) % size, y, 2, plank);
        }
        return toTexture(canvas);
    });
}
/** 平屋顶卷材 / 深色屋面 */
export function roofTexture() {
    return cached('roof', () => {
        const size = 256;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(66);
        ctx.fillStyle = '#6d7277';
        ctx.fillRect(0, 0, size, size);
        for (let y = 0; y < size; y += 16) {
            ctx.fillStyle = 'rgba(40,44,47,0.28)';
            ctx.fillRect(0, y, size, 2);
            ctx.fillStyle = 'rgba(160,168,173,0.09)';
            ctx.fillRect(0, y + 2, size, 1);
        }
        speckle(ctx, rng, 2400, ['#767c81', '#5b6065', '#81878c', '#646a6f'], 1.4);
        return toTexture(canvas);
    });
}
/** 墙面细腻颗粒（灰泥 / 石材） */
export function stuccoTexture() {
    return cached('stucco', () => {
        const size = 256;
        const [canvas, ctx] = makeCanvas(size);
        const rng = mulberry32(31);
        ctx.fillStyle = '#e9e4da';
        ctx.fillRect(0, 0, size, size);
        speckle(ctx, rng, 12000, ['#f4efe6', '#ded8cc', '#e2ddd2'], 1.4);
        for (let i = 0; i < 400; i += 1) {
            ctx.strokeStyle = 'rgba(190,183,170,0.12)';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(rng() * size, rng() * size);
            ctx.lineTo(rng() * size, rng() * size);
            ctx.stroke();
        }
        return toTexture(canvas);
    });
}
/** 水面法线贴图（叠加正弦波，运行时平移 offset 形成流动感） */
export function waterNormalTexture() {
    return cached('waterNormal', () => {
        const size = 256;
        const [canvas, ctx] = makeCanvas(size);
        const img = ctx.createImageData(size, size);
        const height = (x, y) => {
            const u = (x / size) * Math.PI * 2;
            const v = (y / size) * Math.PI * 2;
            return (Math.sin(u * 3 + v * 1.4) * 0.5 +
                Math.sin(u * 1.3 - v * 2.6 + 1.7) * 0.35 +
                Math.sin(u * 5.2 + v * 4.1 + 0.6) * 0.16);
        };
        for (let y = 0; y < size; y += 1) {
            for (let x = 0; x < size; x += 1) {
                const hL = height((x - 1 + size) % size, y);
                const hR = height((x + 1) % size, y);
                const hD = height(x, (y - 1 + size) % size);
                const hU = height(x, (y + 1) % size);
                const nx = (hL - hR) * 1.4;
                const ny = (hD - hU) * 1.4;
                const nz = 1;
                const len = Math.hypot(nx, ny, nz);
                const i = (y * size + x) * 4;
                img.data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
                img.data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
                img.data[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
                img.data[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        const tex = toTexture(canvas, { srgb: false });
        tex.repeat.set(1, 1);
        return tex;
    });
}
/** 汽车/金属拉丝小贴图，用于车身高光 */
export function metalTexture() {
    return cached('metal', () => {
        const size = 128;
        const [canvas, ctx] = makeCanvas(size, 8);
        for (let x = 0; x < size; x += 1) {
            const v = 180 + Math.round(Math.sin(x * 0.8) * 30);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x, 0, 1, 8);
        }
        return toTexture(canvas);
    });
}
/** 竖直光柱（筛选同户型时使用） */
export function beaconTexture() {
    return cached('beacon', () => {
        const [canvas, ctx] = makeCanvas(64, 256);
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.55, 'rgba(255,255,255,0.28)');
        g.addColorStop(1, 'rgba(255,255,255,0.85)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 256);
        // 左右柔化
        const h = ctx.createLinearGradient(0, 0, 64, 0);
        h.addColorStop(0, 'rgba(0,0,0,0.65)');
        h.addColorStop(0.5, 'rgba(0,0,0,0)');
        h.addColorStop(1, 'rgba(0,0,0,0.65)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = h;
        ctx.fillRect(0, 0, 64, 256);
        const tex = toTexture(canvas, { srgb: false });
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 湖岸线拾取光晕 */
export function glowTexture() {
    return cached('glow', () => {
        const [canvas, ctx] = makeCanvas(128);
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        const tex = toTexture(canvas, { srgb: false });
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 入口景墙文字 */
export function signTexture(main, sub) {
    return cached(`sign:${main}:${sub}`, () => {
        const [canvas, ctx] = makeCanvas(1024, 320);
        ctx.clearRect(0, 0, 1024, 320);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fillRect(0, 0, 1024, 320);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f2ede2';
        ctx.font = '600 126px "Songti SC", "STSong", "SimSun", serif';
        const mainText = main.split('').join(' ');
        const mainSize = Math.min(126, 126 * 940 / Math.max(1, ctx.measureText(mainText).width));
        ctx.font = `600 ${mainSize}px "Songti SC", "STSong", "SimSun", serif`;
        ctx.fillText(mainText, 512, 140);
        ctx.fillStyle = 'rgba(214,181,124,0.9)';
        ctx.fillRect(360, 214, 304, 2);
        ctx.fillStyle = 'rgba(238,243,244,0.62)';
        ctx.font = '400 26px "PingFang SC", "Microsoft YaHei", sans-serif';
        const subText = sub.split('').join(' ');
        const subSize = Math.min(26, 26 * 940 / Math.max(1, ctx.measureText(subText).width));
        ctx.font = `400 ${subSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillText(subText, 512, 262);
        const tex = toTexture(canvas);
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 楼层分解标签 */
export function floorLabelTexture(floor, use) {
    return cached(`floor:${floor}:${use}`, () => {
        const [canvas, ctx] = makeCanvas(512, 128);
        ctx.clearRect(0, 0, 512, 128);
        const r = 22;
        ctx.beginPath();
        ctx.moveTo(6 + r, 10);
        ctx.lineTo(506 - r, 10);
        ctx.quadraticCurveTo(506, 10, 506, 10 + r);
        ctx.lineTo(506, 118 - r);
        ctx.quadraticCurveTo(506, 118, 506 - r, 118);
        ctx.lineTo(6 + r, 118);
        ctx.quadraticCurveTo(6, 118, 6, 118 - r);
        ctx.lineTo(6, 10 + r);
        ctx.quadraticCurveTo(6, 10, 6 + r, 10);
        ctx.closePath();
        ctx.fillStyle = 'rgba(7,14,19,0.82)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(127,216,232,0.55)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#7fd8e8';
        ctx.font = '600 54px "Bahnschrift", "Segoe UI", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(floor, 34, 62);
        ctx.fillStyle = 'rgba(240,246,248,0.92)';
        ctx.font = '400 34px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(use, 150, 64);
        const tex = toTexture(canvas);
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 户型房间标签：房名 + 面积 */
export function roomLabelTexture(name, area, accent = '#e8f3f6') {
    return cached(`room:${name}:${area}:${accent}`, () => {
        const [canvas, ctx] = makeCanvas(384, 112);
        ctx.clearRect(0, 0, 384, 112);
        const r = 16;
        ctx.beginPath();
        ctx.moveTo(4 + r, 6);
        ctx.lineTo(380 - r, 6);
        ctx.quadraticCurveTo(380, 6, 380, 6 + r);
        ctx.lineTo(380, 106 - r);
        ctx.quadraticCurveTo(380, 106, 380 - r, 106);
        ctx.lineTo(4 + r, 106);
        ctx.quadraticCurveTo(4, 106, 4, 106 - r);
        ctx.lineTo(4, 6 + r);
        ctx.quadraticCurveTo(4, 6, 4 + r, 6);
        ctx.closePath();
        ctx.fillStyle = 'rgba(6,13,18,0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(127,216,232,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textBaseline = 'middle';
        ctx.fillStyle = accent;
        ctx.font = '500 40px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(name, 22, 46);
        ctx.fillStyle = 'rgba(214,232,238,0.55)';
        ctx.font = '400 26px "Bahnschrift", "Segoe UI", sans-serif';
        ctx.fillText(`${area} m²`, 22, 84);
        const tex = toTexture(canvas);
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 门牌：楼栋编号 */
export function plotSignTexture(id) {
    return cached(`plot:${id}`, () => {
        const [canvas, ctx] = makeCanvas(256, 96);
        ctx.clearRect(0, 0, 256, 96);
        ctx.fillStyle = 'rgba(12,20,26,0.92)';
        ctx.fillRect(4, 4, 248, 88);
        ctx.strokeStyle = 'rgba(214,181,124,0.85)';
        ctx.lineWidth = 3;
        ctx.strokeRect(8, 8, 240, 80);
        ctx.fillStyle = '#f2f7f9';
        ctx.font = '600 52px "Bahnschrift", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(id, 128, 50);
        const tex = toTexture(canvas);
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
    });
}
/** 楼栋标识：编号 + 户型 + 总价 + 销售状态 */
export function buildingLabelTexture(id, type, price, status) {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.clearRect(0, 0, 512, 256);
    const r = 26;
    ctx.beginPath();
    ctx.moveTo(8 + r, 8);
    ctx.lineTo(504 - r, 8);
    ctx.quadraticCurveTo(504, 8, 504, 8 + r);
    ctx.lineTo(504, 248 - r);
    ctx.quadraticCurveTo(504, 248, 504 - r, 248);
    ctx.lineTo(8 + r, 248);
    ctx.quadraticCurveTo(8, 248, 8, 248 - r);
    ctx.lineTo(8, 8 + r);
    ctx.quadraticCurveTo(8, 8, 8 + r, 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(8,14,19,0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,106,0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f3efe6';
    ctx.font = '700 62px "Bahnschrift", "Segoe UI", sans-serif';
    ctx.fillText(id, 34, 64);
    ctx.fillStyle = 'rgba(201,168,106,0.95)';
    ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(type + ' 型', 320, 66);
    ctx.fillStyle = '#e8c88a';
    ctx.font = '700 58px "Bahnschrift", "Segoe UI", sans-serif';
    ctx.fillText(String(price), 34, 146);
    ctx.fillStyle = 'rgba(232,200,138,0.8)';
    ctx.font = '400 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('万', 34 + ctx.measureText(String(price)).width + 10, 152);
    const colors = {
        在售: ['rgba(70,160,110,0.22)', '#8fd6a4'],
        已售: ['rgba(180,80,70,0.22)', '#e09a94'],
        待售: ['rgba(200,160,70,0.22)', '#e8c377'],
    };
    const [bg, fg] = colors[status] ?? ['rgba(120,130,140,0.2)', '#c8ced2'];
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(330, 118, 148, 58, 29);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = '600 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(status, 404, 148);
    ctx.textAlign = 'left';
    return toTexture(canvas, { srgb: true, aniso: 4 });
}
