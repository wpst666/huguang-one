import * as THREE from 'three';
import { Kit, hipRoofGeometry, gableRoofGeometry } from '../core/kit.js';
const glass = new THREE.MeshStandardMaterial({ color: 0x9fced4, metalness: .2, roughness: .22, transparent: true, opacity: .48, depthWrite: false });
const ivory = new THREE.MeshStandardMaterial({ color: 0xe5dfd1, roughness: .8 });
const bronze = new THREE.MeshStandardMaterial({ color: 0x9a7547, metalness: .55, roughness: .45 });
const brick = new THREE.MeshStandardMaterial({ color: 0xb47a5e, roughness: .9 });
const navy = new THREE.MeshStandardMaterial({ color: 0x254d65, roughness: .65 });
const sage = new THREE.MeshStandardMaterial({ color: 0x718b70, roughness: .85 });
function base(c) {
    const { k, m, w, d } = c;
    k.box(w, .24, d, m.stone, 0, .12, 0);
    k.box(w, .16, .22, bronze, 0, .31, d / 2);
}
function facadeRefinement(c, kind) {
    const { k, m, w, d, h } = c;
    // Layered reveal, stone end pier, glass vestibule and soffit lighting.
    k.box(.48, h * .82, .65, ivory, -w / 2 + .28, h * .41, d / 2 - .15);
    for (const x of [-w * .28, w * .28])
        k.box(w * .18, .065, .1, bronze, x, 3.02, d / 2 + .35);
    if (['coffee', 'book', 'service', 'health'].includes(kind)) {
        for (let j = 0; j < 6; j++)
            k.box(.075, h * .58, .34, m.wood, w * .4 + j * .12, h * .33, d / 2 - .3);
    }
    if (kind === 'coffee') {
        k.box(2.4, .15, 1.3, ivory, -w * .18, 1.47, .1);
        for (let i = 0; i < 4; i++) {
            k.cylinder(.09, .08, .23, 8, ivory, -w * .25 + i * .3, 1.64, .15);
        }
        for (const x of [-w * .28, w * .22])
            for (const s of [-1, 1])
                for (const t of [-1, 1])
                    k.box(.07, .44, .07, m.metal, x + s * 1.05 + t * .2, .24, d / 2 + 3 + t * .2);
    }
    if (kind === 'tea') {
        // Slatted screens frame, rather than seal, the courtyard entrance.
        k.box(w * .45, .16, .22, m.wood, -w * .2, h * .66, d / 2 + .1);
        k.box(w * .28, .23, 1.1, m.stone, -w * .12, .24, d * .23);
        k.box(w * .25, .045, .8, m.water, -w * .12, .38, d * .23);
    }
    if (kind === 'book')
        for (let row = 0; row < 2; row++)
            shelves(c, w * .24, -d * .22 + row * 1.4, w * .23);
    if (kind === 'flower')
        for (let i = 0; i < 4; i++) {
            const x = -w * .35 + i * .65;
            k.cylinder(.15, .2, .4, 8, brick, x, 1, d / 2 + 2.3);
            k.cylinder(.34, .12, .2, 8, i % 2 ? ivory : brick, x, 1.45, d / 2 + 2.3);
        }
    if (kind === 'bakery')
        for (let i = 0; i < 5; i++) {
            const g = new THREE.SphereGeometry(.23, 10, 6);
            g.scale(1.4, .5, .8);
            g.translate(-w * .32 + i * .65, 1.2, d / 2 - .4);
            k.add(g, bronze);
        }
}
export function buildConvenience(c) {
    const { k, m, w, d, h } = c;
    base(c);
    volume(c, w, d * .78, h * .85, 0, -d * .11, ivory);
    glazing(c, 0, d * .28, w * .94, h * .67);
    door(c, w * .2, d * .28);
    k.box(w + .8, .25, d * .4, navy, 0, h * .85 + .48, d * .34);
    k.box(w * .16, h * 1.12, d * .65, bronze, -w * .41, h * .56, -d * .17);
    shelves(c, -w * .13, -d * .12, w * .35);
    shelves(c, w * .28, -d * .22, w * .22);
    k.box(w * .55, .9, .7, m.wood, w * .1, .7, d * .12);
}
export function buildCultureHouse(c) {
    const { k, m, w, d, h } = c;
    base(c);
    volume(c, w * .58, d, h * .9, -w * .21, 0, ivory);
    volume(c, w * .4, d * .62, h * 1.1, w * .3, -d * .19, brick);
    glazing(c, -w * .21, d / 2, w * .56, h * .72);
    glazing(c, w * .3, d * .12, w * .37, h * .85);
    door(c, -w * .12);
    k.box(w * .72, .2, 3.1, bronze, -w * .08, h * .76, d / 2 + .5);
    for (let i = 0; i < 3; i++) {
        k.box(1.2, 2.1, .14, m.wood, -w * .38 + i * w * .2, 1.5, d / 2 - 1);
        k.box(.9, 1.6, .1, ivory, -w * .38 + i * w * .2, 1.5, d / 2 - .9);
    }
    table(c, w * .2, d / 2 + 2.8);
}
function volume(c, w, d, h, x = 0, z = 0, mat = ivory) {
    const { k, m } = c;
    k.box(w, h, .28, mat, x, h / 2 + .24, z - d / 2);
    k.box(.28, h, d, mat, x - w / 2, h / 2 + .24, z);
    k.box(.28, h, d, mat, x + w / 2, h / 2 + .24, z);
    k.box(w, .2, d, m.roofTile, x, h + .35, z);
}
function glazing(c, x, z, w, h, y = 0.24) { c.k.box(w, h, .08, glass, x, y + h / 2, z); for (let i = 0; i <= Math.ceil(w / 3); i++)
    c.k.box(.07, h, .13, bronze, x - w / 2 + i * w / Math.ceil(w / 3), y + h / 2, z + .08); }
function door(c, x = 0, z = c.d / 2) { c.k.box(2.2, 3, .12, glass, x, 1.74, z + .08); c.k.box(.08, 3, .16, bronze, x, 1.74, z + .17); c.k.box(.1, .7, .12, c.m.metal, x + .65, 1.65, z + .25); }
function table(c, x, z) { c.k.cylinder(.65, .65, .1, 12, c.m.wood, x, .82, z); c.k.cylinder(.07, .09, .75, 8, c.m.metal, x, .4, z); for (const s of [-1, 1]) {
    c.k.box(.65, .12, .65, ivory, x + s * 1.05, .5, z);
    c.k.box(.65, .5, .12, c.m.wood, x + s * 1.05, .75, z - .28);
} }
function shelves(c, x, z, w) { for (let j = 0; j < 3; j++) {
    c.k.box(w, .08, .55, c.m.wood, x, .5 + j * .6, z);
    for (let i = 0; i < 6; i++)
        c.k.box(.18, .4, .3, i % 2 ? brick : sage, x - w / 2 + .3 + i * (w - .5) / 6, .75 + j * .6, z);
} }
function roof(c, w, d, h, y, x = 0, z = 0, gable = false) { const g = (gable ? gableRoofGeometry : hipRoofGeometry)(w, d, h); g.translate(x, y, z); c.k.add(g, c.m.roofTile); }
export function buildCafe(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .66, d, h, -w * .17); volume(c, w * .32, d * .66, h * .76, w * .34, -d * .17, bronze); glazing(c, -w * .17, d / 2, w * .65, h * .74); glazing(c, w * .33, d * .16, w * .3, h * .56); door(c, -w * .1); k.box(w * .8, .18, 3.7, ivory, -w * .08, h * .7, d / 2 + .8); k.plane(w - 2, 4.8, m.wood, 0, .29, d / 2 + 2.5); table(c, -w * .28, d / 2 + 3); table(c, w * .22, d / 2 + 3); k.box(w * .3, 1.1, 1, m.wood, -w * .2, .8, 0); k.box(1.1, .65, .7, m.metal, -w * .2, 1.65, 0); }
export function buildTeaHouse(c) { const { k, m, w, d, h } = c; base(c); volume(c, w, d * .45, h * .8, 0, -d * .275); volume(c, w * .25, d * .7, h * .75, -w * .375, d * .15); roof(c, w + 1, d * .5 + 1, 1.5, h * .8 + .4, 0, -d * .275); roof(c, w * .3 + 1, d * .7 + 1, 1.2, h * .75 + .4, -w * .375, d * .15); glazing(c, w * .07, -d * .05, w * .75, h * .6); for (let i = 0; i < 10; i++)
    k.box(.12, h * .65, .15, m.wood, -w * .47 + i * w * .095, h * .35, d / 2 + .1); door(c, w * .29); k.plane(w * .6, d * .5, m.plaza, w * .12, .28, d * .22); table(c, w * .08, d * .23); for (const x of [-w * .15, w * .03, w * .22]) {
    k.cylinder(.07, .1, 3.8, 6, sage, x, 1.9, d / 2 + 3.6);
    k.cylinder(.6, .4, 1.4, 6, m.leaf, x, 3.3, d / 2 + 3.6);
} }
export function buildBookstore(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .74, d, h, -w * .13); volume(c, w * .26, d * .7, h * 1.25, w * .37, -d * .15); glazing(c, -w * .13, d / 2, w * .72, h * .9); glazing(c, w * .37, d * .2, w * .23, h * 1.1); k.box(w + 1, .22, 2.6, bronze, 0, h + .4, d / 2); door(c, -w * .1); shelves(c, -w * .27, -d * .2, w * .35); table(c, w * .16, d * .14); k.box(w * .27, .4, 1.2, m.wood, -w * .26, .5, d / 2 + 2.5); }
export function buildSupermarket(c) { const { k, m, w, d, h } = c; base(c); volume(c, w, d, h * .86); glazing(c, 0, d / 2, w * .94, h * .68); door(c, 0); k.box(w + .7, .25, 3, navy, 0, h * .73, d / 2 + .9); for (const x of [-w * .28, w * .28]) {
    shelves(c, x, -1, w * .22);
    k.box(2.5, 1.1, 1.2, m.wood, x, .8, d / 2 + 2.8);
} for (let i = 0; i < 3; i++)
    roof(c, w / 3, d, .9, h * .86 + .5, -w / 3 + i * w / 3, 0, true); k.box(w * .3, 2.8, .12, m.metal, w * .29, 1.65, -d / 2 - .1); k.plane(8, 6, m.concrete, 3, .08, -d / 2 - 6); k.box(2.2, .12, 4.5, m.wood, 3, .15, -d / 2 - 6); k.box(.2, .8, 4.5, m.metal, 6.2, .4, -d / 2 - 6); }
export function buildBakery(c) { const { k, m, w, d, h } = c; base(c); volume(c, w, d, h * .75, 0, 0, brick); roof(c, w + 1, d + 1, 1.6, h * .75 + .4, 0, 0, true); glazing(c, -w * .17, d / 2, w * .57, h * .5); door(c, w * .29); k.box(w, .18, 2.5, m.wood, 0, 3.2, d / 2 + .6); for (let i = 0; i < 4; i++) {
    k.box(.18, h * .65, .3, m.wood, -w * .4 + i * w * .25, h * .34, d / 2 + .12);
    k.cylinder(.24, .32, .2, 10, ivory, -w * .35 + i * w * .13, 1.25, d / 2 - .5);
} k.box(w * .5, .75, 1.2, m.wood, -w * .2, .65, d / 2 - .6); }
export function buildFlowerShop(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .45, d, h * .8, -w * .275, 0, sage); glazing(c, w * .23, d / 2, w * .52, h * .68); roof(c, w * .55, d, 1.5, h * .8, w * .225, 0, true); k.box(.2, h * .7, d, m.wood, w / 2, h * .35, 0); for (let i = 0; i < 5; i++)
    k.box(.7, h * .55, .5, m.hedge, -w * .4 + i * w * .08, h * .34, d / 2 + .3); for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 3; i++) {
        const x = w * .02 + i * 1.6, z = d / 2 + 2 + j * 1.5;
        k.box(1.2, .7, .8, m.wood, x, .5, z);
        k.cylinder(.42, .5, .65, 7, i % 2 ? brick : sage, x, 1.1, z);
    }
} door(c, -w * .25); }
export function buildPetShop(c) { const { k, m, w, d, h } = c; base(c); volume(c, w, d, h * .9, 0, 0, sage); glazing(c, -w * .15, d / 2, w * .65, h * .62); door(c, w * .29); roof(c, w * .5, d + 1, 1.8, h * .9 + .4, -w * .25, 0, true); k.box(w * .47, .25, d * .85, ivory, w * .25, h * .72, -d * .08); for (let i = 0; i < 3; i++)
    k.cylinder(.22, .22, .18, 10, bronze, -w * .2 + i * .65, 3.9, d / 2 + .15); k.cylinder(.4, .4, .18, 10, m.waterJet, -w * .25, .4, d / 2 + 3.2); k.box(2.8, .18, 1.5, m.wood, -w * .26, .26, d / 2 + 3.2); shelves(c, -w * .2, 0, w * .4); }
export function buildPetGrooming(c) { const { k, w, d, h } = c; base(c); volume(c, w * .54, d, h, -w * .23, 0, ivory); volume(c, w * .44, d * .7, h * .7, w * .28, d * .15, sage); glazing(c, -w * .23, d / 2, w * .52, h * .75); glazing(c, w * .28, d / 2, w * .4, h * .45); door(c, w * .28); k.box(w * .48, .2, 3, bronze, w * .25, 3, d / 2 + .7); for (const x of [-w * .32, -w * .08]) {
    k.box(1.5, 1, 1, ivory, x, .75, 0);
    k.cylinder(.5, .5, .14, 12, glass, x, 1.35, 0);
} }
export function buildLaundry(c) { const { k, w, d, h } = c; base(c); volume(c, w, d * .85, h * .75, 0, -d * .075, ivory); roof(c, w + 1, d + 1, 1.4, h * .75 + .4, 0, 0, true); glazing(c, 0, d * .35, w * .9, h * .58); door(c, w * .3, d * .35); for (let i = 0; i < 4; i++) {
    const x = -w * .36 + i * w * .2;
    k.box(1.35, 1.5, 1, ivory, x, 1, 0);
    const g = new THREE.CylinderGeometry(.43, .43, .1, 14);
    g.rotateX(Math.PI / 2);
    g.translate(x, 1.1, .56);
    k.add(g, navy);
} k.box(w * .7, .16, 2, bronze, 0, 3.1, d / 2 + .3); }
export function buildParcelStation(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .6, d, h * .9, w * .2, 0, ivory); k.box(w + 1, .2, d + 2, navy, 0, h * .9 + .4, .4); for (const x of [-w * .43, w * .43])
    k.box(.16, h * .85, .16, m.metal, x, h * .43, d / 2 + .6); door(c, w * .22); for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
        k.box(1.1, .65, .8, j === 1 ? bronze : navy, -w * .36 + i * 1.2, .6 + j * .72, d / 2 - .4); k.box(2.4, .9, 1.1, m.wood, w * .2, .7, 0); }
export function buildHealthStation(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .68, d, h * .92, -w * .16, 0, ivory); volume(c, w * .3, d * .65, h * .65, w * .35, d * .17, sage); glazing(c, -w * .16, d / 2, w * .64, h * .67); door(c, w * .15); k.box(w * .7, .25, 3.8, ivory, 0, 3.4, d / 2 + .4); k.box(.35, 1.5, .18, brick, -w * .32, h * .78, d / 2 + .2); k.box(1.5, .35, .18, brick, -w * .32, h * .78, d / 2 + .2); k.plane(2.4, 4.8, m.plaza, w * .15, .26, d / 2 + 2.4); }
export function buildPoliceOffice(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .72, d, h * .8, -w * .14, 0, ivory); volume(c, w * .27, d * .55, h * 1.25, w * .365, -d * .22, navy); glazing(c, -w * .14, d / 2, w * .68, h * .5); door(c, -w * .05); k.box(w * .8, .3, 3, navy, -w * .1, 3.3, d / 2 + .7); k.box(w * .22, .65, .16, ivory, w * .36, h * .94, d * .055); for (const x of [-w * .3, w * .3])
    k.box(.16, 3.1, .16, m.metal, x, 1.55, d / 2 + 2); }
export function buildServiceOffice(c) { const { k, m, w, d, h } = c; base(c); volume(c, w * .45, d, h * .85, -w * .275); volume(c, w * .53, d * .75, h, w * .235, -d * .125, bronze); glazing(c, -w * .275, d / 2, w * .43, h * .65); glazing(c, w * .235, d * .25, w * .51, h * .75); door(c, -w * .24); k.box(w * .54, .18, 2.7, m.wood, -w * .22, 3.4, d / 2 + .8); k.box(2.4, 1, 1, m.wood, -w * .23, .74, -1); }
export function buildDining(c) { buildCafe(c); const { k, m, w, d, h } = c; roof(c, w * .4, d * .6, 1.3, h + .4, -w * .3, -d * .2); k.box(.9, h * .7, .9, m.stone, w * .33, h * .35, -d * .25); }
export const SHOP_DESIGNS = { coffee: buildCafe, tea: buildTeaHouse, book: buildBookstore, market: buildSupermarket, bakery: buildBakery, flower: buildFlowerShop, pet: buildPetShop, laundry: buildLaundry, parcel: buildParcelStation, health: buildHealthStation, police: buildPoliceOffice, service: buildServiceOffice, food: buildDining };
export function buildShopArchitecture(item, m) {
    const side = item.front === 'east' || item.front === 'west';
    const c = { k: new Kit(), m, w: (side ? item.d : item.w) - 1, d: (side ? item.w : item.d) - 1, h: item.h };
    const builder = item.id === 'd2-groom' ? buildPetGrooming : item.id === 'c3-culture' ? buildCultureHouse : item.kind === 'market' && item.id !== 'b1-market' ? buildConvenience : SHOP_DESIGNS[item.kind];
    builder(c);
    facadeRefinement(c, item.kind);
    return c.k;
}
