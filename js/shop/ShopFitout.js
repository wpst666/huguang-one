import * as THREE from 'three';
import { Kit, scaleUV } from '../core/kit.js';
import { rounded } from './DetailedGoods.js';
export class ShopResources {
    materials = new Set();
    textures = new Set();
    cache = new Map();
    mat(color, roughness = .7, metalness = 0, opacity = 1) { const key = [color, roughness, metalness, opacity].join('/'); let m = this.cache.get(key); if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent: opacity < 1, opacity, depthWrite: opacity === 1, envMapIntensity: .45, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide });
        this.cache.set(key, m);
        this.materials.add(m);
    } return m; }
    texture(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.textures.add(t); return t; }
    sign(title, sub, color = 0x384e43) { const c = document.createElement('canvas'); c.width = 768; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillRect(0, 0, 768, 256); x.strokeStyle = '#bfa371'; x.lineWidth = 3; x.strokeRect(12, 12, 744, 232); x.fillStyle = '#eee4cc'; x.textAlign = 'center'; x.font = '600 49px Microsoft YaHei'; x.fillText(title, 384, 118, 700); x.font = '21px Microsoft YaHei'; x.fillStyle = '#c9bc9e'; x.fillText(sub, 384, 183, 700); const m = new THREE.MeshBasicMaterial({ map: this.texture(c), toneMapped: false }); this.materials.add(m); return m; }
    floor(d) {
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const x = c.getContext('2d');
        x.fillStyle = '#ede9dc';
        x.fillRect(0, 0, 512, 512);
        if (d.floor === 'oak') {
            for (let row = 0; row < 8; row++) {
                const y = row * 64;
                x.fillStyle = row % 2 ? '#ddd7c5' : '#f2ecdc';
                x.fillRect(0, y, 512, 63);
                x.strokeStyle = 'rgba(145,127,94,.18)';
                x.lineWidth = 1;
                for (let i = 0; i < 3; i++) {
                    x.beginPath();
                    x.moveTo(0, y + 4 + i * 18);
                    x.bezierCurveTo(150, y + 15 + i * 4, 260, y - 3 + i * 6, 512, y + 6 + i * 5);
                    x.stroke();
                }
                x.fillStyle = '#b9b19e';
                x.fillRect((row % 3) * 160, y, 1, 64);
            }
        }
        else if (d.floor === 'terrazzo') {
            for (let i = 0; i < 2200; i++) {
                const px = (Math.sin(i * 78.23) * 9999 % 1 + 1) % 1 * 512, py = (Math.sin(i * 42.7) * 8765 % 1 + 1) % 1 * 512;
                x.fillStyle = ['#c7c2b5', '#ded6c6', '#9daba0', '#bbaa93'][i % 4];
                x.beginPath();
                x.ellipse(px, py, 1 + i % 3, .7 + i % 2, i, 0, Math.PI * 2);
                x.fill();
            }
        }
        else {
            const tile = d.floor === 'limestone' ? 256 : 128;
            x.strokeStyle = '#c6c5b8';
            x.lineWidth = d.floor === 'concrete' ? .4 : 2;
            for (let p = 0; p <= 512; p += tile) {
                x.beginPath();
                x.moveTo(p, 0);
                x.lineTo(p, 512);
                x.moveTo(0, p);
                x.lineTo(512, p);
                x.stroke();
            }
            if (d.floor === 'limestone') {
                x.strokeStyle = 'rgba(130,132,118,.12)';
                for (let i = 0; i < 22; i++) {
                    x.beginPath();
                    x.moveTo(0, i * 23);
                    x.bezierCurveTo(130, i * 23 + 20, 300, i * 22 - 15, 512, i * 22 + 15);
                    x.stroke();
                }
            }
        }
        const t = this.texture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        const m = new THREE.MeshStandardMaterial({ map: t, color: d.floorColor, roughness: d.floor === 'limestone' ? .42 : .72, metalness: .03, envMapIntensity: .35 });
        this.materials.add(m);
        return m;
    }
    dispose() { for (const m of this.materials)
        m.dispose(); for (const t of this.textures)
        t.dispose(); this.cache.clear(); this.materials.clear(); this.textures.clear(); }
}
export function buildShopShell(d, r) {
    const group = new THREE.Group();
    group.name = 'finished-shop-shell';
    const k = new Kit(), wall = r.mat(d.wall), trim = r.mat(d.wood), metal = r.mat(0x514f43, .45, .45), ceil = r.mat(0xf1eee3), glass = r.mat(0xd7e6e2, .16, .15, .12), accent = r.mat(d.accent);
    const w = d.w, depth = d.d, h = d.h, door = 2.05;
    k.add(scaleUV(new THREE.PlaneGeometry(w, depth).rotateX(-Math.PI / 2), w / 3, depth / 3), r.floor(d));
    k.box(w, .12, depth, r.mat(d.floorColor), 0, -.065, 0);
    k.box(w, h, .16, wall, 0, h / 2, -depth / 2);
    for (const s of [-1, 1]) {
        k.box(.16, h, depth, wall, s * w / 2, h / 2, 0);
        k.box(.05, .14, depth, metal, s * (w / 2 - .10), .07, 0);
        const ww = (w - door) / 2;
        k.box(ww, h, .035, glass, s * (door / 2 + ww / 2), h / 2, depth / 2);
        k.box(.065, h, .08, metal, s * door / 2, h / 2, depth / 2);
    }
    k.box(w, .14, depth, ceil, 0, h + .07, 0);
    k.box(w, .14, .05, metal, 0, .07, -depth / 2 + .10);
    k.box(w, .12, .12, metal, 0, h - .12, depth / 2);
    k.plane(2.1, 1.2, r.mat(d.accent, .9), 0, .008, depth / 2 - .45);
    // Wainscot, framed brand wall, recessed wall lighting and mounted art.
    k.box(w - .25, .78, .045, accent, 0, .46, -depth / 2 + .105);
    k.box(w - .3, .025, .05, metal, 0, .86, -depth / 2 + .11);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * .57, 7.8), .62), r.sign(d.name, d.style, d.accent));
    board.position.set(0, h - .39, -depth / 2 + .105);
    group.add(board);
    k.box(door, .20, .14, metal, 0, 2.86, depth / 2);
    const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .24), r.sign('安全出口 EXIT', '湖光壹号', 0x345b4d));
    exitSign.position.set(0, 2.86, depth / 2 - .081);
    exitSign.rotation.y = Math.PI;
    group.add(exitSign);
    for (const s of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), r.sign(s < 0 ? '精选日常' : '温暖邻里', d.style, d.accent));
        m.position.set(s * (w / 2 - .10), 1.85, depth * .28);
        m.rotation.y = -s * Math.PI / 2;
        group.add(m);
        k.box(.05, 1.46, 2.26, trim, s * (w / 2 - .06), 1.85, depth * .28);
    }
    const glow = new THREE.MeshStandardMaterial({ color: d.warmth, emissive: d.warmth, emissiveIntensity: 1.1 });
    r.materials.add(glow);
    for (const s of [-1, 1]) {
        k.box(w - .5, .025, .035, glow, 0, h - .11, s * (depth / 2 - .30));
        k.box(.035, .025, depth - .6, glow, s * (w / 2 - .30), h - .11, 0);
    }
    if (d.ceiling === 'slats')
        for (let x = -w / 2 + .5; x < w / 2; x += .48)
            k.box(.075, .18, depth - .7, trim, x, h - .11, 0);
    else if (d.ceiling === 'coffer')
        for (let x = -w / 2 + .6; x < w / 2; x += 2.4) {
            k.box(.12, .19, depth - .5, trim, x, h - .10, 0);
            for (let z = -depth / 2 + 1; z < depth / 2; z += 2.5)
                k.box(w - .5, .13, .10, trim, 0, h - .11, z);
        }
    else if (d.ceiling === 'floating') {
        for (const s of [-1, 1])
            k.box(w * .32, .10, depth * .68, ceil, s * w * .24, h - .16, 0);
    }
    else if (d.ceiling === 'vault') {
        for (let i = -2; i <= 2; i++)
            k.box(w - .6, .10, .25, trim, 0, h - .10 - Math.abs(i) * .025, i * depth * .16);
    }
    // Track spots, pendant shades, linear lamps and HVAC registers are physical fixtures.
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
            const x = sx * w * .28, z = sz * depth * .24;
            k.box(w * .27, .045, .06, metal, x, h - .13, z);
            for (let i = -1; i <= 1; i++) {
                k.cylinder(.045, .065, .13, 12, metal, x + i * .46, h - .23, z);
                k.cylinder(.044, .044, .012, 12, glow, x + i * .46, h - .30, z);
            }
            k.box(1.05, .045, .23, ceil, x, h - .035, z + .7);
            for (let i = 0; i < 8; i++)
                k.box(.012, .048, .18, metal, x - .45 + i * .13, h - .04, z + .7);
        }
    const lightCount = w * depth > 280 ? 4 : 3;
    for (let i = 0; i < lightCount; i++) {
        const light = new THREE.PointLight(d.warmth, w * depth > 280 ? 55 : 32, Math.max(w, depth) * 1.2, 2);
        light.position.set((i % 2 ? 1 : -1) * w * .27, h - .55, (i < 2 ? -1 : 1) * depth * .23);
        light.castShadow = false;
        group.add(light);
    }
    group.add(new THREE.HemisphereLight(0xfff8e9, 0x9da18c, 1.6));
    k.build(group, { castShadow: false, receiveShadow: false, name: 'shop-shell-batched' });
    return group;
}
export function buildShopFixtures(d, r) {
    const group = new THREE.Group(), kit = new Kit(), bays = [], wood = r.mat(d.wood, .62), white = r.mat(0xe7e4d6), accent = r.mat(d.accent), steel = r.mat(0xa7b0ac, .30, .75), dark = r.mat(0x34443e), glass = r.mat(0xc7dfda, .14, .10, .17), upholstery = r.mat(d.accent, .92), glow = r.mat(0xf3dbac, .4);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const sc = shadowCanvas.getContext('2d'), gradient = sc.createRadialGradient(64, 64, 5, 64, 64, 63);
    gradient.addColorStop(0, 'rgba(19,28,22,.18)');
    gradient.addColorStop(.55, 'rgba(19,28,22,.07)');
    gradient.addColorStop(1, 'rgba(19,28,22,0)');
    sc.fillStyle = gradient;
    sc.fillRect(0, 0, 128, 128);
    const contact = new THREE.MeshBasicMaterial({ map: r.texture(shadowCanvas), transparent: true, depthWrite: false, toneMapped: false });
    r.materials.add(contact);
    for (const f of d.fixtures)
        kit.plane(f.w * 1.12, f.d * 1.12, contact, f.x, .004, f.z, f.rotation);
    let bayIndex = 0;
    const addFixture = (f) => {
        const c = Math.cos(f.rotation), s = Math.sin(f.rotation), world = (x, z) => [f.x + x * c + z * s, f.z - x * s + z * c];
        const box = (w, h, dep, m, x = 0, y = h / 2, z = 0, ry = 0) => { const [a, b] = world(x, z); const geo = rounded(w, h, dep, Math.min(.025, w * .1, h * .1)); geo.rotateY(f.rotation + ry).translate(a, y, b); kit.add(geo, m); };
        const cyl = (rt, rb, h, m, x = 0, y = h / 2, z = 0) => { const [a, b] = world(x, z); kit.cylinder(rt, rb, h, 16, m, a, y, b); };
        const geometry = (geo, m, x = 0, y = 0, z = 0) => { const [a, b] = world(x, z); geo.rotateY(f.rotation).translate(a, y, b); kit.add(geo, m); };
        const bay = (x, y, z, w, dep, height, sections = f.sections, models, hanging = false) => { if (!sections.length)
            return; const [a, b] = world(x, z); bays.push({ id: f.id + '/bay/' + bayIndex++, fixture: f.id, x: a, y, z: b, w, d: dep, height, rotation: f.rotation, sections, models, hanging }); };
        const chair = (x, z, rot = 0) => { const cc = Math.cos(rot), ss = Math.sin(rot); const part = (w, h, dep, m, u, y, v) => box(w, h, dep, m, x + u * cc + v * ss, y, z - u * ss + v * cc, rot); part(.49, .10, .46, upholstery, 0, .46, 0); part(.49, .53, .08, upholstery, 0, .77, -.2); for (const a of [-1, 1])
            for (const b of [-1, 1])
                part(.045, .42, .045, wood, a * .17, .21, b * .16); };
        const cash = () => { box(f.w - .10, .94, f.d - .12, wood, 0, .47); box(f.w, .075, f.d, white, 0, 1.00); for (let i = 0; i < Math.floor(f.w / .17); i++)
            box(.026, .79, .028, accent, -f.w / 2 + .10 + i * .17, .47, f.d / 2 - .04); box(.35, .12, .30, dark, -f.w * .31, 1.10, -f.d * .10); box(.03, .20, .03, steel, -f.w * .31, 1.23, -f.d * .10); box(.40, .24, .045, dark, -f.w * .31, 1.39, -f.d * .13); box(.25, .12, .20, white, -f.w * .12, 1.10, f.d * .08); box(.14, .045, .20, accent, f.w * .02, 1.06, f.d * .19); bay(f.w * .28, 1.045, 0, f.w * .30, f.d * .60, .50); };
        const tabletop = (w, dep, h = .77, x = 0, z = 0) => { box(w, .075, dep, wood, x, h, z); for (const a of [-1, 1])
            for (const b of [-1, 1])
                cyl(.028, .04, h - .05, dark, x + a * (w / 2 - .15), (h - .05) / 2, z + b * (dep / 2 - .13)); };
        switch (f.type) {
            case 'shelf':
            case 'books':
            case 'gallery': {
                const levels = f.type === 'books' ? 5 : 4, dep = f.d - .08, h = f.type === 'gallery' ? 2.1 : 2.6;
                box(f.w, .055, dep, wood, 0, .05);
                for (const sign of [-1, 1])
                    box(.05, h, dep, steel, sign * (f.w / 2 - .035), h / 2);
                if (f.d < .8)
                    box(f.w, h, .04, wood, 0, h / 2, -dep / 2);
                else
                    for (const sign of [-1, 1])
                        box(.04, h, .04, steel, sign * (f.w / 2 - .04), h / 2, 0);
                for (let level = 0; level < levels; level++) {
                    const y = .35 + level * .49;
                    box(f.w - .03, .045, dep, wood, 0, y);
                    box(f.w - .1, .018, .018, steel, 0, y - .03, dep / 2);
                    bay(0, y + .025, 0, f.w - .16, dep - .09, .43);
                }
                break;
            }
            case 'coldcase':
            case 'pastry':
            case 'meatcase':
            case 'tank': {
                const cold = f.type === 'coldcase', tank = f.type === 'tank', h = cold ? 2.35 : 1.5;
                box(f.w - .08, .65, f.d - .10, accent, 0, .325);
                box(f.w, .08, f.d, steel, 0, .69);
                for (const sign of [-1, 1])
                    box(.045, h - .72, f.d, steel, sign * (f.w / 2 - .025), (h + .72) / 2);
                box(f.w, h - .72, .022, glass, 0, (h + .72) / 2, f.d / 2 - .018);
                box(f.w, .035, f.d, glass, 0, h);
                if (cold) {
                    for (let i = 0; i < Math.max(2, Math.ceil(f.w / 1.1)); i++) {
                        const x = -f.w / 2 + (i + .5) * f.w / Math.ceil(f.w / 1.1);
                        box(.025, .5, .025, steel, x + .20, 1.4, f.d / 2 - .02);
                    }
                    for (let i = 0; i < 3; i++) {
                        const y = .82 + i * .48;
                        box(f.w - .14, .035, f.d - .17, white, 0, y);
                        bay(0, y + .02, 0, f.w - .25, f.d - .26, .42);
                    }
                }
                else {
                    box(f.w - .18, .04, f.d - .20, tank ? r.mat(0xc6e5dd, .17, .04, .60) : white, 0, .87);
                    if (f.type === 'pastry') {
                        box(f.w - .16, .035, f.d - .18, glass, 0, 1.12);
                        bay(0, 1.145, 0, f.w - .26, f.d - .3, .30);
                        bay(0, .91, 0, f.w - .26, f.d - .3, .18);
                    }
                    else
                        bay(0, .905, 0, f.w - .26, f.d - .30, .48);
                    if (tank) {
                        for (let i = 0; i < 8; i++)
                            cyl(.025, .025, .025, glow, -f.w * .40 + i * f.w * .11, .92, -f.d * .35);
                        box(.06, .50, .055, steel, f.w * .44, 1.1, -f.d * .3);
                    }
                }
                break;
            }
            case 'produce':
            case 'flowerTier': {
                const flowers = f.type === 'flowerTier';
                box(f.w, .58, f.d, wood, 0, .29);
                box(f.w, .065, f.d, white, 0, .62);
                if (flowers) {
                    for (let i = 0; i < 2; i++) {
                        const y = .70 + i * .47, dep = f.d * (i ? .45 : .85), z = i ? -f.d * .20 : 0;
                        box(f.w - .08, .06, dep, wood, 0, y, z);
                        bay(0, y + .035, i ? z : f.d * .245, f.w - .24, i ? dep - .11 : f.d * .36 - .03, .65);
                    }
                }
                else {
                    for (const sign of [-1, 1])
                        box(.035, .14, f.d, wood, sign * (f.w / 2 - .02), .74);
                    box(f.w, .13, .035, wood, 0, .74, f.d / 2 - .015);
                    box(f.w, .13, .035, wood, 0, .74, -f.d / 2 + .015);
                    bay(0, .70, 0, f.w - .18, f.d - .18, .55);
                }
                break;
            }
            case 'cashier':
                cash();
                break;
            case 'coffeeBar':
            case 'teaBar':
            case 'prep':
            case 'tools': {
                box(f.w, .97, f.d, wood, 0, .485);
                box(f.w, .075, f.d, white, 0, 1.015);
                for (let i = 0; i < Math.floor(f.w / .35); i++)
                    box(.018, .74, .018, accent, -f.w / 2 + .1 + i * .35, .48, f.d / 2 - .015);
                box(.34, .23, .035, dark, f.w * .40, 1.35, -f.d * .14);
                box(.025, .25, .03, steel, f.w * .40, 1.18, -f.d * .14);
                if (f.type === 'coffeeBar') {
                    bay(-f.w * .15, 1.055, -f.d * .10, f.w * .65, f.d * .65, 1.1, ['equipment']);
                    bay(-f.w * .17, 1.055, f.d * .30, f.w * .62, f.d * .22, .35, ['retail']);
                }
                else if (f.type === 'teaBar') {
                    box(.55, .55, .44, accent, -f.w * .32, 1.32, -f.d * .1);
                    cyl(.19, .19, .035, steel, -f.w * .32, 1.19, f.d * .17);
                    box(.42, .33, .46, steel, -f.w * .16, 1.22, -f.d * .10);
                    for (let i = 0; i < 4; i++)
                        cyl(.07, .06, .20, white, -f.w * .40 + i * .16, 1.15, f.d * .29);
                    bay(f.w * .20, 1.055, 0, f.w * .36, f.d * .64, .65);
                }
                else if (f.type === 'prep') {
                    box(f.w * .30, .045, f.d * .55, wood, -f.w * .30, 1.07);
                    for (let i = 0; i < 2; i++) {
                        cyl(.18, .18, .03, dark, -f.w * .31 + i * .45, 1.10, -f.d * .05);
                    }
                    box(f.w * .35, .12, f.d * .65, steel, -f.w * .27, 2.50);
                    bay(f.w * .21, 1.055, 0, f.w * .37, f.d * .68, .60);
                }
                else {
                    box(f.w, .95, .05, accent, 0, 1.65, -f.d * .44);
                    for (let i = 0; i < 8; i++) {
                        box(.05, .31, .025, steel, -f.w * .37 + i * f.w * .1, 1.5, -f.d * .40);
                        box(.10, .04, .035, dark, -f.w * .37 + i * f.w * .1, 1.65, -f.d * .39);
                    }
                    bay(0, 1.055, 0, f.w - .3, f.d * .65, .65);
                }
                break;
            }
            case 'table2':
            case 'table4':
            case 'reading': {
                const reading = f.type === 'reading', four = f.type === 'table4', w = four ? 1.50 : reading ? 2.35 : 1.1, dep = four ? .85 : reading ? .85 : .70;
                tabletop(w, dep);
                if (four || reading) {
                    for (const a of [-1, 1])
                        for (const b of [-1, 1])
                            chair(a * (reading ? .70 : .43), b * .86, b > 0 ? Math.PI : 0);
                }
                else
                    for (const sign of [-1, 1])
                        chair(sign * .96, 0, -sign * Math.PI / 2);
                if (reading) {
                    cyl(.11, .11, .025, steel, -w * .38, .83, 0);
                    cyl(.018, .018, .49, steel, -w * .38, 1.08, 0);
                    cyl(.06, .17, .20, accent, -w * .38, 1.38, 0);
                    bay(.32, .81, 0, 1.0, .55, .5, ['books']);
                }
                else {
                    for (const a of [-1, 1]) {
                        cyl(.12, .12, .012, white, a * .28, .82, 0);
                        cyl(.035, .03, .10, glass, a * .28, .88, .20);
                    }
                    box(.09, .12, .06, wood, 0, .87, 0);
                }
                break;
            }
            case 'sofa':
            case 'waiting': {
                if (f.type === 'sofa') {
                    box(f.w - .2, .25, .70, wood, 0, .22, -.32);
                    box(f.w - .22, .24, .73, upholstery, 0, .46, -.32);
                    box(f.w - .2, .63, .18, upholstery, 0, .74, -.63);
                    for (const sign of [-1, 1])
                        box(.15, .60, .75, wood, sign * (f.w / 2 - .10), .46, -.32);
                    for (let i = 0; i < 3; i++)
                        box(.60, .10, .60, upholstery, -f.w * .30 + i * f.w * .30, .63, -.29);
                    tabletop(Math.min(f.w * .5, 1.6), .55, .43, 0, .42);
                }
                else {
                    for (let i = 0; i < 3; i++)
                        chair(-.80 + i * .80, -.20);
                    box(2.6, .08, .12, steel, 0, .24, -.1);
                }
                break;
            }
            case 'oven': {
                box(f.w, .10, f.d, steel, 0, .06);
                box(f.w - .10, 1.9, f.d - .1, steel, 0, 1.04);
                for (let i = 0; i < 3; i++) {
                    box(f.w - .30, .48, .035, dark, 0, .48 + i * .53, f.d / 2 - .025);
                    box(f.w - .50, .30, .025, glass, 0, .48 + i * .53, f.d / 2 - .003);
                    box(f.w - .65, .035, .065, steel, 0, .64 + i * .53, f.d / 2 - .015);
                }
                for (let i = 0; i < 3; i++)
                    cyl(.045, .045, .02, dark, f.w * .33, 1.5 + i * .13, f.d / 2 - .005);
                break;
            }
            case 'wrap': {
                tabletop(f.w * .82, f.d * .65, .86);
                for (let i = 0; i < 5; i++)
                    cyl(.04, .04, .35, i % 2 ? wood : accent, -f.w * .30 + i * .15, 1.04, -f.d * .15);
                box(.26, .025, .25, white, -f.w * .20, .915, 0);
                bay(f.w * .13, .905, 0, f.w * .42, f.d * .50, .65);
                break;
            }
            case 'petNook': {
                box(f.w, .065, f.d, wood, 0, .035);
                bay(0, .07, 0, f.w - .25, f.d - .25, 1.8, ['habitat']);
                break;
            }
            case 'groomBath': {
                const w = f.w * .75, dep = f.d * .55;
                box(w, .10, dep, steel, 0, .63, -.15);
                for (const sign of [-1, 1]) {
                    box(.06, .50, dep, steel, sign * w / 2, .90, -.15);
                    box(w, .5, .06, steel, 0, .9, -.15 + sign * dep / 2);
                }
                for (const sx of [-1, 1])
                    for (const sz of [-1, 1])
                        cyl(.035, .04, .6, steel, sx * w * .42, .30, -.15 + sz * dep * .4);
                cyl(.027, .027, 1.4, steel, -w * .4, 1.35, -dep * .4);
                const hose = new THREE.TorusGeometry(.25, .012, 6, 24, Math.PI * 1.5);
                hose.rotateY(Math.PI / 2);
                geometry(hose, dark, -w * .4, 1.25, -dep * .4);
                box(w * .55, .04, .70, wood, 0, .32, f.d * .24);
                break;
            }
            case 'groomTable': {
                tabletop(f.w * .63, f.d * .48, .88);
                box(f.w * .63, .03, f.d * .48, upholstery, 0, .94);
                cyl(.025, .025, 1.70, steel, -f.w * .30, .85, -f.d * .2);
                box(f.w * .45, .035, .035, steel, -f.w * .08, 1.73, -f.d * .2);
                geometry(new THREE.TorusGeometry(.11, .012, 6, 20), dark, f.w * .10, 1.40, -f.d * .2);
                break;
            }
            case 'washer': {
                const count = Math.max(2, Math.floor(f.w / 1.25));
                for (let i = 0; i < count; i++) {
                    const x = -f.w / 2 + (i + .5) * f.w / count, bw = f.w / count - .10;
                    box(bw, 1.55, f.d - .1, white, x, .80);
                    const drum = new THREE.CylinderGeometry(.33, .33, .045, 24);
                    drum.rotateX(Math.PI / 2);
                    geometry(drum, dark, x, .80, f.d / 2 - .025);
                    const rim = new THREE.TorusGeometry(.34, .025, 8, 28);
                    geometry(rim, steel, x, .80, f.d / 2 - .01);
                    box(bw * .40, .12, .025, dark, x - .1, 1.40, f.d / 2 - .02);
                    cyl(.045, .045, .025, steel, x + bw * .30, 1.41, f.d / 2 - .02);
                }
                break;
            }
            case 'garmentRail': {
                for (const sign of [-1, 1]) {
                    cyl(.025, .035, 1.9, steel, sign * (f.w / 2 - .1), .95);
                    box(.35, .05, f.d, steel, sign * (f.w / 2 - .1), .04);
                }
                box(f.w - .14, .04, .04, steel, 0, 1.86);
                box(f.w - .1, .045, f.d * .8, wood, 0, .20);
                bay(0, 1.84, 0, f.w - .28, f.d - .13, .60, ['retail'], ['shirt'], true);
                bay(0, .23, 0, f.w - .28, f.d - .18, .50, ['retail'], ['linen', 'detergent']);
                break;
            }
            case 'locker': {
                const cols = Math.max(3, Math.floor(f.w / .66)), cw = f.w / cols;
                box(f.w, 2.25, f.d, accent, 0, 1.125);
                for (let row = 0; row < 3; row++)
                    for (let col = 0; col < cols; col++) {
                        const x = -f.w / 2 + (col + .5) * cw, y = .42 + row * .70;
                        box(cw - .03, .65, .025, white, x, y, f.d / 2 - .005);
                        box(.055, .10, .018, steel, x + cw * .30, y, f.d / 2 + .012);
                    }
                box(.28, .44, .035, dark, 0, 1.2, f.d / 2 + .025);
                break;
            }
            case 'desk': {
                tabletop(f.w * .62, .80, .77);
                chair(0, -.68, 0);
                chair(0, .74, Math.PI);
                box(.37, .24, .025, dark, -f.w * .17, 1.03, -.08);
                box(.025, .18, .025, steel, -f.w * .17, .88, -.08);
                box(.40, .025, .15, dark, -f.w * .17, .83, .16);
                bay(f.w * .16, .81, 0, f.w * .25, .52, .6);
                break;
            }
            case 'exam': {
                const x = -f.w * .20;
                box(1.10, .15, 2.05, steel, x, .55);
                box(1.02, .13, 1.98, white, x, .69);
                box(.85, .10, .38, upholstery, x, .81, -.66);
                for (const a of [-1, 1])
                    for (const b of [-1, 1])
                        cyl(.03, .035, .50, steel, x + a * .43, .26, b * .80);
                box(.66, .08, .65, steel, f.w * .28, .88);
                cyl(.03, .04, .8, steel, f.w * .28, .44);
                box(.35, .22, .28, white, f.w * .28, 1.04);
                box(.24, .10, .025, accent, f.w * .28, 1.10, .15);
                break;
            }
            case 'baskets': {
                for (let i = 0; i < 2; i++) {
                    const x = -f.w * .24 + i * f.w * .48;
                    box(.72, .30, .62, accent, x, .60);
                    for (const a of [-1, 1])
                        for (const b of [-1, 1]) {
                            cyl(.05, .05, .10, dark, x + a * .25, .1, b * .22);
                            box(.025, .44, .025, steel, x + a * .27, .32, b * .24);
                        }
                    box(.65, .03, .035, steel, x, .92, -.28);
                    for (let j = 0; j < 6; j++)
                        box(.022, .29, .62, steel, x - .30 + j * .12, .60);
                }
                break;
            }
            case 'planter': {
                cyl(.21, .16, .40, accent, 0, .20);
                cyl(.19, .19, .025, r.mat(0x4f5940), 0, .40);
                for (let i = 0; i < 7; i++) {
                    const t = i * 2.4, x = Math.cos(t) * .17, z = Math.sin(t) * .17;
                    cyl(.006, .008, .54, wood, x * .3, .65, z * .3);
                    const leaf = new THREE.SphereGeometry(.12, 12, 8);
                    leaf.scale(.45, 1.5, .22).rotateZ(.4).rotateY(t);
                    geometry(leaf, r.mat(i % 2 ? 0x78916b : 0x507354, .86), x, .79 + (i % 3) * .11, z);
                }
                break;
            }
            case 'bin': {
                cyl(.17, .15, .55, steel, 0, .275);
                cyl(.17, .17, .025, dark, 0, .56);
                box(.12, .025, .10, accent, 0, .576, .02);
                for (const sign of [-1, 1])
                    box(.025, .07, .015, accent, sign * .05, .34, f.d * .38);
                break;
            }
            case 'storage': {
                box(f.w, 2.2, f.d, wood, 0, 1.1);
                for (const sign of [-1, 1]) {
                    box(f.w * .46, 2.10, .025, accent, sign * f.w * .25, 1.1, f.d / 2 - .02);
                    box(.018, .30, .025, steel, sign * .08, 1.15, f.d / 2 - .003);
                }
                break;
            }
        }
        if (f.sections.length) {
            const width = Math.min(f.w * .8, 2.4), y = Math.min(d.h - .35, 2.70);
            const label = new THREE.Mesh(new THREE.PlaneGeometry(width, .36), r.sign(f.title, 'HUGUANG · SELECT', d.accent));
            const [x, z] = world(0, -f.d * .25);
            label.position.set(x, y, z);
            label.rotation.y = f.rotation;
            group.add(label);
            if (f.d >= .8) {
                const back = new THREE.Mesh(label.geometry.clone(), label.material);
                const [bx, bz] = world(0, -f.d * .25 - .045);
                back.position.set(bx, y, bz);
                back.rotation.y = f.rotation + Math.PI;
                group.add(back);
            }
            box(width + .045, .405, .035, steel, 0, y, -f.d * .25 - .022);
            for (const s of [-1, 1])
                cyl(.008, .008, d.h - y - .20, steel, s * width * .38, (d.h + y + .20) / 2, -f.d * .25);
        }
    };
    for (const f of d.fixtures)
        addFixture(f);
    kit.build(group, { castShadow: false, receiveShadow: false, name: 'bespoke-shop-furniture-batched' });
    return { group, bays };
}
