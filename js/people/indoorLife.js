import * as THREE from 'three';
import { RealPerson } from './realPerson.js';
import { LocalNavigation } from './localNavigation.js';
import { canStand } from '../interaction/interiorCollision.js';
import { canWalkPoint } from '../shop/ShopSpace.js';
import { shopDesign } from '../data/shopDesigns.js';
import { BUILDINGS } from '../data/community.js';
import { floorPlanFor } from '../data/interiors.js';
import { villaSchema } from '../data/villaInteriorSchema.js';
import { VILLA_NPC_SPOTS } from '../data/villaNpcSpots.js';
const sphere = new THREE.Sphere(new THREE.Vector3(), 1.3), v = new THREE.Vector3();
export class IndoorLife {
    records = [];
    enabled = true;
    setEnabled(on) { this.enabled = on; for (const region of [this.current, this.cut])
        if (region)
            region.group.visible = on; }
    current = null;
    cut = null;
    visitors = new Map();
    pool = new Map();
    frustum = new THREE.Frustum();
    matrix = new THREE.Matrix4();
    clock = 0;
    floors = new Map();
    constructor(villas) {
        for (const b of BUILDINGS) {
            this.records.push({ id: b.id + '/resident-1', region: b.id, model: 'womanCasual', age: '青年', role: '家人', activity: 'cook', phase: 0, visits: 0 }, { id: b.id + '/resident-2', region: b.id, model: b.type === 'C' ? 'boy' : b.type === 'B' ? 'elderMan' : 'middleMan', age: b.type === 'C' ? '青少年' : b.type === 'B' ? '老人' : '中年', role: '家人', activity: 'read', phase: 1, visits: 0 });
        }
        for (const villa of villas)
            for (const f of villa.model.floors)
                this.floors.set(villa.data.id + '/' + f.key, f.group);
    }
    registerShops(shops) {
        for (const f of shops) {
            const role = f.kind === 'police' ? '警察' : f.kind === 'health' ? '医生' : f.kind === 'parcel' ? '快递员' : f.kind === 'laundry' ? '洗护人员' : f.kind === 'food' || f.kind === 'bakery' ? '厨师' : '店员';
            this.records.push({ id: f.id + '/staff', region: f.id, model: f.kind === 'police' ? 'police' : f.kind === 'health' ? 'doctor' : f.kind === 'parcel' ? 'courier' : f.kind === 'laundry' ? 'cleaner' : f.kind === 'food' || f.kind === 'bakery' ? 'chef' : 'clerk', age: '中年', role, activity: f.kind === 'health' || f.kind === 'police' ? 'consult' : 'cashier', phase: 0, visits: 0 }, { id: f.id + '/visitor', region: f.id, model: f.kind === 'health' ? 'nurse' : 'man', age: '青年', role: f.kind === 'health' ? '护士' : '顾客', activity: f.kind === 'health' ? 'consult' : 'read', phase: 1, visits: 0 });
        }
    }
    acquire(model) { const list = this.pool.get(model); return list?.pop() ?? new RealPerson(model); }
    release(region) { if (!region)
        return; for (const a of region.actors) {
        a.person.group.removeFromParent();
        a.person.group.visible = false;
        const list = this.pool.get(a.record.model) ?? [];
        list.push(a.person);
        this.pool.set(a.record.model, list);
    } region.group.removeFromParent(); }
    leave() { this.release(this.current); this.current = null; }
    mount(id, parent, nav, nodes, cut = false, build) {
        const group = new THREE.Group();
        group.name = 'indoor-life/' + id;
        group.userData.noMerge = true;
        group.userData.personParent = true;
        group.visible = this.enabled;
        parent.add(group);
        const region = { id, group, nav, nodes, actors: [], build };
        const records = [...this.records.filter(r => r.region === id), ...this.visitors.values()].filter(r => r.region === id);
        for (const [i, record] of records.entries()) {
            const fixedHome = !!build?.group.userData.unitId;
            const node = fixedHome ? nodes[i % nodes.length] : nodes.find(n => n.activity === record.activity) ?? nodes[i % nodes.length];
            if (!node)
                continue;
            const position = fixedHome ? { x: node.x, z: node.z } : nav.nearest(node.x, node.z, region.actors.map(a => a.position), .9);
            if (!position)
                continue;
            const person = this.acquire(record.model);
            person.group.scale.setScalar(record.age === '青少年' ? 1.15 : record.age === '中年' ? 1.02 : 1);
            person.group.position.set(position.x, .075, position.z);
            person.group.rotation.y = node.yaw;
            group.add(person.group);
            const target = { ...node, x: position.x, z: position.z };
            const actor = { record, person, position: { ...position }, path: [], cursor: 0, time: 3 + i * 2, target, travelled: 0, actions: 0 };
            record.visits++;
            record.activity = target.activity;
            person.setAction(target.activity);
            person.setProp(target.prop);
            region.actors.push(actor);
        }
        if (cut) {
            this.release(this.cut);
            this.cut = region;
        }
        else {
            this.leave();
            this.current = region;
        }
    }
    home(id, build) {
        const nav = new LocalNavigation((x, z) => canStand(build, x, z, .26), build.walkRects, .18);
        const nodes = [];
        const key = id + '/' + build.group.userData.floorId + '/' + build.group.userData.unitId;
        for (const spot of VILLA_NPC_SPOTS[key] ?? []) {
            const activity = spot.kind === 'kitchen' ? 'cook' : spot.kind === 'dining' ? 'eat' : spot.kind === 'study' ? 'read' : spot.kind === 'living' || spot.kind === 'family' ? 'watch' : spot.kind === 'bedroom' ? 'rest' : 'idle';
            nodes.push({ x: spot.x, z: spot.z, activity, label: spot.room, yaw: 0, prop: activity === 'cook' ? 'pan' : activity === 'read' ? 'book' : activity === 'eat' ? 'cup' : '' });
        }
        this.mount(id, build.group, nav, nodes, false, build);
    }
    shop(f, build) {
        const d = shopDesign(f), b = build.bounds, nav = new LocalNavigation((x, z) => canWalkPoint(x, z, b, build.collisions, .28), [{ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, hw: (b.maxX - b.minX) / 2, hd: (b.maxZ - b.minZ) / 2 }]);
        const nodes = [];
        for (const fixture of d.fixtures) {
            const activity = ['cashier', 'desk', 'coffeeBar'].includes(fixture.type) ? 'cashier' : ['table2', 'table4', 'teaBar'].includes(fixture.type) ? 'eat' : ['books', 'reading'].includes(fixture.type) ? 'read' : fixture.type === 'exam' || fixture.type === 'waiting' ? 'consult' : fixture.type === 'prep' || fixture.type === 'oven' ? 'cook' : 'idle_look_around';
            const p = nav.nearest(fixture.x + Math.sin(fixture.rotation) * (fixture.d / 2 + .65), fixture.z + Math.cos(fixture.rotation) * (fixture.d / 2 + .65));
            if (p)
                nodes.push({ ...p, activity, label: fixture.title, yaw: fixture.rotation + Math.PI, prop: activity === 'read' ? 'book' : activity === 'cook' ? 'pan' : activity === 'eat' ? 'cup' : f.kind === 'parcel' ? 'parcel' : activity === 'cashier' ? 'tablet' : '' });
        }
        if (!nodes.length) {
            const p = nav.nearest(0, 0);
            if (p)
                nodes.push({ ...p, activity: 'consult', label: f.name, yaw: 0, prop: 'tablet' });
        }
        this.mount(f.id, build.group, nav, nodes);
    }
    cutaway(id, floor) {
        if (this.cut?.id === id + '/' + floor)
            return;
        this.release(this.cut);
        this.cut = null;
        const b = BUILDINGS.find(b => b.id === id), parent = this.floors.get(id + '/' + floor);
        if (!b || !parent)
            return;
        const plan = floorPlanFor(b, floor);
        if (!plan)
            return;
        const rooms = plan.units.flatMap(u => u.rooms);
        const schemas = plan.units.map(u => villaSchema(plan, u)), rectangles = schemas.flatMap(s => s.walk);
        const collision = { walkRects: rectangles, solidWalls: schemas.flatMap(s => s.walls), blockers: schemas.flatMap(s => s.furniture.filter(f => f.category === 'furniture')), doors: [] };
        const valid = (x, z) => canStand(collision, x, z, .26);
        const nav = new LocalNavigation(valid, rectangles, .18), nodes = [];
        for (const r of rooms) {
            const p = nav.nearest(r.x, r.z);
            if (p)
                nodes.push({ ...p, activity: r.kind === 'kitchen' ? 'cook' : r.kind === 'study' ? 'read' : 'idle', label: r.name, yaw: 0, prop: r.kind === 'kitchen' ? 'pan' : r.kind === 'study' ? 'book' : '' });
        }
        this.mount(id, parent, nav, nodes, true);
        const cut = this.cut;
        if (cut)
            cut.id = id + '/' + floor;
    }
    clearCutaway() { this.release(this.cut); this.cut = null; }
    blocksPlayer(x, z) { return this.enabled && (this.current?.actors.some(a => Math.hypot(a.position.x - x, a.position.z - z) < .62) ?? false); }
    visit(id, shop, model, enter) {
        const key = 'outdoor/' + id;
        if (enter)
            this.visitors.set(key, { id: key, region: shop, model, age: '青年', role: '到店居民', activity: 'read', phase: 0, visits: 1 });
        else {
            this.visitors.delete(key);
            if (this.current) {
                const a = this.current.actors.find(a => a.record.id === key);
                if (a) {
                    a.person.group.removeFromParent();
                    const list = this.pool.get(model) ?? [];
                    list.push(a.person);
                    this.pool.set(model, list);
                    this.current.actors = this.current.actors.filter(b => b !== a);
                }
            }
        }
    }
    observe(index = 0) {
        const r = this.current;
        if (!r)
            return null;
        const a = r.actors[index % r.actors.length];
        if (!a)
            return null;
        let best, distance = Infinity;
        for (const p of r.nav.cells.values()) {
            const d = Math.hypot(p.x - a.position.x, p.z - a.position.z);
            if (d < 1.5 || d > 2.6 || !r.nav.clear(p, a.position) || r.actors.some(b => Math.hypot(b.position.x - p.x, b.position.z - p.z) < .75))
                continue;
            const score = Math.abs(d - 2);
            if (score < distance) {
                distance = score;
                best = p;
            }
        }
        if (!best)
            return null;
        a.path = [];
        a.time = 8;
        a.person.setAction(a.target.activity);
        return { ...best, yaw: Math.atan2(best.x - a.position.x, best.z - a.position.z), target: [a.position.x, a.position.z], id: a.record.id };
    }
    update(dt, camera, player) {
        if (!this.enabled)
            return;
        this.clock += dt;
        this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.matrix);
        for (const record of this.records)
            if (record.region !== this.current?.id && record.region !== this.cut?.id.split('/')[0]) {
                record.phase += dt;
                const cycle = record.role === '家人' ? ['cook', 'eat', 'read', 'watch', 'rest'] : record.role === '顾客' ? ['idle_look_around', 'read', 'eat'] : record.role === '医生' || record.role === '护士' || record.role === '警察' ? ['consult', 'work_table'] : ['cashier', 'work_table'];
                record.activity = cycle[(Math.floor(record.phase / 18) + record.visits) % cycle.length];
            }
        for (const region of [this.current, this.cut])
            if (region) {
                for (const a of region.actors) {
                    a.time -= dt;
                    a.record.phase += dt;
                    if (a.path.length) {
                        const p = a.path[a.cursor], dx = p.x - a.position.x, dz = p.z - a.position.z, dist = Math.hypot(dx, dz), step = Math.min(dist, dt * .65), next = { x: a.position.x + dx / (dist || 1) * step, z: a.position.z + dz / (dist || 1) * step };
                        if (region.nav.clear(a.position, next) && region.actors.every(b => a === b || Math.hypot(b.position.x - next.x, b.position.z - next.z) > .7) && (!player || Math.hypot(player.x - next.x, player.z - next.z) > .66)) {
                            a.position = next;
                            a.travelled += step;
                            a.person.group.rotation.y = Math.atan2(dx, dz);
                            a.person.setAction('walk', .65);
                            if (dist < .08 && ++a.cursor >= a.path.length) {
                                a.path = [];
                                a.person.group.rotation.y = a.target.yaw;
                                a.person.setAction(a.target.activity);
                                a.person.setProp(a.target.prop);
                                a.record.activity = a.target.activity;
                                a.actions++;
                                a.time = 6 + Math.random() * 8;
                            }
                        }
                        else if (a.time < 0) {
                            a.path = [];
                            a.time = 1;
                        }
                    }
                    else if (a.time < 0) {
                        if (region.build) {
                            for (const door of region.build.doors) {
                                door.open = true;
                                door.target = door.maxAngle;
                            }
                            region.nav.rebuild();
                        }
                        const node = region.nodes[Math.floor(Math.random() * region.nodes.length)];
                        if (node) {
                            a.target = node;
                            const path = region.nav.route(a.position, node);
                            if (path.length > 1) {
                                a.path = path;
                                a.cursor = 0;
                                a.person.setProp('');
                            }
                            else {
                                a.target.activity = a.target.activity === 'watch' ? 'read' : a.target.activity === 'read' ? 'eat' : a.target.activity;
                                a.person.setAction(a.target.activity);
                                a.person.setProp(a.target.prop);
                                a.actions++;
                                a.record.activity = a.target.activity;
                            }
                        }
                        a.time = 5 + Math.random() * 10;
                    }
                    a.person.group.position.set(a.position.x, .075, a.position.z);
                    a.person.group.getWorldPosition(v);
                    sphere.center.copy(v).y += 1;
                    const visible = this.frustum.intersectsSphere(sphere) && region.group.visible;
                    const distance = camera.position.distanceTo(v);
                    a.person.update(dt, distance, visible, distance < 8);
                }
            }
    }
    state() { const describe = (r) => r ? { id: r.id, cells: r.nav.cells.size, searches: r.nav.searches, npcs: r.actors.map(a => ({ id: a.record.id, role: a.record.role, activity: a.record.activity, position: [a.position.x, a.position.z], visible: a.person.group.visible && r.group.visible, travelled: a.travelled, actions: a.actions, ...a.person.state() })), issues: r.actors.flatMap(a => r.nav.valid(a.position.x, a.position.z) ? [] : ['blocked/' + a.record.id]) } : null; return { logical: this.records.length, homes: 16, shops: this.records.filter(r => r.id.endsWith('/staff')).length, current: describe(this.current), cutaway: describe(this.cut), records: this.records }; }
}
