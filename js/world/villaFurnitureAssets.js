import { canvasColorTexture } from '../core/colorCompression.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { stylePalette, residentialFamily } from '../data/styles.js';
import { RESIDENTIAL_MODEL_METRICS } from '../data/residentialModelMetrics.js';
export const VILLA_MODELS = ['bistro', 'desk', 'vanity', 'toilet', 'shower', 'bath', 'television', 'coffee', 'bookshelf', 'plant', 'lamp'];
const styled = new Set(['sofa', 'bed', 'wardrobe', 'dining', 'chair', 'console']);
export function residentialModel(id, style, width = 0) { if (id === 'dining' && width > 2.1)
    return 'dining-large-' + residentialFamily(style); if (id === 'kitchen' && width > 2.5)
    return 'kitchen-large'; return styled.has(id) ? id + '-' + residentialFamily(style) : id === 'pendant' ? 'pendant-' + residentialFamily(style) : id === 'kitchen' ? 'kitchen-upgrade' : id === 'curtain' ? 'curtain-drapery' : id; }
const templates = new Map(), promises = new Map(), materials = new Map(), textures = new Map();
const errors = [];
function texture(kind) {
    let t = textures.get(kind);
    if (t)
        return t;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    let seed = 13;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
    x.fillStyle = kind === 'wood' ? '#c9b293' : kind === 'cloth' ? '#dfdbd1' : '#dfdcd3';
    x.fillRect(0, 0, 256, 256);
    if (kind === 'wood') {
        for (let i = 0; i < 220; i++) {
            x.strokeStyle = `rgba(72,43,19,${.05 + rnd() * .16})`;
            x.lineWidth = .3 + rnd() * .7;
            x.beginPath();
            const a = rnd() * 256;
            for (let z = 0; z <= 256; z += 8)
                x.lineTo(a + Math.sin(z * .04 + i) * 2, z);
            x.stroke();
        }
    }
    else if (kind.startsWith('art-')) {
        const style = Number(kind.slice(4)), family = residentialFamily(style);
        x.fillStyle = '#eee7d7';
        x.fillRect(0, 0, 256, 256);
        const colors = ['#788f8a', '#b2947c', '#435e56', '#c3b18b'];
        if (family === 'chinese' || family === 'japanese') {
            for (let i = 0; i < 6; i++) {
                x.beginPath();
                x.moveTo(-20, 220 - i * 18);
                for (let j = 0; j <= 256; j += 8)
                    x.lineTo(j, 160 - i * 17 + Math.sin(j * .02 + i) * 30);
                x.lineTo(256, 256);
                x.lineTo(0, 256);
                x.closePath();
                x.fillStyle = `rgba(58,77,71,${.08 + i * .025})`;
                x.fill();
            }
            x.fillStyle = '#a86247';
            x.fillRect(205, 30, 12, 18);
        }
        else if (family === 'english' || family === 'american') {
            for (let i = 0; i < 7; i++) {
                const a = i * .83;
                x.strokeStyle = '#526a4f';
                x.lineWidth = 2;
                x.beginPath();
                x.moveTo(126, 228);
                x.quadraticCurveTo(120 + Math.sin(a) * 55, 150, 110 + Math.sin(a) * 85, 40 + i * 15);
                x.stroke();
                for (let j = 0; j < 4; j++) {
                    x.save();
                    x.translate(122 + Math.sin(a) * (j + 1) * 15, 180 - j * 30);
                    x.rotate(a);
                    x.fillStyle = ['#78916b', '#acb58a'][j % 2];
                    x.beginPath();
                    x.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
                    x.fill();
                    x.restore();
                }
            }
        }
        else {
            for (let i = 0; i < 9; i++) {
                x.fillStyle = family === 'mediterranean' ? ['#5b8ca1', '#c8b893', '#9cbfc1'][i % 3] : colors[i % 4];
                x.globalAlpha = .45;
                x.beginPath();
                x.ellipse(rnd() * 256, rnd() * 256, 20 + rnd() * 65, 12 + rnd() * 50, rnd() * Math.PI, 0, Math.PI * 2);
                x.fill();
            }
            x.globalAlpha = 1;
        }
    }
    else if (kind.startsWith('rug-')) {
        for (let i = 0; i < 256; i += 2) {
            x.strokeStyle = i % 4 ? '#b2a995' : '#eee7db';
            x.lineWidth = 1;
            x.beginPath();
            x.moveTo(i, 0);
            x.lineTo(i, 256);
            x.moveTo(0, i);
            x.lineTo(256, i);
            x.stroke();
        }
        x.strokeStyle = '#756857';
        for (const pad of [9, 14, 24])
            x.strokeRect(pad, pad, 256 - pad * 2, 256 - pad * 2);
        if (kind.includes('english') || kind.includes('mediterranean'))
            for (let i = -256; i < 512; i += 24) {
                x.strokeStyle = '#8b8172';
                x.globalAlpha = .28;
                x.beginPath();
                x.moveTo(i, 0);
                x.lineTo(i + 256, 256);
                x.stroke();
            }
        x.globalAlpha = 1;
    }
    else if (kind === 'cloth' || kind === 'leather') {
        for (let i = 0; i < 256; i += 2) {
            x.fillStyle = i % 4 ? '#bcb8af' : '#f3efe6';
            x.globalAlpha = .18;
            x.fillRect(i, 0, 1, 256);
            x.fillRect(0, i, 256, 1);
        }
        x.globalAlpha = 1;
    }
    else
        for (let i = 0; i < 20; i++) {
            x.strokeStyle = 'rgba(90,83,74,.09)';
            x.beginPath();
            let a = rnd() * 256;
            for (let j = 0; j <= 256; j += 10)
                x.lineTo(a + Math.sin(j * .025 + i) * 18, j);
            x.stroke();
        }
    t = canvasColorTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (!kind.startsWith('art-') && !kind.startsWith('rug-'))
        t.repeat.set(kind === 'cloth' ? 4 : 2, kind === 'cloth' ? 4 : 2);
    textures.set(kind, t);
    return t;
}
function material(style, slot) { const key = style + '/' + slot; let m = materials.get(key); if (m)
    return m; const p = stylePalette(style), colors = { wood: p.wood, cloth: p.fabric, linen: 0xe8e2d5, leather: p.fabric, stone: 0xddd8d0, metal: p.frame, brass: 0xaa8955, glass: 0xc0d4d7, porcelain: 0xf4f1e9, white: 0xf7f5ee, dark: 0x20282a, screen: 0x152531, plant: 0x50734a, accent: p.art, blue: 0x50788c, red: 0x9f5545, paper: 0xded5b9, rug: p.rug, artCanvas: 0xffffff, mirror: 0xcdd3d4 }; const kind = slot === 'rug' ? 'rug-' + residentialFamily(style) : slot === 'artCanvas' ? 'art-' + style : slot === 'linen' ? 'cloth' : ['wood', 'cloth', 'stone', 'leather'].includes(slot) ? slot : null; m = new THREE.MeshStandardMaterial({ color: slot === 'rug' ? new THREE.Color(p.rug).lerp(new THREE.Color(0xf0e6d4), .45) : (colors[slot] ?? p.wall), map: kind ? texture(kind) : null, roughness: slot === 'mirror' ? .06 : ['cloth', 'linen', 'rug', 'paper'].includes(slot) ? .96 : slot === 'wood' ? .53 : slot === 'leather' ? .48 : ['metal', 'brass'].includes(slot) ? .26 : slot === 'glass' ? .08 : .4, metalness: slot === 'mirror' ? 1 : ['metal', 'brass'].includes(slot) ? .75 : 0, transparent: slot === 'glass', opacity: slot === 'glass' ? .25 : 1, depthWrite: slot !== 'glass', side: ['linen', 'cloth', 'paper', 'rug'].includes(slot) ? THREE.DoubleSide : THREE.FrontSide }); materials.set(key, m); return m; }
const familyOrder = [], users = new Map();
const baseModels = VILLA_MODELS.filter(id => !styled.has(id) && !['kitchen', 'curtain'].includes(id));
const families = ['modern', 'chinese', 'french', 'japanese', 'mediterranean', 'american', 'english', 'luxe'];
const commonModels = Object.keys(RESIDENTIAL_MODEL_METRICS).filter(id => !families.some(f => id.endsWith('-' + f)));
function needed(style) { const family = residentialFamily(style); return [...baseModels, ...commonModels, ...Object.keys(RESIDENTIAL_MODEL_METRICS).filter(id => id.endsWith('-' + family))]; }
function trimModels() { for (const family of [...familyOrder]) {
    if (familyOrder.length <= 3)
        break;
    const ids = Object.keys(RESIDENTIAL_MODEL_METRICS).filter(id => id.endsWith('-' + family));
    if (ids.some(id => (users.get(id) ?? 0) > 0) || ids.some(id => !templates.has(id)))
        continue;
    for (const id of ids) {
        const source = templates.get(id), geometry = new Set(), mats = new Set();
        source.traverse(o => { if (o instanceof THREE.Mesh) {
            geometry.add(o.geometry);
            for (const m of Array.isArray(o.material) ? o.material : [o.material])
                mats.add(m);
        } });
        for (const g of geometry)
            g.dispose();
        for (const m of mats)
            m.dispose();
        templates.delete(id);
        promises.delete(id);
    }
    familyOrder.splice(familyOrder.indexOf(family), 1);
} }
export function villaFurnitureReady(style) { return needed(style).every(id => templates.has(id)); }
export async function preloadVillaFurniture(style) { const family = residentialFamily(style), old = familyOrder.indexOf(family); if (old >= 0)
    familyOrder.splice(old, 1); familyOrder.push(family); await Promise.all(needed(style).map(id => { let p = promises.get(id); if (!p) {
    const dir = id in RESIDENTIAL_MODEL_METRICS ? 'villa-residential' : 'villa-furniture';
    p = new GLTFLoader().loadAsync('./models/' + dir + '/' + id + '.glb').then(g => { templates.set(id, g.scene); }).catch(e => { promises.delete(id); errors.push(id + ': ' + String(e)); throw e; });
    promises.set(id, p);
} return p; })); trimModels(); }
export function villaFurniture(id, style, w, d) {
    const family = residentialFamily(style), order = familyOrder.indexOf(family);
    if (order >= 0) {
        familyOrder.splice(order, 1);
        familyOrder.push(family);
    }
    const resolved = residentialModel(id, style, w), source = templates.get(resolved);
    if (!source)
        throw new Error('Furniture not loaded: ' + resolved);
    const lod = new THREE.LOD();
    users.set(resolved, (users.get(resolved) ?? 0) + 1);
    let released = false;
    lod.userData.releaseResources = () => { if (released)
        return; released = true; users.set(resolved, Math.max(0, (users.get(resolved) ?? 1) - 1)); trimModels(); };
    lod.name = 'furniture/' + resolved;
    Object.assign(lod.userData, { noMerge: true, keepGeometry: true, model: resolved });
    const high = new THREE.Group(), low = new THREE.Group();
    source.updateWorldMatrix(true, true);
    source.traverse(o => { if (!(o instanceof THREE.Mesh))
        return; const c = o.clone(); c.geometry = o.geometry; let slot = String(o.material.name).replace(/\.\d+$/, ''); if (id === 'wall-art' && slot === 'linen')
        slot = 'artCanvas'; if (['mirror', 'vanity', 'double-vanity'].includes(id) && slot === 'glass')
        slot = 'mirror'; c.material = material(style, slot); c.castShadow = false; c.receiveShadow = true; c.userData.keepGeometry = true; c.userData.keepMaterial = true; c.matrix.copy(o.matrixWorld); c.matrix.decompose(c.position, c.quaternion, c.scale); (o.name.includes('_low') ? low : high).add(c); });
    const box = new THREE.Box3().setFromObject(high), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    for (const group of [high, low]) {
        group.position.set(-center.x, -box.min.y, -center.z);
        const wrap = new THREE.Group();
        wrap.scale.set(w / Math.max(.01, size.x), 1, d / Math.max(.01, size.z));
        wrap.add(group);
        lod.addLevel(wrap, group === high ? 0 : 22);
    }
    return lod;
}
export function villaAssetState() { return { models: templates.size, familyCache: [...familyOrder], activeReferences: [...users.values()].reduce((a, b) => a + b, 0), residentialModels: Object.keys(RESIDENTIAL_MODEL_METRICS).length, materials: materials.size, textures: textures.size, errors }; }
export function villaTexture(kind) { return texture(kind); }
