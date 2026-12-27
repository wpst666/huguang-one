import * as THREE from 'three';
import { Kit, hipRoofGeometry, gableRoofGeometry } from '../core/kit.js';
import { EXTERNAL_ROADS } from '../data/community.js';
import { signTexture } from '../core/textures.js';
export function buildCivicArchitecture(b, index, m) {
    const road = EXTERNAL_ROADS.map(r => { const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1], t = Math.max(0, Math.min(1, ((b.x - r.from[0]) * dx + (b.z - r.from[1]) * dz) / (dx * dx + dz * dz))), x = r.from[0] + dx * t, z = r.from[1] + dz * t; return { x, z, d: Math.hypot(x - b.x, z - b.z) }; }).sort((a, b) => a.d - b.d)[0];
    const rotation = Math.atan2(road.x - b.x, road.z - b.z), side = Math.abs(Math.sin(rotation)) > .5, w = side ? b.d : b.w, d = side ? b.w : b.d, h = b.h;
    const g = new THREE.Group();
    g.name = 'civic-architecture-' + index;
    g.position.set(b.x, 0, b.z);
    g.rotation.y = rotation;
    const k = new Kit();
    k.box(w + 1, .24, d + 1, m.stone, 0, .12, 0);
    const wing = (ww, dd, hh, x, z, wood = false) => { k.box(ww, hh, .25, wood ? m.wood : m.concrete, x, hh / 2 + .24, z - dd / 2); for (const s of [-1, 1])
        k.box(.25, hh, dd, wood ? m.wood : m.concrete, x + s * ww / 2, hh / 2 + .24, z); k.box(ww, .22, dd, m.roofTile, x, hh + .35, z); };
    const window = (x, z, ww, hh) => { k.box(ww, hh, .09, m.glass, x, hh / 2 + .3, z); for (let i = 0; i <= 4; i++)
        k.box(.07, hh, .14, m.wood, x - ww / 2 + i * ww / 4, hh / 2 + .3, z + .07); };
    if (index === 0) {
        wing(w, d * .48, h * .85, 0, -d * .26);
        wing(w * .3, d * .6, h * .72, -w * .35, d * .2, true);
        window(w * .12, -d * .02, w * .72, h * .65);
        const r = hipRoofGeometry(w + .8, d * .5 + .7, 1.25);
        r.translate(0, h * .85 + .4, -d * .26);
        k.add(r, m.roofTile);
        const r2 = hipRoofGeometry(w * .34 + .6, d * .6 + .7, .9);
        r2.translate(-w * .35, h * .72 + .4, d * .2);
        k.add(r2, m.roofTile);
        k.plane(w * .58, d * .39, m.plaza, w * .12, .26, d * .23);
        for (const s of [-1, 1])
            k.box(.13, 3, .13, m.wood, w * .1 + s * w * .3, 1.7, d / 2 - .3);
    }
    else if (index === 1) {
        wing(w * .68, d, h, -w * .16, 0);
        wing(w * .3, d * .65, h * .7, w * .35, d * .175, true);
        window(-w * .16, d / 2 + .03, w * .65, h * .7);
        window(w * .35, d / 2 + .03, w * .27, h * .45);
        k.box(w * .88, .2, 2, m.wood, 0, 3.5, d / 2 - .4);
        for (let i = 0; i < 6; i++)
            k.box(.1, h * .8, .22, m.wood, -w * .46 + i * .18, h * .4 + .3, d / 2 + .18);
    }
    else {
        wing(w * .46, d, h, -w * .27, 0, true);
        wing(w * .52, d * .82, h * .8, w * .24, d * .09);
        window(-w * .27, d / 2 + .03, w * .43, h * .78);
        window(w * .24, d / 2 + .03, w * .49, h * .6);
        for (const [x, ww, y, dd] of [[-w * .27, w * .48, h + .4, d + .6], [w * .24, w * .54, h * .8 + .4, d * .84 + .6]]) {
            const r = gableRoofGeometry(ww, dd, 1.2);
            r.translate(x, y, 0);
            k.add(r, m.roofTile);
        }
        k.box(w * .8, .2, 1.8, m.wood, 0, 3.4, d / 2 - .3);
    }
    k.box(2, 2.8, .12, m.glass, w * .12, 1.65, d / 2 + .2);
    k.box(.07, 2.8, .16, m.metal, w * .12, 1.65, d / 2 + .3);
    k.build(g, { castShadow: false, receiveShadow: true, name: 'civic-detailed' });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1, 10), 1), new THREE.MeshBasicMaterial({ map: signTexture(b.name ?? '城市公共服务', 'CULTURE · COMMUNITY'), transparent: true, depthWrite: false }));
    sign.position.set(0, 3.9, d / 2 + .31);
    sign.userData.noMerge = true;
    g.add(sign);
    return g;
}
