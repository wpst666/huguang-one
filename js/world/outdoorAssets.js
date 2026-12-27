import { WALK_ROUTES, routeDistance, solidBox } from './physicsSurfaces.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SPATIAL, inside, boxRecord, canPlace, registerSpatial } from '../config/spatial.js';
import { addCollider } from './colliders.js';
const leaves = [0x60795a, 0x889e6b, 0x78917b].map(color => new THREE.MeshStandardMaterial({ color, roughness: .9 }));
const flowers = [0xd6b7b0, 0xe1cd9f].map(color => new THREE.MeshStandardMaterial({ color, roughness: .85 }));
const trees = [];
const beds = [];
const designedBeds = [];
export function resetOutdoorAssets() { trees.length = 0; beds.length = 0; designedBeds.length = 0; }
/** Locations are clipped to registered planting-bed polygons by the landscape planner. */
export function plantedAsset(x, z, s, theme, layer = 0) { designedBeds.push({ x, z, s, theme, layer }); }
export function outdoorAssetCounts() { return { trees: trees.length, shrubs: beds.length + designedBeds.filter(p => p.layer === 0).length, flowers: designedBeds.filter(p => p.layer === 1).length, groundcover: designedBeds.filter(p => p.layer === 2).length }; }
export function landscapeTree(id, x, z, s, theme, parent, baseY = 0) {
    if (WALK_ROUTES.some(r => routeDistance(x, z, r) < r.width / 2 + .35 * s + .1))
        return false;
    if ([...SPATIAL.values()].some(r => r.id.startsWith('leisure/') && inside([x, z], r.polygon)))
        return false;
    const r = boxRecord(id, id, 'tree', x, z, 4.8 * s + .24, 4.8 * s + .24, 0, parent);
    if (!canPlace(r))
        return false;
    registerSpatial({ ...r, allowLake: baseY > .1 });
    trees.push({ x, z, s, theme, y: baseY });
    addCollider(x, z, .23 * s, .23 * s, 0, baseY, baseY + 3 * s);
    return true;
}
export function flowerDrift(x, z, w, d, theme = 0) {
    for (const [u, v, s] of [[-.35, -.15, .7], [-.08, .18, .8], [.22, -.12, .65], [.39, .22, .55]])
        beds.push({ x: x + u * w, z: z + v * d, s, theme });
}
export function buildOutdoorAssets(m) {
    const seats = [...SPATIAL.values()].filter(r => r.kind === 'furniture' && /seat|bench/.test(r.id));
    const leisure = [...SPATIAL.values()].filter(r => r.id.startsWith('leisure/'));
    const clear = (p, radius) => !leisure.some(r => inside([p.x, p.z], r.polygon)) && WALK_ROUTES.every(r => routeDistance(p.x, p.z, r) > r.width / 2 + radius * p.s + .2) && !seats.some(r => { if (inside([p.x, p.z], r.polygon))
        return true; return r.polygon.some((a, i) => { const b = r.polygon[(i + 1) % r.polygon.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t) < radius * p.s + .15; }); });
    for (let i = beds.length - 1; i >= 0; i--)
        if (!clear(beds[i], 1))
            beds.splice(i, 1);
    for (let i = designedBeds.length - 1; i >= 0; i--)
        if (!clear(designedBeds[i], designedBeds[i].layer === 0 ? 1 : .6))
            designedBeds.splice(i, 1);
    const group = new THREE.Group();
    group.name = 'estate-instanced-five-layer-planting';
    for (const [i, p] of trees.entries())
        solidBox(group, 'tree-trunk/' + i, p.x, p.y + 1.5 * p.s, p.z, .60 * p.s, 3 * p.s, .60 * p.s);
    const dummy = new THREE.Object3D();
    const merge = (g) => mergeGeometries(g.map(g => g.index ? g.toNonIndexed() : g));
    const crowns = [
        merge([new THREE.SphereGeometry(1, 8, 5).scale(1.9, .65, 1.4).translate(.5, 5.5, 0), new THREE.SphereGeometry(1, 8, 5).scale(1.6, .65, 1.2).translate(-.8, 4.4, .2), new THREE.SphereGeometry(1, 8, 5).scale(1.4, .5, 1.3).translate(.7, 3.8, -.2)]),
        merge([new THREE.SphereGeometry(1.6, 8, 5).scale(1, 1.15, .9).translate(0, 4.4, 0), new THREE.SphereGeometry(1.2, 8, 5).translate(1, 3.8, .4), new THREE.SphereGeometry(1.3, 8, 5).translate(-.9, 4, -.3)]),
        merge([new THREE.SphereGeometry(1, 8, 5).scale(1.8, 1, 1.5).translate(0, 4.6, 0), new THREE.SphereGeometry(1, 8, 5).scale(1.2, .9, 1.2).translate(1, 3.9, .6), new THREE.SphereGeometry(1, 8, 5).scale(1.3, .8, 1.2).translate(-.9, 3.8, -.6)]),
    ];
    const branch = (points, radius) => {
        const curve = new THREE.CatmullRomCurve3(points), v = [], uv = [], indices = [], segments = 8, sides = 7;
        for (let i = 0; i <= segments; i++) {
            const t = i / segments, p = curve.getPoint(t), axis = curve.getTangent(t).normalize(), side = new THREE.Vector3(0, 0, 1).cross(axis).normalize(), up = axis.clone().cross(side);
            for (let j = 0; j <= sides; j++) {
                const angle = j / sides * Math.PI * 2, r = radius * (1 - .78 * t) * (1 + .08 * Math.sin(j * 2.4 + i));
                const q = p.clone().addScaledVector(side, Math.cos(angle) * r).addScaledVector(up, Math.sin(angle) * r);
                v.push(q.x, q.y, q.z);
                uv.push(j / sides, t * 2);
                if (i < segments && j < sides) {
                    const k = i * (sides + 1) + j;
                    indices.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1);
                }
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
    };
    const branches = [branch([new THREE.Vector3(0, 0, 0), new THREE.Vector3(.08, 1.7, .05), new THREE.Vector3(-.1, 3.2, -.03), new THREE.Vector3(.18, 5, .06)], .24)];
    for (let i = 0; i < 8; i++) {
        const a = i * 2.39996, y = 2.4 + (i % 3) * .45, end = new THREE.Vector3(Math.sin(a) * 1.5, 4.2 + (i % 4) * .3, Math.cos(a) * 1.3);
        branches.push(branch([new THREE.Vector3(0, y, 0), new THREE.Vector3(Math.sin(a) * .6, y + .65, Math.cos(a) * .6), end], .10));
    }
    const trunk = merge(branches), bark = document.createElement('canvas');
    bark.width = 128;
    bark.height = 256;
    const barkCtx = bark.getContext('2d');
    barkCtx.fillStyle = '#665342';
    barkCtx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 95; i++) {
        const x = (i * 47) % 128;
        barkCtx.strokeStyle = i % 3 ? '#473c31' : '#8d7861';
        barkCtx.lineWidth = .5 + (i % 4) * .35;
        barkCtx.beginPath();
        for (let j = 0; j <= 12; j++) {
            const y = j * 22, q = x + Math.sin(j * .8 + i) * 2;
            j ? barkCtx.lineTo(q, y) : barkCtx.moveTo(q, y);
        }
        barkCtx.stroke();
    }
    const barkMap = new THREE.CanvasTexture(bark);
    barkMap.colorSpace = THREE.SRGBColorSpace;
    barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
    const barkMaterial = m.trunk.clone();
    barkMaterial.color.setHex(0xc6b9a3);
    barkMaterial.map = barkMap;
    barkMaterial.bumpMap = barkMap;
    barkMaterial.bumpScale = .045;
    barkMaterial.roughness = .95;
    const instantiate = (geo, mat, list, parent = group) => { if (!list.length)
        return; const mesh = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { dummy.position.set(p.x, p.y ?? 0, p.z); dummy.scale.setScalar(p.s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }); mesh.computeBoundingSphere(); mesh.castShadow = false; parent.add(mesh); };
    treeBatches.length = 0;
    const treeMeshes = (geo, mat, list, near) => { if (!list.length)
        return; const mesh = new THREE.InstancedMesh(geo, mat, list.length); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = near; group.add(mesh); treeBatches.push({ mesh, list, near }); };
    treeMeshes(trunk, barkMaterial, trees, true);
    treeMeshes(new THREE.CylinderGeometry(.12, .23, 4.6, 5).translate(0, 2.3, 0), barkMaterial, trees, false);
    for (let i = 0; i < 3; i++) {
        const list = trees.filter(p => p.theme % 3 === i);
        // Smaller irregular foliage lobes reveal the branching silhouette at pedestrian distance.
        const lobes = [];
        for (let j = 0; j < 9; j++) {
            const a = j * 2.39996, r = j ? 1.15 : 0;
            const g = new THREE.SphereGeometry(1, 9, 6).scale(.85, .85 + (j % 3) * .15, .75).translate(Math.sin(a) * r, 4.1 + (j % 3) * .5, Math.cos(a) * r);
            const pos = g.getAttribute('position');
            for (let k = 0; k < pos.count; k++) {
                const f = 1 + .035 * Math.sin(k * 2.1 + j);
                pos.setX(k, pos.getX(k) * f);
                pos.setZ(k, pos.getZ(k) * f);
            }
            g.computeVertexNormals();
            lobes.push(g);
        }
        treeMeshes(merge(lobes), leaves[i], list, true);
        treeMeshes(crowns[i], leaves[i], list, false);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#bdc9a2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
        const a = i * 2.399963, r = Math.sqrt((i + .5) / 260) * 119, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = ['#6d8759', '#9aae7d', '#54724d', '#b6bd87'][i % 4];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    for (const mat of leaves) {
        mat.map = tex;
        mat.needsUpdate = true;
    }
    const shadeCanvas = document.createElement('canvas');
    shadeCanvas.width = 64;
    shadeCanvas.height = 64;
    const shadeCtx = shadeCanvas.getContext('2d'), gradient = shadeCtx.createRadialGradient(32, 32, 3, 32, 32, 31);
    gradient.addColorStop(0, 'rgba(20,35,19,.22)');
    gradient.addColorStop(.5, 'rgba(20,35,19,.12)');
    gradient.addColorStop(1, 'rgba(20,35,19,0)');
    shadeCtx.fillStyle = gradient;
    shadeCtx.fillRect(0, 0, 64, 64);
    const shadeMaterial = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadeCanvas), transparent: true, depthWrite: false });
    instantiate(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2).translate(0, .055, 0), shadeMaterial, trees);
    const shrub = new THREE.SphereGeometry(1, 8, 5).scale(1, .6, .8).translate(0, .5, 0);
    instantiate(shrub, m.hedge, beds);
    for (let i = 0; i < 2; i++)
        instantiate(new THREE.SphereGeometry(.55, 7, 5).scale(1, .5, 1).translate(0, 1, 0), flowers[i], beds.filter(p => p.theme % 2 === i));
    // Batched layers share geometry and material; the full community adds no per-plant Mesh.
    const lowShrub = new THREE.SphereGeometry(1, 8, 5).scale(1, .58, .85).translate(0, .5, 0);
    const bloom = new THREE.SphereGeometry(1, 5, 3).scale(.7, .24, .6).translate(0, .62, 0);
    const cover = new THREE.SphereGeometry(1, 5, 3).scale(.75, .12, .6).translate(0, .18, 0);
    const low = new THREE.IcosahedronGeometry(1, 0).scale(1, .58, .85).translate(0, .5, 0);
    const flatBloom = new THREE.PlaneGeometry(1.4, 1.2).rotateX(-Math.PI / 2).translate(0, .57, 0);
    const flatCover = new THREE.PlaneGeometry(1.5, 1.2).rotateX(-Math.PI / 2).translate(0, .14, 0);
    // Five geographic batches have independent LODs. Far gardens render the same planted area
    // with a low triangle canopy; interaction boxes and landscape footprints remain independent.
    const region = (x, z) => z > 145 ? 0 : z < -145 ? 1 : x < -200 ? 2 : x > 120 ? 3 : 4;
    const centres = [[-40, 215], [-40, -215], [-278, 0], [208, 0], [-50, 0]];
    for (let tile = 0; tile < 5; tile++) {
        const [cx, cz] = centres[tile], near = new THREE.Group(), far = new THREE.Group(), lod = new THREE.LOD();
        lod.position.set(cx, 0, cz);
        lod.userData.noMerge = true;
        const batch = (geo, mat, list, parent) => { if (!list.length)
            return; const mesh = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { dummy.position.set(p.x - cx, 0, p.z - cz); dummy.scale.setScalar(p.s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }); mesh.computeBoundingSphere(); mesh.castShadow = false; parent.add(mesh); };
        const list = designedBeds.filter(p => region(p.x, p.z) === tile);
        for (let palette = 0; palette < 3; palette++) {
            const p = list.filter(p => p.layer === 0 && p.theme % 3 === palette);
            batch(lowShrub, leaves[palette], p, near);
            batch(low, leaves[palette], p, far);
        }
        for (let palette = 0; palette < 2; palette++) {
            const p = list.filter(p => p.layer === 1 && p.theme % 2 === palette);
            batch(bloom, flowers[palette], p, near);
            batch(flatBloom, flowers[palette], p, far);
        }
        batch(cover, m.hedge, list.filter(p => p.layer === 2), near);
        batch(flatCover, m.hedge, list.filter(p => p.layer === 2), far);
        lod.addLevel(near, 0);
        lod.addLevel(far, 350);
        group.add(lod);
    }
    return group;
}
const treeBatches = [];
let treeTimer = 1;
const treeFrustum = new THREE.Frustum(), treeMatrix = new THREE.Matrix4(), treeSphere = new THREE.Sphere(), treeDummy = new THREE.Object3D();
/** Eight vegetation draws, independent of tree count, with per-tree distance and view culling. */
export function updateOutdoorAssets(camera, dt) {
    treeTimer += dt;
    if (treeTimer < .2)
        return;
    treeTimer = 0;
    treeFrustum.setFromProjectionMatrix(treeMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { mesh, list, near } of treeBatches) {
        if (!mesh.parent?.visible)
            continue;
        let count = 0;
        for (let i = 0; i < list.length; i++) {
            const p = list[i], isNear = Math.hypot(p.x - camera.position.x, p.z - camera.position.z, (p.y ?? 0) + 3 * p.s - camera.position.y) < 95;
            treeSphere.set(new THREE.Vector3(p.x, (p.y ?? 0) + 3 * p.s, p.z), 4 * p.s);
            if (isNear !== near || !treeFrustum.intersectsSphere(treeSphere))
                continue;
            treeDummy.position.set(p.x, p.y ?? 0, p.z);
            treeDummy.scale.setScalar(p.s);
            treeDummy.rotation.y = i * 2.39996;
            treeDummy.updateMatrix();
            mesh.setMatrixAt(count++, treeDummy.matrix);
        }
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
    }
}
