import { buildBoatLanding, BOARDING } from './boatLanding.js';
import { landscapeTree } from './outdoorAssets.js';
import { WALK_ROUTES, routeDistance } from './physicsSurfaces.js';
import { accessibleBridge } from './accessibleBridge.js';
import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { lakePolygon } from './terrain.js';
import { BUILDINGS, WORLD } from '../data/community.js';
import { signTexture } from '../core/textures.js';
import { pointInPolygon } from '../core/utils.js';
import { SITE_ZONES } from '../config/siteLayout.js';
const WARM = new THREE.MeshBasicMaterial({ color: 0xffd8a4 });
const PLAY_ORANGE = new THREE.MeshStandardMaterial({ color: 0xd77a45, roughness: 0.7 });
export function buildLakesideZones(mats) {
    const group = new THREE.Group();
    group.name = 'lakeside-zones';
    const categories = {
        children: new THREE.Group(),
        fitness: new THREE.Group(),
        entertainment: new THREE.Group(),
        water: new THREE.Group(),
        bridge: new THREE.Group(),
        flowers: new THREE.Group(),
        seating: new THREE.Group(),
        lighting: new THREE.Group(),
        labels: new THREE.Group(),
    };
    for (const [name, cat] of Object.entries(categories)) {
        cat.name = `zone-${name}`;
        group.add(cat);
    }
    const objects = [];
    const lightSpots = [];
    const places = [];
    const pickTargets = [];
    const interactives = [];
    const lake = lakePolygon();
    let lx = 0;
    let lz = 0;
    for (const [x, z] of lake) {
        lx += x;
        lz += z;
    }
    lx /= lake.length;
    lz /= lake.length;
    const outside = (x, z) => !pointInPolygon(x, z, lake) && x > WORLD.minX + 1 && x < WORLD.maxX - 1 && z > WORLD.minZ + 1 && z < WORLD.maxZ - 1;
    const offWalkway = (x, z, padding = .6) => { const clear = (a, b) => outside(a, b) && WALK_ROUTES.every(r => routeDistance(a, b, r) > r.width / 2 + padding); if (clear(x, z))
        return [x, z]; for (let radius = .5; radius <= 8; radius += .5)
        for (let i = 0; i < 32; i++) {
            const a = x + Math.cos(i * Math.PI / 16) * radius, b = z + Math.sin(i * Math.PI / 16) * radius;
            if (clear(a, b))
                return [a, b];
        } throw new Error('No clear service fixture position'); };
    const record = (name, kind, x, z, w, d, h) => {
        objects.push({ name, kind, x, z, box: new THREE.Box3(new THREE.Vector3(x - w / 2, 0, z - d / 2), new THREE.Vector3(x + w / 2, h, z + d / 2)) });
    };
    const addPlace = (id, name, sub, x, z, y, w, d) => {
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(name, sub), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
        label.scale.set(7.5, 2.3, 1);
        label.position.set(x, y, z);
        label.renderOrder = 50;
        categories.labels.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(w, y + 1, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        pick.position.set(x, (y + 1) / 2, z);
        pick.userData.parkPlace = id;
        pickTargets.push(pick);
        group.add(pick);
        places.push({ id, name, subtitle: sub, x, z, label, pick });
    };
    const actionPick = (action, x, z, w, h, d) => {
        const pick = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        pick.position.set(x, h / 2, z);
        pick.userData.parkAction = action;
        group.add(pick);
        interactives.push({ action, pick });
    };
    // ---------------- B 区：南岸儿童乐园 ----------------
    const bx = -75;
    const bz = -112;
    categories.children.position.set(0, 0, 0);
    const child = new THREE.Group();
    child.name = 'children-playground';
    categories.children.add(child);
    publicFacility(child, 'playground', bx, bz);
    record('儿童乐园', 'children', bx, bz, 24, 16, 4.2);
    addPlace('park-children', '儿童乐园', 'CHILDREN PLAY', bx, bz, 5.0, 24, 18);
    lightSpots.push({ x: bx, z: bz + 6, y: 3.0, color: 0xffd8ad, intensity: 22, distance: 22 });
    // 可交互儿童转马
    const carousel = new THREE.Group();
    carousel.name = 'children-carousel';
    carousel.position.set(bx + 9, 0.18, bz);
    publicFacility(carousel, 'carousel', 0, 0);
    categories.children.add(carousel);
    record('儿童转马', 'carousel', bx + 9, bz, 5, 5, 4);
    // ---------------- C 区：北岸老年健身 ----------------
    const ex = -112;
    const ez = 128;
    const elder = new THREE.Group();
    elder.name = 'elder-fitness';
    categories.fitness.add(elder);
    publicFacility(elder, 'fitness', ex, ez);
    record('老年健身区', 'fitness', ex, ez, 26, 17, 3.2);
    addPlace('park-fitness', '老年健身区', 'SENIOR FITNESS', ex, ez, 4.2, 26, 18);
    lightSpots.push({ x: ex, z: ez, y: 3.0, color: 0xffd8ad, intensity: 18, distance: 22 });
    // 可交互扭腰盘（单独动态组）
    const fitnessDisc = new THREE.Group();
    fitnessDisc.name = 'fitness-twister';
    fitnessDisc.position.set(ex - 9.0, 0.1, ez + 7.2);
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), mats.metal);
    fPole.position.y = 0.7;
    fitnessDisc.add(fPole);
    const fDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 18), PLAY_ORANGE);
    fDisc.position.y = 1.4;
    fitnessDisc.add(fDisc);
    categories.fitness.add(fitnessDisc);
    // ---------------- D 区：东岸娱乐广场 ----------------
    const dx = -36;
    const dz = -80;
    const fun = new THREE.Group();
    fun.name = 'entertainment-plaza';
    categories.entertainment.add(fun);
    const fk = new Kit();
    fk.cylinder(8.4, 8.4, 0.12, 32, mats.plaza, dx, 0.07, dz);
    // 舞台 + 背景架 + 顶棚
    fk.box(8.0, 0.5, 4.0, mats.stone, dx, 0.3, dz - 4.0);
    for (const sx of [-1, 1])
        for (const sz of [-1, 1])
            fk.box(0.16, 4.2, 0.16, mats.metal, dx + sx * 3.6, 2.1, dz - 5.6 + (sz + 1) * 1.6);
    fk.box(8.4, 0.22, 0.22, mats.metal, dx, 4.3, dz - 4.0);
    fk.box(8.4, 1.6, 0.12, mats.wood, dx, 3.5, dz - 6.0);
    for (let i = 0; i < 4; i += 1)
        fk.box(1.4, 0.18, 0.18, WARM, dx - 3.0 + i * 2.0, 4.0, dz - 5.9);
    // 弧形观众座阶
    for (let i = 0; i < 3; i += 1) {
        for (let j = -4; j <= 4; j += 1) {
            fk.box(1.4, 0.28, 0.7, mats.wood, dx + j * 1.5, 0.18 + i * 0.28, dz + 5.0 + i * 0.9);
        }
    }
    // 廊架 + 树阵 + 花坛
    for (const sx of [-1, 1]) {
        for (let i = 0; i < 4; i += 1)
            fk.box(0.12, 2.8, 0.12, mats.wood, dx + sx * 9.0, 1.4, dz - 4 + i * 3.0);
        fk.box(0.12, 0.12, 10.0, mats.wood, dx + sx * 9.0, 2.8, dz + 0.5);
    }
    for (const [px, pz] of [[dx - 11, dz - 6], [dx - 11, dz + 5], [dx + 11, dz - 6], [dx + 11, dz + 5]]) {
        fk.cylinder(1.2, 1.2, 0.5, 12, mats.stone, px, 0.25, pz);
        landscapeTree('event-planter-tree/' + px + '/' + pz, px, pz, .72, 1);
    }
    for (const sx of [-1, 1]) {
        fk.box(4.8, 0.4, 1.4, mats.stone, dx + sx * 5.5, 0.2, dz - 8.5);
        fk.box(4.4, 0.45, 1.1, mats.hedge, dx + sx * 5.5, 0.55, dz - 8.5);
    }
    fk.build(fun, { castShadow: false, receiveShadow: true, name: 'fun-kit' });
    record('娱乐活动区', 'entertainment', dx, dz, 19, 18, 5.0);
    addPlace('park-fun', '娱乐活动区', 'EVENT LAWN', dx, dz, 5.0, 19, 20);
    lightSpots.push({ x: dx, z: dz, y: 4.0, color: 0xffd6a2, intensity: 24, distance: 24 });
    // ---------------- 景观桥（靠岸弧形桥） ----------------
    const bridge = new THREE.Group();
    bridge.name = 'shore-bridge';
    categories.bridge.add(bridge);
    accessibleBridge(bridge, mats);
    record('弧形景观桥', 'bridge', -53, -39.5, 16, 34, 2.5);
    addPlace('park-bridge', '弧形景观桥', 'LAKESIDE BRIDGE', -53, -39.5, 3.2, 16, 34);
    for (let i = 0; i < 6; i += 1)
        lightSpots.push({ x: -50 - i * 1.2, z: -50 + i * 4.2, y: 2.1, color: 0xffd2a0, intensity: 6, distance: 9 });
    // ---------------- 码头与游船 ----------------
    const dockX = -50;
    const dockZ = 10;
    publicFacility(categories.water, 'dock', dockX, dockZ);
    buildBoatLanding(categories.water, mats);
    addPlace('park-dock', '游船码头', 'BOAT DOCK', dockX, dockZ, 2.8, 6, 16);
    record('游船码头', 'dock', dockX, dockZ, 4, 13, 1.8);
    // 游船：船体、座位、顶棚；每帧只更新变换
    const boatRoot = new THREE.Group();
    boatRoot.name = 'rental-boats';
    categories.water.add(boatRoot);
    const boats = [];
    for (let i = 0; i < 3; i += 1) {
        const boat = new THREE.Group();
        publicFacility(boat, 'boat', 0, 0);
        boat.position.set(i === 0 ? BOARDING.x : -65, BOARDING.boatY, i === 0 ? BOARDING.boatZ : 6 + i * 8);
        if (i === 0)
            boat.userData.moored = true;
        boatRoot.add(boat);
        boats.push({ group: boat, radius: 7 + i * 3, speed: 0.04 + i * 0.012, phase: i * 2.1 });
    }
    // ---------------- 中央喷泉 ----------------
    const fx = -102;
    const fz = 4;
    const fountain = new THREE.Group();
    fountain.name = 'lake-fountain';
    categories.water.add(fountain);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.0, 0.5, 28), mats.stone);
    base.position.set(fx, -1.1, fz);
    fountain.add(base);
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.45, 24), mats.sidewalk);
    tier1.position.set(fx, -0.75, fz);
    fountain.add(tier1);
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.4, 20), mats.stone);
    tier2.position.set(fx, -0.35, fz);
    fountain.add(tier2);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 4.2, 16), mats.sidewalk);
    pillar.position.set(fx, 1.5, fz);
    fountain.add(pillar);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.1, 0.35, 20), mats.stone);
    bowl.position.set(fx, 3.4, fz);
    fountain.add(bowl);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), WARM);
    top.position.set(fx, 4.3, fz);
    fountain.add(top);
    for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.55, 8), mats.metal);
        nozzle.position.set(fx + Math.cos(a) * 3.5, -0.05, fz + Math.sin(a) * 3.5);
        fountain.add(nozzle);
    }
    for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 2.4, 6), mats.waterJet);
        jet.position.set(fx + Math.cos(a) * 3.5, 1.2, fz + Math.sin(a) * 3.5);
        jet.rotation.z = Math.cos(a) * 0.25;
        jet.rotation.x = Math.sin(a) * 0.25;
        fountain.add(jet);
    }
    // 水花粒子（低数量、循环动画）
    const count = 90;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        const r = 0.8 + (i % 7) * 0.25;
        positions[i * 3] = fx + Math.cos(a) * r;
        positions[i * 3 + 1] = 3.2 + (i % 9) * 0.08;
        positions[i * 3 + 2] = fz + Math.sin(a) * r;
        phases[i] = (i / count) * Math.PI * 2;
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({ color: 0xe8f6ff, size: 0.38, transparent: true, opacity: 0.8, depthWrite: false }));
    categories.water.add(spray);
    record('中央喷泉', 'fountain', fx, fz, 13, 13, 5.0);
    addPlace('park-fountain', '中央喷泉', 'LAKE FOUNTAIN', fx, fz, 6.0, 14, 14);
    lightSpots.push({ x: fx, z: fz, y: 2.0, color: 0x9ddcff, intensity: 28, distance: 26 });
    lightSpots.push({ x: fx, z: fz + 7, y: 1.0, color: 0xffd6a0, intensity: 12, distance: 16 });
    // Retired spurs ended in planting beds; west deck is now attached by lakesidePark.
    addPlace('park-west', '西岸观景台', 'WEST LOOKOUT', -160, 34, 3.8, 8, 12);
    // ---------------- 花境 / 座椅 / 灯光 ----------------
    const flowerStems = [];
    const bedKit = new Kit();
    const addBed = (cx, cz, w, d, n, colors) => {
        // Validate the entire rectangle, not just its centre; discard obsolete beds on paths.
        for (let x = cx - w / 2; x <= cx + w / 2 + .01; x += .4)
            for (let z = cz - d / 2; z <= cz + d / 2 + .01; z += .4)
                if (!outside(x, z) || WALK_ROUTES.some(r => routeDistance(x, z, r) < r.width / 2 + .45))
                    return;
        if (outside(cx, cz)) {
            bedKit.box(w, 0.16, d, mats.stone, cx, 0.09, cz);
            bedKit.box(w - 0.55, 0.1, d - 0.55, mats.leafDark, cx, 0.18, cz);
        }
        for (let i = 0; i < n; i += 1) {
            const a = (i / n) * Math.PI * 2;
            const r = Math.sqrt((i + 0.5) / n);
            const x = cx + Math.cos(a) * r * w * 0.5;
            const z = cz + Math.sin(a) * r * d * 0.5;
            if (!outside(x, z))
                continue;
            if (Math.hypot(x - bx, z - bz) < 13 || Math.hypot(x - ex, z - ez) < 14 || Math.hypot(x - dx, z - dz) < 10)
                continue;
            flowerStems.push({ x, z, h: 0.55 + (i % 4) * 0.10, color: colors[i % colors.length] });
        }
    };
    addBed(-42, 96, 10, 5, 34, [0xe36d7a, 0xf0b45e, 0xd7c95c]);
    addBed(-34, 40, 8, 5, 28, [0xd986b0, 0xf2e28a, 0xeef0e8]);
    addBed(-75, -96, 12, 4, 32, [0xe07b57, 0xf0cf60, 0xdc8fb1]);
    addBed(-112, 113, 9, 4, 26, [0xcb7f9f, 0xf0d36e, 0xeae6d8]);
    addBed(-36, -66, 6, 4, 20, [0xe36d7a, 0xf0b45e]);
    addBed(-75, -98, 7, 3, 26, [0xe07b57, 0xf0cf60, 0xdc8fb1]);
    addBed(-112, 118, 7, 3, 24, [0xcb7f9f, 0xf0d36e, 0xeae6d8]);
    addBed(-31, -88, 6, 3, 22, [0xe36d7a, 0xf0b45e, 0x8fb36b]);
    addBed(-30, 64, 5, 3, 18, [0xd986b0, 0xf2e28a, 0xeef0e8]);
    bedKit.build(categories.flowers, { castShadow: false, receiveShadow: true, name: 'flower-bed-borders' });
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 1, 4).translate(0, 0.5, 0);
    const headGeo = new THREE.IcosahedronGeometry(0.17, 0);
    const stemMesh = new THREE.InstancedMesh(stemGeo, mats.leafDark, flowerStems.length);
    const headMesh = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), flowerStems.length);
    const matrix = new THREE.Matrix4();
    flowerStems.forEach((f, i) => {
        matrix.compose(new THREE.Vector3(f.x, 0, f.z), new THREE.Quaternion(), new THREE.Vector3(1, f.h, 1));
        stemMesh.setMatrixAt(i, matrix);
        matrix.compose(new THREE.Vector3(f.x, f.h, f.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
        headMesh.setMatrixAt(i, matrix);
        headMesh.setColorAt(i, new THREE.Color(f.color));
    });
    stemMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    if (headMesh.instanceColor)
        headMesh.instanceColor.needsUpdate = true;
    categories.flowers.add(stemMesh);
    categories.flowers.add(headMesh);
    // 沿湖座椅（只在湖外、避开组团）
    const benchSpots = [
        [-44, 34, 0.3], [-44, 58, 0.2], [-50, 78, 0.4], [-62, 106, 0.7],
        [-88, 122, 1.1], [-118, 116, 1.5], [-138, 94, 2.0], [-146, 54, 2.5],
        [-142, 10, 3.0], [-132, -52, 3.4], [-112, -96, 3.8], [-82, -106, 4.2],
        [-52, -92, 4.8], [-44, -54, 5.3], [-42, -12, 5.8], [-42, 14, 0.0],
    ];
    let benchIndex = 0;
    for (const [x, z, rot] of benchSpots) {
        if (!outside(x, z))
            continue;
        if (Math.hypot(x - bx, z - bz) < 18 || Math.hypot(x - ex, z - ez) < 19 || Math.hypot(x - dx, z - dz) < 13)
            continue;
        const bk2 = new Kit();
        bk2.box(2.2, 0.1, 0.62, mats.wood, x, 0.5, z, rot);
        bk2.box(2.2, 0.52, 0.08, mats.wood, x, 0.78, z + 0.3, rot);
        for (const side of [-1, 1]) {
            bk2.box(0.1, 0.5, 0.55, mats.metal, x + Math.cos(rot) * side * 0.9, 0.28, z - Math.sin(rot) * side * 0.9);
        }
        publicFacility(categories.seating, 'bench', x, z, 1, rot);
        record(`环湖座椅-${benchIndex + 1}`, 'bench', x, z, 2.2, 0.8, 1.0);
        benchIndex += 1;
    }
    // 较安静的 A 区增加带扶手座椅
    for (const [x, z] of [[-36, 74], [-28, 78], [-44, 88]]) {
        if (!outside(x, z))
            continue;
        publicFacility(categories.seating, 'bench', x, z);
    }
    // Every lamp keeps the continuous pedestrian corridor clear.
    for (const [tx, tz] of [[-38, 20], [-38, 50], [-48, 92], [-80, 114], [-118, 118], [-148, 70], [-146, 20], [-120, -92], [-70, -98], [-44, -72]]) {
        if (!outside(tx, tz))
            continue;
        let x = tx, z = tz;
        const clear = (x, z) => outside(x, z) && WALK_ROUTES.every(r => routeDistance(x, z, r) > r.width / 2 + .6);
        if (!clear(x, z)) {
            let found = false;
            for (let radius = .5; radius <= 8 && !found; radius += .5)
                for (let i = 0; i < 24 && !found; i++) {
                    const nx = tx + Math.cos(i * Math.PI / 12) * radius, nz = tz + Math.sin(i * Math.PI / 12) * radius;
                    if (clear(nx, nz)) {
                        x = nx;
                        z = nz;
                        found = true;
                    }
                }
            if (!found)
                throw new Error('No safe lamp position');
        }
        const k = new Kit();
        k.cylinder(0.08, 0.1, 3.2, 8, mats.metal, x, 1.6, z);
        k.box(0.28, 0.12, 0.28, mats.metal, x, 3.2, z);
        k.build(categories.lighting, { castShadow: false, receiveShadow: true, name: `park-lamp-${x}` });
        lightSpots.push({ x, z, y: 3.0, color: 0xffd7a1, intensity: 10, distance: 13 });
    }
    // 宠物饮水/拾便提示（不进入儿童/老年区）
    for (const [tx, tz] of [[-40, 62], [-58, -88]]) {
        if (!outside(tx, tz))
            continue;
        const [x, z] = offWalkway(tx, tz, 1.1);
        const k = new Kit();
        k.cylinder(0.22, 0.22, 0.55, 10, mats.metal, x, 0.28, z);
        k.cylinder(0.28, 0.28, 0.08, 12, mats.waterJet, x, 0.56, z);
        k.box(0.3, 0.8, 0.25, mats.metal, x + 0.5, 0.4, z);
        k.build(categories.water, { castShadow: false, receiveShadow: true, name: `pet-water-${x}` });
        addPlace(`pet-zone-${x}`, '宠物饮水点', 'PET WATER', x, z, 1.8, 4, 4);
    }
    // 四岸外围遮阴乔木与灌木（只在外围，不进入器械/游乐/舞台）
    const tree = (x, z, scale, tone) => {
        if (!outside(x, z))
            return;
        [x, z] = offWalkway(x, z, .28 * scale + .55);
        landscapeTree('retained-zone-tree/' + x + '/' + z, x, z, scale, tone);
    };
    for (const [x, z, sc, tn] of [
        [-92, -114, 1.2, 0], [-58, -114, 1.0, 1], [-92, -100, 0.9, 2], [-58, -100, 1.1, 0],
        [-129, 124, 1.0, 1], [-95, 124, 1.2, 0], [-129, 136, 0.8, 2], [-95, 136, 0.9, 1],
        [-50, -93, 1.1, 0], [-22, -93, 0.9, 2], [-50, -67, 1.0, 1], [-24, -67, 0.8, 0],
    ])
        tree(x, z, sc, tn);
    // 外围绿篱/花境围合
    for (const [x, z, w, d] of [[-75, -122, 22, 1.2], [-112, 137, 22, 1.2], [-36, -91, 18, 1.2]]) {
        if (outside(x, z)) {
            let clear = true;
            for (let u = x - w / 2; u <= x + w / 2; u += .4)
                for (let v = z - d / 2; v <= z + d / 2; v += .4)
                    if (WALK_ROUTES.some(r => routeDistance(u, v, r) < r.width / 2 + .5))
                        clear = false;
            if (!clear)
                continue;
            const k = new Kit();
            k.box(w, 0.55, d, mats.hedge, x, 0.28, z);
            k.build(categories.flowers, { castShadow: false, receiveShadow: true, name: `zone-hedge-${x}` });
        }
    }
    // 公园服务设施：湖畔小站、公共卫生间、垃圾桶、野餐桌
    const serviceKit = new Kit();
    const kioskX = -46;
    const kioskZ = 94;
    serviceKit.box(4.6, 0.25, 4.0, mats.stone, kioskX, 0.12, kioskZ);
    serviceKit.box(3.8, 2.6, 3.0, mats.wood, kioskX, 1.4, kioskZ);
    serviceKit.box(3.0, 1.0, 0.15, mats.glass, kioskX, 2.1, kioskZ + 1.52);
    serviceKit.box(4.4, 0.18, 4.4, mats.metal, kioskX, 2.8, kioskZ);
    serviceKit.box(0.14, 2.6, 0.14, mats.metal, kioskX - 1.9, 1.4, kioskZ + 1.9);
    serviceKit.box(0.14, 2.6, 0.14, mats.metal, kioskX + 1.9, 1.4, kioskZ + 1.9);
    serviceKit.box(0.9, 0.12, 2.4, mats.wood, kioskX - 1.6, 0.5, kioskZ - 1.2);
    serviceKit.build(categories.entertainment, { castShadow: false, receiveShadow: true, name: 'park-kiosk' });
    addPlace('park-kiosk', '湖畔小站', 'PARK KIOSK', kioskX, kioskZ, 3.4, 5, 5);
    record('湖畔小站', 'service', kioskX, kioskZ, 4.6, 4.2, 3.0);
    const wcX = -80;
    const wcZ = 124;
    const wc = new Kit();
    wc.box(3.6, 2.9, 3.0, mats.stone, wcX, 1.45, wcZ);
    wc.box(4.0, 0.2, 3.4, mats.metal, wcX, 3.0, wcZ);
    wc.box(1.0, 2.0, 0.12, mats.metal, wcX, 1.0, wcZ + 1.55);
    wc.box(0.8, 0.5, 0.1, mats.sidewalk, wcX, 2.35, wcZ + 1.6);
    wc.build(categories.entertainment, { castShadow: false, receiveShadow: true, name: 'park-wc' });
    addPlace('park-wc', '公共卫生间', 'PUBLIC WC', wcX, wcZ, 3.4, 4, 4);
    record('公共卫生间', 'service', wcX, wcZ, 3.6, 3.0, 3.2);
    for (const [tx, tz] of [[-44, 90], [-76, -104], [-108, 122], [-38, -74]]) {
        if (!outside(tx, tz))
            continue;
        const [x, z] = offWalkway(tx, tz);
        const t = new Kit();
        t.cylinder(0.22, 0.2, 0.8, 10, mats.metal, x, 0.4, z);
        t.cylinder(0.26, 0.26, 0.08, 12, mats.metal, x, 0.82, z);
        t.build(categories.entertainment, { castShadow: false, receiveShadow: true, name: `park-bin-${tx}` });
    }
    for (const [px, pz, rot] of [[-54, 82, 0.4], [-30, -82, 1.2]]) {
        if (!outside(px, pz))
            continue;
        const t = new Kit();
        t.box(2.2, 0.14, 1.2, mats.wood, px, 0.7, pz, rot);
        for (const sx of [-0.8, 0.8])
            t.box(0.12, 0.7, 0.12, mats.metal, px + sx, 0.35, pz - 0.45);
        t.box(0.8, 0.1, 0.5, mats.wood, px, 0.6, pz + 0.7, rot);
        t.build(categories.seating, { castShadow: false, receiveShadow: true, name: `picnic-${px}` });
    }
    actionPick('carousel', bx + 9, bz, 6.0, 4.2, 6.0);
    actionPick('fitness', ex - 9.0, ez + 7.2, 4.0, 2.5, 4.0);
    actionPick('fountain', fx, fz, 14, 6, 14);
    actionPick('boats', dockX, dockZ, 7, 2.4, 16);
    // The plan places children's play and senior fitness east of the lake.
    // Move their complete modeled groups, labels, pick volumes and audit boxes
    // together. The lake, existing villas and roads retain their coordinates.
    const childDx = SITE_ZONES.children.x - bx;
    const childDz = SITE_ZONES.children.z - bz;
    const seniorDx = SITE_ZONES.senior.x - ex;
    const seniorDz = SITE_ZONES.senior.z - ez;
    categories.children.position.set(childDx, 0, childDz);
    categories.fitness.position.set(seniorDx, 0, seniorDz);
    for (const item of objects) {
        const move = item.kind === 'children' || item.kind === 'carousel' ?
            [childDx, childDz] : item.kind === 'fitness' ? [seniorDx, seniorDz] : null;
        if (move) {
            item.x += move[0];
            item.z += move[1];
            item.box.translate(new THREE.Vector3(move[0], 0, move[1]));
        }
    }
    for (const item of places) {
        const move = item.id === 'park-children' ? [childDx, childDz] :
            item.id === 'park-fitness' ? [seniorDx, seniorDz] : null;
        if (move) {
            item.x += move[0];
            item.z += move[1];
            item.label.position.x += move[0];
            item.label.position.z += move[1];
            item.pick.position.x += move[0];
            item.pick.position.z += move[1];
        }
    }
    for (const action of interactives) {
        const move = action.action === 'carousel' ? [childDx, childDz] :
            action.action === 'fitness' ? [seniorDx, seniorDz] : null;
        if (move) {
            action.pick.position.x += move[0];
            action.pick.position.z += move[1];
        }
    }
    for (const spot of lightSpots) {
        if (Math.hypot(spot.x - bx, spot.z - bz) < 12) {
            spot.x += childDx;
            spot.z += childDz;
        }
        else if (Math.hypot(spot.x - ex, spot.z - ez) < 12) {
            spot.x += seniorDx;
            spot.z += seniorDz;
        }
    }
    // -------- 空间检测 --------
    const overlaps = [];
    const villaBoxes = BUILDINGS.map((b) => {
        const half = b.type === 'A' ? 9.4 : b.type === 'B' ? 7.8 : 6.8;
        return { id: b.id, box: new THREE.Box3(new THREE.Vector3(b.x - half, 0, b.z - half), new THREE.Vector3(b.x + half, 12, b.z + half)) };
    });
    for (const o of objects) {
        for (const v of villaBoxes) {
            if (o.box.intersectsBox(v.box))
                overlaps.push({ a: o.name, b: v.id, type: 'zone/villa', x: o.x, z: o.z, allowed: false, suggestion: '移出别墅占地' });
        }
        if (!['bridge', 'dock', 'fountain', 'deck'].includes(o.kind) && pointInPolygon(o.x, o.z, lake)) {
            overlaps.push({ a: o.name, b: '湖泊', type: 'zone/lake', x: o.x, z: o.z, allowed: false, suggestion: '移出湖面' });
        }
    }
    let time = 0;
    const state = { fountain: true, boats: true, carousel: true, fitness: true };
    return {
        group,
        categories,
        places,
        pickTargets,
        interactives,
        lightSpots,
        objects,
        overlaps,
        state,
        actions: {
            toggleFountain() { state.fountain = !state.fountain; spray.visible = state.fountain; return state.fountain; },
            toggleBoats() { state.boats = !state.boats; return state.boats; },
            toggleCarousel() { state.carousel = !state.carousel; return state.carousel; },
            toggleFitness() { state.fitness = !state.fitness; return state.fitness; },
        },
        update(dt) {
            time += dt;
            for (const boat of boats) {
                if (boat.group.userData.rider || boat.group.userData.moored)
                    continue;
                const a = time * boat.speed * (state.boats ? 1 : 0.15) + boat.phase;
                boat.group.position.x = -65 + Math.cos(a) * boat.radius;
                boat.group.position.z = 6 + Math.sin(a) * boat.radius;
                boat.group.rotation.y = -a + Math.PI / 2;
                boat.group.position.y = BOARDING.boatY + Math.sin(time * 1.2 + boat.phase) * 0.035;
            }
            if (state.carousel)
                carousel.rotation.y += dt * 0.55;
            if (state.fitness) {
                fDisc.rotation.y += dt * 1.4;
                fitnessDisc.rotation.y += dt * 0.35;
            }
            spray.visible = state.fountain;
            if (!state.fountain)
                return;
            const pos = spray.geometry.getAttribute('position');
            for (let i = 0; i < count; i += 1) {
                const a = phases[i] + time * 0.35;
                const r = 0.65 + (i % 7) * 0.23 + Math.sin(time * 1.5 + i) * 0.08;
                pos.setXYZ(i, fx + Math.cos(a) * r, 3.2 + ((time * 0.9 + i * 0.13) % 1.6), fz + Math.sin(a) * r);
            }
            pos.needsUpdate = true;
            top.scale.setScalar(1 + Math.sin(time * 2.0) * 0.04);
        },
        setCategoryVisible(category, visible) {
            categories[category].visible = visible;
        },
        setLabelsVisible(visible) {
            categories.labels.visible = visible;
        },
    };
}
