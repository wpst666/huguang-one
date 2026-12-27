import { publicFacility } from './publicFacilities.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { signTexture } from '../core/textures.js';
import { BUILDINGS, ROADS, EXTERNAL_ROADS, LAKE_OUTLINE } from '../data/community.js';
import { GARDEN_ZONES, SITE_ZONES, SITE_FACILITIES, FIXED_FOOTPRINTS, LANDSCAPE_RECORDS, PLANT_RECORDS } from '../config/siteLayout.js';
import { ALL_LANDSCAPE_PARCELS, VILLA_LANDSCAPES, VILLA_GARDEN_DESIGNS, LAND_USE_NAMES, polygonArea } from '../config/landscapePlan.js';
import { SPATIAL, inside, rectangle, boxRecord, registerSpatial, canPlace, polygonsMeet, polygonBounds } from '../config/spatial.js';
import { WALK_PATHS } from '../config/pedestrian.js';
import { ellipse, smooth, hull, clipSurface, clipInside, surfaceGeometry } from './landscapeGeometry.js';
import { landscapeTree, plantedAsset, outdoorAssetCounts } from './outdoorAssets.js';
import { addCollider } from './colliders.js';
import { GATES } from './entrance.js';
const features = [], routes = [], beds = [];
const pathCleanup = { removedFragments: 0, removedArea: 0, removedRoutes: [] };
const estateReports = [];
let survey = {}, relocations = [], surfaceArea = 0;
const maintenanceLawns = [];
export function estateLandscapeReport() { return { pathCleanup, parcels: ALL_LANDSCAPE_PARCELS.map(p => ({ id: p.id, name: p.name, use: p.use, function: LAND_USE_NAMES[p.use], area: Math.round(polygonArea(p.polygon)), polygon: p.polygon })), maintenanceLawns, features, paths: routes.map(({ polygons, ...r }) => r), plantingBeds: beds.map(({ polygons, ...b }) => b), estates: estateReports, survey, designedGroundArea: Math.round(surfaceArea), plantAssets: outdoorAssetCounts(), relocations }; }
/** Runs once, after the retained buildings / lake / amenities have registered their footprints. */
export function buildEstateLandscape(m) {
    const group = new THREE.Group();
    group.name = 'phase3-complete-estate-landscape';
    const kit = new Kit();
    const places = [];
    const lightSpots = [];
    features.length = 0;
    routes.length = 0;
    beds.length = 0;
    estateReports.length = 0;
    maintenanceLawns.length = 0;
    relocations = [];
    surfaceArea = 0;
    LANDSCAPE_RECORDS.length = 0;
    PLANT_RECORDS.length = 0;
    const soil = new THREE.MeshStandardMaterial({ color: 0x697858, roughness: 1 });
    const gravel = new THREE.MeshStandardMaterial({ color: 0xbab5a5, roughness: 1 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x96774d, metalness: .7, roughness: .36 });
    const warm = new THREE.MeshStandardMaterial({ color: 0xffe0a6, emissive: 0xffd08b, emissiveIntensity: .75, roughness: .7 });
    // Physical layer heights are retained; app.ts improves aerial depth precision instead
    // of biasing paving in front of water surfaces or low planting.
    const paving = m.plaza.clone(), pathEdge = m.stone.clone(), sidewalk = m.sidewalk.clone();
    const spare = [], roadReservations = new Set(), roadSurfaces = [];
    // Landscape envelopes stop outside original private hedges; no ownership/area data changes.
    for (const b of BUILDINGS) {
        const w = b.type === 'A' ? 28.4 : b.type === 'B' ? 25.4 : 23.4, d = w - 4;
        spare.push(rectangle(b.x, b.z, w + 1.6, d + 1.6, b.rotation));
    }
    for (const r of [...ROADS, ...EXTERNAL_ROADS]) {
        const dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1], x = (r.from[0] + r.to[0]) / 2, z = (r.from[1] + r.to[1]) / 2, rot = Math.atan2(dx, dz), p = rectangle(x, z, r.width + 5.8, Math.hypot(dx, dz) + 3, rot);
        spare.push(p);
        roadReservations.add(p);
        roadSurfaces.push(rectangle(x, z, r.width + .12, Math.hypot(dx, dz) + .12, rot));
    }
    spare.push(hull(LAKE_OUTLINE.map(([x, z]) => [x + (x < -107 ? -9 : 9), z + (z < 0 ? -9 : 9)])), ellipse(5, 88, 36, 36));
    for (const f of FIXED_FOOTPRINTS.filter(f => f.kind !== 'villa'))
        spare.push(rectangle(f.x, f.z, f.w + 2, f.d + 2));
    for (const f of Object.values(SITE_ZONES))
        spare.push(rectangle(f.x, f.z, f.w + 2, f.d + 2));
    spare.push(rectangle(-171, 120, 34, 19), rectangle(-170, -130, 30, 22), rectangle(-225, -162, 18, 12));
    spare.push(...[...SPATIAL.values()].filter(r => r.reservedForExisting).map(r => r.polygon));
    const initialHard = [...SPATIAL.values()].filter(r => !['zone', 'road', 'path', 'tree', 'planting', 'canopy'].includes(r.kind)).map(r => r.polygon);
    const groundObstacles = [...spare, ...initialHard];
    const hardNow = (trees = true) => [...SPATIAL.values()].filter(r => !['zone', 'planting', 'canopy', ...(trees ? [] : ['tree'])].includes(r.kind)).map(r => r.polygon);
    const originalPaths = [...SPATIAL.values()].filter(r => r.kind === 'path').map(r => r.polygon);
    const get = (id) => ALL_LANDSCAPE_PARCELS.find(p => p.id === id);
    const surface = (poly, mat, y, obs = groundObstacles) => { const parts = clipSurface(poly, obs); if (parts.length)
        kit.add(surfaceGeometry(parts, y), mat); return parts; };
    // The continuous surveyed terrain supplies the lawn. Parcels remain planning records,
    // rather than overlapping raised grass sheets with different colours and heights.
    for (const p of ALL_LANDSCAPE_PARCELS) {
        registerSpatial({ id: 'land/' + p.id, owner: 'phase3-planning', kind: 'zone', polygon: p.polygon });
        const parts = clipSurface(p.polygon, groundObstacles);
        surfaceArea += parts.reduce((a, s) => a + polygonArea(s), 0);
    }
    const feature = (id, name, parcel, x, z, w, d, rot = 0, kind = 'furniture', critical = false) => {
        const parent = 'land/' + parcel, from = [x, z];
        let accepted;
        for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [5, 3], [-5, -3], [5, -3], [-5, 3], [8, 0], [-8, 0]]) {
            const rec = { ...boxRecord('land-feature/' + id, 'land-feature/' + id, kind, x + dx, z + dz, w, d, rot, parent), maxY: kind === 'pool' ? .6 : 6 };
            if (!canPlace(rec) || spare.some(o => polygonsMeet(rec.polygon, o)))
                continue;
            registerSpatial(rec);
            accepted = { id, parcel, name, polygon: rec.polygon, x: x + dx, z: z + dz, w, d, rotation: rot };
            features.push(accepted);
            LANDSCAPE_RECORDS.push({ id, x: accepted.x, z: accepted.z, w, d, parent: parcel, kind: 'landscape' });
            if (dx || dz)
                relocations.push({ id, from, to: [accepted.x, accepted.z] });
            break;
        }
        if (!accepted && critical)
            throw new Error('Unplaceable landscape node: ' + id);
        return accepted;
    };
    const benchGeometry = (x, z, w = 3, rot = 0) => { const root = publicFacility(group, 'bench', x, z, 1, rot); root.scale.x = w / 2.15; };
    const seat = (id, parcel, x, z, rot = 0, w = 3) => { const f = feature(id, '园林休憩座椅', parcel, x, z, w + .2, 1.1, rot); if (f) {
        benchGeometry(f.x, f.z, w, rot);
    } return f; };
    const shelter = (id, parcel, x, z, w, d, hip = true) => {
        const f = feature(id, hip ? '新中式景观亭' : '木质林荫廊架', parcel, x, z, w + 1, d + 1, 0, 'furniture', true);
        x = f.x;
        z = f.z;
        const pavilion = publicFacility(group, hip ? 'pavilion-hip' : 'pergola', x, z);
        pavilion.scale.set((w + 1) / 10, 1, (d + 1) / 10);
        benchGeometry(x, z - d * .28, w - 1.8);
        kit.cylinder(.9, .8, .12, 16, m.stone, x, .76, z + .5);
        kit.cylinder(.1, .16, .65, 8, bronze, x, .40, z + .5);
        return f;
    };
    const water = (id, parcel, x, z, w, d) => {
        const f = feature(id, '镜面叠水景观', parcel, x, z, w, d, 0, 'pool', true);
        x = f.x;
        z = f.z;
        kit.box(w, .22, d, m.stone, x, .14, z);
        kit.box(w - .7, .05, d - .7, m.water, x, .28, z);
        kit.box(w * .7, .7, .24, m.stone, x, .5, z - d / 2 + .4);
        kit.box(w * .5, .08, .3, m.waterJet, x, .71, z - d / 2 + .55);
        addCollider(x, z, w / 2, d / 2);
        return f;
    };
    const sculpture = (id, parcel, x, z) => {
        const f = feature(id, '流云艺术会客节点', parcel, x, z, 5, 5);
        if (!f)
            return;
        kit.cylinder(2.3, 2.5, .24, 24, m.stone, f.x, .18, f.z);
        const a = new THREE.TorusGeometry(1.55, .15, 7, 28);
        a.rotateY(.65);
        a.translate(f.x, 2.4, f.z);
        kit.add(a, bronze);
        const b = new THREE.TorusGeometry(1.1, .12, 7, 24);
        b.rotateX(.75);
        b.translate(f.x, 2.6, f.z);
        kit.add(b, bronze);
        addCollider(f.x, f.z, 1.4, 1.4);
    };
    const lamp = (id, parcel, x, z) => { const f = feature(id, '现代中式庭院灯', parcel, x, z, .65, .65); if (!f)
        return; kit.box(.1, 2.5, .1, bronze, f.x, 1.25, f.z); kit.box(.6, .1, .45, m.roofTile, f.x, 2.75, f.z); kit.box(.32, .44, .25, warm, f.x, 2.48, f.z); kit.box(.15, .1, .55, bronze, f.x, 2.23, f.z); lightSpots.push({ x: f.x, z: f.z, y: 2.5, color: 0xffd6a2, intensity: 5, distance: 8 }); };
    const play = (id, parcel, x, z) => { const f = feature(id, '儿童自然探索空间', parcel, x, z, 9, 8, 0, 'furniture', true); surface(ellipse(f.x, f.z, 4.5, 4), gravel, .071, []); for (let i = 0; i < 6; i++) {
        const a = i * .72, r = 2.2;
        kit.cylinder(.36, .42, .35 + i % 3 * .12, 10, m.wood, f.x + Math.cos(a) * r, .2 + i % 3 * .06, f.z + Math.sin(a) * r);
    } kit.box(2, .45, 1.2, m.sand, f.x - .5, .23, f.z - .5); for (const s of [-1, 1])
        kit.box(.2, 1.5, .2, m.wood, f.x + s * 1.8, .75, f.z - 2.3); kit.box(3.8, .18, .18, m.wood, f.x, 1.55, f.z - 2.3); };
    const place = (id, name, x, z, w, d, functions) => { const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(name, 'HUGUANG · GARDEN'), transparent: true, depthTest: false, depthWrite: false })); label.position.set(x, 7, z); label.scale.set(9, 2.5, 1); label.visible = false; group.add(label); const pick = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pick.position.set(x, 2, z); Object.assign(pick.userData, { urbanPlace: id, noMerge: true, functions, region: '室外园林与邻里生活空间' }); group.add(pick); places.push({ id, name, subtitle: 'GARDEN · COMMUNITY', x, z, label, pick }); };
    // The large road/fence enclosure becomes a complete, asymmetric garden rather than a lawn lot.
    shelter('pine-pavilion', 'northwest', -244, 155, 10, 8);
    water('pine-water', 'northwest', -232, 131, 10, 5.5);
    shelter('pine-pergola', 'northwest', -258, 140, 6, 10, false);
    play('pine-nature', 'northwest', -221, 174);
    sculpture('pine-art', 'northwest', -235, 145);
    seat('pine-seat', 'northwest', -247, 177, .2, 4);
    place('pine-shared-garden', '松风中央共享花园', -244, 155, 11, 9, '环形步道、中央草坪、茶亭、叠水、儿童自然探索与林下阅读');
    // Northern arrival: broad meadow, two sheltered courts and water, still open to long views.
    shelter('north-pavilion', 'north-east', 85, 173, 9, 6);
    water('north-water', 'north-east', 151, 164, 10, 5);
    shelter('north-pergola', 'north-east', 105, 158, 9, 4, false);
    play('north-nature', 'north-east', 150, 180);
    shelter('north-reading-pavilion', 'north-villa-belt', -187, 168, 9, 5, false);
    seat('north-reading-seat', 'north-villa-belt', -178, 175, .3, 3.5);
    place('north-reading-garden', '北苑书香阅读花园', -187, 168, 10, 6, '林下阅读、茶叙、廊架与入口曲径');
    seat('north-seat', 'north-east', 129, 181, Math.PI, 4);
    // The existing seven public places retain their IDs and service / selection flow.
    shelter('cloud-pavilion', 'central', 28, -7, 9, 8);
    water('cloud-water', 'central', 43, 1, 8, 5);
    sculpture('cloud-art', 'central', 43, -22);
    shelter('woodland-pergola', 'central', 29, -64, 11, 6, false);
    seat('woodland-seat', 'central', 45, -60, 1.4, 3.2);
    seat('cloud-seat', 'central', 25, -38, -.2, 4);
    shelter('parent-pergola', 'central', 45, 24, 8, 4, false);
    shelter('south-pavilion', 'south-court', 69, -128, 8, 5);
    water('south-water', 'south-court', 87, -126, 9, 3.8);
    shelter('pocket-pergola', 'east-activity', 137, 131, 8, 4, false);
    seat('quiet-seat', 'quiet-meadow', -16, 17, Math.PI, 3);
    shelter('arrival-gallery', 'southeast', 76, -169, 10, 5, false);
    water('arrival-water', 'southeast', 108, -177, 12, 5);
    sculpture('arrival-stone', 'southeast', 127, -165);
    seat('arrival-seat', 'southeast', 93, -162, 0, 4);
    place('south-landscape-garden', '南苑礼序景观园', 76, -169, 11, 6, '景观叠水、花境、林荫廊架、休息平台与入口导视');
    for (const z of GARDEN_ZONES)
        place(z.id, z.name, z.x, z.z, z.w, z.d, z.theme === 'garden' ? '新中式亭、流云雕塑、镜面水景、花境及邻里会客' : z.theme === 'woodland' ? '林下阅读、木质廊架与户外会客' : z.name + '、步行联络与分层种植');
    // Planned pedestrian routes are generated as continuous curves, clipped before mesh creation.
    pathCleanup.removedRoutes.length = 0;
    const pendingPaths = [];
    const route = (id, points, width = 2.2, closed = false) => {
        const line = smooth(points, closed, 3), polygons = [], edges = [];
        let length = 0;
        const obstacles = [...spare.filter(p => !roadReservations.has(p)), ...roadSurfaces, ...initialHard, ...features.map(f => f.polygon), ...[...SPATIAL.values()].filter(r => r.kind === 'tree').map(r => r.polygon)];
        for (let i = 1; i < line.length; i++) {
            const a = line[i - 1], b = line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (len < .04)
                continue;
            length += len;
            const rot = Math.atan2(b[0] - a[0], b[1] - a[1]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
            const pieces = clipSurface(rectangle(cx, cz, width, len + .025, rot), obstacles).filter(p => polygonArea(p) > .025);
            if (!pieces.length)
                continue;
            edges.push(...clipSurface(rectangle(cx, cz, width + .28, len + .025, rot), obstacles));
            polygons.push(...pieces);
        }
        // Delete a clipped route as a whole instead of leaving attached jagged branches behind.
        const fullWidth = line.every((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1; return [-.4, 0, .4].every(side => { const point = [p[0] + dz / n * width * side, p[1] - dx / n * width * side]; return polygons.some(poly => inside(point, poly)); }); });
        if (!fullWidth) {
            pathCleanup.removedRoutes.push(id);
            return;
        }
        pendingPaths.push({ id, length: Math.round(length * 10) / 10, width, pieces: polygons, edges });
    };
    // Existing through sidewalks and villa entries are kept. New curves tie into them at endpoints.
    for (const p of WALK_PATHS) {
        for (let i = 1; i < p.points.length; i++) {
            const a = p.points[i - 1], b = p.points[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (len)
                surface(rectangle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p.width, len, Math.atan2(b[0] - a[0], b[1] - a[1])), p.crossing ? paving : sidewalk, .095, []);
        }
    }
    route('pine-loop', [[-216, 145], [-218, 123], [-244, 121], [-263, 128], [-263, 161], [-256, 183], [-235, 183], [-215, 179], [-216, 145]], 2.5);
    route('pine-water-link', [[-260, 140], [-248, 132], [-237, 128], [-216, 128]], 2.2);
    route('pine-lawn-link', [[-243, 159], [-241, 169], [-229, 179], [-215, 178]], 2);
    route('pine-road-link', [[-217, 145], [-207, 145]], 2.4);
    route('north-reading-loop', [[-192, 151], [-197, 160], [-197, 179], [-179, 183], [-169, 173], [-172, 158], [-183, 154], [-192, 151]], 2.2);
    route('north-arrival', [[60, 175], [76, 180], [97, 184], [126, 184], [167, 182], [168, 159], [144, 154], [118, 154], [79, 156], [70, 164]], 2.5);
    route('north-cross', [[83, 169], [98, 170], [119, 167], [143, 166], [167, 166]], 2.1);
    route('central-loop', [[10, 50], [19, 51], [25, 28], [21, 8], [21, -21], [22, -44], [20, -75], [24, -102], [48, -102], [55, -84], [54, -54], [52, -32], [53, -8], [54, 13], [52, 36], [45, 51], [17, 51]], 2.4);
    route('cloud-lawn-link', [[10, -43], [25, -47], [37, -47], [51, -40], [59, -33]], 2.1);
    route('cloud-pavilion-link', [[10, -7], [19, -7], [27, -7], [38, -7], [53, -7], [61, -7]], 2.2);
    route('cloud-south-link', [[10, -82], [25, -81], [42, -80], [55, -85], [61, -86]], 2);
    route('west-garden', [[-258, -171], [-261, -144], [-257, -116], [-258, -89], [-263, -60], [-257, -30], [-261, 4], [-257, 36], [-261, 65], [-257, 97], [-258, 121]], 2.2);
    route('west-shore', [[-193, -137], [-192, -105], [-188, -79], [-194, -47], [-190, -15], [-194, 18], [-188, 53], [-192, 87], [-189, 118], [-195, 137]], 2.1);
    route('north-shore', [[-198, 133], [-164, 136], [-130, 133], [-92, 136], [-53, 135], [-20, 131]], 2.2);
    route('south-shore', [[-196, -134], [-158, -133], [-127, -128], [-92, -132], [-57, -129], [-16, -135]], 2.1);
    route('east-activity', [[122, -131], [130, -124], [129, -99], [129, -75], [128, -48], [129, -12], [130, 14], [127, 37], [128, 67], [127, 95], [128, 126], [134, 137]], 2.4);
    route('east-rest', [[130, 26], [145, 24], [165, 22], [166, 8], [166, -4], [170, -11]], 2.2);
    route('south-arrival', [[53, -179], [64, -183], [86, -184], [110, -185], [136, -182], [138, -162], [122, -156], [98, -157], [73, -157], [55, -166]], 2.5);
    route('south-arrival-entry', [[38, -179], [49, -179], [63, -179]], 2.4);
    route('south-court', [[47, -128], [59, -135], [79, -136], [99, -134], [105, -125]], 2.1);
    route('quiet-meadow', [[-8, -23], [-22, -20], [-25, -4], [-23, 16], [-12, 25], [-7, 24]], 1.8);
    route('east-lake-cloud', [[-8, -118], [-28, -111], [-32, -88], [-20, -67], [-22, -41], [-18, -22], [-17, 3], [-18, 31], [-27, 54]], 2.4);
    route('plaza-west', [[-27, 53], [-36, 70], [-35, 99], [-27, 120], [-8, 133], [35, 134], [56, 124], [60, 105]], 2.1);
    route('north-villa-garden', [[-202, 184], [-172, 183], [-146, 186], [-119, 184], [-95, 187], [-70, 183], [-45, 186], [-20, 184], [7, 187], [36, 179], [52, 175]], 1.7);
    route('south-villa-garden', [[-235, -179], [-231, -157], [-209, -154], [-178, -156], [-158, -155], [-120, -155], [-95, -154], [-70, -156], [-45, -154], [-20, -155], [22, -160]], 1.7);
    route('north-shore-connection', [[-20, 131], [-1, 131]], 2.1);
    route('south-shore-connection', [[-17, -135], [-1, -135]], 2.1);
    route('north-commercial-promenade', [[-265, 216], [-210, 216], [-145, 217], [-80, 216], [-10, 217], [65, 216], [130, 217], [181, 216]], 6.6);
    route('south-commercial-promenade', [[-267, -216], [-210, -217], [-145, -216], [-75, -217], [-10, -216], [65, -216], [130, -216], [179, -216]], 6);
    route('west-commercial-promenade', [[-292, -187], [-292, -125], [-292, -50], [-292, 25], [-292, 100], [-292, 185]], 4.4);
    route('east-commercial-promenade', [[205.5, -187], [205.5, -120], [205.5, -40], [205.5, 40], [205.5, 115], [205.5, 185]], 6.8);
    route('commercial-northwest-corner', [[-292, 185], [-293, 211], [-280, 221], [-265, 216]], 3.6);
    route('commercial-northeast-corner', [[181, 216], [232, 220], [252, 213], [252, 204], [243, 191], [205.5, 185]], 3.6);
    route('commercial-southwest-corner', [[-292, -187], [-293, -211], [-280, -221], [-267, -216]], 3.6);
    route('commercial-southeast-corner', [[179, -216], [232, -220], [252, -214], [252, -205], [243, -190], [205.5, -187]], 3.6);
    // Remove clipped paving islands and dead fragments disconnected from the retained footpath network.
    const pieces = pendingPaths.flatMap(r => r.pieces.map(p => ({ p, route: r, b: polygonBounds(p) }))), parents = pieces.map((_, i) => i), find = (i) => parents[i] === i ? i : (parents[i] = find(parents[i]));
    const touches = (a, b) => polygonsMeet(a, b) || a.some(p => b.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .08));
    for (let i = 0; i < pieces.length; i++)
        for (let j = 0; j < i; j++) {
            const a = pieces[i].b, b = pieces[j].b;
            if (a[0] > b[1] + .08 || a[1] < b[0] - .08 || a[2] > b[3] + .08 || a[3] < b[2] - .08)
                continue;
            if (touches(pieces[i].p, pieces[j].p))
                parents[find(i)] = find(j);
        }
    const groups = new Map();
    pieces.forEach((_, i) => { const root = find(i), list = groups.get(root) ?? []; list.push(i); groups.set(root, list); });
    const anchors = [...originalPaths, ...WALK_PATHS.flatMap(r => r.points.slice(1).map((b, i) => { const a = r.points[i]; return rectangle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r.width + .3, Math.hypot(b[0] - a[0], b[1] - a[1]) + .3, Math.atan2(b[0] - a[0], b[1] - a[1])); }))].map(p => ({ p, b: polygonBounds(p) }));
    const retained = new Set();
    pathCleanup.removedFragments = 0;
    pathCleanup.removedArea = 0;
    for (const list of groups.values()) {
        const area = list.reduce((n, i) => n + polygonArea(pieces[i].p), 0), connected = list.some(i => anchors.some(a => { const b = pieces[i].b; return b[0] <= a.b[1] && b[1] >= a.b[0] && b[2] <= a.b[3] && b[3] >= a.b[2] && touches(pieces[i].p, a.p); }));
        if (area < 10 || !connected) {
            pathCleanup.removedFragments++;
            pathCleanup.removedArea += area;
            continue;
        }
        for (const i of list)
            retained.add(pieces[i].p);
    }
    for (const r of pendingPaths) {
        const kept = r.pieces.filter(p => retained.has(p));
        if (!kept.length)
            continue;
        kit.add(surfaceGeometry(kept, .068), paving);
        const keepBounds = kept.map(p => ({ p, b: polygonBounds(p) }));
        const edges = r.edges.flatMap(p => clipSurface(p, kept)).filter(p => { const b = polygonBounds(p); return keepBounds.some(a => b[0] <= a.b[1] + .2 && b[1] >= a.b[0] - .2 && b[2] <= a.b[3] + .2 && b[3] >= a.b[2] - .2 && touches(p, a.p)); });
        if (edges.length)
            kit.add(surfaceGeometry(edges, .059), pathEdge);
        let index = 0;
        for (const p of kept)
            registerSpatial({ id: 'land-walk/' + r.id + '/' + index++, owner: 'land-walk/' + r.id, kind: 'path', polygon: p, maxY: .12 });
        routes.push({ id: r.id, length: r.length, width: r.width, polygons: kept });
    }
    // Marked crossings tie the four unchanged pedestrian gates into the commercial ring.
    // Only surface markings are added; road centrelines, widths and vehicle connections stay.
    for (const g of GATES) {
        const r = EXTERNAL_ROADS.find(r => r.id === g.road), [nx, nz] = g.normal, c = Math.cos(g.rotation), s = Math.sin(g.rotation);
        const x = (r.from[0] + r.to[0]) / 2, z = (r.from[1] + r.to[1]) / 2;
        const cx = Math.abs(nx) > .5 ? x : g.x - 10 * c, cz = Math.abs(nz) > .5 ? z : g.z + 10 * s;
        const polygon = rectangle(cx, cz, 2.6, r.width + 6.6, g.rotation);
        registerSpatial({ id: 'land-walk/gate-crossing-' + g.id, owner: 'land-walk/gate-crossing-' + g.id, kind: 'path', polygon, maxY: .2 });
        routes.push({ id: 'gate-crossing-' + g.id, length: r.width + 6.6, width: 2.6, polygons: [polygon] });
        for (let t = -r.width / 2 + .4; t < r.width / 2; t += .9)
            kit.plane(2.6, .42, m.roadLine, cx + nx * t, .18, cz + nz * t, g.rotation);
    }
    for (const p of VILLA_LANDSCAPES) {
        const b = BUILDINGS.find(b => b.id === p.villa), c = Math.cos(b.rotation), s = Math.sin(b.rotation), side = b.type === 'A' ? 21 : 20, front = b.type === 'A' ? 21 : b.type === 'B' ? 18 : 17;
        const world = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c];
        route(b.id + '-garden-walk', VILLA_GARDEN_DESIGNS[b.id].walk.map(([u, v]) => world(u, v)), b.type === 'A' ? 1.8 : 1.45);
        route(b.id + '-arrival-garden', [world(-side, 5), world(-side, front - 1), world(0, front), world(side, front - 1), world(side, 6)], b.type === 'A' ? 1.8 : 1.45);
        route(b.id + '-entry-link', [world(0, 14), world(0, front)], 1.6);
    }
    const authoredBeds = [];
    const terrace = (id, parcel, x, z, rx, rz) => { const parts = clipInside(clipSurface(ellipse(x, z, rx, rz, .15), groundObstacles), get(parcel).polygon); kit.add(surfaceGeometry(parts, .057), paving); registerSpatial({ id: 'land-terrace/' + id, owner: 'landscape-ground', kind: 'zone', polygon: ellipse(x, z, rx, rz, .15) }); routes.push({ id: 'terrace-' + id, length: 0, width: 0, polygons: parts }); };
    terrace('pine-water-court', 'northwest', -234, 132, 11, 8);
    terrace('pine-tea-court', 'northwest', -244, 155, 9, 8);
    terrace('northern-court', 'north-east', 85, 173, 11, 8);
    terrace('north-water-court', 'north-east', 151, 164, 10, 6);
    terrace('north-reading-court', 'north-villa-belt', -187, 168, 9, 7);
    terrace('cloud-court', 'central', 32, -8, 14, 10);
    terrace('woodland-court', 'central', 33, -64, 14, 8);
    terrace('family-court', 'central', 43, 25, 9, 5);
    terrace('southern-court', 'southeast', 83, -169, 20, 9);
    for (const [index, p] of VILLA_LANDSCAPES.entries()) {
        const b = BUILDINGS.find(b => b.id === p.villa), c = Math.cos(b.rotation), s = Math.sin(b.rotation), design = VILLA_GARDEN_DESIGNS[b.id];
        const world = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c];
        const [sx, sz] = world(...design.seat), f = seat(b.id + '-garden-seat', p.id, sx, sz, b.rotation + (index % 2 ? Math.PI / 2 : -Math.PI / 2), b.type === 'A' ? 3.5 : 2.5);
        if (f)
            terrace(b.id + '-lounge', p.id, f.x, f.z, b.type === 'A' ? 4 : 3, 2.5);
        const [lx, lz] = world(-9, b.type === 'A' ? 20 : b.type === 'B' ? 17 : 16);
        lamp(b.id + '-garden-light', p.id, lx, lz);
    }
    const bed = (id, parcel, p, theme = 0, density = 2.1) => {
        const obstacles = [...groundObstacles, ...hardNow(false), ...routes.filter(r => r.width === 0).flatMap(r => r.polygons), ...authoredBeds];
        const parts = clipInside(clipSurface(p, obstacles), get(parcel).polygon).filter(p => polygonArea(p) > .18);
        if (!parts.length)
            return;
        authoredBeds.push(p);
        kit.add(surfaceGeometry(parts, .051), soil);
        let area = 0;
        for (const [i, part] of parts.entries()) {
            area += polygonArea(part);
            registerSpatial({ id: 'land-bed/' + id + '/' + i, owner: 'land-bed/' + id, kind: 'planting', polygon: part, maxY: 1.5, parent: 'land/' + parcel });
        }
        // Authored planted drifts: low shrubs, flowering perennials and groundcover stay inside the bed.
        const xs = p.map(v => v[0]), zs = p.map(v => v[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
        let row = 0;
        const contained = (x, z, rx, rz) => [[0, 0], [-rx, -rz], [rx, -rz], [rx, rz], [-rx, rz], [-rx, 0], [rx, 0], [0, -rz], [0, rz]].every(([u, v]) => parts.some(p => inside([x + u, z + v], p)));
        for (let z = minZ + .4; z < maxZ; z += density * .85, row++)
            for (let x = minX + .4 + (row % 2) * density * .5; x < maxX; x += density) {
                if (!parts.some(p => inside([x, z], p)))
                    continue;
                const v = .8 + .16 * Math.sin(x * .7 + z * .4);
                if (contained(x, z, v, v * .85))
                    plantedAsset(x, z, v, theme, 0);
                const fx = x + .38, fz = z + .32;
                if ((row + Math.floor(x / density)) % 3 !== 0 && contained(fx, fz, .35, .3))
                    plantedAsset(fx, fz, .5, theme, 1);
                const gx = x - .42, gz = z - .25;
                if (contained(gx, gz, .68, .54))
                    plantedAsset(gx, gz, .9, theme, 2);
            }
        beds.push({ id, parcel, area, polygons: parts });
    };
    const grove = (id, parcel, x, z, theme = 0, s = 1.1) => {
        const p = get(parcel);
        bed(id + '-understorey', parcel, ellipse(x, z, 7 * s, 5 * s, .3), theme, 2.1);
        for (const [i, [dx, dz, size]] of [[0, 0, 1.28], [4.2, 2.9, .84], [-3.7, 2.2, .76]].entries()) {
            const scale = size * s;
            for (const [ox, oz] of [[0, 0], [0, -4], [4, 0], [-4, 0], [0, 4], [5, -5], [-5, -5], [5, 5], [-5, 5], [0, -8]]) {
                const xx = x + dx * s + ox, zz = z + dz * s + oz, poly = rectangle(xx, zz, 4.2 * scale, 4.2 * scale);
                if (poly.some(v => !inside(v, p.polygon)) || spare.some(o => polygonsMeet(poly, o)))
                    continue;
                if (landscapeTree('land-tree/' + id + '/' + i, xx, zz, scale, theme, 'land/' + parcel)) {
                    PLANT_RECORDS.push({ id: 'land-tree/' + id + '/' + i, x: xx, z: zz, w: 4.8 * scale, d: 4.8 * scale, kind: 'tree', parent: parcel });
                    break;
                }
            }
        }
    };
    // Large gardens have continuous planted edges, deliberately open central meadows and varied nodes.
    for (const [id, parcel, x, z, rx, rz, rot, theme] of [
        ['pine-west', 'northwest', -262, 164, 5, 18, 0, 0], ['pine-north', 'northwest', -248, 182, 18, 5, 0, 1], ['pine-east', 'northwest', -218, 155, 6, 15, 0, 0], ['pine-south', 'northwest', -247, 123, 17, 5, 0, 2],
        ['north-back', 'north-east', 122, 185, 38, 5, 0, 1], ['north-front', 'north-east', 130, 156, 29, 5, 0, 2], ['north-meadow-edge', 'north-east', 136, 176, 9, 3, .2, 1],
        ['cloud-ribbon', 'central', 17, -41, 3, 38, -.03, 0], ['cloud-east', 'central', 57, -36, 2, 53, 0, 2], ['cloud-petal', 'central', 35, -32, 8, 3, -.2, 2], ['cloud-south', 'central', 37, -104, 13, 2, 0, 1],
        ['arrival-front', 'southeast', 96, -188, 34, 2, .01, 2], ['arrival-back', 'southeast', 118, -153, 20, 2, 0, 1], ['arrival-island', 'southeast', 119, -168, 5, 6, .5, 1],
        ['quiet-edge', 'quiet-meadow', -28, 0, 2, 17, 0, 0], ['south-court-back', 'south-court', 80, -139, 21, 1, 0, 2],
        ['lake-east-shade', 'lake-east', -13, -72, 6, 31, -.08, 0], ['lake-east-meadow', 'lake-east', -29, -39, 6, 21, .1, 2], ['lake-east-south', 'lake-east', -30, -107, 10, 7, .3, 1], ['lake-east-north', 'lake-east', -14, 29, 7, 18, -.15, 0],
        ['plaza-west-border', 'plaza-green', -39, 92, 5, 35, -.08, 0], ['plaza-north', 'plaza-green', 8, 136, 36, 3, 0, 1], ['plaza-east-border', 'plaza-green', 58, 88, 5, 32, .05, 0],
        ['western-forest-floor', 'west-shore', -185, 0, 8, 119, .01, 0], ['north-shore-drift', 'north-shore', -106, 133, 86, 6, 0, 1], ['south-shore-drift', 'south-shore', -100, -132, 87, 6, 0, 2],
        ['active-east-edge', 'east-activity', 169, 6, 4, 126, 0, 0], ['active-west-edge', 'east-activity', 124, 2, 4, 128, 0, 1], ['active-rest-garden', 'east-activity', 150, 29, 17, 11, -.15, 2],
        ['cloud-woodland-floor', 'central', 49, -38, 9, 55, 0, 0], ['pine-lawn-edge', 'northwest', -255, 172, 10, 9, -.3, 1], ['north-lawn-edge', 'north-east', 124, 182, 19, 6, .05, 1],
        ['reading-west', 'north-villa-belt', -199, 168, 3, 13, 0, 0], ['reading-north', 'north-villa-belt', -185, 186, 16, 2, 0, 1],
    ])
        bed(id, parcel, ellipse(x, z, rx, rz, rot), theme);
    for (const [id, parcel, x, z, theme, s] of [
        ['pine-1', 'northwest', -259, 178, 0, 1.2], ['pine-2', 'northwest', -220, 121, 2, .9], ['pine-3', 'northwest', -264, 125, 1, .8], ['pine-4', 'northwest', -215, 161, 0, .85],
        ['north-1', 'north-east', 76, 184, 0, 1], ['north-2', 'north-east', 114, 179, 2, .85], ['north-3', 'north-east', 162, 156, 1, .8], ['north-4', 'north-east', 167, 186, 0, .75],
        ['cloud-1', 'central', 52, 8, 2, .8], ['cloud-2', 'central', 32, -90, 0, .9], ['cloud-3', 'central', 46, -44, 1, .8], ['cloud-4', 'central', 19, 18, 2, .75],
        ['entry-1', 'southeast', 61, -185, 0, .85], ['entry-2', 'southeast', 134, -156, 1, .9], ['entry-3', 'southeast', 93, -179, 2, .8],
    ])
        grove(id, parcel, x, z, theme, s);
    for (const [i, [x, z]] of [[-29, -103], [-12, -92], [-29, -76], [-12, -55], [-30, -40], [-13, -17], [-13, 13], [-16, 36]].entries())
        grove('east-cloud-' + i, 'lake-east', x, z, i % 3, .95);
    for (const [i, [x, z]] of [[-35, 65], [-34, 109], [-14, 132], [36, 132], [57, 70], [57, 112]].entries())
        grove('plaza-transition-' + i, 'plaza-green', x, z, i % 3, .95);
    grove('southeast-junction-grove', 'southeast-junction', 139, -144, 1, .9);
    grove('north-reading-grove', 'north-villa-belt', -175, 180, 1, .85);
    // Full landscape envelopes for all 16 retained villas. Different types, sides and plot indices
    // get distinct flower / woodland / gravel compositions, while existing pools and carports stay.
    for (const p of VILLA_LANDSCAPES) {
        const b = BUILDINGS.find(b => b.id === p.villa), c = Math.cos(b.rotation), s = Math.sin(b.rotation);
        const world = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c];
        const localBed = (id, u, v, rx, rz, r = 0) => { const [x, z] = world(u, v); bed(b.id + '-' + id, p.id, ellipse(x, z, rx, rz, b.rotation + r), p.palette, 1.85); };
        const side = b.type === 'A' ? 21 : 20;
        // A broad planted arrival seam visually connects each tiny legal plot to the larger garden.
        for (const [j, [u, v, rx, rz, r]] of VILLA_GARDEN_DESIGNS[b.id].beds.entries())
            localBed('designed-bed-' + j, u, v, rx, rz, r);
        for (const [j, [u, v, scale]] of [[-side + 2, 12, .8], [side - 2, -12, .88], [-8, -(b.type === 'A' ? 22 : 16), .82]].entries()) {
            const [x, z] = world(u, v);
            grove(b.id + '-grove-' + j, p.id, x, z, (p.palette + j) % 3, scale);
        }
        estateReports.push({ id: b.id, theme: VILLA_GARDEN_DESIGNS[b.id].name, entry: '保留原独立入户车道与步行道，新增庭园联络', parking: '保留独立车位及原有车棚', gardenArea: Math.round(polygonArea(p.polygon)) });
    }
    // Long narrow residual sites become changing landscape bands, never a row of identical trees.
    for (const [parcel, points] of [
        ['west-edge', [[-264, -151], [-263, -118], [-264, -77], [-263, -41], [-264, 0], [-263, 44], [-264, 82], [-263, 108]]],
        ['west-shore', [[-195, -115], [-183, -89], [-195, -61], [-183, -32], [-196, 4], [-183, 38], [-195, 73], [-183, 104]]],
        ['north-shore', [[-158, 135], [-119, 131], [-78, 135], [-38, 132]]],
        ['south-shore', [[-151, -136], [-113, -125], [-77, -135], [-33, -128]]],
        ['east-activity', [[166, -127], [132, -116], [169, -75], [168, -14], [153, 26], [166, 39], [168, 72], [132, 109]]],
        ['southwest', [[-258, -115], [-220, -118], [-258, -133]]],
    ])
        for (const [i, [x, z]] of points.entries()) {
            grove(parcel + '-' + i, parcel, x, z, i % 3, parcel === 'west-edge' ? .78 : 1);
            const xx = x + (parcel === 'west-edge' ? 3.3 : 0), zz = z + 7;
            bed(parcel + '-drift-' + i, parcel, ellipse(xx, zz, parcel.includes('shore') ? 8 : 4, 4, .3 + i * .2), i % 3, 2.2);
            if (i % 3 === 1) {
                seat(parcel + '-seat-' + i, parcel, x + 5, z + 5, .3, 3);
                lamp(parcel + '-lamp-' + i, parcel, x - 2, z - 4);
            }
        }
    // Perimeter commercial gardens fill the gaps between the retained, staggered storefronts.
    const commercialPoints = {
        'city-south': [[-260, -245], [-233, -247], [-190, -239], [-149, -246], [-112, -231], [-84, -234], [-43, -239], [-12, -233], [25, -246], [58, -244], [88, -248], [122, -247], [163, -231]],
        'city-north': [[-255, 230], [-228, 246], [-188, 246], [-144, 235], [-117, 228], [-84, 240], [-58, 231], [-14, 248], [36, 230], [67, 238], [92, 246], [140, 234], [170, 228]],
        'city-west': [[-329, 165], [-326, 111], [-327, 67], [-322, 45], [-328, 12], [-326, -43], [-325, -103], [-326, -150], [-311, -175]],
        'city-east': [[245, 161], [247, 102], [246, 61], [244, 24], [232, -1], [246, -42], [245, -91], [239, -135], [227, -169]],
    };
    for (const [parcel, points] of Object.entries(commercialPoints))
        for (const [i, [x, z]] of points.entries()) {
            grove(parcel + '-grove-' + i, parcel, x, z, (i + 1) % 3, .82);
            bed(parcel + '-border-' + i, parcel, ellipse(x + (i % 2 ? 4 : -3), z + 3, 7, 3, i * .2), i % 3, 1.9);
            if (i % 3 === 1)
                seat(parcel + '-seat-' + i, parcel, x + 6, z + 2, 0, 3);
        }
    // Architectural forecourts connect to continuous sidewalks and get their own planting accents.
    for (const f of SITE_FACILITIES) {
        const p = 'city-' + f.district, side = f.front === 'east' || f.front === 'west', w = side ? f.d : f.w, c = Math.cos(f.plan.rotation), s = Math.sin(f.plan.rotation);
        const world = (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c];
        for (const sign of [-1, 1]) {
            const [x, z] = world(sign * (w / 2 + 3), 0);
            bed(f.id + '-side-garden-' + sign, p, ellipse(x, z, side ? 2.5 : 3, side ? 5 : 4, f.plan.rotation), f.district === 'north' ? 2 : 1, 1.7);
        }
    }
    for (const [parcel, x, z] of [['northwest', -216, 136], ['northwest', -254, 180], ['north-east', 96, 182], ['north-east', 167, 170], ['central', 22, -23], ['central', 51, -81], ['central', 23, 34], ['southeast', 64, -180], ['southeast', 134, -177], ['south-court', 99, -131]])
        lamp('wayfinding-' + parcel + '-' + x, parcel, x, z);
    // Quantified site survey (4 m samples). Every unbuilt point within the community has a use,
    // including deliberate open lawn; planted / paved / node proportions are measured, not assumed.
    survey = { sampleMetres: 4, openLawn: 0, planting: 0, walkingAndRest: 0, nodes: 0, protected: 0, total: 0, edgeMaintenanceLawn: 0, unassigned: 0 };
    const bedPolys = beds.flatMap(b => b.polygons), walkPolys = routes.flatMap(r => r.polygons);
    const lookup = (polys) => { const cells = new Map(); for (const p of polys) {
        const [x0, x1, z0, z1] = polygonBounds(p);
        for (let x = Math.floor(x0 / 16); x <= Math.floor(x1 / 16); x++)
            for (let z = Math.floor(z0 / 16); z <= Math.floor(z1 / 16); z++) {
                const key = x + ',' + z, a = cells.get(key) ?? [];
                a.push(p);
                cells.set(key, a);
            }
    } return (p) => (cells.get(Math.floor(p[0] / 16) + ',' + Math.floor(p[1] / 16)) ?? []).some(o => inside(p, o)); };
    const inNode = lookup(features.map(f => f.polygon)), inProtected = lookup(groundObstacles), inWalk = lookup([...walkPolys, ...originalPaths]), inBed = lookup(bedPolys), inParcel = lookup(ALL_LANDSCAPE_PARCELS.map(p => p.polygon));
    for (let x = -268; x < 174; x += 4)
        for (let z = -190; z < 189; z += 4) {
            const p = [x + 2, z + 2];
            survey.total += 16;
            if (inNode(p)) {
                survey.nodes += 16;
                continue;
            }
            if (inProtected(p)) {
                survey.protected += 16;
                continue;
            }
            if (inWalk(p)) {
                survey.walkingAndRest += 16;
                continue;
            }
            if (inBed(p)) {
                survey.planting += 16;
                continue;
            }
            if (!inParcel(p)) {
                // Small edge slivers are deliberately retained for hedge/road maintenance, not furnished.
                // They receive an explicit use and footprint, rather than silently counting as unplanned land.
                const polygon = rectangle(p[0], p[1], 4, 4), id = 'edge-maintenance/' + p.join('/');
                registerSpatial({ id, owner: 'edge-maintenance', kind: 'zone', polygon });
                maintenanceLawns.push({ id, use: 'G', function: '路缘及围界维护草坪，保持视线和检修净空', polygon });
                survey.edgeMaintenanceLawn += 16;
            }
            survey.openLawn += 16;
        }
    const meshes = kit.build(group, { castShadow: false, receiveShadow: true, name: 'phase3-landscape-merged' });
    for (const mesh of meshes)
        mesh.castShadow = [m.roofTile, m.wood, bronze, m.stone].includes(mesh.material);
    group.userData.parcels = ALL_LANDSCAPE_PARCELS.length;
    group.userData.features = features.length;
    return { group, places, lightSpots };
}
