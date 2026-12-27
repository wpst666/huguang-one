import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
import { SITE_FACILITIES, SITE_ZONES, validateSiteLayout } from '../config/siteLayout.js';
import { CONTEXT_BLOCKS } from '../data/masterplan.js';
import { landscapeTree, flowerDrift } from './outdoorAssets.js';
import { buildShopArchitecture } from './shopArchitecture.js';
import { buildShopMassing } from './shopMassing.js';
const TERRACOTTA = new THREE.MeshStandardMaterial({ color: 0x9a5140, roughness: .85 });
const LEAF = new THREE.MeshStandardMaterial({ color: 0x658f50, roughness: 1 });
const CREAM = new THREE.MeshStandardMaterial({ color: 0xe7d8b8, roughness: .83 });
const GOLD = new THREE.MeshStandardMaterial({ color: 0xb58b4e, roughness: .65 });
const PICK_MATERIAL = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
function sign(group, name, subtitle, w, h, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1, 10), 1.2), new THREE.MeshBasicMaterial({ map: signTexture(name, subtitle), transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    mesh.position.set(0, h * .78, z + .17);
    mesh.renderOrder = 4;
    mesh.userData.noMerge = true;
    const lod = new THREE.LOD();
    lod.name = `sign-lod-${name}`;
    lod.userData.noMerge = true;
    lod.addLevel(mesh, 0);
    lod.addLevel(new THREE.Object3D(), 120);
    group.add(lod);
}
function addShop(group, mats, item) {
    const local = new THREE.Group();
    local.name = `planned-${item.id}`;
    local.position.set(item.x, 0, item.z);
    local.rotation.y = item.plan.rotation;
    const sideFacing = item.front === 'east' || item.front === 'west';
    const w = sideFacing ? item.d : item.w;
    const d = sideFacing ? item.w : item.d;
    const h = item.h;
    const front = d / 2;
    const kit = buildShopArchitecture(item, mats);
    sign(local, item.name, item.subtitle, w, h, front);
    const near = new THREE.Group();
    near.name = 'architecture-detail-' + item.id;
    kit.build(near, { castShadow: false, receiveShadow: true, name: 'detail-' + item.id });
    const far = new THREE.Group();
    const low = buildShopMassing(item, mats);
    low.build(far, { castShadow: false, receiveShadow: true, name: 'massing-' + item.id });
    const lod = new THREE.LOD();
    lod.userData.noMerge = true;
    lod.addLevel(near, 0);
    lod.addLevel(far, 155);
    local.add(lod);
    group.add(local);
}
function connector(kit, mats, f) {
    const outerX = f.front === 'west' ? f.x - f.w / 2 : f.front === 'east' ? f.x + f.w / 2 : f.x;
    const outerZ = f.front === 'north' ? f.z + f.d / 2 : f.front === 'south' ? f.z - f.d / 2 : f.z;
    const length = f.district === 'east' ? 15 : f.district === 'west' ? 5 : f.district === 'south' ? 6 : 5;
    const cx = outerX + (f.front === 'west' ? -length / 2 : f.front === 'east' ? length / 2 : 0);
    const cz = outerZ + (f.front === 'north' ? length / 2 : f.front === 'south' ? -length / 2 : 0);
    kit.plane(f.front === 'east' || f.front === 'west' ? length : 3.2, f.front === 'north' || f.front === 'south' ? length : 3.2, mats.plaza, cx, .055, cz);
}
function addActivity(group, mats, kind, x, z, w, d) {
    const kit = new Kit();
    kit.box(w, .07, d, kind === 'sports' ? TERRACOTTA : LEAF, x, .05, z);
    const fenceH = kind === 'sports' ? 2.5 : 1.35;
    for (const s of [-1, 1]) {
        for (const y of [.45, fenceH]) {
            if (s === -1) {
                for (const half of [-1, 1])
                    kit.box(.08, .08, (d - 3) / 2, mats.metal, x - w / 2, y, z + half * (d + 3) / 4);
            }
            else
                kit.box(.08, .08, d, mats.metal, x + w / 2, y, z);
            kit.box(w, .08, .08, mats.metal, x, y, z + s * d / 2);
        }
        for (let zz = -d / 2; zz <= d / 2; zz += 3.5)
            if (s === 1 || Math.abs(zz) > 1.5)
                kit.box(.09, fenceH, .09, mats.metal, x + s * w / 2, fenceH / 2, z + zz);
        for (let xx = -w / 2; xx <= w / 2; xx += 3.5)
            kit.box(.09, fenceH, .09, mats.metal, x + xx, fenceH / 2, z + s * d / 2);
    }
    if (kind === 'sports') {
        kit.box(.08, .02, d - 2, CREAM, x, .105, z);
        kit.box(w - 2, .02, .08, CREAM, x, .105, z);
        for (const s of [-1, 1]) {
            kit.cylinder(.12, .14, 3.3, 8, mats.metal, x, 1.65, z + s * (d / 2 - 2));
            kit.box(1.55, 1.1, .1, CREAM, x, 3, z + s * (d / 2 - 1.4));
            const rim = new THREE.TorusGeometry(.35, .045, 6, 16);
            rim.rotateX(Math.PI / 2);
            rim.translate(x, 2.55, z + s * (d / 2 - 1));
            kit.add(rim, GOLD);
        }
        kit.box(w - 3, .025, .07, CREAM, x, .12, z + 2);
        kit.box(w - 3, 1.2, .08, mats.metal, x, .6, z + 2);
        for (const sx of [-1, 1])
            for (const sz of [-1, 1])
                kit.cylinder(.12, .16, 6, 8, mats.metal, x + sx * (w / 2 + 1), 3, z + sz * (d / 2 - 1));
        for (const sx of [-1, 1]) {
            kit.box(2.4, .13, .65, mats.wood, x + sx * (w / 2 - 2), .55, z);
            for (const sz of [-1, 1])
                kit.box(.12, .52, .5, mats.metal, x + sx * (w / 2 - 2) + sz * .9, .27, z);
        }
    }
    else {
        // Three separate agility stations, clear of the west entrance and drinking point.
        for (const zz of [-3.5, 0, 3.5]) {
            kit.box(.12, .8, .12, mats.metal, x - 3, .4, z + zz);
            kit.box(.12, .8, .12, mats.metal, x - .5, .4, z + zz);
            kit.box(2.5, .1, .1, mats.wood, x - 1.75, .65, z + zz);
        }
        const tunnel = new THREE.TorusGeometry(1, .12, 7, 20);
        tunnel.translate(x - 6, 1.1, z - 4.5);
        kit.add(tunnel, mats.wood);
        kit.box(3, .12, 1.2, mats.wood, x + 6, .35, z - 4.5);
        kit.box(.15, 1.4, .15, mats.metal, x + 7, .7, z + 4.5);
        kit.box(1.2, .8, .7, mats.stone, x + 6, .4, z + 4.5);
        kit.box(3.0, .35, 1.0, mats.wood, x - 4, .19, z);
        kit.cylinder(.6, .6, .18, 16, mats.stone, x + 3, .15, z - 2);
        kit.cylinder(.48, .48, .08, 16, mats.waterJet, x + 3, .27, z - 2);
        kit.box(.75, 1.25, .45, mats.metal, x + 5, .63, z + 2);
        kit.box(2.4, .16, .65, mats.wood, x - 4, .63, z + 3);
    }
    kit.build(group, { castShadow: false, receiveShadow: true, name: `planned-${kind}-geometry` });
}
/** One source of truth for the four commercial streets and new activity lots. */
export function buildUrbanDistrict(mats) {
    const group = new THREE.Group();
    group.name = 'planned-four-sided-district';
    const categories = Object.fromEntries(['commercial', 'public', 'sports', 'pet', 'park', 'roads', 'landscape', 'lighting']
        .map(key => { const child = new THREE.Group(); child.name = `planned-${key}`; group.add(child); return [key, child]; }));
    const labelGroup = new THREE.Group();
    labelGroup.name = 'planned-labels';
    group.add(labelGroup);
    const places = [];
    const shopPicks = [];
    const pickTargets = [];
    const lightSpots = [];
    const paving = new Kit();
    for (const f of SITE_FACILITIES) {
        addShop(categories[['health', 'police', 'service'].includes(f.kind) ? 'public' : 'commercial'], mats, f);
        paving.plane(f.w + 2, f.d + 2, mats.plaza, f.x, .034, f.z);
        connector(paving, mats, f);
        const detail = new Kit(), side = f.front === 'east' || f.front === 'west', w = side ? f.d : f.w, d = side ? f.w : f.d, c = Math.cos(f.plan.rotation), sn = Math.sin(f.plan.rotation);
        const world = (u, v) => [f.x + u * c + v * sn, f.z - u * sn + v * c];
        for (const sign of [-1, 1]) {
            const x = sign * (w / 2 - 1.2), z = d / 2 + 5.1;
            detail.box(1.8, .42, .9, mats.stone, x, .21, z);
            detail.box(1.6, .22, .7, mats.hedge, x, .52, z);
            const [tx, tz] = world(sign * (w / 2 - 1.5), d / 2 + 5.2);
            landscapeTree('street-tree/' + f.id + '/' + sign, tx, tz, .46, f.district === 'north' ? 2 : 0, f.id + '-court');
            flowerDrift(tx, tz, 1.2, 1.2, 1);
            detail.box(.08, 3.3, .08, mats.metal, sign * (w / 2 - .4), 1.65, d / 2 + 4.3);
            detail.box(.7, .08, .3, GOLD, sign * (w / 2 - .4), 3.3, d / 2 + 4.3);
            if (!['flower', 'parcel'].includes(f.kind))
                detail.box(2, .11, .65, mats.wood, sign * (w / 2 - 1.3), .55, d / 2 + 2.3);
        }
        const forecourtDetails = new THREE.Group();
        forecourtDetails.position.set(f.x, 0, f.z);
        forecourtDetails.rotation.y = f.plan.rotation;
        detail.build(forecourtDetails, { castShadow: false, receiveShadow: true, name: 'street-furniture' });
        categories.landscape.add(forecourtDetails);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(f.w + .8, f.h + 2, f.d + .8), PICK_MATERIAL);
        pick.position.set(f.x, (f.h + 2) / 2, f.z);
        pick.userData.urbanShop = f.id;
        pick.userData.description = f.function;
        pick.userData.functions = f.function;
        pick.userData.front = f.front;
        group.add(pick);
        shopPicks.push({ id: f.id, name: f.name, subtitle: f.subtitle, pick });
        lightSpots.push({ x: f.x, z: f.z, y: 3.2, color: 0xffd4a4, intensity: 10, distance: 13 });
    }
    paving.build(categories.roads, { castShadow: false, receiveShadow: true, name: 'planned-forecourts' });
    const zones = [
        { id: 'planned-sports', name: '多功能运动场', subtitle: 'BASKETBALL · BADMINTON', ...SITE_ZONES.sports, kind: 'sports' },
        { id: 'planned-pets', name: '宠物活动草坪', subtitle: 'PET PARK', ...SITE_ZONES.pets, kind: 'pets' },
    ];
    for (const zone of zones) {
        addActivity(categories[zone.kind === 'pets' ? 'pet' : 'sports'], mats, zone.kind, zone.x, zone.z, zone.w, zone.d);
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(zone.name, zone.subtitle), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
        label.scale.set(8, 2.5, 1);
        label.position.set(zone.x, 6, zone.z);
        labelGroup.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(zone.w, 6, zone.d), PICK_MATERIAL);
        pick.position.set(zone.x, 3, zone.z);
        pick.userData.urbanPlace = zone.id;
        pick.userData.functions = zone.kind === 'sports' ? '篮球、羽毛球、健身与夜间照明' : '宠物活动、饮水、便袋和休息';
        group.add(pick);
        pickTargets.push(pick);
        places.push({ id: zone.id, name: zone.name, subtitle: zone.subtitle, x: zone.x, z: zone.z, label, pick });
    }
    for (const gate of [
        { id: 'planned-north-gate', name: '北苑次入口', subtitle: 'NORTH GATE', ...SITE_ZONES.northGate },
        { id: 'planned-main-gate', name: '南侧主入口', subtitle: 'MAIN GATE', ...SITE_ZONES.mainGate },
        { id: 'planned-east-gate', name: '东侧次入口', subtitle: 'EAST GATE', ...SITE_ZONES.eastGate },
        { id: 'planned-rear-gate', name: '后勤消防入口', subtitle: 'SERVICE / FIRE', ...SITE_ZONES.rearGate },
    ]) {
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(gate.name, gate.subtitle), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
        label.scale.set(7.5, 2.3, 1);
        label.position.set(gate.x, 7.5, gate.z);
        labelGroup.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(gate.w, 7, gate.d), PICK_MATERIAL);
        pick.position.set(gate.x, 3.5, gate.z);
        pick.userData.urbanPlace = gate.id;
        pick.userData.functions = gate.id === 'planned-main-gate' ? '车辆与人行分流、访客落客、门卫和入口水景' :
            gate.id === 'planned-east-gate' ? '车辆与人行门禁、门卫值守' : '后勤通行、消防通道与独立门禁';
        group.add(pick);
        pickTargets.push(pick);
        places.push({ id: gate.id, name: gate.name, subtitle: gate.subtitle, x: gate.x, z: gate.z, label, pick });
    }
    const publicPlaces = [
        { id: 'clubhouse', name: '湖光会所', x: 86, z: 124, w: 26, d: 16, functions: '公共会客、邻里休闲与会所接待' },
        { id: 'club-pool', name: '会所泳池', x: 86, z: 105, w: 22, d: 13, functions: '户外游泳、躺椅与池畔休憩' },
        { id: 'tennis', name: '社区网球场', x: 148, z: 94, w: 18, d: 28, functions: '网球、球员休憩与运动服务' },
        ...CONTEXT_BLOCKS.map((c, i) => ({ id: 'city-' + i, name: c.name ?? '城市公共建筑', ...c, functions: '城市公共服务与文化展示' })),
    ];
    for (const f of publicPlaces) {
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(f.name, 'PUBLIC SPACE'), transparent: true, depthWrite: false }));
        label.position.set(f.x, 8, f.z);
        label.scale.set(8, 2.4, 1);
        labelGroup.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(f.w, 8, f.d), PICK_MATERIAL);
        pick.position.set(f.x, 4, f.z);
        pick.userData.urbanPlace = f.id;
        pick.userData.functions = f.functions;
        pick.userData.region = f.id.startsWith('city-') ? '社区外围城市公共服务' : f.id === 'tennis' ? '东侧公共活动带' : '会所休闲服务区';
        group.add(pick);
        pickTargets.push(pick);
        places.push({ ...f, subtitle: 'PUBLIC SPACE', label, pick });
    }
    // Complete landscape attaches in app.ts after retained exterior footprints are registered.
    const problems = validateSiteLayout();
    if (problems.length)
        console.warn('[场地规划] 占地冲突', problems);
    return {
        group, categories, places, shopPicks, pickTargets, labelGroup, lightSpots,
        setCategoryVisible(category, visible) { categories[category].visible = visible; },
        setLabelsVisible(visible) { labelGroup.visible = visible; },
    };
}
