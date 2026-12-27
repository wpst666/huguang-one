import { contactShadow } from './avatar.js';
import * as THREE from 'three';
import { RallyMatch } from '../interaction/rallyMatch.js';
import { RealPerson } from '../people/realPerson.js';
/** One shared opponent, hand-held racket and court-space rules for all three sports. */
export function createRallyActivity(parent, sport, x, z, floor) {
    const game = new RallyMatch(sport), ball = new THREE.Group(), racket = new THREE.Group(), material = new THREE.MeshStandardMaterial({ color: sport === 'tennis' ? 0xcbd84a : 0xf0ecdd, roughness: .72 }), frame = new THREE.MeshStandardMaterial({ color: 0x355950, roughness: .36, metalness: .45 });
    if (sport === 'badminton') {
        ball.add(new THREE.Mesh(new THREE.SphereGeometry(.032, 10, 7), material));
        for (let i = 0; i < 10; i++) {
            const feather = new THREE.Mesh(new THREE.ConeGeometry(.012, .12, 4), material);
            feather.position.set(Math.sin(i * Math.PI / 5) * .038, .08, Math.cos(i * Math.PI / 5) * .038);
            ball.add(feather);
        }
    }
    else
        ball.add(new THREE.Mesh(new THREE.SphereGeometry(sport === 'tennis' ? .034 : .022, 12, 8), material));
    const radius = sport === 'tennis' ? .18 : .14, head = new THREE.Mesh(sport === 'pingpong' ? new THREE.CylinderGeometry(.085, .085, .018, 24).rotateX(Math.PI / 2) : new THREE.TorusGeometry(radius, .012, 6, 24), frame);
    head.scale.y = sport === 'pingpong' ? 1 : 1.3;
    racket.add(head);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, .22, 8), frame);
    handle.position.y = -.23;
    racket.add(handle);
    if (sport !== 'pingpong')
        for (let i = -3; i <= 3; i++) {
            const line = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.65, .003, .003), material);
            line.position.y = i * radius * .25;
            racket.add(line);
            const cross = line.clone();
            cross.rotation.z = Math.PI / 2;
            cross.position.set(i * radius * .23, 0, 0);
            racket.add(cross);
        }
    const opponentRacket = racket.clone(true);
    let opponent = null, opponentReady = false;
    const prepareOpponent = () => { if (opponent)
        return; const person = new RealPerson('athleteMan', .98); opponent = person; person.group.add(contactShadow()); person.group.name = 'sport-opponent/' + sport; person.group.userData.person = true; person.group.userData.noMerge = true; person.group.visible = false; parent.add(person.group); void person.ready.then(() => { opponentReady = true; person.group.visible = game.state().active; if (game.state().active)
        game.start(); }); };
    for (const o of [ball, racket, opponentRacket]) {
        o.name = sport + '-interactive';
        o.userData.noCollision = true;
        o.userData.noMerge = true;
        o.visible = false;
        parent.add(o);
    }
    let last = 0, moved = false;
    return { kind: sport, x, z, dx: 0, dz: 1, length: 0, radius: 2.6, held: racket, label: (sport === 'badminton' ? '羽毛球' : sport === 'tennis' ? '网球' : '乒乓球') + '对练 · 开始体验',
        start: () => { game.start(); last = 0; prepareOpponent(); racket.visible = true; opponentRacket.visible = opponentReady; if (opponent)
            opponent.group.visible = opponentReady; },
        finish: () => { game.finish(); ball.visible = racket.visible = opponentRacket.visible = false; if (opponent) {
            opponent.group.visible = false;
            opponent.group.position.set(x, floor, z + game.length);
        } },
        move: (dx, dz, dt) => { if (!opponentReady)
            return; const before = game.state().player; game.move(dx, dz, dt); const after = game.state().player; moved = Math.hypot(after.x - before.x, after.z - before.z) > .0001; },
        strike: () => { if (opponentReady)
            game.strike(); }, state: () => ({ ...game.state(), ready: opponentReady }),
        motion: t => {
            const dt = Math.max(0, Math.min(.1, t - last));
            last = t;
            if (!opponentReady || !opponent)
                return { x, z, yaw: Math.PI, prompt: '对手入场中… · F 退出' };
            opponentRacket.visible = true;
            const s = game.update(dt);
            ball.visible = s.ball.visible;
            ball.position.set(x + s.ball.x, floor + s.ball.y, z + s.ball.z);
            ball.rotation.x = t * 3;
            opponent.group.position.set(x + s.opponent.x, floor + .012, z + s.opponent.z);
            opponent.group.rotation.y = Math.PI;
            opponent.setAction(s.opponent.hit ? 'ball' : 'idle');
            opponent.update(dt, game.length + 4, true, false);
            const hand = opponent.handPose();
            if (hand && opponentRacket.parent) {
                const q = hand.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2))), p = hand.position.clone().add(new THREE.Vector3(0, .23, 0).applyQuaternion(q));
                opponentRacket.position.copy(parent.worldToLocal(p));
                opponentRacket.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
            }
            return { x: x + s.player.x, z: z + s.player.z, yaw: Math.PI, hit: s.hit, moving: moved, prompt: s.prompt };
        }
    };
}
