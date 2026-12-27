import { walkProxy } from './physicsSurfaces.js';
import { batchVillaDecor } from './villaDecorationBatch.js';
import * as THREE from 'three';
import { villaSchema } from '../data/villaInteriorSchema.js';
import { villaFurniture, villaTexture } from './villaFurnitureAssets.js';
import { Kit } from '../core/kit.js';
import { stylePalette, residentialFamily } from '../data/styles.js';
import { subtractSpans } from '../data/interiorTopology.js';
const mats = new Map();
function material(style, kind) { const key = style + '/' + kind; let m = mats.get(key); if (!m) {
    const p = stylePalette(style), c = kind === 'wall' ? p.wall : kind === 'floor' ? p.floor : kind === 'wood' ? p.wood : kind === 'metal' ? p.frame : 0xd7d1c7;
    m = new THREE.MeshStandardMaterial({ color: c, roughness: kind === 'metal' ? .3 : .72, metalness: kind === 'metal' ? .65 : 0 });
    mats.set(key, m);
} return m; }
const unitFills = new Set(), unitSuns = new Set();
/** Shared fill budget prevents every exploded unit multiplying the scene's ambient light. */
export function updateVillaLighting(scene) {
    const attached = (light) => { for (let p = light.parent; p; p = p.parent) {
        if (!p.visible)
            return false;
        if (p === scene)
            return true;
    } return false; };
    const fill = [...unitFills].filter(attached), external = scene.children.some(o => o instanceof THREE.HemisphereLight && o.visible), leader = fill[0];
    for (const light of unitFills) {
        light.visible = light === leader;
        if (light === leader)
            light.intensity = external ? .32 : .78;
    }
    for (const light of unitSuns)
        light.visible = light.intensity > .001 && attached(light);
}
/** All cutaways, exploded floors and walk views consume this same model and collision schema. */
export function buildUnifiedVilla(plan, unit, style = 0, cutaway = false) {
    const s = villaSchema(plan, unit), group = new THREE.Group();
    group.name = 'villa-unit/' + s.key;
    group.userData.floorId = s.floor;
    group.userData.unitId = s.unit;
    group.userData.buildingId = s.buildingId;
    group.userData.noMerge = true;
    const fullWalls = new THREE.Group();
    fullWalls.name = 'full-walls-windows';
    group.add(fullWalls);
    const wallGroup = new THREE.Group(), structure = new THREE.Group(), furnishings = new THREE.Group(), ceil = new THREE.Group(), stairGroup = new THREE.Group();
    for (const [g, name] of [[wallGroup, 'walls'], [structure, 'slab-balcony'], [furnishings, 'furniture-decoration'], [ceil, 'ceiling-lighting'], [stairGroup, 'stairs-rails']]) {
        g.name = name;
        g.userData.floorId = s.floor;
        group.add(g);
    }
    const floor = material(style, 'floor'), wall = material(style, 'wall'), wood = material(style, 'wood'), metal = material(style, 'metal');
    floor.map = villaTexture('wood');
    floor.needsUpdate = true;
    const kit = new Kit(), ceiling = new Kit();
    // Each room owns its slab. Upper floors have a real opening for the common stairwell.
    for (const r of s.rooms) {
        if (r.kind === 'stair')
            continue;
        kit.walkBox(r.w, .09, r.d, floor, r.x, -.045, r.z);
        if (!['balcony', 'terrace'].includes(r.kind))
            ceiling.box(r.w, .06, r.d, wall, r.x, s.height - .09, r.z);
    }
    const core = s.stair, landing = .65, run = Math.max(.6, core.d - landing - .55), flightW = (core.w - .18) / 2;
    kit.walkBox(core.w, .09, landing, floor, core.x, -.045, core.z + core.d / 2 - landing / 2);
    for (const r of s.walk.slice(s.rooms.length))
        kit.walkBox(r.hw * 2, .08, r.hd * 2, floor, r.x, -.05, r.z);
    kit.build(structure, { castShadow: false, receiveShadow: true, name: 'owned-floor-slabs' });
    ceiling.build(ceil, { castShadow: false, receiveShadow: false, name: 'owned-ceilings' });
    const walls = new Kit();
    for (const r of s.walls)
        walls.box(r.hw * 2, 1, r.hd * 2, wall, r.x, .5, r.z);
    walls.build(wallGroup, { castShadow: false, receiveShadow: true, name: 'walls-cuttable' });
    const fullKit = new Kit();
    for (const r of s.walls) {
        const axis = r.hw < .1 ? 'v' : 'h', at = axis === 'v' ? r.x : r.z, center = axis === 'v' ? r.z : r.x, half = axis === 'v' ? r.hd : r.hw, win = s.windows.find(w => w.axis === axis && Math.abs(w.at - at) < .03 && w.center - w.width / 2 >= center - half - .01 && w.center + w.width / 2 <= center + half + .01);
        const box = (lo, hi, base, height) => { if (hi - lo < .01 || height < .01)
            return; fullKit.box(axis === 'v' ? .13 : hi - lo, height, axis === 'h' ? .13 : hi - lo, wall, axis === 'v' ? at : (lo + hi) / 2, base + height / 2, axis === 'h' ? at : (lo + hi) / 2); };
        if (!win)
            box(center - half, center + half, 0, s.height - .09);
        else {
            for (const [a, b] of subtractSpans(center - half, center + half, [[win.center - win.width / 2, win.center + win.width / 2]]))
                box(a, b, 0, s.height - .09);
            box(win.center - win.width / 2, win.center + win.width / 2, 0, .95);
            box(win.center - win.width / 2, win.center + win.width / 2, 2.15, s.height - .09 - 2.15);
        }
    }
    fullKit.build(fullWalls, { castShadow: false, receiveShadow: true, name: 'full-window-wall' });
    const headers = new THREE.Group();
    headers.name = 'door-window-headers';
    group.add(headers);
    const hk = new Kit();
    for (const o of s.openings) {
        const length = o.width;
        const x = o.axis === 'v' ? o.at : o.center, z = o.axis === 'h' ? o.at : o.center;
        if (s.height - o.height > .1)
            hk.box(o.axis === 'v' ? .13 : length, s.height - o.height - .06, o.axis === 'h' ? .13 : length, wall, x, (s.height + o.height) / 2 - .03, z);
        if (o.height < s.height - .10)
            for (const sign of [-1, 1])
                hk.box(o.axis === 'v' ? .17 : .045, o.height, o.axis === 'h' ? .17 : .045, wood, o.axis === 'v' ? o.at : o.center + sign * (o.width / 2 + .025), o.height / 2, o.axis === 'h' ? o.at : o.center + sign * (o.width / 2 + .025));
    }
    const glass = material(style, 'window-glass');
    glass.color.setHex(0xa9c9d1);
    glass.transparent = true;
    glass.opacity = .22;
    glass.depthWrite = false;
    glass.roughness = .12;
    for (const w of s.windows) {
        const x = w.axis === 'v' ? w.at : w.center, z = w.axis === 'h' ? w.at : w.center;
        hk.box(w.axis === 'v' ? .04 : w.width, 1.16, w.axis === 'h' ? .04 : w.width, glass, x, 1.55, z);
        for (const side of [-1, 1]) {
            hk.box(w.axis === 'v' ? .12 : .045, 1.24, w.axis === 'h' ? .12 : .045, wood, w.axis === 'v' ? x : w.center + side * w.width / 2, 1.55, w.axis === 'h' ? z : w.center + side * w.width / 2);
            hk.box(w.axis === 'v' ? .14 : w.width + .1, .045, w.axis === 'h' ? .14 : w.width + .1, wood, x, 1.55 + side * .60, z);
        }
        hk.box(w.axis === 'v' ? .08 : .035, 1.2, w.axis === 'h' ? .08 : .035, metal, x, 1.55, z);
    }
    hk.build(headers, { castShadow: false, receiveShadow: false, name: 'door-frames' });
    const stairKit = new Kit(), rise = core.rise ?? s.height, n = Math.max(8, Math.ceil(rise / .18 / 2));
    if (core.rise !== null) {
        for (let i = 0; i < n; i++) {
            const tread = run / n;
            stairKit.box(flightW, .065, tread + .012, wood, core.x - core.w / 4, ((i + 1) / n) * rise / 2, core.z + core.d / 2 - landing - (i + .5) * tread);
            stairKit.box(flightW, .065, tread + .012, wood, core.x + core.w / 4, rise / 2 + ((i + 1) / n) * rise / 2, core.z - core.d / 2 + .55 + (i + .5) * tread);
        }
        stairKit.box(core.w, .09, .55, wood, core.x, rise / 2, core.z - core.d / 2 + .275);
        for (const side of [-1, 1])
            for (let i = 0; i <= n; i++) {
                const z = core.z + core.d / 2 - landing - i * run / n, y = side < 0 ? rise * i / 2 / n : rise - rise * i / 2 / n;
                stairKit.box(.025, .82, .025, metal, core.x + side * (core.w / 2 - .045), y + .41, z);
            }
    }
    stairKit.build(stairGroup, { castShadow: false, receiveShadow: false, name: 'owned-stair-flights' });
    const ownedDecorationGeometry = [];
    const decorSets = new Map();
    const upperDecor = [];
    const blockers = s.furniture.filter(f => f.category === 'furniture' || (f.category === 'wallDecoration' && f.y < 1.75)).map(f => ({ x: f.x, z: f.z, hw: f.hw, hd: f.hd }));
    blockers.push({ x: core.x, z: core.z - landing / 2, hw: core.w / 2 - .1, hd: (core.d - landing) / 2 - .05 });
    for (const f of s.furniture) {
        const object = villaFurniture(f.model, style, f.w, f.d);
        object.position.set(f.x, f.y, f.z);
        object.rotation.y = f.rotation;
        object.userData.floorId = s.floor;
        object.userData.unitId = s.unit;
        object.userData.placementId = f.id;
        if (f.category === 'wallFurniture')
            object.scale.y = .26;
        if (f.category === 'curtain' && cutaway)
            object.scale.y = .30;
        if (['rug', 'wetroom-shower'].includes(f.model)) {
            object.updateWorldMatrix(true, true);
            const points = [];
            object.levels[0].object.traverse(o => { if (!(o instanceof THREE.Mesh))
                return; const g = o.geometry, p = g.getAttribute('position'), index = g.getIndex(), count = index?.count ?? p.count; for (let i = 0; i < count; i += 3) {
                const v = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p, index ? index.getX(i + j) : i + j).applyMatrix4(o.matrixWorld));
                if (v.some(a => a.y > .055) || new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize().y < .65)
                    continue;
                for (const a of v)
                    points.push(a.x, a.y, a.z);
            } });
            if (points.length) {
                const support = new THREE.BufferGeometry();
                support.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
                walkProxy(structure, support, f.id);
                support.dispose();
            }
        }
        if (f.category === 'curtain')
            object.userData.noCollision = true;
        if (f.category.endsWith('Decoration')) {
            object.userData.noCollision = true;
            const list = decorSets.get(f.category) ?? [];
            list.push(object);
            decorSets.set(f.category, list);
        }
        else
            furnishings.add(object);
    }
    for (const [category, items] of decorSets) {
        const batch = batchVillaDecor(items, category, ownedDecorationGeometry);
        batch.userData.floorId = s.floor;
        batch.userData.unitId = s.unit;
        furnishings.add(batch);
        if (category === 'wallDecoration' || category === 'ceilingDecoration')
            upperDecor.push(batch);
    }
    const lights = new THREE.Group();
    lights.name = 'floor-owned-lights';
    const fill = new THREE.HemisphereLight(0xfff4e8, 0xa9b0ac, .78);
    fill.name = 'unit-balanced-fill';
    unitFills.add(fill);
    lights.add(fill);
    const roomLights = new THREE.Group();
    roomLights.name = 'room-local-lighting';
    lights.add(roomLights);
    const family = residentialFamily(style), warm = ['chinese', 'japanese', 'english', 'american'].includes(family) ? 0xffd4a4 : family === 'french' || family === 'luxe' ? 0xffe1bd : 0xffedda;
    const litRooms = [...s.rooms].filter(r => !['stair', 'balcony', 'terrace', 'storage', 'hall', 'cloak'].includes(r.kind)).sort((a, b) => { const priority = (r) => (['living', 'dining', 'family'].includes(r.kind) ? 100 : 0) + r.w * r.d; return priority(b) - priority(a); }).slice(0, 3);
    const localLights = [];
    for (const r of litRooms) {
        const fixture = s.furniture.find(f => f.room === r.name && f.model === 'pendant'), light = new THREE.PointLight(['kitchen', 'bath', 'laundry'].includes(r.kind) ? 0xfff3e5 : warm, Math.min(13, 5 + Math.sqrt(r.w * r.d)), Math.min(12, Math.max(4, Math.sqrt(r.w * r.d) * 1.6)), 2);
        light.name = 'room-light/' + r.name;
        light.position.set(fixture?.x ?? r.x, Math.min(s.height - .25, (fixture?.y ?? 2.6) - .08), fixture?.z ?? r.z);
        localLights.push(light);
        roomLights.add(light);
    }
    group.add(lights);
    const sunlight = new THREE.DirectionalLight(0xfff0d9, 0);
    sunlight.name = 'interior-solar-light';
    unitSuns.add(sunlight);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    sunlight.shadow.normalBias = .025;
    sunlight.shadow.bias = -.0001;
    const span = Math.max(s.bounds.maxX - s.bounds.minX, s.bounds.maxZ - s.bounds.minZ);
    const sc = sunlight.shadow.camera;
    sc.left = -span;
    sc.right = span;
    sc.top = span;
    sc.bottom = -span;
    sc.near = .1;
    sc.far = 90;
    sc.updateProjectionMatrix();
    sunlight.target.position.set((s.bounds.minX + s.bounds.maxX) / 2, 1, (s.bounds.minZ + s.bounds.maxZ) / 2);
    group.add(sunlight, sunlight.target);
    fullWalls.traverse(o => { if (o instanceof THREE.Mesh)
        o.castShadow = true; });
    ceil.traverse(o => { if (o instanceof THREE.Mesh)
        o.castShadow = true; });
    furnishings.traverse(o => { if (o instanceof THREE.Mesh)
        o.castShadow = true; });
    const clipMaterials = [];
    if (cutaway)
        stairGroup.traverse(o => { if (o instanceof THREE.Mesh) {
            const m = o.material.clone();
            m.onBeforeCompile = shader => { shader.vertexShader = 'varying float vFloorLocalY;\n' + shader.vertexShader; shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloorLocalY=position.y;'); shader.fragmentShader = 'varying float vFloorLocalY;\n' + shader.fragmentShader; shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vFloorLocalY>1.05)discard;'); };
            m.customProgramCacheKey = () => 'villa-stair-cut-105';
            o.material = m;
            clipMaterials.push(m);
        } });
    const setCutaway = (on) => { roomLights.visible = !on; for (const detail of upperDecor)
        detail.visible = !on; wallGroup.visible = on; fullWalls.visible = !on; wallGroup.scale.y = on ? 1 : s.height - .09; ceil.visible = !on; headers.visible = !on; stairGroup.visible = true; for (const item of furnishings.children)
        if (String(item.userData.placementId).endsWith('/curtain'))
            item.scale.y = on ? .30 : 1; group.userData.cutaway = on; };
    setCutaway(cutaway);
    const entry = unit.fixed?.entry;
    const spawn = entry && plan.floor === '1F' ? { x: entry.x, z: entry.spawnZ } : { x: core.x, z: core.z + core.d / 2 - .18 };
    let disposed = false;
    return { group, schema: s, rooms: s.rooms.map(r => ({ x: r.x, z: r.z, hw: r.w / 2, hd: r.d / 2 })), namedRooms: s.rooms.map(r => ({ x: r.x, z: r.z, hw: r.w / 2, hd: r.d / 2, name: r.name, kind: r.kind })), walkRects: s.walk, blockers, solidWalls: s.walls, doors: [], portals: s.openings.map(o => ({ x: o.axis === 'v' ? o.at : o.center, z: o.axis === 'h' ? o.at : o.center, hw: o.axis === 'v' ? .22 : o.width / 2, hd: o.axis === 'h' ? .22 : o.width / 2 })), stairs: { x: core.x, z: core.z + core.d / 2 - .2 }, spawn, finalizeNavigation() { }, setCutaway,
        dispose() { if (disposed)
            return; disposed = true; unitFills.delete(fill); unitSuns.delete(sunlight); furnishings.traverse(o => o.userData.releaseResources?.()); group.removeFromParent(); const geos = new Set(); for (const root of [structure, wallGroup, fullWalls, ceil, headers, stairGroup])
            root.traverse(o => { if (o instanceof THREE.Mesh)
                geos.add(o.geometry); }); for (const g of geos)
            g.dispose(); for (const g of ownedDecorationGeometry)
            g.dispose(); for (const m of clipMaterials)
            m.dispose(); for (const light of localLights)
            light.dispose(); sunlight.dispose(); }
    };
}
