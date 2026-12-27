import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { makePremiumAsset } from './premiumAssets.js';
import { woodTexture } from '../core/textures.js';
const STYLES = {
    'A-01': { name: '现代简约轻奢', wall: 0xe9e3d7, panel: 0xb9a78e, feature: 0x7f6247, wood: 0x8e6848, dark: 0x302c29, fabric: 0xb9ada0, accent: 0xc8a66d, metal: 0xc8a66d, rug: 0x968b7c, light: 0xffe3bc },
    'B-02': { name: '地中海', wall: 0xf3eee2, panel: 0x9b9b7d, feature: 0xb8734f, wood: 0xa4754d, dark: 0x3e4b44, fabric: 0xd8cbb6, accent: 0x4f8790, metal: 0x9e7f52, rug: 0xb8a98d, light: 0xffe0b4 },
    'C-05': { name: '现代雅奢', wall: 0xdcd3c4, panel: 0x4c534b, feature: 0x3b3029, wood: 0x563c2d, dark: 0x202723, fabric: 0x706a61, accent: 0xb99058, metal: 0xc3a064, rug: 0x4e4a42, light: 0xffd9a7 },
};
function hash(value) {
    return [...value].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
}
function overlap(a, b, gap = 0) {
    return Math.abs(a.x - b.x) < a.hw + b.hw + gap && Math.abs(a.z - b.z) < a.hd + b.hd + gap;
}
function wallArtTexture(style, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    const bg = '#' + style.wall.toString(16).padStart(6, '0');
    const ink = '#' + style.dark.toString(16).padStart(6, '0');
    const accent = '#' + style.accent.toString(16).padStart(6, '0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = accent;
    ctx.fillRect(30, 30, 452, 8);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 24, 456, 336);
    if (seed % 3 === 0) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(260, 190, 100, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(260, 190, 46, 0, Math.PI);
        ctx.fill();
    }
    else if (seed % 3 === 1) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(80, 300);
        ctx.lineTo(256, 80);
        ctx.lineTo(432, 300);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.fillRect(150, 210, 212, 8);
    }
    else {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 18;
        for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.moveTo(90 + i * 90, 290);
            ctx.bezierCurveTo(140 + i * 90, 90, 250 + i * 90, 90, 420, 280);
            ctx.stroke();
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}
export function decoratePremiumSample(build, unit, buildingId, floorKey) {
    const style = STYLES[buildingId];
    const fixed = unit.fixed;
    if (!fixed)
        return;
    const group = build.group;
    const kit = new Kit();
    const materialCache = new Map();
    const mat = (color, roughness = .65, metalness = 0) => {
        const key = `${color}/${roughness}/${metalness}`;
        const found = materialCache.get(key);
        if (found)
            return found;
        const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
        materialCache.set(key, material);
        return material;
    };
    const panel = mat(style.panel, .7);
    const featureMap = woodTexture();
    featureMap.wrapS = featureMap.wrapT = THREE.RepeatWrapping;
    featureMap.repeat.set(2, 3);
    const feature = buildingId === 'B-02'
        ? mat(style.feature, .74)
        : new THREE.MeshStandardMaterial({ map: featureMap, color: style.feature, roughness: .52, metalness: .02 });
    const metal = mat(style.metal, .3, .78);
    const dark = mat(style.dark, .55);
    const fabric = mat(style.fabric, .94);
    const wood = mat(style.wood, .58);
    const marble = new THREE.MeshStandardMaterial({ color: 0xe8e3d8, roughness: .28, metalness: .02 });
    const glow = new THREE.MeshBasicMaterial({ color: style.light });
    materialCache.set('marble', marble);
    const routes = [];
    for (const room of unit.rooms) {
        for (const door of fixed.openings.filter((d) => d.rooms.includes(room.name))) {
            const dx = door.axis === 'v' ? door.at : door.center;
            const dz = door.axis === 'h' ? door.at : door.center;
            routes.push({ x: room.x, z: (dz + room.z) / 2, hw: .48, hd: Math.abs(dz - room.z) / 2 + .48 });
            routes.push({ x: (dx + room.x) / 2, z: room.z, hw: Math.abs(dx - room.x) / 2 + .48, hd: .48 });
        }
    }
    const canPlace = (rect, room, gap = .10) => {
        if (room) {
            const x0 = room.x - room.w / 2 + .14, x1 = room.x + room.w / 2 - .14;
            const z0 = room.z - room.d / 2 + .14, z1 = room.z + room.d / 2 - .14;
            if (rect.x - rect.hw < x0 || rect.x + rect.hw > x1 || rect.z - rect.hd < z0 || rect.z + rect.hd > z1)
                return false;
        }
        if (build.blockers.some((blocker) => overlap(rect, blocker, gap)))
            return false;
        if (routes.some((route) => overlap(rect, route, -.04)))
            return false;
        if (build.portals.some((portal) => overlap(rect, portal, .22)))
            return false;
        return true;
    };
    const place = (name, x, z, width, rotation = 0, room = null, options = {}) => {
        const object = makePremiumAsset(name, width, options.height);
        if (!object)
            return null;
        const tint = (value) => new THREE.Color(value);
        object.traverse((child) => {
            if (!(child instanceof THREE.Mesh))
                return;
            const source = child.material;
            const materials = Array.isArray(source) ? source : [source];
            const cloned = materials.map((material) => {
                const copy = material.clone();
                if ('color' in copy) {
                    const target = /sofa|chair|bed|pillow|bench|ottoman/i.test(name) ? tint(style.fabric)
                        : /table|desk|bookcase|cabinet|kitchenBar/i.test(name) ? tint(style.wood)
                            : /rug/i.test(name) ? tint(style.rug)
                                : /lamp/i.test(name) ? tint(style.metal)
                                    : /television/i.test(name) ? new THREE.Color(0x151a1c)
                                        : null;
                    if (target)
                        copy.color.copy(target);
                }
                return copy;
            });
            child.material = Array.isArray(source) ? cloned : cloned[0];
        });
        const w = object.userData.assetWidth;
        const d = object.userData.assetDepth;
        const rotated = Math.abs(Math.sin(rotation)) > .5;
        const rect = { x, z, hw: (rotated ? d : w) / 2, hd: (rotated ? w : d) / 2 };
        const blocker = options.blocker !== false;
        if (blocker && !canPlace(rect, room, options.gap ?? .10))
            return null;
        object.position.set(x, options.y ?? 0, z);
        object.rotation.y = rotation;
        group.add(object);
        if (blocker)
            build.blockers.push(rect);
        return object;
    };
    const placeFree = (name, x, z, width, rotation = 0, room = null, options = {}) => {
        place(name, x, z, width, rotation, room, { ...options, blocker: false });
    };
    const addLight = (x, z, color = style.light, power = 9) => {
        const light = new THREE.PointLight(color, power, 9, 2);
        light.position.set(x, 2.25, z);
        group.add(light);
    };
    const addRug = (room, width, depth, color = style.rug) => {
        kit.box(Math.min(width, room.w - .55), .025, Math.min(depth, room.d - .55), mat(color, .98), room.x, .055, room.z);
    };
    const addFeaturePanel = (room, side, width, height, material) => {
        const t = .055;
        if (side === 'back')
            kit.box(width, height, t, material, room.x, height / 2 + .12, room.z - room.d / 2 + .09);
        if (side === 'left')
            kit.box(t, height, Math.min(width, room.d - .3), material, room.x - room.w / 2 + .09, height / 2 + .12, room.z);
        if (side === 'right')
            kit.box(t, height, Math.min(width, room.d - .3), material, room.x + room.w / 2 - .09, height / 2 + .12, room.z);
    };
    const addArt = (_room, x, y, z, w, h, side, seed) => {
        const artMat = new THREE.MeshStandardMaterial({ map: wallArtTexture(style, seed), roughness: .75 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(side === 'back' ? w : .035, h, side === 'back' ? .035 : w), artMat);
        mesh.position.set(x, y, z);
        group.add(mesh);
    };
    const addCeiling = (room) => {
        if (['stair', 'balcony', 'terrace', 'garage'].includes(room.kind))
            return;
        const y = 3.03;
        const trim = .055;
        kit.box(room.w - .26, .05, trim, panel, room.x, y, room.z - room.d / 2 + .17);
        kit.box(room.w - .26, .05, trim, panel, room.x, y, room.z + room.d / 2 - .17);
        kit.box(trim, .05, room.d - .34, panel, room.x - room.w / 2 + .17, y, room.z);
        kit.box(trim, .05, room.d - .34, panel, room.x + room.w / 2 - .17, y, room.z);
        if (room.kind === 'living' || room.kind === 'dining' || room.kind === 'bedroom' || room.kind === 'family') {
            kit.cylinder(.035, .035, .38, 8, metal, room.x, y - .25, room.z);
            kit.cylinder(.28, .14, .16, 16, glow, room.x, y - .48, room.z);
            kit.cylinder(.18, .18, .025, 16, metal, room.x, y - .56, room.z);
        }
    };
    const addCurtains = (room) => {
        if (!['living', 'bedroom', 'family', 'study', 'dining'].includes(room.kind))
            return;
        const material = mat(style.fabric, .97);
        for (const sx of [-1, 1]) {
            const x = room.x + sx * (room.w / 2 - .32);
            kit.box(.12, 2.35, .08, material, x, 1.35, room.z - room.d / 2 + .18);
            kit.box(.12, 2.35, .08, material, x, 1.35, room.z + room.d / 2 - .20);
        }
    };
    const addKitchen = (room, seed) => {
        const back = room.z - room.d / 2 + .34;
        const count = room.w > 4 ? 4 : room.w > 2.7 ? 3 : 2;
        const unit = (room.w - .5) / count;
        for (let i = 0; i < count; i += 1) {
            const x = room.x - room.w / 2 + .35 + unit * (i + .5);
            place('kitchenCabinet', x, back, Math.min(.72, unit - .08), 0, room, { gap: .03 });
            if (i === (seed % count))
                place('kitchenStove', x, back, Math.min(.72, unit - .08), 0, room, { y: .02, gap: .03 });
            if (i === ((seed + 1) % count))
                place('kitchenSink', x, back, Math.min(.72, unit - .08), 0, room, { y: .02, gap: .03 });
            if (i % 2 === 0)
                place('kitchenCabinetUpper', x, back, Math.min(.68, unit - .08), 0, room, { y: 1.6, blocker: false });
        }
        place('kitchenFridge', room.x + room.w / 2 - .62, back, .72, 0, room, { gap: .06 });
        if (room.d > 3.5) {
            const islandW = Math.min(1.8, room.w - 1.6);
            place('kitchenBar', room.x - .1, room.z + .2, islandW, 0, room, { gap: .02 });
            for (let i = 0; i < Math.min(3, Math.floor(islandW / .65)); i += 1) {
                place('chair', room.x - .7 + i * .7, room.z + .82, .42, Math.PI, room, { gap: .02 });
            }
        }
        placeFree('pottedPlant', room.x + room.w / 2 - .4, room.z + room.d / 2 - .4, .55);
    };
    const addBath = (room, seed) => {
        const back = room.z - room.d / 2 + .3;
        if (room.w > 3.4) {
            place('bathtub', room.x - room.w / 2 + 1.05, back, 1.55, 0, room, { gap: .03 });
            place('shower', room.x + room.w / 2 - 1.0, back, 1.0, 0, room, { gap: .03 });
            place('bathroomSinkSquare', room.x + .7, back + .1, .8, 0, room, { gap: .03 });
            place('bathroomMirror', room.x + .7, back + .27, .82, 0, room, { height: 1.05, y: .98, blocker: false });
            place('toilet', room.x + room.w / 2 - .6, room.z + room.d / 2 - 1.0, .55, 0, room, { gap: .02 });
        }
        else {
            place('bathtub', room.x - room.w / 2 + .95, back, 1.45, Math.PI / 2, room, { gap: .03 });
            place('bathroomSink', room.x + room.w / 2 - .5, room.z + (seed % 2 ? .2 : -.2), .68, 0, room, { gap: .02 });
            place('bathroomMirror', room.x + room.w / 2 - .27, room.z + (seed % 2 ? .2 : -.2), .66, Math.PI / 2, room, { height: .9, y: 1.1, blocker: false });
            place('toilet', room.x + .6, room.z + room.d / 2 - .8, .5, 0, room, { gap: .02 });
            place('bathroomCabinet', room.x - room.w / 2 + .45, room.z + room.d / 2 - .8, .55, 0, room, { gap: .02 });
        }
    };
    const addBedroom = (room, seed) => {
        const back = room.z - room.d / 2 + .22;
        const width = Math.min(1.8, room.w - 1.4);
        if (width < 1.1)
            return;
        const bedD = Math.min(2.15, room.d - .75);
        const bedZ = back + .22 + bedD / 2;
        // High-end upholstered bed, built from layered pieces so bedding and frame read correctly.
        kit.box(width + .16, .26, bedD + .12, wood, room.x, .18, bedZ);
        kit.box(width + .05, .28, bedD, mat(0xf0e9dd, .84), room.x, .42, bedZ);
        kit.box(width, .10, bedD * .56, mat(0xe7dfd2, .92), room.x, .59, bedZ - bedD * .12);
        kit.box(width * .70, .14, .32, mat(0xf6f0e6, .8), room.x - width * .19, .66, back + .52);
        kit.box(width * .70, .14, .32, mat(0xf6f0e6, .8), room.x + width * .19, .66, back + .52);
        kit.box(width, .16, .42, fabric, room.x, .60, bedZ + bedD * .34);
        kit.box(width + .22, 1.25, .12, feature, room.x, .84, back + .12);
        kit.box(width + .30, .13, .16, metal, room.x, .22, back + .04);
        build.blockers.push({ x: room.x, z: bedZ, hw: width / 2 + .12, hd: bedD / 2 + .1 });
        place('cabinetBedDrawer', room.x - width / 2 - .38, back + .55, .48, 0, room, { gap: .02 });
        place('cabinetBedDrawer', room.x + width / 2 + .38, back + .55, .48, 0, room, { gap: .02 });
        const lampL = makePremiumAsset('lampRoundTable', .22, .48);
        if (lampL) {
            lampL.position.set(room.x - width / 2 - .38, 1.02, back + .55);
            group.add(lampL);
        }
        const lampR = makePremiumAsset('lampRoundTable', .22, .48);
        if (lampR) {
            lampR.position.set(room.x + width / 2 + .38, 1.02, back + .55);
            group.add(lampR);
        }
        if (room.w > 3.2)
            place('bookcaseClosed', room.x + room.w / 2 - .3, room.z + room.d / 2 - 1.2, 1.7, Math.PI / 2, room, { height: 2.1, gap: .02 });
        addRug(room, width + .8, 2.8);
        addFeaturePanel(room, 'back', width + .35, 1.55, feature);
        addArt(room, room.x, 2.15, room.z - room.d / 2 + .18, .8, .6, 'back', seed);
        addLight(room.x, room.z, style.light, 7);
    };
    const addLiving = (room, seed) => {
        const back = room.z - room.d / 2 + .22;
        const width = Math.min(2.8, room.w - 1.2);
        if (width > 1.5) {
            const consoleAsset = place('cabinetTelevision', room.x, back + .2, Math.min(2.0, width), 0, room, { gap: .08 });
            if (!consoleAsset) {
                const cw = Math.min(2.1, width, room.w * .58);
                kit.box(cw, .52, .42, dark, room.x, .32, back + .22);
                kit.box(cw + .12, .055, .48, marble, room.x, .60, back + .22);
                build.blockers.push({ x: room.x, z: back + .22, hw: cw / 2 + .1, hd: .26 });
            }
            const tv = makePremiumAsset('televisionModern', Math.min(1.5, width * .75));
            if (tv) {
                tv.visible = false;
            }
            const screenW = Math.min(1.55, width * .78, room.w * .32, room.d * .36);
            kit.box(screenW, screenW * .56, .055, mat(0x111719, .22, .25), room.x, 1.47, back + .18);
            kit.box(screenW + .06, screenW * .56 + .06, .025, mat(0x050708, .35, .2), room.x, 1.47, back + .145);
            kit.box(screenW * .32, .035, .06, metal, room.x, .73, back + .19);
            kit.box(screenW * .22, .14, .08, metal, room.x, .645, back + .19);
        }
        addFeaturePanel(room, 'back', Math.max(1.55, Math.min(room.w * .64, 3.2)), Math.min(2.35, room.d * .94), feature);
        addRug(room, width + 1.1, Math.min(3.0, room.d - .6));
        if (width > 1.45) {
            const sofaWidth = Math.min(2.8, room.d - .35);
            let sofa = place('loungeSofa', room.x - room.w / 2 + .92, room.z, sofaWidth, -Math.PI / 2, room, { gap: .10 });
            if (!sofa)
                sofa = place('loungeSofa', room.x + room.w / 2 - .92, room.z, sofaWidth, Math.PI / 2, room, { gap: .10 });
            if (!sofa)
                sofa = place('loungeSofa', room.x, room.z + room.d / 2 - .72, Math.min(width, room.w - .5), Math.PI, room, { gap: .10 });
            if (!sofa) {
                kit.box(.9, .42, sofaWidth, fabric, room.x - room.w / 2 + .9, .30, room.z);
                kit.box(.16, .55, sofaWidth, fabric, room.x - room.w / 2 + .42, .60, room.z);
                build.blockers.push({ x: room.x - room.w / 2 + .8, z: room.z, hw: .50, hd: sofaWidth / 2 });
            }
        }
        const coffeeTable = place('tableCoffee', room.x + room.w * .20, room.z + .10, Math.min(.95, room.w * .20), 0, room, { height: .42, gap: .02 });
        if (!coffeeTable && room.w > 3.8) {
            kit.box(.95, .055, .62, marble, room.x + room.w * .20, .39, room.z + .10);
            for (const sx of [-1, 1])
                for (const sz of [-1, 1])
                    kit.box(.045, .36, .045, metal, room.x + room.w * .20 + sx * .38, .18, room.z + .10 + sz * .22);
            build.blockers.push({ x: room.x + room.w * .20, z: room.z + .10, hw: .5, hd: .34 });
        }
        if (room.w > 5.2)
            place('loungeChair', room.x - room.w / 2 + .85, room.z + .2, .85, -Math.PI / 2, room, { gap: .05 });
        if (room.w > 4.4)
            place('loungeSofaOttoman', room.x, room.z + .95, .55, 0, room, { gap: .02 });
        placeFree('pottedPlant', room.x + room.w / 2 - .45, room.z + room.d / 2 - .45, .75);
        addLight(room.x, room.z, style.light, 8);
        if (seed % 2 === 0)
            addArt(room, room.x - room.w / 2 + .2, 1.75, room.z - room.d / 2 + .25, 1.0, .8, 'left', seed);
    };
    const addDining = (room, _seed) => {
        const w = Math.min(2.2, room.w - .6);
        if (w < 1.3)
            return;
        const d = Math.min(1.1, room.d - .6);
        place('table', room.x, room.z, w, 0, room, { gap: .03 });
        const count = w > 1.8 ? 4 : 2;
        for (let i = 0; i < count; i += 1) {
            const side = i < 2 ? -1 : 1;
            const x = room.x - w * .26 + (i % 2) * w * .52;
            place('chair', x, room.z + side * (d / 2 + .35), .43, side < 0 ? 0 : Math.PI, room, { gap: .02 });
        }
        place('kitchenCabinet', room.x - room.w / 2 + .35, room.z, .58, Math.PI / 2, room, { gap: .02 });
        if (room.w > 3)
            placeFree('pottedPlant', room.x + room.w / 2 - .4, room.z + room.d / 2 - .4, .55);
        addLight(room.x, room.z, style.light, 6);
    };
    const addStudy = (room, seed) => {
        const w = Math.min(1.6, room.w - .8);
        if (w < 1.0)
            return;
        place('desk', room.x, room.z + room.d / 2 - .6, w, 0, room, { gap: .04 });
        place('chairDesk', room.x, room.z + room.d / 2 - 1.45, .48, Math.PI, room, { gap: .02 });
        place('bookcaseOpen', room.x - room.w / 2 + .35, room.z, Math.min(1.8, room.d - .8), Math.PI / 2, room, { height: 2.2, gap: .02 });
        addArt(room, room.x + room.w / 2 - .18, 1.8, room.z - room.d / 4, .8, .65, 'right', seed);
        addLight(room.x, room.z, style.light, 5);
    };
    const addHall = (room, _seed) => {
        place('cabinetBedDrawer', room.x - room.w / 2 + .44, room.z, .55, Math.PI / 2, room, { gap: .04 });
        place('bathroomMirror', room.x - room.w / 2 + .16, room.z, .62, Math.PI / 2, room, { height: .85, y: 1.1, blocker: false });
        place('benchCushion', room.x + room.w / 2 - .48, room.z, Math.min(1.15, room.d - .6), Math.PI / 2, room, { gap: .05 });
        placeFree('pottedPlant', room.x + room.w / 2 - .45, room.z + room.d / 2 - .3, .55);
    };
    const addFamily = (room, seed) => {
        addLiving(room, seed);
        if (room.w > 3)
            place('loungeDesignChair', room.x + room.w / 2 - .75, room.z - room.d / 2 + .85, .75, -Math.PI / 2, room, { gap: .02 });
    };
    const addBasement = (room, seed) => {
        if (room.name.includes('酒') || room.name.includes('Wine')) {
            place('kitchenBar', room.x, room.z - room.d / 2 + .7, Math.min(2.6, room.w - 1.2), 0, room, { gap: .02 });
            place('bookcaseClosed', room.x - room.w / 2 + .35, room.z, 2.0, Math.PI / 2, room, { gap: .02 });
            for (let i = 0; i < 3; i += 1)
                place('chair', room.x - .85 + i * .85, room.z - .4, .43, Math.PI, room, { gap: .02 });
        }
        else if (room.kind === 'storage') {
            place('bookcaseClosed', room.x, room.z - room.d / 2 + .35, Math.min(2.0, room.w - .6), 0, room, { height: 2.1, gap: .02 });
        }
        else {
            addLiving(room, seed);
        }
    };
    const addTerrace = (room, _seed) => {
        place('loungeChair', room.x - .8, room.z, .85, -Math.PI / 2, room, { gap: .03 });
        place('tableCoffee', room.x + .3, room.z, .8, 0, room, { height: .42, gap: .02 });
        place('chair', room.x + 1.0, room.z + .25, .45, Math.PI, room, { gap: .02 });
        placeFree('pottedPlant', room.x - room.w / 2 + .6, room.z + room.d / 2 - .5, .65);
        placeFree('pottedPlant', room.x + room.w / 2 - .6, room.z - room.d / 2 + .6, .55);
    };
    for (const room of unit.rooms) {
        const seed = hash(`${buildingId}/${floorKey}/${room.name}/${room.kind}`);
        addCeiling(room);
        addCurtains(room);
        if (room.kind === 'stair' || room.kind === 'garage' || room.kind === 'storage') {
            if (room.kind === 'storage')
                place('bookcaseClosed', room.x, room.z - room.d / 2 + .35, Math.min(1.8, room.w - .6), 0, room, { height: 2.1, gap: .02 });
            continue;
        }
        if (room.kind === 'living')
            addLiving(room, seed);
        else if (room.kind === 'dining')
            addDining(room, seed);
        else if (room.kind === 'kitchen')
            addKitchen(room, seed);
        else if (room.kind === 'bedroom')
            addBedroom(room, seed);
        else if (room.kind === 'bath')
            addBath(room, seed);
        else if (room.kind === 'study')
            addStudy(room, seed);
        else if (room.kind === 'hall' || room.kind === 'cloak')
            addHall(room, seed);
        else if (room.kind === 'family')
            addFamily(room, seed);
        else if (room.kind === 'basement')
            addBasement(room, seed);
        else if (room.kind === 'balcony' || room.kind === 'terrace')
            addTerrace(room, seed);
        else if (room.kind === 'laundry') {
            place('kitchenCabinet', room.x - room.w / 2 + .4, room.z, Math.min(2.2, room.d - .6), Math.PI / 2, room, { gap: .02 });
            place('kitchenCabinet', room.x + room.w / 2 - .4, room.z, Math.min(2.2, room.d - .6), Math.PI / 2, room, { gap: .02 });
            placeFree('pottedPlant', room.x, room.z + room.d / 2 - .5, .5);
        }
        // Record rooms that receive a designed scheme; diagnostics use this, not the shell.
        build.premiumRooms = [
            ...(build.premiumRooms ?? []),
            `${buildingId}|${floorKey}|${room.name}`,
        ];
    }
    kit.build(group, { castShadow: false, receiveShadow: false, name: 'premium-finishes' });
}
