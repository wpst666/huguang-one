import * as THREE from 'three';
import { buildDetailedGood } from './DetailedGoods.js';
const matCache = new Map();
function mat(color, roughness = 0.62, metalness = 0) {
    const key = `${color}-${roughness}-${metalness}`;
    const hit = matCache.get(key);
    if (hit)
        return hit;
    const value = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    matCache.set(key, value);
    return value;
}
const labelCache = new Map();
function labelTexture(product) {
    const hit = labelCache.get(product.id);
    if (hit)
        return hit;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const bg = '#' + product.color.toString(16).padStart(6, '0');
    const accent = '#' + product.accent.toString(16).padStart(6, '0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 20);
    ctx.fillRect(0, 236, 512, 20);
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 42, 476, 168);
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.textAlign = 'center';
    ctx.font = '700 54px "Microsoft YaHei", sans-serif';
    ctx.fillText(product.name, 256, 132);
    ctx.font = '400 25px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.fillText('HUGUANG ONE · ' + product.category.toUpperCase(), 256, 180);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    labelCache.set(product.id, texture);
    return texture;
}
function label(product, w, h) {
    if (product.id.startsWith('proto-')) {
        const empty = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
        empty.visible = false;
        return empty;
    }
    const material = new THREE.MeshBasicMaterial({ map: labelTexture(product), toneMapped: false });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
}
const fishTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#6d8992');
    gradient.addColorStop(.35, '#c7d8d8');
    gradient.addColorStop(.62, '#eef5f0');
    gradient.addColorStop(1, '#9bb0b3');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(66,101,108,.10)';
    ctx.lineWidth = 1;
    for (let row = 0; row < 18; row += 1)
        for (let col = 0; col < 34; col += 1) {
            ctx.beginPath();
            ctx.arc(col * 15 + (row % 2) * 7, row * 14 + 8, 4.5, .2, Math.PI - .2);
            ctx.stroke();
        }
    ctx.strokeStyle = 'rgba(255,255,255,.30)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(25, 168);
    ctx.bezierCurveTo(160, 182, 330, 178, 490, 158);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52,86,94,.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 124);
    ctx.bezierCurveTo(180, 136, 310, 132, 470, 116);
    ctx.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
})();
function add(mesh, group, x = 0, y = 0, z = 0) {
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
}
/** 商品级几何：先有形，再有包装/标签，避免所有东西都是方块。 */
export function createProductModel(product) {
    const detailed = buildDetailedGood(product);
    if (detailed) {
        detailed.userData.productId = product.id;
        return detailed;
    }
    const group = new THREE.Group();
    group.name = `product-${product.id}`;
    const main = mat(product.color, 0.48, 0.02);
    const accent = mat(product.accent, 0.38, 0.12);
    const dark = mat(0x2d3632, 0.55);
    const paper = mat(0xf4eddc, 0.9);
    const count = (n) => Math.min(1.35, 0.78 + n * 0.07);
    const s = count(product.price > 100 ? 1.2 : 0.9);
    switch (product.model) {
        case 'bottle': {
            const points = [[0, 0], [.115, 0], [.13, .04], [.13, .42], [.105, .48], [.055, .52], [.05, .68], [.065, .70]];
            const body = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24), main);
            add(body, group);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .07, 20), accent), group, 0, .73);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.068, .068, .025, 20), dark), group, 0, .77);
            const tag = label(product, .23, .14);
            tag.position.set(0, .31, .132);
            group.add(tag);
            break;
        }
        case 'cup': {
            const profile = [[0, 0], [.135, 0], [.15, .04], [.148, .16], [.13, .22], [.126, .235]];
            add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 28), main), group);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.118, .118, .012, 28), mat(0x4b2d1f, .25)), group, 0, .196);
            const handle = new THREE.Mesh(new THREE.TorusGeometry(.075, .017, 10, 22, Math.PI * 1.45), main);
            handle.rotation.y = Math.PI / 2;
            handle.position.set(-.15, .13, 0);
            group.add(handle);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.19, .205, .018, 28), paper), group, 0, .008);
            const tag = label(product, .15, .08);
            tag.position.set(.09, .10, .145);
            group.add(tag);
            break;
        }
        case 'bread': {
            const loaf = new THREE.Mesh(new THREE.SphereGeometry(.26, 22, 14), main);
            loaf.scale.set(1.55, .62, .78);
            group.add(loaf);
            add(new THREE.Mesh(new THREE.CapsuleGeometry(.045, .24, 6, 12), accent), group, 0, .16, 0)
                .rotation.z = Math.PI / 2;
            for (let i = -2; i <= 2; i += 1) {
                const score = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, .32), accent);
                score.position.set(i * .11, .23, 0);
                score.rotation.y = .45;
                group.add(score);
            }
            const tag = label(product, .28, .09);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(0, .245, .26);
            group.add(tag);
            break;
        }
        case 'cake': {
            add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .22, 28), main), group, 0, .12);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.225, .225, .05, 28), paper), group, 0, .265);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .04, 28), accent), group, 0, .30);
            for (let i = 0; i < 5; i += 1) {
                const a = (i / 5) * Math.PI * 2;
                add(new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 7), mat(0xb54f45, .35)), group, Math.cos(a) * .12, .33, Math.sin(a) * .12);
            }
            const tag = label(product, .20, .1);
            tag.position.set(0, .18, .24);
            group.add(tag);
            break;
        }
        case 'flower': {
            const stem = mat(0x4f7843, .85);
            const bouquet = product.price > 60;
            const stems = bouquet ? 5 : 2;
            for (let i = 0; i < stems; i += 1) {
                const a = (i / stems) * Math.PI * 2;
                const sx = Math.cos(a) * .05, sz = Math.sin(a) * .05;
                add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, .52, 6), stem), group, sx, .26, sz);
                const head = new THREE.Group();
                head.position.set(sx + Math.cos(a) * .04, .54 + (i % 2) * .06, sz + Math.sin(a) * .04);
                for (let p = 0; p < 7; p += 1) {
                    const pa = (p / 7) * Math.PI * 2;
                    const petal = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), main);
                    petal.scale.set(1, .55, .65);
                    petal.position.set(Math.cos(pa) * .06, 0, Math.sin(pa) * .06);
                    head.add(petal);
                }
                head.add(new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), accent));
                group.add(head);
                const leaf = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 5), stem);
                leaf.scale.set(1.8, .25, .7);
                leaf.position.set(sx + .04, .28, sz);
                leaf.rotation.z = .6;
                group.add(leaf);
            }
            if (bouquet) {
                const wrap = new THREE.Mesh(new THREE.ConeGeometry(.20, .34, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: .8, side: THREE.DoubleSide }));
                wrap.position.y = .18;
                group.add(wrap);
                group.add(new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 16), accent));
            }
            const tag = label(product, .16, .10);
            tag.position.set(0, .14, .17);
            group.add(tag);
            break;
        }
        case 'fruit': {
            const fruit = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), main);
            fruit.scale.set(1.15, .92, 1);
            group.add(fruit);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, .09, 6), mat(0x5e4932, .9)), group, 0, .17, 0);
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(.10, 10, 6), mat(0x5d8b4e, .85));
            leaf.scale.set(1.6, .18, .7);
            leaf.position.set(.07, .20, .02);
            leaf.rotation.z = -.5;
            group.add(leaf);
            const tag = label(product, .16, .09);
            tag.position.set(0, .10, .17);
            group.add(tag);
            break;
        }
        case 'book': {
            add(new THREE.Mesh(new THREE.BoxGeometry(.34, .48, .075), main), group, 0, .24);
            add(new THREE.Mesh(new THREE.BoxGeometry(.29, .43, .055), paper), group, .012, .24, 0);
            add(new THREE.Mesh(new THREE.BoxGeometry(.025, .48, .078), accent), group, -.16, .24, 0);
            const tag = label(product, .24, .12);
            tag.position.set(.02, .27, .041);
            group.add(tag);
            break;
        }
        case 'pet': {
            add(new THREE.Mesh(new THREE.BoxGeometry(.36, .42, .20), main), group, 0, .21);
            add(new THREE.Mesh(new THREE.BoxGeometry(.37, .06, .21), accent), group, 0, .44);
            const handle = new THREE.Mesh(new THREE.TorusGeometry(.10, .012, 8, 18), dark);
            handle.position.set(0, .48, 0);
            group.add(handle);
            const tag = label(product, .26, .16);
            tag.position.set(0, .25, .102);
            group.add(tag);
            break;
        }
        case 'vegetable': {
            add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .20, 7), mat(0x6f8f50, .85)), group, 0, .10);
            for (let i = 0; i < 6; i += 1) {
                const a = (i / 6) * Math.PI * 2;
                const leaf = new THREE.Mesh(new THREE.SphereGeometry(.16, 9, 6), main);
                leaf.scale.set(.55, .22, .95);
                leaf.position.set(Math.cos(a) * .07, .24 + (i % 2) * .04, Math.sin(a) * .07);
                leaf.rotation.set(.45, a, 0);
                group.add(leaf);
            }
            const tag = label(product, .16, .09);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(0, .27, .12);
            group.add(tag);
            break;
        }
        case 'meat': {
            const tray = new THREE.Mesh(new THREE.BoxGeometry(.34, .07, .25), mat(0xe7e1d4, .8));
            tray.position.y = .035;
            group.add(tray);
            const cut = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), main);
            cut.scale.set(1.25, .42, .85);
            cut.position.y = .13;
            group.add(cut);
            for (let i = 0; i < 3; i += 1) {
                const fat = new THREE.Mesh(new THREE.BoxGeometry(.22, .018, .025), accent);
                fat.position.set(-.02, .18, -.06 + i * .06);
                group.add(fat);
            }
            const tag = label(product, .18, .09);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(0, .20, .10);
            group.add(tag);
            break;
        }
        case 'fish': {
            // Side-profile fish: tapered body, forked caudal fin, dorsal/pectoral fins, gill and mouth.
            const fishMat = new THREE.MeshStandardMaterial({ map: fishTexture, color: 0xffffff, roughness: .30, metalness: .20 });
            const finMat = new THREE.MeshStandardMaterial({ map: fishTexture, color: 0x9aaeb1, roughness: .38, metalness: .10, side: THREE.DoubleSide });
            const bodyShape = new THREE.Shape();
            bodyShape.moveTo(-.38, .04);
            bodyShape.bezierCurveTo(-.30, .20, -.10, .30, .08, .29);
            bodyShape.bezierCurveTo(.22, .28, .34, .20, .38, .10);
            bodyShape.bezierCurveTo(.34, .01, .24, -.04, .08, -.05);
            bodyShape.bezierCurveTo(-.12, -.06, -.28, -.02, -.38, .04);
            const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: .12, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .018, bevelThickness: .018 });
            bodyGeo.translate(0, 0, -.06);
            const body = new THREE.Mesh(bodyGeo, fishMat);
            body.position.y = .16;
            group.add(body);
            // Forked tail, two lobes, root exactly at the narrow caudal peduncle.
            for (const direction of [1, -1]) {
                const lobe = new THREE.Shape();
                lobe.moveTo(0, 0);
                lobe.lineTo(-.22, .19 * direction);
                lobe.lineTo(-.12, .02 * direction);
                lobe.closePath();
                const tail = new THREE.Mesh(new THREE.ExtrudeGeometry(lobe, { depth: .045, bevelEnabled: true, bevelSegments: 2, bevelSize: .008, bevelThickness: .008 }), finMat);
                tail.position.set(-.38, .20, -.0225);
                group.add(tail);
            }
            // Dorsal and pelvic fins.
            const dorsalShape = new THREE.Shape();
            dorsalShape.moveTo(-.18, .27);
            dorsalShape.lineTo(-.06, .44);
            dorsalShape.lineTo(.10, .28);
            dorsalShape.closePath();
            const dorsal = new THREE.Mesh(new THREE.ExtrudeGeometry(dorsalShape, { depth: .025, bevelEnabled: true, bevelSegments: 1, bevelSize: .006, bevelThickness: .006 }), finMat);
            dorsal.position.set(0, .16, -.0125);
            group.add(dorsal);
            const pelvicShape = new THREE.Shape();
            pelvicShape.moveTo(-.09, -.04);
            pelvicShape.lineTo(-.02, -.14);
            pelvicShape.lineTo(.05, -.04);
            pelvicShape.closePath();
            const pelvic = new THREE.Mesh(new THREE.ExtrudeGeometry(pelvicShape, { depth: .022, bevelEnabled: true, bevelSegments: 1, bevelSize: .005, bevelThickness: .005 }), finMat);
            pelvic.position.set(0, .16, -.011);
            group.add(pelvic);
            // Pectoral fin, gill line, eye and mouth.
            const pectoralShape = new THREE.Shape();
            pectoralShape.moveTo(0, 0);
            pectoralShape.lineTo(.11, -.08);
            pectoralShape.lineTo(.13, .02);
            pectoralShape.closePath();
            const pectoral = new THREE.Mesh(new THREE.ExtrudeGeometry(pectoralShape, { depth: .018, bevelEnabled: true, bevelSegments: 1, bevelSize: .004, bevelThickness: .004 }), finMat);
            pectoral.position.set(.12, .18, .065);
            group.add(pectoral);
            const gill = new THREE.Mesh(new THREE.TorusGeometry(.10, .006, 6, 18, Math.PI * .9), mat(0x708b8e, .45));
            gill.rotation.z = -.35;
            gill.position.set(.20, .17, .072);
            group.add(gill);
            for (const z of [.068, -.068]) {
                const sclera = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 7), mat(0xf1eee2, .35));
                sclera.position.set(.295, .215, z);
                group.add(sclera);
                const pupil = new THREE.Mesh(new THREE.SphereGeometry(.010, 8, 6), mat(0x151b1a, .25));
                pupil.position.set(.314, .218, z > 0 ? z + .005 : z - .005);
                group.add(pupil);
            }
            const mouth = new THREE.Mesh(new THREE.TorusGeometry(.024, .005, 6, 12, Math.PI), mat(0x7b8f91, .5));
            mouth.rotation.y = Math.PI / 2;
            mouth.position.set(.375, .10, 0);
            group.add(mouth);
            const lip = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 5), mat(0x6f7d7d, .55));
            lip.scale.set(1.2, .55, .9);
            lip.position.set(.392, .10, 0);
            group.add(lip);
            // Ice bed and price tag.
            const ice = new THREE.Mesh(new THREE.BoxGeometry(.78, .035, .28), mat(0xe9f3f1, .32, .05));
            ice.position.set(-.02, .02, 0);
            group.add(ice);
            for (let i = 0; i < 6; i += 1) {
                const cube = new THREE.Mesh(new THREE.BoxGeometry(.07 + (i % 2) * .025, .045, .055), mat(0xf2fbf8, .25, .05));
                cube.position.set(-.30 + (i % 3) * .28, .055, i < 3 ? -.08 : .08);
                group.add(cube);
            }
            const tag = label(product, .22, .10);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(.02, .045, .17);
            group.add(tag);
            break;
        }
        case 'shrimp': {
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(.18, .11, 0), new THREE.Vector3(.10, .14, .03),
                new THREE.Vector3(.01, .15, .02), new THREE.Vector3(-.06, .12, -.03),
                new THREE.Vector3(-.12, .09, -.02),
            ]);
            const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .052, 8, false), main);
            group.add(body);
            for (let i = 0; i < 4; i += 1) {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(.058 - i * .004, .008, 6, 14), accent);
                ring.rotation.y = Math.PI / 2;
                ring.position.set(.14 - i * .075, .12 + Math.sin(i) * .01, 0);
                group.add(ring);
            }
            for (let i = 0; i < 3; i += 1) {
                const fan = new THREE.Mesh(new THREE.ConeGeometry(.07, .12, 5), accent);
                fan.rotation.z = -Math.PI / 2 + (i - 1) * .35;
                fan.position.set(-.18, .085 + (i % 2) * .02, (i - 1) * .035);
                group.add(fan);
            }
            for (let i = 0; i < 4; i += 1) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(.006, .004, .16, 4), mat(0xc58a72, .75));
                leg.position.set(.1 - i * .055, .06, .06);
                leg.rotation.x = .5;
                group.add(leg);
            }
            const head = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 8), main);
            head.scale.set(1.15, .85, .9);
            head.position.set(.16, .13, 0);
            group.add(head);
            const rostrum = new THREE.Mesh(new THREE.ConeGeometry(.035, .15, 6), accent);
            rostrum.rotation.z = -Math.PI / 2;
            rostrum.position.set(.27, .14, 0);
            group.add(rostrum);
            for (const z of [.045, -.045]) {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(.015, 8, 6), mat(0x1a2221, .3));
                eye.position.set(.205, .17, z);
                group.add(eye);
                const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.004, .002, .28, 4), mat(0xb98570, .7));
                antenna.position.set(.30, .18, z);
                antenna.rotation.z = -.9;
                antenna.rotation.x = z > 0 ? .25 : -.25;
                group.add(antenna);
            }
            const ice = new THREE.Mesh(new THREE.BoxGeometry(.48, .02, .24), mat(0xe9f3f1, .3, .05));
            ice.position.y = .01;
            group.add(ice);
            const tag = label(product, .16, .08);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(.02, .025, .13);
            group.add(tag);
            break;
        }
        case 'yogurt': {
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(.12, .10, .25, 18), main);
            cup.position.y = .125;
            group.add(cup);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.125, .125, .012, 18), accent), group, 0, .255);
            const tag = label(product, .16, .12);
            tag.position.set(0, .15, .126);
            group.add(tag);
            break;
        }
        case 'oil': {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .42, 18), main);
            body.position.y = .21;
            group.add(body);
            add(new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, .12, 12), accent), group, 0, .48);
            const tag = label(product, .18, .16);
            tag.position.set(0, .24, .122);
            group.add(tag);
            break;
        }
        case 'rice': {
            const bag = new THREE.Mesh(new THREE.BoxGeometry(.36, .48, .18), main);
            bag.position.y = .24;
            group.add(bag);
            add(new THREE.Mesh(new THREE.BoxGeometry(.37, .05, .19), accent), group, 0, .47);
            const tag = label(product, .24, .20);
            tag.position.set(0, .25, .095);
            group.add(tag);
            break;
        }
        case 'egg': {
            const carton = new THREE.Mesh(new THREE.BoxGeometry(.38, .10, .28), paper);
            carton.position.y = .05;
            group.add(carton);
            for (let i = 0; i < 6; i += 1) {
                const egg = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 7), main);
                egg.scale.set(1, 1.25, 1);
                egg.position.set(-.12 + (i % 3) * .12, .12, -.06 + Math.floor(i / 3) * .12);
                group.add(egg);
            }
            const tag = label(product, .18, .09);
            tag.rotation.x = -Math.PI / 2;
            tag.position.set(0, .17, .12);
            group.add(tag);
            break;
        }
        case 'cheese': {
            const wedge = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .14, 16, 1, false, 0, Math.PI * .7), main);
            wedge.rotation.x = Math.PI / 2;
            wedge.position.y = .12;
            group.add(wedge);
            for (let i = 0; i < 4; i += 1)
                add(new THREE.Mesh(new THREE.SphereGeometry(.022, 7, 5), accent), group, .03 + i * .04, .15 + i * .02, .10);
            const tag = label(product, .16, .08);
            tag.position.set(0, .04, .19);
            group.add(tag);
            break;
        }
        case 'gift':
        default: {
            add(new THREE.Mesh(new THREE.BoxGeometry(.38, .28, .30), main), group, 0, .14);
            add(new THREE.Mesh(new THREE.BoxGeometry(.40, .04, .32), accent), group, 0, .28);
            add(new THREE.Mesh(new THREE.BoxGeometry(.05, .28, .32), accent), group, 0, .14, 0);
            add(new THREE.Mesh(new THREE.BoxGeometry(.11, .05, .11), accent), group, .05, .31, 0);
            const tag = label(product, .20, .12);
            tag.position.set(0, .15, .16);
            group.add(tag);
            break;
        }
    }
    group.scale.setScalar(product.model === 'fish' ? s * .72 : s);
    group.userData.productId = product.id;
    return group;
}
export function disposeProductModels() {
    for (const material of matCache.values())
        material.dispose();
    matCache.clear();
    for (const texture of labelCache.values())
        texture.dispose();
    labelCache.clear();
}
