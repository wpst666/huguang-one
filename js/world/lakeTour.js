import * as THREE from 'three';
import { pointInPolygon } from '../core/utils.js';
import { BOARDING } from './boatLanding.js';
/** No teleport between the mooring and cruise route; F initiates a real return journey. */
export function createLakeTour(boat, lake) {
    const original = boat.position.clone(), rotation = boat.rotation.y, centre = lake.reduce((p, [x, z]) => p.add(new THREE.Vector3(x, 0, z)), new THREE.Vector3()).multiplyScalar(1 / lake.length), startAngle = Math.atan2(original.z - centre.z, original.x - centre.x);
    const valid = (x, z) => [[-1, -2], [-1, 2], [1, -2], [1, 2]].every(([a, b]) => pointInPolygon(x + a, z + b, lake));
    let radius = 18;
    while (radius > 3 && Array.from({ length: 100 }, (_, i) => i * Math.PI / 50).some(a => !valid(centre.x + Math.cos(a) * radius, centre.z + Math.sin(a) * radius)))
        radius--;
    const entry = new THREE.Vector3(centre.x + Math.cos(startAngle) * radius, original.y, centre.z + Math.sin(startAngle) * radius), transfer = original.distanceTo(entry) / 3.8;
    let time = 0, returnAt = null, returnDuration = 0, returnAngle = 0, returnPosition = original.clone(), angle = startAngle, phase = '停泊';
    const smooth = (x) => { const u = THREE.MathUtils.clamp(x, 0, 1); return u * u * (3 - 2 * u); };
    const rider = () => { boat.updateWorldMatrix(true, false); const p = new THREE.Vector3(0, .052, 1.2).applyMatrix4(boat.matrixWorld), seat = new THREE.Vector3(0, .40, 1.2).applyMatrix4(boat.matrixWorld); return { p, seat }; };
    const spot = { kind: 'boat', x: BOARDING.x, z: BOARDING.z, dx: 0, dz: -1, length: 0, radius: 1.8, label: '登船游湖 · F 回航下船 · Esc 立即离开',
        start: () => { time = 0; returnAt = null; phase = '登船'; boat.userData.rider = true; boat.position.copy(original); boat.rotation.y = rotation; },
        beginExit: () => { if (returnAt !== null)
            return returnDuration; returnAt = time; if (phase === '登船') {
            returnDuration = 0;
            return 0;
        } returnAngle = angle; returnPosition.copy(boat.position); const covered = ((angle - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), arc = covered < .001 ? 0 : Math.PI * 2 - covered; returnDuration = (phase === '游湖' ? arc * radius / 4 : 0) + returnPosition.distanceTo(original) / 4 + 3.4; return returnDuration; },
        finish: () => { boat.userData.rider = false; boat.position.copy(original); boat.rotation.y = rotation; returnAt = null; phase = '停泊'; },
        state: () => ({ phase, time, returning: returnAt !== null, returnDuration, position: boat.position.toArray(), mooring: original.toArray() }),
        motion: t => {
            time = t;
            let boarding = 0, leaving = 0;
            if (returnAt === null) {
                if (t < 3.4) {
                    phase = '登船';
                    boarding = smooth(t / 1.1);
                }
                else if (t < 3.4 + transfer) {
                    phase = '离港';
                    const elapsed = t - 3.4, u = smooth(elapsed / transfer), heading = Math.atan2(entry.x - original.x, entry.z - original.z);
                    boat.position.copy(original).lerp(entry, u);
                    boat.rotation.y = elapsed < .9 ? THREE.MathUtils.lerp(rotation, heading, smooth(elapsed / .9)) : transfer - elapsed < .9 ? THREE.MathUtils.lerp(heading, -startAngle, smooth(1 - (transfer - elapsed) / .9)) : heading;
                    boarding = 1;
                }
                else {
                    phase = '游湖';
                    angle = startAngle + (t - 3.4 - transfer) * .13;
                    boat.position.set(centre.x + Math.cos(angle) * radius, original.y, centre.z + Math.sin(angle) * radius);
                    boat.rotation.y = -angle;
                    boarding = 1;
                }
            }
            else {
                const elapsed = t - returnAt, covered = ((returnAngle - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), arc = covered < .001 ? 0 : Math.PI * 2 - covered, arcDuration = Math.max(0, returnDuration - returnPosition.distanceTo(original) / 4 - 3.4), dockDuration = returnPosition.distanceTo(original) / 4;
                if (elapsed < arcDuration) {
                    phase = '回航';
                    angle = returnAngle + elapsed / Math.max(.01, arcDuration) * arc;
                    boat.position.set(centre.x + Math.cos(angle) * radius, original.y, centre.z + Math.sin(angle) * radius);
                    boat.rotation.y = -angle;
                }
                else if (elapsed < arcDuration + dockDuration) {
                    phase = '靠泊';
                    const u = smooth((elapsed - arcDuration) / Math.max(.01, dockDuration));
                    boat.position.copy(arcDuration ? entry : returnPosition).lerp(original, u);
                    const heading = Math.atan2(original.x - entry.x, original.z - entry.z), local = elapsed - arcDuration;
                    boat.rotation.y = local < .9 ? THREE.MathUtils.lerp(-startAngle, heading, smooth(local / .9)) : dockDuration - local < .9 ? THREE.MathUtils.lerp(heading, rotation, smooth(1 - (dockDuration - local) / .9)) : heading;
                }
                else {
                    phase = '下船';
                    boat.position.copy(original);
                    boat.rotation.y = rotation;
                    leaving = smooth((elapsed - arcDuration - dockDuration - 2.3) / 1.1);
                }
                boarding = 1;
            }
            const { p, seat } = rider(), landing = new THREE.Vector3(BOARDING.x, BOARDING.y + .012, BOARDING.z), pos = returnAt === null && t < 1.1 ? landing.clone().lerp(p, boarding) : p.clone().lerp(landing, leaving);
            pos.y += Math.sin((returnAt === null ? boarding : leaving) * Math.PI) * .08;
            const walking = returnAt === null ? t < 1.1 : leaving > 0;
            return { x: pos.x, y: pos.y, z: pos.z, yaw: walking ? (returnAt === null ? 0 : Math.PI) : boat.rotation.y + Math.PI, moving: walking, seat: walking ? undefined : { x: seat.x, y: seat.y + .10, z: seat.z }, deckY: p.y, pose: walking ? 'walk' : phase === '登船' ? 'sit_down_chair' : phase === '下船' ? 'stand_up_chair' : 'sit_chair_idle', prompt: phase + ' · F 回航下船 · Esc 立即离开' };
        } };
    return spot;
}
