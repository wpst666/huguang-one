import { landscapeTree } from './outdoorAssets.js';
import { publicFacility } from './publicFacilities.js';
import { islandAccess } from './islandAccess.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
/** V6 新节点复用原沙盘的材质与渲染器；原湖、别墅和既有公园不被替换。 */
export function buildV6Landscape(mats) {
    const group = new THREE.Group();
    group.name = 'v6-landscape';
    const labels = new THREE.Group();
    labels.name = 'v6-landscape-labels';
    const places = [];
    const pickTargets = [];
    const lightSpots = [];
    const kit = new Kit();
    const pink = new THREE.MeshStandardMaterial({ color: 0xd990a5, roughness: 0.93, flatShading: true });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf1d49a, roughness: 0.94, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x293d3f, roughness: 0.91 });
    const place = (id, name, subtitle, x, z, w, d, y = 5) => {
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(name, subtitle), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
        label.position.set(x, y, z);
        label.scale.set(7.5, 2.3, 1);
        label.renderOrder = 50;
        labels.add(label);
        const pick = new THREE.Mesh(new THREE.BoxGeometry(w, y + 1, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        pick.position.set(x, (y + 1) / 2, z);
        pick.userData.parkPlace = id;
        group.add(pick);
        pickTargets.push(pick);
        places.push({ id, name, subtitle, x, z, label, pick });
    };
    const tree = (x, z, height = 1) => {
        const island = Math.hypot(x + 85, z - 25) < 11;
        landscapeTree('retained-v6-tree/' + x + '/' + z, x, z, height, 1, undefined, island ? .51 : 0);
    };
    // 湖心岛、景观亭及真正连通东岸的步行桥。保留原有两座自然小岛。
    const ix = -85, iz = 25;
    kit.cylinder(10.8, 11.7, 1.4, 32, mats.sand, ix, -0.43, iz);
    kit.cylinder(10.1, 10.3, 0.24, 32, mats.lawn, ix, 0.39, iz);
    kit.cylinder(4.2, 4.6, 0.24, 12, mats.stone, ix, 0.51, iz);
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + Math.PI / 8;
        const px = ix + Math.cos(a) * 3.4, pz = iz + Math.sin(a) * 3.4;
        kit.cylinder(0.2, 0.23, 3.2, 8, mats.wood, px, 2.35, pz);
        // No projecting boards on the east-west entrance corridor.
    }
    kit.cylinder(0.35, 4.5, 1.45, 8, mats.roofTile, ix, 4.45, iz);
    kit.cylinder(0.25, 0.35, 0.28, 8, mats.stone, ix, 5.3, iz);
    for (const [tx, tz] of [[-92, 30], [-91, 19], [-80, 32], [-78, 20]])
        tree(tx, tz, 0.65);
    for (let i = 0; i < 16; i++) {
        const a = i * Math.PI * 2 / 16;
        if (Math.cos(a) > .35 && Math.abs(Math.sin(a) * 8.4) < 2.6)
            continue;
        kit.cylinder(0.38, 0.5, 0.42, 6, i % 3 === 0 ? pink : mats.hedge, ix + Math.cos(a) * 8.4, 0.76, iz + Math.sin(a) * 8.4);
    }
    islandAccess(group, mats);
    publicFacility(group, 'bench', ix, iz + 2, 1, Math.PI).position.y = .63;
    publicFacility(group, 'bench', ix, iz - 2).position.y = .63;
    place('v6-island', '湖心岛景观亭', 'ISLAND PAVILION', ix, iz, 18, 18, 7);
    place('v6-cross-lake', '跨湖步行桥', 'LAKE BRIDGE', -65, iz, 30, 5, 4);
    lightSpots.push({ x: ix, z: iz, y: 3.3, color: 0xffd5a1, intensity: 18, distance: 18 });
    for (const x of [-79, -66, -53])
        lightSpots.push({ x, z: iz, y: 1.8, color: 0xffd4a0, intensity: 7, distance: 8 });
    // 六区中的花卉景观和生态雨水花园与儿童、适老、运动和滨湖休闲区分离。
    const fx = -171, fz = 120;
    kit.plane(31, 16, mats.plaza, fx, 0.055, fz);
    for (let row = -1; row <= 1; row++) {
        const x = fx + row * 8;
        kit.box(5.8, 0.32, 11.8, mats.stone, x, 0.17, fz);
        kit.box(5.4, 0.28, 11.3, mats.hedge, x, 0.42, fz);
        for (let j = 0; j < 7; j++)
            kit.cylinder(0.4, 0.55, 0.5, 7, (j + row + 3) % 2 ? pink : cream, x + (j % 2 ? 1 : -1), 0.77, fz - 4.5 + j * 1.5);
    }
    for (const [x, z] of [[-190, 126], [-145, 130], [-190, 111]])
        tree(x, z, 0.8);
    place('v6-flowers', '四季花卉景观区', 'SEASONAL FLOWERS', fx, fz, 31, 16, 5);
    const rx = -170, rz = -130;
    kit.plane(27, 19, mats.sand, rx, 0.03, rz);
    kit.plane(19, 11, mats.lawn, rx, 0.04, rz);
    kit.plane(11, 4, mats.water, rx, 0.05, rz);
    for (let i = 0; i < 18; i++) {
        const a = i * Math.PI * 2 / 18;
        const x = rx + Math.cos(a) * 10.6, z = rz + Math.sin(a) * 6.7;
        kit.cylinder(0.24, 0.36, 0.82, 6, i % 4 ? mats.leafDark : pink, x, 0.43, z);
    }
    for (const [x, z] of [[-186, -124], [-156, -124], [-181, -143]])
        tree(x, z, 0.75);
    kit.box(3.4, 0.13, 0.62, mats.wood, -154, 0.53, -139);
    place('v6-ecology', '生态雨水花园', 'RAIN GARDEN', rx, rz, 27, 19, 5);
    // 地下停车坡道：道路在此让出开口，坡面从地坪下降至 -3.2m。
    const ramp = new THREE.BufferGeometry();
    ramp.setAttribute('position', new THREE.Float32BufferAttribute([
        154, 0.05, -158, 166, 0.05, -158, 154, -3.2, -188,
        166, 0.05, -158, 166, -3.2, -188, 154, -3.2, -188,
    ], 3));
    ramp.computeVertexNormals();
    const slope = new THREE.Mesh(ramp, new THREE.MeshStandardMaterial({ color: 0x4e5557, roughness: 0.96, side: THREE.DoubleSide }));
    slope.name = 'underground-garage-ramp';
    slope.receiveShadow = true;
    group.add(slope);
    for (const side of [-1, 1]) {
        kit.box(0.35, 1.4, 30, mats.stone, 160 + side * 6.1, 0.7, -173);
        for (let z = -184; z <= -160; z += 6)
            kit.box(0.12, 1.0, 0.12, mats.metal, 160 + side * 6.3, 1.15, z);
    }
    kit.box(14.2, 1.1, 1.0, mats.stone, 160, 3.7, -187);
    kit.box(1.0, 7.0, 1.0, mats.stone, 153.5, 0.3, -187);
    kit.box(1.0, 7.0, 1.0, mats.stone, 166.5, 0.3, -187);
    kit.box(11.6, 3.3, 0.1, dark, 160, -1.55, -188.1);
    const garageSign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.25), new THREE.MeshBasicMaterial({ map: signTexture('地下停车场入口', 'PARKING'), transparent: true, side: THREE.DoubleSide }));
    garageSign.position.set(160, 3.9, -186.4);
    group.add(garageSign);
    place('v6-parking', '地下停车场入口', 'UNDERGROUND PARKING', 160, -174, 12, 29, 5);
    lightSpots.push({ x: 160, z: -187, y: 3.2, color: 0xffd4a0, intensity: 20, distance: 18 });
    // 西南主入口附近的访客上下客区，独立于车道与临时停车场。
    kit.plane(15, 9, mats.plaza, -225, 0.055, -162);
    kit.box(2.8, 0.13, 0.65, mats.wood, -220, 0.53, -163);
    kit.box(4, 0.36, 1.2, mats.stone, -227, 0.2, -159);
    kit.box(3.6, 0.3, 1.0, mats.hedge, -227, 0.48, -159);
    place('v6-dropoff', '访客上下客区', 'VISITOR DROP-OFF', -225, -162, 15, 9, 4);
    kit.build(group, { castShadow: false, receiveShadow: true, name: 'v6-landscape-kit' });
    return { group, labels, places, pickTargets, lightSpots };
}
