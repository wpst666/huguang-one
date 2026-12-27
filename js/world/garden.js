import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { GARDEN } from '../data/community.js';
import { Kit, scaleUV } from '../core/kit.js';
import { landscapeTree, flowerDrift } from './outdoorAssets.js';
import { registerSpatial, boxRecord } from '../config/spatial.js';
import { mulberry32, rngRange } from '../core/utils.js';
/** 中央园林 + 湖滨亭 + 木栈桥（第2-3周关键景观节点） */
export function buildGarden(mats) {
    const group = new THREE.Group();
    group.name = 'garden';
    const kit = new Kit();
    const waterMats = [];
    const rng = mulberry32(5150);
    const { x: gx, z: gz, plaza: plazaR } = GARDEN;
    const flowerMaterials = [0xc0503f, 0xd98fa0, 0xefe4c9, 0xd8b45a].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 }));
    // --- 广场铺装 --------------------------------------------------------
    const plazaGeo = new THREE.CircleGeometry(plazaR, 96);
    plazaGeo.rotateX(-Math.PI / 2);
    plazaGeo.translate(gx, 0.052, gz);
    scaleUV(plazaGeo, 0.16, 0.16);
    plazaGeo.userData.walkable = true;
    const plaza = new THREE.Mesh(plazaGeo, mats.plaza);
    plaza.receiveShadow = true;
    group.add(plaza);
    const accent = new THREE.RingGeometry(11.4, 12.4, 96);
    accent.rotateX(-Math.PI / 2);
    accent.translate(gx, 0.058, gz);
    accent.userData.walkable = true;
    const accentMesh = new THREE.Mesh(accent, mats.stone);
    accentMesh.receiveShadow = true;
    group.add(accentMesh);
    // 四向步道
    for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        const length = plazaR - 11.6;
        const path = new THREE.PlaneGeometry(3.4, length);
        path.rotateX(-Math.PI / 2);
        path.rotateY(-a);
        path.translate(gx + Math.cos(a) * (11.6 + length / 2), 0.06, gz + Math.sin(a) * (11.6 + length / 2));
        scaleUV(path, 1, 2);
        path.userData.walkable = true;
        const mesh = new THREE.Mesh(path, mats.sidewalk);
        mesh.receiveShadow = true;
        group.add(mesh);
    }
    // --- 中心喷泉 --------------------------------------------------------
    kit.cylinder(9.4, 9.4, 0.22, 64, mats.stone, gx, 0.13, gz);
    kit.cylinder(8.6, 8.9, 0.26, 64, mats.sidewalk, gx, 0.34, gz);
    const basinRim = new THREE.TorusGeometry(7.85, 0.38, 10, 72);
    basinRim.rotateX(Math.PI / 2);
    basinRim.translate(gx, 0.66, gz);
    kit.add(basinRim, mats.sidewalk);
    kit.cylinder(7.8, 7.8, 0.2, 64, mats.concrete, gx, 0.46, gz);
    const basinWaterMat = mats.water.clone();
    const basinNormal = mats.water.normalMap.clone();
    basinNormal.repeat.set(1, 1);
    basinWaterMat.normalMap = basinNormal;
    basinWaterMat.normalScale = new THREE.Vector2(0.28, 0.28);
    basinWaterMat.color = new THREE.Color(0x14515f);
    waterMats.push(basinWaterMat);
    const basinWater = new THREE.CircleGeometry(7.7, 64);
    basinWater.rotateX(-Math.PI / 2);
    basinWater.translate(gx, 0.6, gz);
    kit.add(basinWater, basinWaterMat);
    // 喷泉中心：基座 + 双层水盘 + 水柱
    kit.cylinder(1.5, 1.9, 0.8, 32, mats.stone, gx, 1.0, gz);
    kit.cylinder(2.9, 2.6, 0.3, 40, mats.sidewalk, gx, 1.55, gz);
    kit.cylinder(0.55, 0.65, 1.1, 16, mats.stone, gx, 2.1, gz);
    kit.cylinder(1.55, 1.3, 0.26, 28, mats.sidewalk, gx, 2.75, gz);
    kit.cylinder(0.06, 0.09, 2.2, 10, mats.waterJet, gx, 3.8, gz);
    kit.cylinder(2.7, 2.7, 0.03, 40, mats.waterJet, gx, 2.9, gz);
    for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        const jx = gx + Math.cos(a) * 2.55;
        const jz = gz + Math.sin(a) * 2.55;
        kit.cylinder(0.03, 0.05, 1.5, 6, mats.waterJet, jx, 3.35, jz);
    }
    // --- 花池（对角线布置） ----------------------------------------------
    for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const bedX = gx + Math.cos(a) * 18.4;
        const bedZ = gz + Math.sin(a) * 18.4;
        const rot = -a;
        kit.box(9.2, 0.4, 3.3, mats.stone, bedX, 0.22, bedZ, rot);
        kit.box(8.6, 0.16, 2.7, mats.concrete, bedX, 0.44, bedZ, rot);
        kit.box(8.4, 0.3, 2.5, mats.hedge, bedX, 0.56, bedZ, rot);
        for (let j = 0; j < 14; j += 1) {
            const along = rngRange(rng, -3.8, 3.8);
            const across = rngRange(rng, -0.9, 0.9);
            const fx = bedX + Math.cos(rot) * along - Math.sin(rot) * across;
            const fz = bedZ - Math.sin(rot) * along - Math.cos(rot) * across;
            const geo = new THREE.IcosahedronGeometry(rngRange(rng, 0.12, 0.2), 0);
            geo.translate(fx, 0.78, fz);
            kit.add(geo, flowerMaterials[Math.floor(rng() * flowerMaterials.length)]);
        }
    }
    // Broken planting arcs leave four real, accessible entrances through the perimeter.
    for (let sector = 0; sector < 4; sector++) {
        const start = sector * Math.PI / 2 + .22, end = (sector + 1) * Math.PI / 2 - .22;
        const arc = new THREE.TorusGeometry(plazaR - .65, .55, 6, 22, end - start);
        arc.rotateX(Math.PI / 2);
        arc.rotateY(-start);
        arc.translate(gx, .55, gz);
        kit.add(arc, mats.hedge);
    }
    const bronze = new THREE.MeshStandardMaterial({ color: 0x9d8054, metalness: .6, roughness: .4 });
    for (let i = 0; i < 4; i++) {
        const a = Math.PI / 8 + i * Math.PI / 2, x = gx + Math.cos(a) * 15, z = gz + Math.sin(a) * 15;
        const seat = publicFacility(group, 'bench', x, z, 1, -Math.PI / 2 - a);
        seat.scale.x = 3 / 2.15;
        registerSpatial({ ...boxRecord('plaza-seat-' + i, 'plaza-seat-' + i, 'furniture', x, z, 3, .9, -Math.PI / 2 - a, 'central-plaza'), maxY: 1.2 });
        flowerDrift(gx + Math.cos(a) * 23, gz + Math.sin(a) * 23, 3, 1.2, i);
    }
    // Two curved colonnades use the outer annulus, clear of fountain, flowerbeds and radial walks.
    for (const start of [.37, Math.PI + .37])
        for (let i = 0; i < 6; i++) {
            const a = start + i * .11, x = gx + Math.cos(a) * 23, z = gz + Math.sin(a) * 23;
            kit.box(.16, 3.1, .16, mats.wood, x, 1.6, z);
            kit.box(2.65, .14, 1.8, mats.wood, x, 3.2, z, -a);
            kit.box(.8, .04, .12, bronze, x, 3.1, z, -a);
        }
    // Curved water jets and inlaid bronze petals enrich the existing tiered fountain.
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const pts = [new THREE.Vector3(gx + Math.cos(a) * 6, .65, gz + Math.sin(a) * 6), new THREE.Vector3(gx + Math.cos(a) * 4, 2.3, gz + Math.sin(a) * 4), new THREE.Vector3(gx + Math.cos(a) * 1.7, 1.6, gz + Math.sin(a) * 1.7)];
        const jet = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .035, 4, false);
        kit.add(jet, mats.waterJet);
        const x = gx + Math.cos(a + .3) * 10.2, z = gz + Math.sin(a + .3) * 10.2;
        kit.box(.18, .035, 1.1, bronze, x, .071, z, -a);
    }
    for (const [x, z, theme] of [[gx - 15, gz + 17, 0], [gx + 17, gz - 15, 1]])
        landscapeTree('plaza-specimen-' + theme, x, z, .8, theme, 'central-plaza');
    kit.cylinder(.7, 1, .4, 12, mats.stone, gx - 10, .23, gz - 10);
    const sculpture = new THREE.TorusKnotGeometry(.72, .08, 36, 6, 2, 3);
    sculpture.translate(gx - 10, 1.35, gz - 10);
    kit.add(sculpture, bronze);
    kit.build(group, { castShadow: false, receiveShadow: true, name: 'garden-kit' });
    return { group, waterMaterials: waterMats };
}
