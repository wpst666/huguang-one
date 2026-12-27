import * as THREE from 'three';
const materials = new Map();
function material(color, roughness = .55, metalness = 0, opacity = 1) { const key = [color, roughness, metalness, opacity].join('/'); let m = materials.get(key); if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    materials.set(key, m);
} return m; }
export function rounded(w, h, d, r = .025) { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; }
/** SKU-specific forms. Only the active room requests prototypes, never all 23 interiors. */
export function buildDetailedGood(p) {
    const g = new THREE.Group(), a = material(p.color, .48, .02), b = material(p.accent, .48, .05), ivory = material(0xece5d5, .8), steel = material(0xa8b1af, .26, .8), dark = material(0x293a37, .48), green = material(0x5d8253, .85), glass = material(0xd8ece9, .12, .05, .24);
    const mesh = (geo, m, x = 0, y = 0, z = 0, ry = 0) => { const v = new THREE.Mesh(geo, m); v.position.set(x, y, z); v.rotation.y = ry; g.add(v); return v; };
    const box = (w, h, d, m, x = 0, y = h / 2, z = 0) => mesh(rounded(w, h, d, Math.min(.02, w * .1, h * .1)), m, x, y, z);
    const cyl = (rt, rb, h, m, x = 0, y = h / 2, z = 0, n = 18) => mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, x, y, z);
    const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = mesh(new THREE.SphereGeometry(r, 14, 9), m, x, y, z); q.scale.set(sx, sy, sz); return q; };
    const tube = (points, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(v[0], v[1], v[2]))), 20, r, 6, false), m);
    const torus = (r, t, m, x, y, z, rx = 0) => { const q = mesh(new THREE.TorusGeometry(r, t, 7, 24), m, x, y, z); q.rotation.x = rx; return q; };
    const profile = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24), m);
    const variant = p.variant ?? p.id;
    switch (p.model) {
        case 'bottle':
        case 'shampoo':
        case 'detergent':
        case 'sealedDrink': {
            const pump = p.model === 'shampoo' || p.model === 'detergent', drink = p.model === 'sealedDrink';
            profile([[0, 0], [.11, 0], [.125, .035], [.12, .35], [.095, .41], [.045, .46], [.04, .53]], glass);
            cyl(.106, .108, .32, a, 0, .18);
            cyl(.047, .047, .09, b, 0, .51);
            torus(.048, .008, ivory, 0, .47, 0, Math.PI / 2);
            if (pump) {
                cyl(.015, .015, .12, steel, 0, .60);
                box(.15, .035, .04, dark, .045, .66);
            }
            else if (drink) {
                cyl(.135, .13, .03, b, 0, .44);
                tube([[.04, .45, 0], [.04, .68, 0], [.1, .73, 0]], .008, dark);
            }
            else {
                for (let i = 0; i < 12; i++) {
                    const t = i / 12 * Math.PI * 2;
                    box(.008, .06, .012, b, Math.cos(t) * .047, .55, Math.sin(t) * .047);
                }
            }
            break;
        }
        case 'box':
        case 'rice':
        case 'petFood': {
            const bag = p.model === 'rice' || p.model === 'petFood' || /chips|coffee-beans|nuts/.test(p.id) || p.variant === 'pouch';
            box(.29, .40, .16, a, 0, .20);
            box(.29, .025, .165, b, 0, .38);
            box(.29, .015, .16, b, 0, .015);
            if (bag) {
                for (const sign of [-1, 1])
                    box(.015, .31, .08, b, sign * .13, .20, -.04);
                box(.21, .016, .015, dark, 0, .365, .085);
            }
            else {
                box(.27, .012, .15, ivory, 0, .405);
                box(.012, .38, .012, b, -.137, .20, .083);
            }
            if (p.model === 'petFood') {
                for (const s of [-1, 0, 1])
                    ball(.021, ivory, s * .04, .28, .09);
                ball(.036, ivory, 0, .23, .09, 1, .8, .2);
            }
            break;
        }
        case 'coffeeMachine': {
            box(.85, .42, .42, a, 0, .36, -.03);
            box(.93, .08, .55, steel, 0, .05, .02);
            box(.84, .08, .45, steel, 0, .62, -.02);
            box(.80, .22, .02, steel, 0, .38, .192);
            for (const x of [-.23, .23]) {
                cyl(.07, .08, .10, steel, x, .30, .21);
                tube([[x, .27, .22], [x, .27, .4], [x + .05, .27, .44]], .018, dark);
                cyl(.055, .045, .075, ivory, x, .17, .24);
                torus(.026, .008, ivory, x - .06, .18, .24, 0);
            }
            for (let i = 0; i < 12; i++)
                box(.012, .015, .23, dark, -.35 + i * .064, .10, .10);
            for (const x of [-.27, .27]) {
                const gauge = cyl(.049, .049, .015, ivory, x, .49, .22);
                gauge.rotation.x = Math.PI / 2;
                box(.025, .008, .015, dark, x + .01, .49, .235);
            }
            box(.17, .09, .018, dark, 0, .50, .22);
            for (const x of [-.15, 0, .15])
                cyl(.035, .035, .025, steel, x, .67, 0);
            tube([[.43, .42, .05], [.5, .32, .18], [.5, .17, .20]], .014, steel);
            cyl(.06, .05, .15, steel, .56, .145, .08);
            break;
        }
        case 'grinder': {
            box(.25, .26, .26, a, 0, .13);
            box(.29, .035, .32, steel, 0, .025, .03);
            cyl(.13, .075, .20, glass, 0, .39, 0);
            cyl(.14, .14, .025, dark, 0, .50);
            for (let i = 0; i < 14; i++)
                ball(.015, b, Math.sin(i * 2.4) * .07, .36 + (i % 3) * .02, Math.cos(i * 2.4) * .07, 1.3, .7, 1);
            tube([[0, .23, .13], [0, .18, .19]], .027, steel);
            box(.09, .06, .018, dark, 0, .20, .14);
            break;
        }
        case 'teaTin': {
            cyl(.11, .11, .23, a);
            cyl(.118, .118, .025, b, 0, .244);
            torus(.08, .006, steel, 0, .25, 0, Math.PI / 2);
            box(.01, .11, .02, b, -.11, .12);
            break;
        }
        case 'teapot': {
            profile([[0, 0], [.10, .01], [.14, .07], [.13, .15], [.09, .20], [.05, .21]], a);
            cyl(.08, .10, .018, b, 0, .215);
            ball(.026, b, 0, .24, 0);
            tube([[.10, .08, 0], [.18, .10, 0], [.23, .20, 0]], .025, a);
            torus(.085, .014, a, -.13, .13, 0);
            break;
        }
        case 'croissant': {
            const shape = new THREE.Shape();
            shape.moveTo(-.3, -.04);
            shape.bezierCurveTo(-.22, .26, .22, .26, .3, -.04);
            shape.bezierCurveTo(.16, .08, -.16, .08, -.3, -.04);
            const geo = new THREE.ExtrudeGeometry(shape, { depth: .16, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 3, steps: 1, curveSegments: 12 });
            geo.translate(0, .055, -.08);
            mesh(geo, a);
            for (let i = -2; i <= 2; i++) {
                const q = torus(.075, .008, b, i * .075, .14 - Math.abs(i) * .02, 0, Math.PI / 2);
                q.scale.set(.5, 1, 1);
            }
            break;
        }
        case 'toast':
        case 'baguette':
        case 'bread': {
            if (p.model === 'baguette') {
                ball(.16, a, 0, .13, 0, 2.7, .7, .75);
                for (let i = -3; i <= 3; i++) {
                    const q = box(.02, .014, .16, b, i * .10, .23, 0);
                    q.rotation.y = .55;
                }
            }
            else {
                box(.34, .27, .21, a, 0, .135);
                for (let i = 0; i < 4; i++) {
                    ball(.075, b, -.12 + i * .08, .275, 0, 1, .4, 1.25);
                    box(.006, .21, .23, ivory, -.12 + i * .08, .13);
                }
            }
            break;
        }
        case 'cookie':
        case 'eggTart': {
            cyl(.11, .10, .045, b);
            cyl(.085, .08, .015, a, 0, .05);
            for (let i = 0; i < 12; i++) {
                const t = i * Math.PI / 6;
                ball(.015, b, Math.cos(t) * .095, .04, Math.sin(t) * .095, .6, 1, 1);
            }
            if (p.model === 'cookie')
                for (let i = 0; i < 8; i++)
                    ball(.009, dark, Math.cos(i * 2.4) * .06, .067, Math.sin(i * 2.4) * .06, 1, .4, 1);
            else
                for (let i = 0; i < 4; i++)
                    ball(.012, material(0x865531), Math.sin(i) * .04, .069, Math.cos(i) * .04, 1.6, .2, 1);
            break;
        }
        case 'salad':
        case 'soup':
        case 'sandwich': {
            if (p.model === 'sandwich') {
                for (const x of [-.055, .055]) {
                    const q = box(.035, .23, .20, b, x, .13);
                    q.rotation.z = x > 0 ? -.15 : .15;
                }
                for (let i = 0; i < 4; i++)
                    box(.10, .025, .18, i % 2 ? green : a, 0, .05 + i * .045);
            }
            else {
                profile([[0, 0], [.12, 0], [.17, .02], [.21, .10], [.20, .12]], ivory);
                cyl(.185, .15, .015, p.model === 'soup' ? a : green, 0, .09);
                for (let i = 0; i < 13; i++) {
                    const t = i * 2.4, r = .13 * Math.sqrt(i / 13);
                    if (p.model === 'soup')
                        ball(.018, i % 2 ? green : b, Math.cos(t) * r, .105, Math.sin(t) * r, 1, .4, 1);
                    else {
                        const v = ball(.035, i % 3 === 0 ? a : i % 3 === 1 ? green : b, Math.cos(t) * r, .12 + (i % 3) * .015, Math.sin(t) * r, 1.5, .4, 1);
                        v.rotation.y = t;
                    }
                }
            }
            break;
        }
        case 'vase':
        case 'plant': {
            profile([[0, 0], [.09, 0], [.12, .06], [.105, .15], [.065, .23], [.065, .27]], b);
            if (p.model === 'plant') {
                for (let i = 0; i < 9; i++) {
                    const t = i * 2.4;
                    const leaf = ball(.09, green, Math.cos(t) * .10, .30 + i * .018, Math.sin(t) * .1, .45, 1.4, .2);
                    leaf.rotation.set(.4, t, .5);
                    tube([[0, .23, 0], [Math.cos(t) * .08, .32 + i * .018, Math.sin(t) * .08]], .006, green);
                }
            }
            break;
        }
        case 'petToy': {
            torus(.10, .035, a, 0, .11, 0);
            for (const s of [-1, 1])
                ball(.07, b, s * .15, .07, 0);
            tube([[-.2, .06, 0], [0, .11, .04], [.2, .06, 0]], .025, a);
            break;
        }
        case 'petBed': {
            box(.53, .08, .4, b, 0, .04);
            torus(.20, .065, a, 0, .13, 0, Math.PI / 2).scale.set(1.2, 1, 1);
            ball(.19, b, 0, .08, 0, 1.25, .25, 1);
            break;
        }
        case 'catTree': {
            box(.6, .06, .5, b, 0, .03);
            for (const [x, z, h] of [[-.18, -.12, 1.1], [.18, .1, .65]]) {
                cyl(.055, .065, h, ivory, x, h / 2 + .06, z);
                for (let i = 0; i < 6; i++)
                    torus(.06, .008, b, x, .12 + i * h / 7, z, Math.PI / 2);
                box(.36, .05, .3, a, x, h + .08, z);
            }
            box(.30, .23, .30, a, 0, .22, .05);
            cyl(.09, .09, .01, dark, 0, .22, .206).rotation.x = Math.PI / 2;
            break;
        }
        case 'leash': {
            torus(.09, .018, a, 0, .11, 0);
            tube([[0, .18, 0], [.05, .30, 0], [.12, .29, 0]], .012, a);
            torus(.026, .007, steel, .12, .28, 0);
            break;
        }
        case 'bowl': {
            profile([[0, 0], [.13, 0], [.16, .02], [.14, .07], [.11, .08], [.1, .02], [0, .02]], a);
            for (let i = 0; i < 8; i++)
                ball(.012, b, Math.cos(i * 2.4) * .07, .035, Math.sin(i * 2.4) * .07);
            break;
        }
        case 'brush': {
            box(.08, .12, .025, a, 0, .14);
            box(.025, .12, .025, b, 0, .04);
            for (let i = 0; i < 12; i++)
                box(.005, .014, .025, steel, -.025 + i % 4 * .017, .10 + Math.floor(i / 4) * .03, .025);
            break;
        }
        case 'shirt': {
            box(.30, .32, .025, a, 0, .16);
            for (const s of [-1, 1]) {
                const q = box(.09, .22, .025, a, s * .19, .23);
                q.rotation.z = s * .35;
                box(.04, .03, .03, b, s * .07, .31);
            }
            for (let i = 0; i < 5; i++)
                ball(.005, b, 0, .04 + i * .05, .018);
            tube([[-.15, .35, 0], [0, .39, 0], [.15, .35, 0]], .008, steel);
            break;
        }
        case 'linen': {
            for (let i = 0; i < 3; i++) {
                box(.31 - i * .012, .035, .23, i % 2 ? a : b, 0, .02 + i * .035);
                for (let j = 0; j < 5; j++)
                    box(.035, .003, .01, b, -.12 + j * .06, .036 + i * .035, .119);
            }
            break;
        }
        case 'parcel': {
            box(.30, .23, .22, a, 0, .115);
            box(.045, .006, .225, b, 0, .233);
            box(.045, .23, .005, b, 0, .115, .113);
            for (const s of [-1, 1])
                box(.003, .22, .003, dark, s * .145, .115, .112);
            break;
        }
        case 'stationery': {
            box(.22, .035, .15, a, 0, .02);
            box(.20, .025, .14, ivory, 0, .04);
            for (let i = 0; i < 3; i++) {
                const q = cyl(.008, .008, .20, b, -.07 + i * .05, .08, 0, 8);
                q.rotation.x = Math.PI / 2;
            }
            break;
        }
        case 'medicalKit':
        case 'safetyKit':
        case 'toolkit': {
            box(.31, .21, .18, a, 0, .105);
            box(.32, .025, .19, b, 0, .21);
            torus(.06, .009, steel, 0, .25, 0);
            for (const s of [-1, 1])
                box(.025, .04, .025, steel, s * .1, .19, .10);
            if (p.model === 'medicalKit') {
                box(.025, .10, .008, b, 0, .11, .095);
                box(.10, .025, .008, b, 0, .11, .095);
            }
            else {
                for (let i = 0; i < 3; i++)
                    box(.02, .07, .01, steel, -.07 + i * .07, .11, .095);
            }
            break;
        }
        case 'bloodPressure': {
            box(.25, .11, .20, ivory, 0, .06);
            box(.13, .055, .015, material(0x789e98), 0, .10, .106);
            for (let i = 0; i < 3; i++)
                cyl(.012, .012, .01, b, -.06 + i * .06, .13, .045);
            tube([[.12, .06, 0], [.21, .05, -.05], [.22, .04, -.18]], .009, dark);
            torus(.07, .025, a, .22, .07, -.18, Math.PI / 2);
            break;
        }
        case 'stethoscope': {
            tube([[-.09, .30, 0], [-.08, .14, 0], [0, .04, 0], [.10, .12, 0], [.09, .30, 0]], .012, a);
            for (const s of [-1, 1]) {
                tube([[s * .09, .25, 0], [s * .08, .35, 0], [s * .04, .38, .01]], .006, steel);
                ball(.012, dark, s * .04, .38, .01);
            }
            cyl(.045, .045, .016, steel, 0, .035, .05).rotation.x = Math.PI / 2;
            break;
        }
        case 'map':
        case 'ticket': {
            box(.30, .20, .009, ivory, 0, .10);
            box(.30, .015, .013, b, 0, .19);
            for (let i = 0; i < 4; i++)
                box(.18 - i * .02, .004, .005, a, -.02, .14 - i * .025, .009);
            if (p.model === 'map') {
                tube([[-.1, .04, .009], [-.03, .15, .009], [.02, .08, .009], [.11, .17, .009]], .004, b);
            }
            break;
        }
        case 'salmon': {
            box(.32, .025, .23, ivory, 0, .013);
            const slab = ball(.14, a, 0, .055, 0, 1.1, .3, .68);
            slab.rotation.y = .15;
            for (let i = 0; i < 6; i++) {
                const line = box(.012, .004, .16, ivory, -.1 + i * .04, .091);
                line.rotation.y = -.25;
            }
            break;
        }
        case 'squid': {
            ball(.16, a, .02, .075, 0, 1.5, .4, .7);
            for (let i = 0; i < 7; i++)
                tube([[-.12, .06, (i - 3) * .024], [-.22, .045, (i - 3) * .035], [-.31, .03, Math.sin(i) * .06]], .009, b);
            for (const s of [-1, 1])
                ball(.025, ivory, -.10, .07, s * .08);
            break;
        }
        case 'fruit': {
            if (/banana/.test(variant)) {
                for (let i = 0; i < 3; i++)
                    tube([[-.15, .035, i * .035], [-.07, .10, i * .035], [.06, .12, i * .035], [.16, .07, i * .035]], .025, a);
                ball(.023, dark, -.15, .03, .03);
            }
            else if (/grapes/.test(variant)) {
                for (let i = 0; i < 18; i++) {
                    const t = i * 2.4;
                    ball(.028, a, Math.cos(t) * (.07 - i * .002), .035 + i * .009, Math.sin(t) * (.07 - i * .002));
                }
                tube([[0, .17, 0], [.015, .23, 0], [.06, .24, 0]], .007, green);
            }
            else if (/strawberry/.test(variant)) {
                const q = ball(.09, a, 0, .085, 0, 1, 1.15, 1);
                q.rotation.z = .2;
                for (let i = 0; i < 18; i++) {
                    const t = i * 2.4;
                    ball(.0035, ivory, Math.cos(t) * .078, .04 + (i % 6) * .019, Math.sin(t) * .078);
                }
                for (let i = 0; i < 5; i++)
                    ball(.035, green, Math.cos(i * 1.25) * .03, .185, Math.sin(i * 1.25) * .03, 1.4, .15, .5);
            }
            else if (/potato/.test(variant)) {
                ball(.09, a, 0, .07, 0, 1.4, .8, .9);
                for (let i = 0; i < 5; i++)
                    ball(.006, b, Math.sin(i) * .07, .13, Math.cos(i) * .05, .8, .3, 1);
            }
            else if (/orange|tomato/.test(variant)) {
                ball(.09, a, 0, .09, 0);
                for (let i = 0; i < 6; i++)
                    ball(.02, green, Math.cos(i) * .025, .18, Math.sin(i) * .025, 1.5, .18, .4);
            }
            else
                return null;
            break;
        }
        case 'vegetable': {
            if (/carrot/.test(variant)) {
                const carrot = cyl(.045, .008, .25, a, 0, .125, 0, 14);
                carrot.rotation.z = .12;
                for (let i = 0; i < 5; i++)
                    tube([[0, .24, 0], [Math.cos(i) * .03, .36, Math.sin(i) * .03]], .009, green);
            }
            else if (/broccoli/.test(variant)) {
                cyl(.04, .055, .13, b, 0, .065);
                for (let i = 0; i < 9; i++)
                    ball(.055, a, Math.cos(i * 2.4) * .07, .16 + (i % 3) * .02, Math.sin(i * 2.4) * .07);
            }
            else
                return null;
            break;
        }
        default: return null;
    }
    g.name = 'detailed-' + p.id;
    return g;
}
