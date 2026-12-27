import { createRallyActivity } from './rallyActivity.js';
import { SITE_ZONES } from '../config/siteLayout.js';
import { clipSurface, surfaceGeometry } from './landscapeGeometry.js';
import * as THREE from 'three';
import { publicFacility, facilityJobs, publicFacilityFootprints } from './publicFacilities.js';
import { SPATIAL, rectangle, polygonsMeet, inside, polygonBounds, registerSpatial } from '../config/spatial.js';
import { WALK_PATHS } from '../config/pedestrian.js';
import { WALK_ROUTES, gradedRibbon, walkProxy, route } from './physicsSurfaces.js';
import { LAKE_OUTLINE } from '../data/community.js';
import { signTexture } from '../core/textures.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
export const LEISURE_LAYOUT = [];
export class LeisureRealm {
    labels = [];
    group = new THREE.Group();
    spots = [];
    dog = null;
    mixer = null;
    dogActions = new Map();
    dogAction = '';
    petTime = 0;
    petActive = false;
    throwTime = -100;
    ball = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 7), new THREE.MeshStandardMaterial({ color: 0xd9a269 }));
    petCentre = new THREE.Vector3();
    target = new THREE.Vector3();
    petRoute = [];
    petReturning = false;
    constructor() {
        this.group.name = 'community-leisure-realm';
        if (new URLSearchParams(location.search).get('leisure') === 'off')
            return;
        this.group.userData.noMerge = true;
        const definitions = [['tea-terrace', '亲水茶座', -24, -45, 10, 8], ['badminton', '羽毛球场', 153, 126, 9, 17], ['pingpong', '乒乓球区', 148, -16, 9, 9], ['pet-park', '宠物乐园', 150, 28, 13, 15], ['picnic', '野餐草坪', -20, -6, 12, 10]];
        const protectedZones = ['children', 'sports', 'senior', 'pets'].map(k => { const q = SITE_ZONES[k]; return rectangle(q.x, q.z, q.w + .6, q.d + .6); });
        const protectedRoutes = WALK_ROUTES.flatMap(r => r.points.slice(1).map((b, i) => { const a = r.points[i], dx = b.x - a.x, dz = b.z - a.z, p = rectangle((a.x + b.x) / 2, (a.z + b.z) / 2, r.width + 1.1, Math.hypot(dx, dz) + .05, Math.atan2(dx, dz)); return { p, b: polygonBounds(p) }; }));
        for (const [id, name, cx, cz, w, d] of definitions) {
            let candidate = null;
            const safe = (x, z) => {
                const poly = rectangle(x, z, w + 1.5, d + 1.5);
                if (poly.some(p => inside(p, LAKE_OUTLINE)) || polygonsMeet(poly, LAKE_OUTLINE))
                    return false;
                const bounds = polygonBounds(poly);
                if (protectedRoutes.some(r => bounds[1] > r.b[0] && bounds[0] < r.b[1] && bounds[3] > r.b[2] && bounds[2] < r.b[3] && polygonsMeet(poly, r.p)))
                    return false;
                if (protectedZones.some(p => polygonsMeet(poly, p)) || publicFacilityFootprints().some(r => polygonsMeet(poly, r.polygon)))
                    return false;
                return ![...SPATIAL.values()].some(r => (!['zone', 'planting', 'canopy'].includes(r.kind) || r.reservedForExisting) && polygonsMeet(poly, r.polygon));
            };
            for (let r = 0; r <= 18 && !candidate; r += 1.5)
                for (let i = 0; i < (r ? 32 : 1); i++) {
                    const x = cx + Math.cos(i * Math.PI / 16) * r, z = cz + Math.sin(i * Math.PI / 16) * r;
                    if (x < -35 || x > 165 || z < -110 || z > 139)
                        continue;
                    if (safe(x, z)) {
                        candidate = [x, z];
                        break;
                    }
                }
            if (!candidate)
                throw Error('No safe leisure parcel: ' + id);
            const [x, z] = candidate;
            const corners = [[x, z - d / 2], [x - w / 2, z], [x + w / 2, z], [x, z + d / 2]], connections = [];
            const obstacles = [rectangle(148, 94, 17.8, 27.8), ...[...SPATIAL.values()].filter(r => (['building', 'furniture', 'pool', 'tree', 'parking'].includes(r.kind) || r.reservedForExisting)).map(r => r.polygon), ...publicFacilityFootprints().map(r => r.polygon), ...['children', 'sports', 'senior', 'pets'].map(k => { const q = SITE_ZONES[k]; return rectangle(q.x, q.z, q.w + .3, q.d + .3); })].map(p => ({ p, b: polygonBounds(p) }));
            const free = (a, b) => { if (a < -264 || a > 169 || b < -185 || b > 185 || inside([a, b], LAKE_OUTLINE))
                return false; const shape = rectangle(a, b, 2.5, 2.5); return !obstacles.some(o => a + 1.25 > o.b[0] && a - 1.25 < o.b[1] && b + 1.25 > o.b[2] && b - 1.25 < o.b[3] && polygonsMeet(shape, o.p)); };
            const lines = [...WALK_PATHS.map(r => r.points), ...WALK_ROUTES.filter(r => r.kind !== 'bridge' && r.kind !== 'island' && r.kind !== 'court').map(r => r.points.map(p => [p.x, p.z]))];
            for (const from of corners)
                for (const line of lines)
                    for (let i = 1; i < line.length; i++) {
                        if (id === 'pet-park' && from[0] !== x)
                            continue;
                        const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
                        if (!length)
                            continue;
                        const t = THREE.MathUtils.clamp(((from[0] - a[0]) * dx + (from[1] - a[1]) * dz) / (length * length), 0, 1);
                        for (const delta of [0, -4, 4, -9, 9]) {
                            const q = THREE.MathUtils.clamp(t + delta / length, 0, 1), to = [a[0] + dx * q, a[1] + dz * q], distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
                            if (distance > .1 && distance < 65 && free(...to))
                                connections.push({ from, to, distance });
                        }
                    }
            const lineClear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4); for (let j = 0; j <= n; j++)
                if (!free(THREE.MathUtils.lerp(a[0], b[0], j / n), THREE.MathUtils.lerp(a[1], b[1], j / n)))
                    return false; return true; };
            const plan = (from, to) => {
                if (!free(...from))
                    return null;
                if (lineClear(from, to))
                    return [from, to];
                const step = .8, start = [Math.round(from[0] / step), Math.round(from[1] / step)], goal = [Math.round(to[0] / step), Math.round(to[1] / step)], key = (a, b) => a + ',' + b;
                const open = [{ x: start[0], z: start[1], g: 0, f: 0 }], cost = new Map([[key(...start), 0]]), parents = new Map(), closed = new Set(), valid = new Map();
                const pass = (a, b) => { const k = key(a, b); if (!valid.has(k))
                    valid.set(k, free(a * step, b * step)); return valid.get(k); };
                for (let iteration = 0; open.length && iteration < 12000; iteration++) {
                    let best = 0;
                    for (let j = 1; j < open.length; j++)
                        if (open[j].f < open[best].f)
                            best = j;
                    const current = open.splice(best, 1)[0], k = key(current.x, current.z);
                    if (closed.has(k))
                        continue;
                    closed.add(k);
                    if (current.x === goal[0] && current.z === goal[1]) {
                        const path = [to];
                        let cursor = k;
                        while (parents.has(cursor)) {
                            const [a, b] = cursor.split(',').map(Number);
                            path.push([a * step, b * step]);
                            cursor = parents.get(cursor);
                        }
                        path.push(from);
                        path.reverse();
                        const simplified = [path[0]];
                        for (let j = 0; j < path.length - 1;) {
                            let end = path.length - 1;
                            while (end > j + 1 && !lineClear(path[j], path[end]))
                                end--;
                            simplified.push(path[end]);
                            j = end;
                        }
                        return simplified;
                    }
                    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                        const a = current.x + dx, b = current.z + dz;
                        if (Math.hypot(a - start[0], b - start[1]) > 100 || !pass(a, b) || (dx && dz && (!pass(current.x + dx, current.z) || !pass(current.x, current.z + dz))))
                            continue;
                        const q = key(a, b), g = current.g + Math.hypot(dx, dz);
                        if (g >= (cost.get(q) ?? Infinity))
                            continue;
                        cost.set(q, g);
                        parents.set(q, k);
                        open.push({ x: a, z: b, g, f: g + Math.hypot(goal[0] - a, goal[1] - b) });
                    }
                }
                return null;
            };
            let connection = null;
            for (const candidate of connections.sort((a, b) => a.distance - b.distance).slice(0, 60)) {
                const dx = candidate.from[0] - x, dz = candidate.from[1] - z, n = Math.hypot(dx, dz) || 1, lead = [candidate.from[0] + dx / n * 1.7, candidate.from[1] + dz / n * 1.7], path = plan(lead, candidate.to);
                if (path) {
                    connection = { ...candidate, path: [candidate.from, ...path] };
                    break;
                }
            }
            if (!connection)
                throw Error('No unobstructed entrance: ' + id);
            registerSpatial({ id: 'leisure/' + id, owner: 'leisure/' + id, kind: 'zone', polygon: rectangle(x, z, w + 1, d + 1), reservedForExisting: true });
            const root = publicFacility(this.group, id, x, z);
            root.position.y = .07;
            const points = [...connection.path].reverse(), raw = gradedRibbon(points, 2, () => .16), positions = raw.getAttribute('position'), existing = [rectangle(x, z, w, d), ...[...SPATIAL.values()].filter(r => r.kind === 'path').map(r => r.polygon)], parts = [];
            for (let i = 0; i < positions.count; i += 3)
                parts.push(...clipSurface([0, 1, 2].map(j => [positions.getX(i + j), positions.getZ(i + j)]), existing));
            raw.dispose();
            const g = surfaceGeometry(parts, .16), mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc3b79b, roughness: .92 }));
            mesh.name = 'leisure-entry/' + id;
            mesh.userData.noCollision = true;
            mesh.receiveShadow = true;
            this.group.add(mesh);
            walkProxy(this.group, g, 'leisure-entry/' + id);
            route(this.group, 'leisure-entry/' + id, points.map(([a, b]) => new THREE.Vector3(a, .16, b)), 2, 'path');
            for (let i = 1; i < points.length; i++) {
                const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1];
                registerSpatial({ id: 'leisure-entry/' + id + '/' + i, owner: 'leisure-entry/' + id, kind: 'path', polygon: rectangle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 2, Math.hypot(dx, dz) + .1, Math.atan2(dx, dz)), maxY: .16 });
            }
            LEISURE_LAYOUT.push({ id, name, x, z, w, d, entrance: connection.from, connection: connection.to });
            const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(name, ''), depthTest: true, depthWrite: false, transparent: true }));
            label.position.set(connection.from[0], 1.4, connection.from[1]);
            label.scale.set(2.7, .675, 1);
            this.labels.push(label);
            label.userData.noCollision = true;
            this.group.add(label);
            if (id === 'badminton')
                this.rally('badminton', name, x, z - 5.5, 11, .16);
            if (id === 'pingpong')
                this.rally('pingpong', name, x - 2.15, z - 2.5, 5, .16);
            if (id === 'pet-park')
                this.pet(x, z);
        }
    }
    rally(id, _name, x, z, _length, floor) { this.spots.push(createRallyActivity(this.group, id, x, z, floor)); }
    pet(x, z) {
        this.petCentre.set(x, .16, z);
        this.ball.visible = false;
        this.ball.userData.noCollision = true;
        this.ball.name = 'pet-fetch-ball';
        this.group.add(this.ball);
        const job = new GLTFLoader().loadAsync('./models/animals/shiba-inu-dog.glb').then(g => { this.dog = clone(g.scene); this.dog.name = 'pet-park-trained-dog'; this.dog.traverse(o => { const level = /_LOD([012])/.exec(o.name); if (level)
            o.visible = level[1] === '2'; }); this.dog.position.set(x, .17, z + 2); this.dog.userData.noCollision = true; this.dog.userData.noMerge = true; this.group.add(this.dog); this.mixer = new THREE.AnimationMixer(this.dog); for (const c of g.animations)
            this.dogActions.set(c.name, this.mixer.clipAction(c)); this.dogActions.get('idle')?.play(); });
        facilityJobs.push(job);
        this.spots.push({ kind: 'pet', x, z: z - 5.5, dx: 0, dz: 1, length: 0, radius: 2.5, label: '宠物抛球 · 空格投球 · F 退出', start: () => { this.petActive = true; this.throwTime = -100; }, finish: () => { this.petActive = false; this.ball.visible = false; this.petRoute = []; }, strike: () => { if (this.ball.visible || !this.dog)
                return; this.throwTime = this.petTime; this.ball.visible = true; this.petReturning = false; this.target.set(x + Math.sin(this.petTime) * 2, .17, z + 4.5); this.petRoute = []; if (this.dog.position.z < z - .8)
                this.petRoute.push(new THREE.Vector3(x + 1.6, .17, z - 3.6), new THREE.Vector3(x + 1.6, .17, z + .6)); this.petRoute.push(this.target.clone()); }, motion: () => ({ x, y: .172, z: z - 5.5, yaw: Math.PI, hit: this.petTime - this.throwTime < .5, prompt: '宠物互动 · 空格抛球 · F 退出' }) });
    }
    update(dt, camera) {
        for (const label of this.labels) {
            const d = label.position.distanceTo(camera.position);
            label.visible = d > 7 && d < 85;
            label.material.opacity = THREE.MathUtils.smoothstep(d, 7, 13) * (1 - THREE.MathUtils.smoothstep(d, 55, 85)) * .9;
        }
        this.petTime += dt;
        if (!this.dog || !this.group.visible)
            return;
        const distanceToCamera = this.dog.position.distanceTo(camera.position), level = distanceToCamera < 18 ? 0 : distanceToCamera < 65 ? 1 : 2;
        this.dog.traverse(o => { const match = /_LOD([012])/.exec(o.name); if (match)
            o.visible = Number(match[1]) === level; });
        if (distanceToCamera > 120 && !this.petActive)
            return;
        const age = this.petTime - this.throwTime;
        let moving = false;
        if (this.petActive && this.ball.visible) {
            const target = this.petRoute[0];
            if (target) {
                const delta = target.clone().sub(this.dog.position);
                delta.y = 0;
                const distance = delta.length(), step = Math.min(distance, dt * 2.5);
                if (distance > .04) {
                    this.dog.position.addScaledVector(delta, step / distance);
                    this.dog.rotation.y = Math.atan2(delta.x, delta.z) + Math.PI;
                    moving = true;
                }
                else {
                    this.petRoute.shift();
                    if (!this.petRoute.length) {
                        if (this.petReturning)
                            this.ball.visible = false;
                        else {
                            this.petReturning = true;
                            this.petRoute = [new THREE.Vector3(this.petCentre.x + 1.6, .17, this.petCentre.z + .6), new THREE.Vector3(this.petCentre.x + 1.6, .17, this.petCentre.z - 3.8), new THREE.Vector3(this.petCentre.x + .35, .17, this.petCentre.z - 4.3)];
                        }
                    }
                }
            }
            this.dog.position.y = .17;
            const flight = Math.min(1, age / 1.1);
            if (!this.petReturning)
                this.ball.position.set(THREE.MathUtils.lerp(this.petCentre.x, this.target.x, flight), .20 + Math.sin(flight * Math.PI) * 1.8, THREE.MathUtils.lerp(this.petCentre.z - 5, this.target.z, flight));
            else
                this.ball.position.copy(this.dog.position).add(new THREE.Vector3(0, .3, 0));
        }
        const action = moving ? 'move' : 'idle';
        if (action !== this.dogAction) {
            this.dogActions.get(this.dogAction)?.fadeOut(.15);
            this.dogActions.get(action)?.reset().fadeIn(.15).play();
            this.dogAction = action;
        }
        this.mixer?.update(Math.min(.1, dt));
    }
    audit() { return { games: this.spots.filter(s => s.state).map(s => ({ kind: s.kind, ...s.state() })), objects: this.group.children.filter(o => /interactive|fetch-ball/.test(o.name)).map(o => ({ name: o.name, position: o.position.toArray(), visible: o.visible, handAttached: !!o.userData.handAttached })), layout: LEISURE_LAYOUT, activities: this.spots.map(s => ({ kind: s.kind, x: s.x, z: s.z })), dogLoaded: !!this.dog, dogAction: this.dogAction, dogPosition: this.dog?.position.toArray(), petActive: this.petActive, petReturning: this.petReturning, petRoute: this.petRoute.map(p => p.toArray()), ballVisible: this.ball.visible }; }
}
