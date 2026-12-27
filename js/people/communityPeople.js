import { publicFacilitySpots, swingFacility } from '../world/publicFacilities.js';
import * as THREE from 'three';
import { PeopleNavigation } from './navigation.js';
import { RealPerson, peopleAssetState } from './realPerson.js';
import { SITE_FACILITIES, forecourt, SITE_ZONES } from '../config/siteLayout.js';
import { GATES } from '../world/entrance.js';
import { CompanionDog } from './companionDog.js';
const COUNTS = { low: 24, medium: 48, high: 72 };
const MODELS = ['woman', 'man', 'womanCasual', 'middleWoman', 'middleMan'];
const sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
/** Outdoor-only life simulation. Existing estate geometry and interactions stay untouched. */
export class CommunityPeople {
    group = new THREE.Group();
    nav;
    ready;
    agents = [];
    pool = [];
    destinations = [];
    seats = [];
    frustum = new THREE.Frustum();
    matrix = new THREE.Matrix4();
    quality = 'medium';
    desired = 48;
    cap = 48;
    visible = 0;
    selectTime = 0;
    indoorCount = 78;
    indoorVisible = 0;
    indoorActive = 0;
    onDay = null;
    onRegion = null;
    onObserve = null;
    rides = new Map();
    onVisit = null;
    activityCounts = {};
    visitEvents = 0;
    fps = 60;
    adaptiveTime = 0;
    simDebt = 0;
    time = 0;
    paused = false;
    lastSearchAt = -1;
    ui = null;
    destroyed = false;
    groundAt = null;
    enabled = true;
    dog = new CompanionDog();
    constructor(opts) {
        this.group.name = 'community-people';
        this.group.add(this.dog.group);
        const surfaces = [];
        opts.parkPath.updateWorldMatrix(true, true);
        opts.parkPath.traverse(o => {
            if (!(o instanceof THREE.Mesh))
                return;
            const a = o.geometry.getAttribute('position'), index = o.geometry.index;
            if (!a)
                return;
            const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
            for (let i = 0; i < (index?.count ?? a.count); i += 3) {
                for (let k = 0; k < 3; k++)
                    v[k].fromBufferAttribute(a, index ? index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
                if (Math.max(...v.map(p => p.y)) - Math.min(...v.map(p => p.y)) > .12 || Math.max(...v.map(p => p.y)) > .65)
                    continue;
                const area = Math.abs((v[1].x - v[0].x) * (v[2].z - v[0].z) - (v[2].x - v[0].x) * (v[1].z - v[0].z));
                if (area > .025)
                    surfaces.push({ polygon: v.map(p => [p.x, p.z]), y: Math.max(.08, v[0].y) });
            }
        });
        this.nav = new PeopleNavigation(opts.lake, opts.colliders, opts.extraNoGo, surfaces);
        for (const p of publicFacilitySpots())
            if (p.kind === 'seat' && p.seatPoint)
                this.addSeat(p.x, p.z, p.seatPoint.y, Math.atan2(p.dx, p.dz));
        const add = (id, x, z, activity, role) => { const node = this.nav.nearest(x, z, 0, 28); if (node)
            this.destinations.push({ id, x: node.x, z: node.z, activity, role, node }); };
        for (const [i, s] of (opts.playSpots ?? []).entries()) {
            const node = this.nav.nearest(s.x + s.dx * 3, s.z + s.dz * 3, 0, 5);
            if (node)
                this.destinations.push({ id: 'ride/' + i, x: node.x, z: node.z, node, role: 'children', activity: s.kind === 'swing' ? 'swing' : 'slide', ride: s });
        }
        for (const p of [[-195, 18], [-176, 89], [-97, -96], [-36, -64], [-37, 30], [-106, 113]])
            add('lake-' + p.join(','), p[0], p[1], 'idle_look_around', 'lake');
        for (const k of ['children', 'senior', 'pets']) {
            const z = SITE_ZONES[k];
            for (const sign of [-1, 1])
                add(k + sign, z.x + sign * 8, z.z + sign * 4, k === 'senior' ? 'exercise' : 'idle', k);
        }
        for (const p of [[5, 88], [20, 88], [-10, 88], [5, 70]])
            add('plaza/' + p.join(','), p[0], p[1], 'talk', 'plaza');
        const sport = SITE_ZONES.sports;
        for (const sign of [-1, 1])
            add('sports/' + sign, sport.x + sign * 7, sport.z, 'ball', 'sports');
        for (const f of SITE_FACILITIES) {
            const c = forecourt(f);
            add('shop/' + f.id, c.x, c.z, 'phone_text', 'commercial');
        }
        for (const g of GATES) {
            add('gate/' + g.id, g.x + g.normal[0] * 3, g.z + g.normal[1] * 3, 'idle', 'gate');
            add('patrol/' + g.id, g.x - g.normal[0] * 13, g.z - g.normal[1] * 13, 'idle', 'gate');
        }
        for (const s of this.seats) {
            const x = s.x + Math.sin(s.yaw) * 1.1, z = s.z + Math.cos(s.yaw) * 1.1, node = this.nav.nearest(x, z, 0, 1.6);
            if (node)
                this.destinations.push({ id: 'seat/' + this.destinations.length, x: node.x, z: node.z, activity: 'sit_down_chair', role: 'rest', node, seat: s });
        }
        this.ready = this.spawnInitial();
        this.mountControls();
    }
    addSeat(x, z, y, yaw) { if (y > .8 || y < .25)
        return; this.seats.push({ x, z, y, yaw, occupied: null }); }
    chooseHome(role, index) {
        const key = role === 'guard' ? 'gate' : role === 'child' || role === 'parent' ? 'children' : role === 'elder' ? 'senior' : role === 'athlete' ? 'sports' : role === 'clerk' || role === 'customer' || ['police', 'doctor', 'nurse', 'courier'].includes(role) ? 'commercial' : role === 'rest' ? 'rest' : role === 'resident' ? 'plaza' : 'lake';
        const options = this.destinations.filter(d => d.role === key);
        return options[index % options.length] ?? this.destinations[index % this.destinations.length];
    }
    async spawnInitial() {
        if (!this.nav.nodes.length)
            throw new Error('No valid pedestrian navigation cells');
        // A bounded pool of 40; dropping quality parks actors, without reloading assets or disposing shared materials.
        const roles = ['resident', 'dogwalker', 'elder', 'child', 'guard', 'runner', 'clerk', 'property', 'parent', 'elder', 'runner', 'child', 'clerk', 'customer', 'rest', 'guard', 'resident', 'customer', 'rest', 'property', 'parent', 'child', 'customer', 'runner', 'resident', 'guard', 'customer', 'rest', 'elder', 'runner', 'property', 'parent', 'child', 'resident', 'customer', 'rest', 'guard', 'customer', 'elder', 'runner'];
        const roleCounts = new Map();
        const extra = ['resident', 'police', 'doctor', 'nurse', 'cleaner', 'courier', 'athlete', 'resident', 'parent', 'child', 'resident', 'runner', 'customer', 'athlete', 'elder', 'resident', 'property', 'customer', 'runner', 'resident', 'child', 'parent', 'athlete', 'cleaner', 'courier', 'resident', 'customer', 'runner', 'elder', 'resident', 'resident', 'resident'];
        roles.push(...extra);
        for (let i = 0; i < 72; i++) {
            const role = roles[i], variant = roleCounts.get(role) ?? 0;
            roleCounts.set(role, variant + 1);
            const model = role === 'guard' ? 'guard' : role === 'property' ? 'property' : role === 'clerk' ? (variant % 2 ? 'chef' : 'clerk') : role === 'child' ? (variant % 2 ? 'boy' : 'girl') : role === 'elder' ? (variant % 2 ? 'elderMan' : 'elderWoman') : role === 'runner' || role === 'athlete' ? (variant % 2 ? 'athleteWoman' : 'athleteMan') : ['police', 'doctor', 'nurse', 'courier', 'cleaner'].includes(role) ? role : MODELS[i % MODELS.length];
            const rideHomes = this.destinations.filter(d => d.id.startsWith('active-ride/'));
            const home = role === 'child' && rideHomes.length ? rideHomes[variant % rideHomes.length] : this.chooseHome(role, role === 'guard' ? variant * 2 : role === 'clerk' ? variant * 4 : role === 'customer' ? variant : i);
            if (!home?.node)
                continue;
            const spawn = this.findFree(home.node, i) ?? this.nav.nodes.find(n => n.component === home.node.component && this.pool.every(a => Math.hypot(a.position.x - n.x, a.position.z - n.z) > 1.3));
            if (!spawn)
                continue;
            const person = new RealPerson(model, role === 'resident' ? .97 + (i % 4) * .025 : 1), position = new THREE.Vector3(spawn.x, spawn.y, spawn.z);
            person.group.position.copy(position);
            this.group.add(person.group);
            const a = { id: i, role, person, home, destination: home, position, path: [], cursor: 0, timer: 2 + (i % 7), decision: 0, speed: 0, wait: 0, activity: 'idle', turn: 0, heading: (i * 2.4) % 6.28, travelled: 0, lastDestination: '' };
            person.group.rotation.y = a.heading;
            this.pool.push(a);
            if (role === 'child' && home.ride)
                this.arrival(a);
            person.group.scale.x *= .92 + (i % 5) * .045;
            person.group.scale.z *= .95 + (i % 3) * .045;
            person.setProp(role === 'courier' ? 'parcel' : role === 'guard' || role === 'police' ? 'radio' : role === 'doctor' || role === 'nurse' ? 'tablet' : role === 'cleaner' ? 'broom' : role === 'athlete' ? 'ball' : '');
            if (role === 'guard')
                a.timer = 10;
            if (i < this.cap)
                this.agents.push(a);
            else
                person.group.visible = false;
        }
        await Promise.all([...this.pool.map(a => a.person.ready), this.dog.ready]);
        this.updateLabel();
    }
    findFree(near, index) {
        const offsets = [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [3.2, 1.6], [-3.2, -1.6]];
        for (let k = 0; k < 60; k++) {
            const off = offsets[k % offsets.length], n = this.nav.nearest(near.x + off[0] + Math.sin(index + k) * Math.floor(k / 7) * 2, near.z + off[1] + Math.cos(index + k) * Math.floor(k / 7) * 2, near.component, 14);
            if (n && this.pool.every(a => a.position.distanceToSquared(new THREE.Vector3(n.x, n.y, n.z)) > 1.2 * 1.2))
                return n;
        }
        return null;
    }
    setQuality(quality) { this.quality = quality; this.desired = COUNTS[quality]; this.cap = this.desired; this.resize(); this.updateLabel(); }
    resize() {
        this.agents.splice(0, this.agents.length, ...this.pool.slice(0, this.cap));
        for (const [i, a] of this.pool.entries())
            if (i >= this.cap) {
                a.person.group.visible = false;
                if (a.seat) {
                    a.seat.occupied = null;
                    a.seat = undefined;
                    a.path = [];
                    a.activity = 'idle';
                }
            }
    }
    nextDestination(a) {
        const near = this.nav.nearest(a.position.x, a.position.z);
        if (!near)
            return;
        let options = this.destinations.filter(d => d.node?.component === near.component && d.id !== a.lastDestination && !d.seat?.occupied && Math.hypot(d.x - near.x, d.z - near.z) > 3 && Math.hypot(d.x - near.x, d.z - near.z) < 240 && this.agents.every(b => b === a || Math.hypot(b.position.x - d.x, b.position.z - d.z) > 1.15));
        if (a.role === 'guard')
            options = options.filter(d => d.role === 'gate' && Math.hypot(d.x - a.home.x, d.z - a.home.z) < 85);
        else if (a.role === 'clerk')
            options = options.filter(d => d.role === 'commercial' && Math.hypot(d.x - a.home.x, d.z - a.home.z) < 45);
        else if (a.role === 'customer')
            options = options.filter(d => d.role === 'commercial');
        else if (a.role === 'child' || a.role === 'parent')
            options = options.filter(d => d.role === 'children' || (d.role === 'rest' && Math.hypot(d.x - a.home.x, d.z - a.home.z) < 35));
        else if (a.role === 'elder')
            options = options.filter(d => d.role === 'senior' || (d.role === 'rest' && Math.hypot(d.x - a.home.x, d.z - a.home.z) < 90));
        else if (a.role === 'athlete')
            options = options.filter(d => d.role === 'sports');
        else if (a.role === 'runner' || a.role === 'dogwalker')
            options = options.filter(d => d.role === 'lake');
        else if (a.role === 'rest')
            options = options.filter(d => d.role === 'rest' || d.role === 'lake');
        if (!options.length) {
            // Short local excursions keep an isolated activity pocket alive without crossing its boundary.
            const nodes = this.nav.nodes.filter(n => n.component === near.component && Math.hypot(n.x - a.home.x, n.z - a.home.z) < 22 && Math.hypot(n.x - near.x, n.z - near.z) > 3);
            const n = nodes[Math.floor(Math.random() * nodes.length)];
            if (n)
                options = [{ id: 'local/' + n.cell, x: n.x, z: n.z, node: n, activity: a.role === 'elder' ? 'exercise' : 'idle', role: a.home.role }];
        }
        if (!options.length) {
            a.timer = 3 + Math.random() * 4;
            return;
        }
        const d = options[Math.floor(Math.random() * options.length)];
        const path = this.nav.route(near, d.node);
        if (!path.length) {
            a.timer = 4;
            return;
        }
        if (a.seat) {
            a.seat.occupied = null;
            a.seat = undefined;
        }
        a.destination = d;
        a.lastDestination = d.id;
        a.path = path;
        a.cursor = 0;
        a.timer = 0;
        a.wait = 0;
        a.decision++;
        a.activity = 'walk';
        const ahead = path.find(p => Math.hypot(p.x - a.position.x, p.z - a.position.z) > 1);
        if (ahead) {
            const yaw = Math.atan2(ahead.x - a.position.x, ahead.z - a.position.z), delta = Math.atan2(Math.sin(yaw - a.heading), Math.cos(yaw - a.heading));
            if (Math.abs(delta) > 1) {
                a.turn = .65;
                a.activity = delta > 0 ? 'turn_left_90' : 'turn_right_90';
                a.heading = yaw;
            }
        }
        if (d.seat)
            d.seat.occupied = a.id + 1;
    }
    arrival(a) {
        a.path = [];
        a.speed = 0;
        a.timer = 7 + Math.random() * 18;
        const d = a.destination;
        a.activity = d.activity;
        this.activityCounts[d.activity] = (this.activityCounts[d.activity] ?? 0) + 1;
        if (a.entering) {
            a.entering = false;
            a.inside = d.id.replace('shop/', '');
            a.visitTime = 12 + Math.random() * 18;
            this.visitEvents++;
            this.onVisit?.(a.id, a.inside, a.person.model, true);
            a.person.group.visible = false;
            return;
        }
        if (a.role === 'customer' && d.id.startsWith('shop/')) {
            const f = SITE_FACILITIES.find(f => d.id === 'shop/' + f.id);
            if (f) {
                const normal = f.front === 'north' ? [0, 1] : f.front === 'south' ? [0, -1] : f.front === 'east' ? [1, 0] : [-1, 0];
                const node = this.nav.nearest(f.x + normal[0] * (f.w / 2 + .75), f.z + normal[1] * (f.d / 2 + .75), d.node?.component ?? 0, 4);
                const start = this.nav.nearest(a.position.x, a.position.z);
                if (node && start) {
                    const path = this.nav.route(start, node);
                    if (path.length > 1) {
                        a.path = path;
                        a.cursor = 0;
                        a.entering = true;
                        a.activity = 'walk';
                        return;
                    }
                }
            }
        }
        if (d.ride && a.role === 'child') {
            if ([...this.rides.values()].some(r => Math.hypot(r.spot.x - d.ride.x, r.spot.z - d.ride.z) < .9)) {
                a.activity = 'idle';
                a.timer = 3;
                return;
            }
            this.rides.set(a.id, { spot: d.ride, time: 0, returnTo: a.position.clone(), curve: d.ride.curve ? new THREE.CatmullRomCurve3(d.ride.curve.map(p => new THREE.Vector3(...p))) : undefined });
            a.timer = 12;
        }
        if (d.seat) {
            a.seat = d.seat;
            a.heading = d.seat.yaw;
            a.activity = 'sit_down_chair';
            a.timer = 2.3;
        }
        else if (a.role === 'guard') {
            a.activity = 'idle';
            a.timer = 14 + Math.random() * 12;
        }
        else if (a.role === 'clerk') {
            a.activity = 'wave';
            a.timer = 3;
        }
        else if (a.role === 'elder' && d.role === 'senior')
            a.activity = a.id % 2 ? 'tai_chi' : 'exercise';
        else if (a.role === 'runner') {
            a.activity = 'idle';
            a.timer = 2 + Math.random() * 3;
        }
        else if (a.role === 'customer' && d.role === 'commercial') {
            a.activity = 'phone_text';
            a.timer = 7 + Math.random() * 8;
        }
        // Only paired people chat, with a reserved personal space and matching facing directions.
        if (!d.seat && !['guard', 'runner', 'elder'].includes(a.role)) {
            const other = this.agents.find(b => b !== a && !b.path.length && !b.seat && !b.partner && b.position.distanceTo(a.position) > 1.0 && b.position.distanceTo(a.position) < 3.3);
            if (other) {
                a.partner = other.id;
                other.partner = a.id;
                a.activity = 'talk';
                other.activity = 'listen';
                other.timer = a.timer = 8 + Math.random() * 6;
                a.heading = Math.atan2(other.position.x - a.position.x, other.position.z - a.position.z);
                other.heading = a.heading + Math.PI;
            }
        }
    }
    update(dt, camera, frameDt, player) {
        if (this.paused || this.destroyed)
            return;
        this.time += dt;
        this.fps += (1 / Math.max(.006, frameDt) - this.fps) * Math.min(1, dt * .8);
        this.adaptiveTime += dt;
        if (this.adaptiveTime > 8) {
            this.adaptiveTime = 0;
            if (this.fps < 22 && this.cap > 24) {
                this.cap = Math.max(24, this.cap - 4);
            }
            else if (this.fps > 48 && this.cap < this.desired) {
                this.cap = Math.min(this.desired, this.cap + 2);
            }
            this.updateLabel();
        }
        this.simDebt += dt;
        const sim = this.simDebt >= .05 ? Math.min(this.simDebt, .1) : 0;
        if (sim)
            this.simDebt = 0;
        this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.matrix);
        this.selectTime += dt;
        if (this.selectTime > .6) {
            this.selectTime = 0;
            const ranked = this.pool.map(a => { sphere.center.copy(a.position).y += 1; return { a, score: camera.position.distanceToSquared(a.position) + (this.frustum.intersectsSphere(sphere) ? -2000000 : 0) }; }).sort((a, b) => a.score - b.score);
            this.agents.splice(0, this.agents.length, ...ranked.slice(0, this.cap).map(r => r.a));
            for (const a of this.pool)
                if (!this.agents.includes(a))
                    a.person.group.visible = false;
            this.updateLabel();
        }
        this.visible = 0;
        // At most one search in a rendered frame, triggered on arrival/stall/decision, never per actor per frame.
        let searchAvailable = this.time - this.lastSearchAt > .10;
        for (const a of this.agents) {
            if (a.inside) {
                a.person.group.visible = false;
                a.visitTime = (a.visitTime ?? 0) - dt;
                if (a.visitTime <= 0) {
                    this.onVisit?.(a.id, a.inside, a.person.model, false);
                    delete a.inside;
                    a.timer = 0;
                    a.activity = 'idle';
                }
                continue;
            }
            const ride = this.rides.get(a.id);
            if (ride) {
                ride.time += dt;
                const s = ride.spot;
                a.person.setAction(s.kind === 'swing' ? 'swing' : 'slide');
                if (s.kind === 'swing') {
                    const seat = swingFacility(s.x, s.z, Math.sin(ride.time * 1.5) * .2);
                    if (seat) {
                        a.person.group.position.set(seat.x, seat.y - .5, seat.z);
                        a.person.group.rotation.y = Math.atan2(s.dx, s.dz) + Math.PI;
                    }
                }
                else if (s.curve) {
                    const t = Math.min(1, ride.time / 3), at = t * (s.curve.length - 1), i = Math.min(s.curve.length - 2, Math.floor(at)), f = at - i, p = new THREE.Vector3(...s.curve[i]).lerp(new THREE.Vector3(...s.curve[i + 1]), f);
                    a.person.group.position.set(p.x, p.y - .5, p.z);
                    a.person.group.rotation.y = Math.atan2(s.dx, s.dz) + Math.PI;
                }
                sphere.center.copy(a.person.group.position).y += 1;
                const inView = this.frustum.intersectsSphere(sphere);
                a.person.update(dt, camera.position.distanceTo(a.person.group.position), inView);
                a.person.alignSeat(a.person.group.position.clone().add(new THREE.Vector3(0, .6, 0)));
                if (inView)
                    this.visible++;
                if (ride.time > (s.kind === 'swing' ? 10 : 6.2)) {
                    this.rides.delete(a.id);
                    const exit = this.nav.nearest(a.person.group.position.x, a.person.group.position.z, 0, 5);
                    if (exit && this.pool.every(b => b === a || Math.hypot(b.position.x - exit.x, b.position.z - exit.z) > .9))
                        a.position.set(exit.x, exit.y, exit.z);
                    else
                        a.position.copy(ride.returnTo);
                    a.activity = 'idle';
                    a.timer = 8;
                    a.path = [];
                }
                continue;
            }
            if (sim) {
                if (!a.path.length) {
                    a.timer -= sim;
                    if (a.seat) {
                        if (a.activity === 'sit_down_chair' && a.timer < 0) {
                            a.activity = 'sit_chair_idle';
                            a.timer = 10 + Math.random() * 12;
                        }
                        else if (a.activity === 'sit_chair_idle' && a.timer < 0) {
                            a.activity = 'stand_up_chair';
                            a.timer = 2.3;
                        }
                        else if (a.activity === 'stand_up_chair' && a.timer < 0) {
                            a.seat.occupied = null;
                            a.seat = undefined;
                            a.activity = 'idle';
                        }
                    }
                    if (a.timer <= 0 && !a.seat && searchAvailable) {
                        if (a.partner !== undefined) {
                            const b = this.pool.find(b => b.id === a.partner);
                            if (b)
                                b.partner = undefined;
                            a.partner = undefined;
                        }
                        this.nextDestination(a);
                        this.lastSearchAt = this.time;
                        searchAvailable = false;
                    }
                }
                if (a.path.length)
                    this.move(a, sim, player);
            }
            if (!a.seat && camera.position.distanceToSquared(a.position) < 3600 && this.groundAt)
                a.position.y = this.groundAt(a.position.x, a.position.z, a.position.y);
            a.person.group.position.copy(a.position);
            // Sitting uses the authored pelvis lowering animation and actual seat height.
            if (a.seat) {
                const t = a.activity === 'sit_down_chair' ? Math.min(1, (2.3 - a.timer) / 2.3) : a.activity === 'stand_up_chair' ? Math.max(0, a.timer / 2.3) : 1;
                a.person.group.position.x = THREE.MathUtils.lerp(a.position.x, a.seat.x, t);
                a.person.group.position.z = THREE.MathUtils.lerp(a.position.z, a.seat.z, t);
            }
            const delta = Math.atan2(Math.sin(a.heading - a.person.group.rotation.y), Math.cos(a.heading - a.person.group.rotation.y));
            a.person.group.rotation.y += delta * Math.min(1, dt * 7);
            a.person.setAction(a.activity === 'walk' && a.role === 'runner' ? 'run' : a.activity, a.speed);
            sphere.center.copy(a.person.group.position).add(new THREE.Vector3(0, 1, 0));
            const visible = this.frustum.intersectsSphere(sphere) && camera.position.distanceToSquared(a.position) < 1100 * 1100;
            a.person.update(dt, camera.position.distanceTo(a.position), visible);
            if (a.seat && a.activity === 'sit_chair_idle') {
                a.person.alignSeat(new THREE.Vector3(a.seat.x, a.seat.y + .10, a.seat.z));
                a.person.seatedFeet((x, z) => this.groundAt?.(x, z, a.position.y) ?? null);
            }
            else if (!a.seat)
                a.person.clearSeat();
            if (visible && a.person.loaded.size)
                this.visible++;
            if (a.role === 'dogwalker')
                this.dog.update(dt, a.position, a.heading, a.speed, this.nav, visible);
        }
    }
    move(a, dt, player) {
        if (a.turn > 0) {
            a.turn -= dt;
            a.speed = 0;
            if (a.turn <= 0)
                a.activity = 'walk';
            return;
        }
        let target = a.path[a.cursor];
        if (!target) {
            this.arrival(a);
            return;
        }
        let dx = target.x - a.position.x, dz = target.z - a.position.z, d = Math.hypot(dx, dz);
        if (d < .16) {
            a.cursor++;
            target = a.path[a.cursor];
            if (!target) {
                this.arrival(a);
                return;
            }
            dx = target.x - a.position.x;
            dz = target.z - a.position.z;
            d = Math.hypot(dx, dz);
        }
        const preferred = a.role === 'runner' ? 2.6 : a.role === 'elder' ? .9 : a.role === 'child' ? 1.05 : 1.25;
        let vx = dx / d, vz = dz / d, slow = 1;
        const blockers = this.pool.filter(b => b !== a).map(b => ({ x: b.position.x, z: b.position.z, id: b.id }));
        if (player)
            blockers.push({ x: player.x, z: player.z, id: -1 });
        for (const b of blockers) {
            const bx = a.position.x - b.x, bz = a.position.z - b.z, bd = Math.hypot(bx, bz);
            if (bd > 2.1)
                continue;
            if (bd < 1.6) {
                const dot = (-bx * vx - bz * vz) / (bd || 1);
                if (dot > .2)
                    slow = Math.min(slow, Math.max(0, (bd - .85) / .75));
                const side = a.id < b.id ? 1 : -1;
                vx += -vz * .35 * side;
                vz += dx / d * .35 * side;
            }
        }
        const len = Math.hypot(vx, vz);
        vx /= len;
        vz /= len;
        a.speed += (preferred * slow - a.speed) * Math.min(1, dt * 5);
        const step = Math.min(d, a.speed * dt), nx = a.position.x + vx * step, nz = a.position.z + vz * step;
        if (this.nav.clear({ x: a.position.x, z: a.position.z }, { x: nx, z: nz }) && blockers.every(b => Math.hypot(nx - b.x, nz - b.z) > .87)) {
            a.position.x = nx;
            a.position.z = nz;
            a.position.y = this.nav.heightAt(nx, nz);
            a.heading = Math.atan2(vx, vz);
            a.travelled += step;
            a.wait = 0;
        }
        else {
            let moved = false;
            for (const angle of [.6, -.6, 1.1, -1.1]) {
                const ox = (dx / d * Math.cos(angle) - dz / d * Math.sin(angle)) * preferred * dt * .5, oz = (dx / d * Math.sin(angle) + dz / d * Math.cos(angle)) * preferred * dt * .5;
                const candidate = { x: a.position.x + ox, z: a.position.z + oz };
                if (this.nav.clear(a.position, candidate) && blockers.every(b => Math.hypot(candidate.x - b.x, candidate.z - b.z) > .90)) {
                    a.position.x = candidate.x;
                    a.position.z = candidate.z;
                    a.position.y = this.nav.heightAt(candidate.x, candidate.z);
                    a.heading = Math.atan2(ox, oz);
                    a.travelled += Math.hypot(ox, oz);
                    a.speed = preferred * .5;
                    moved = true;
                    break;
                }
            }
            if (!moved)
                a.speed = 0;
            a.wait += dt;
        }
        if (a.wait > 4) {
            if (a.destination.seat)
                a.destination.seat.occupied = null;
            a.path = [];
            a.timer = 1 + Math.random() * 2;
            a.activity = 'idle';
            a.wait = 0;
        }
    }
    setPaused(paused) { paused = paused || !this.enabled; const changed = this.paused !== paused; this.paused = paused; this.group.visible = !paused; if (paused)
        this.visible = 0; if (changed)
        this.updateLabel(); }
    animalOwners() { return this.agents.map(a => ({ role: a.role, position: [a.position.x, a.position.y, a.position.z] })); }
    setIndoorStats(logical, active, visible) { const changed = this.indoorCount !== logical || this.indoorActive !== active || this.indoorVisible !== visible; this.indoorCount = logical; this.indoorActive = active; this.indoorVisible = visible; if (changed)
        this.updateLabel(); }
    blocksPlayer(x, z) { if (!this.enabled || this.paused)
        return false; return this.agents.some(a => { const p = a.seat || this.rides.has(a.id) ? a.person.group.position : a.position; return !a.inside && Math.hypot(p.x - x, p.z - z) < .7; }); }
    mountControls() { this.ui = document.getElementById('peopleDiagnostics'); this.updateLabel(); }
    updateLabel() { const l = this.ui?.querySelector('#peopleCount'); if (l)
        l.textContent = `逻辑 ${this.pool.length + this.indoorCount} · 当前区域 ${this.paused ? this.indoorActive : this.agents.length} · 镜头可见 ${this.visible + this.indoorVisible}`; const s = this.ui?.querySelector('select'); if (s)
        s.value = this.quality; }
    state() { return { visitEvents: this.visitEvents, activityCounts: this.activityCounts, rides: this.rides.size, visiting: this.pool.filter(a => a.inside).map(a => ({ id: a.id, shop: a.inside })), logical: this.pool.length + this.indoorCount, visible: this.visible, quality: this.quality, requested: this.desired, active: this.agents.length, pool: this.pool.length, fps: Math.round(this.fps), paused: this.paused, nav: this.nav.stats(), assets: peopleAssetState(), dog: this.dog.state(), destinations: this.destinations.length, seats: this.seats.length, people: this.agents.map(a => ({ id: a.id, role: a.role, position: a.person.group.position.toArray(), destination: a.destination.id, path: a.path.length, cursor: a.cursor, travelled: Math.round(a.travelled * 100) / 100, decisions: a.decision, visible: a.person.group.visible, ...a.person.state() })) }; }
    audit() { const issues = []; for (const a of this.agents) {
        if (!a.seat && !this.nav.walkable(a.position.x, a.position.z))
            issues.push('blocked/' + a.id);
        for (const b of this.agents)
            if (b.id > a.id && a.position.distanceTo(b.position) < .84)
                issues.push('overlap/' + a.id + '/' + b.id);
        for (let i = 1; i < a.path.length; i++)
            if (!this.nav.clear(a.path[i - 1], a.path[i]))
                issues.push('path/' + a.id + '/' + i);
    } return issues; }
    debugFocus(id, camera) { const a = this.pool.find(a => a.id === id); if (!a)
        return null; camera.position.copy(a.position).add(new THREE.Vector3(4, 2.3, 5)); camera.lookAt(a.position.clone().add(new THREE.Vector3(0, 1, 0))); return a.position.toArray(); }
    portrait(id) { const a = this.pool.find(a => a.id === id); if (!a)
        return null; a.path = []; a.activity = 'idle'; a.speed = 0; a.timer = 8; const yaw = a.person.group.rotation.y; return { position: [a.position.x + Math.sin(yaw) * 3.5, a.position.y + 1.65, a.position.z + Math.cos(yaw) * 3.5], target: [a.position.x, a.position.y + 1.05, a.position.z] }; }
    dispose() { this.destroyed = true; for (const a of this.pool)
        a.person.dispose(); this.ui?.remove(); this.group.removeFromParent(); }
}
