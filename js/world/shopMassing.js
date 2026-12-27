import { Kit, hipRoofGeometry, gableRoofGeometry } from '../core/kit.js';
/** Low-distance-cost architecture retains each business's silhouette, entrance and glazing. */
export function buildShopMassing(f, m) {
    const k = new Kit(), side = f.front === 'east' || f.front === 'west', w = (side ? f.d : f.w) - 1, d = (side ? f.w : f.d) - 1, h = f.h;
    const block = (bw, bd, bh, x = 0, z = 0, wood = false) => { k.box(bw, bh, bd, wood ? m.wood : m.stone, x, bh / 2, z); };
    const glass = (x = 0, z = d / 2, bw = w * .8, bh = h * .65) => { k.box(bw, bh, .1, m.glass, x, bh / 2 + .3, z + .06); for (const s of [-1, 0, 1])
        k.box(.08, bh, .15, m.metal, x + s * bw * .45, bh / 2 + .3, z + .13); };
    const roof = (bw, bd, y, x = 0, z = 0, gable = false) => { const g = (gable ? gableRoofGeometry : hipRoofGeometry)(bw, bd, 1.35); g.translate(x, y, z); k.add(g, m.roofTile); };
    const canopy = (x, z, bw, y = 3.2) => { k.box(bw, .18, 2.5, m.wood, x, y, z + .8); };
    if (f.kind === 'tea') {
        block(w, d * .42, h * .8, 0, -d * .29);
        block(w * .25, d * .7, h * .72, -w * .375, d * .15, true);
        roof(w + 1, d * .45 + 1, h * .8, 0, -d * .29);
        roof(w * .3 + 1, d * .75, h * .72, -w * .375, d * .15);
        glass(w * .12, -d * .08, w * .72, h * .58);
        k.plane(w * .6, d * .5, m.plaza, w * .1, .24, d * .22);
        for (let i = 0; i < 8; i++)
            k.box(.12, 3, .12, m.wood, -w * .4 + i * w * .11, 1.5, d / 2);
        canopy(w * .3, d / 2, w * .35, 3);
    }
    else if (f.id === 'b1-market') {
        block(w, d, h * .86);
        glass(0, d / 2, w * .93, h * .65);
        for (let i = 0; i < 3; i++)
            roof(w / 3, d, h * .86, -w / 3 + i * w / 3, 0, true);
        canopy(0, d / 2, w * .95, h * .7);
        k.box(w * .3, 2.5, .16, m.metal, w * .3, 1.25, -d / 2 - .1);
    }
    else if (f.kind === 'market') {
        block(w * .84, d * .85, h * .75, w * .08, -d * .075);
        block(w * .16, d * .65, h * 1.12, -w * .42, -d * .15, true);
        glass(w * .08, d * .35, w * .82, h * .58);
        k.box(w, .24, d * .35, m.roofTile, 0, h * .8, d * .35);
    }
    else if (f.id === 'c3-culture') {
        block(w * .58, d, h * .9, -w * .21);
        block(w * .4, d * .6, h * 1.1, w * .3, -d * .2, true);
        glass(-w * .21, d / 2, w * .56, h * .7);
        glass(w * .3, d * .1, w * .35, h * .9);
        canopy(-w * .08, d / 2, w * .72, h * .75);
    }
    else if (f.kind === 'book') {
        block(w * .73, d, h, -w * .135);
        block(w * .26, d * .7, h * 1.25, w * .37, -d * .15);
        glass(-w * .135, d / 2, w * .7, h * .85);
        glass(w * .37, d * .2, w * .23, h);
        k.box(w + 1, .2, 2, m.wood, 0, h + .25, d / 2);
    }
    else if (f.kind === 'bakery' || f.kind === 'laundry') {
        block(w, d, h * .75, 0, 0, f.kind === 'bakery');
        roof(w + 1, d + 1, h * .75, 0, 0, true);
        glass(-w * .1, d / 2, w * .72, h * .5);
        canopy(0, d / 2, w, 3.1);
        for (const x of [-w * .38, w * .15, w * .4])
            k.box(.16, h * .66, .18, m.wood, x, h * .33, d / 2 + .1);
    }
    else if (f.kind === 'flower') {
        block(w * .44, d, h * .8, -w * .28, 0, true);
        glass(w * .22, d / 2, w * .53, h * .65);
        roof(w * .55, d, h * .8, w * .22, 0, true);
        k.box(.12, h * .7, d, m.metal, w / 2, h * .35, 0);
        for (const x of [0, w * .25])
            k.box(w * .2, .7, 2.5, m.hedge, x, .4, d / 2 + 2);
    }
    else if (f.id === 'd2-groom') {
        block(w * .54, d, h, -w * .23);
        block(w * .44, d * .7, h * .7, w * .28, d * .15, true);
        glass(-w * .23, d / 2, w * .5, h * .74);
        glass(w * .28, d / 2, w * .4, h * .45);
        canopy(w * .28, d / 2, w * .45, 3);
    }
    else if (f.kind === 'pet') {
        block(w, d, h * .9);
        roof(w * .52, d + 1, h * .9, -w * .24, 0, true);
        k.box(w * .47, .22, d * .85, m.wood, w * .25, h * .73, -d * .08);
        glass(-w * .15, d / 2, w * .65, h * .6);
        canopy(w * .28, d / 2, w * .3, 3);
    }
    else if (f.kind === 'police') {
        block(w * .72, d, h * .8, -w * .14);
        block(w * .27, d * .55, h * 1.25, w * .365, -d * .22, true);
        glass(-w * .14, d / 2, w * .68, h * .5);
        canopy(-w * .1, d / 2, w * .8, 3.3);
        k.box(w * .22, .7, .12, m.roadLine, w * .36, h * .95, d * .06);
    }
    else if (f.kind === 'parcel') {
        block(w * .6, d, h * .9, w * .2);
        k.box(w + 1, .2, d + 1, m.roofTile, 0, h * .9, .4);
        glass(w * .2, d / 2, w * .5, h * .6);
        k.box(w * .35, 2.4, .7, m.metal, -w * .3, 1.2, d / 2 - .2);
        for (let i = 0; i < 3; i++)
            k.box(w * .35, .06, .1, m.roadLine, -w * .3, .5 + i * .7, d / 2 + .2);
    }
    else if (f.kind === 'health') {
        block(w * .68, d, h * .92, -w * .16);
        block(w * .3, d * .65, h * .65, w * .35, d * .17, true);
        glass(-w * .16, d / 2, w * .64, h * .67);
        canopy(0, d / 2, w * .7, 3.4);
        k.box(.25, 1.3, .12, m.roadLine, -w * .32, h * .76, d / 2 + .2);
        k.box(1.3, .25, .12, m.roadLine, -w * .32, h * .76, d / 2 + .2);
    }
    else if (f.kind === 'coffee' || f.kind === 'food') {
        block(w * .66, d, h, -w * .17);
        block(w * .32, d * .66, h * .76, w * .34, -d * .17, true);
        glass(-w * .17, d / 2, w * .65, h * .74);
        glass(w * .33, d * .16, w * .3, h * .56);
        canopy(-w * .08, d / 2, w * .8, h * .7);
        k.plane(w - 1, 4, m.wood, 0, .26, d / 2 + 2);
        for (const x of [-w * .25, w * .23]) {
            k.cylinder(.7, .7, .12, 8, m.wood, x, .8, d / 2 + 2);
            k.cylinder(.08, .1, .7, 6, m.metal, x, .4, d / 2 + 2);
        }
        if (f.kind === 'food')
            roof(w * .4, d * .6, h, -w * .3, -d * .2);
    }
    else {
        block(w * .45, d, h * .85, -w * .275);
        block(w * .53, d * .75, h, w * .235, -d * .125, true);
        glass(-w * .275, d / 2, w * .43, h * .65);
        glass(w * .235, d * .25, w * .51, h * .75);
        canopy(-w * .22, d / 2, w * .54, 3.4);
    }
    k.box(1.7, 2.8, .16, m.glass, w * .15, 1.4, d / 2 + .18);
    return k;
}
