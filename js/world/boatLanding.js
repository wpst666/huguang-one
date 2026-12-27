import { signTexture } from '../core/textures.js';
import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { gradedRibbon, walkProxy, walkRect, route } from './physicsSurfaces.js';
export const BOARDING = { x: -50, z: -8.15, y: -.63, boatZ: -11.5, boatY: -.68 };
/** Fixed landing above the actual water, with a continuously graded gangway. */
export function buildBoatLanding(parent, m) {
    const points = Array.from({ length: 33 }, (_, i) => new THREE.Vector3(-50, THREE.MathUtils.lerp(.455, -.63, i / 32), THREE.MathUtils.lerp(3.5075, -7, i / 32)));
    const geo = gradedRibbon(points.map(p => [p.x, p.z]), 2.2, (_x, z) => THREE.MathUtils.lerp(.455, -.63, THREE.MathUtils.clamp((3.5075 - z) / 10.5075, 0, 1))), deck = new THREE.Mesh(geo, m.wood);
    deck.name = 'boarding-gangway';
    deck.receiveShadow = true;
    deck.userData.noCollision = true;
    parent.add(deck);
    walkProxy(parent, geo, 'boarding-gangway');
    const k = new Kit();
    k.box(2.6, .18, 2, m.wood, -50, -.72, -8);
    for (const side of [-1, 1])
        k.box(.42, .44, 1.65, m.metal, -50 + side * .82, -1.03, -8);
    const direction = points[points.length - 1].clone().sub(points[0]), mid = points[0].clone().add(points[points.length - 1]).multiplyScalar(.5);
    for (const side of [-1, 1])
        k.add(new THREE.BoxGeometry(.12, .16, direction.length()).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.clone().normalize())).translate(-50 + side * .94, mid.y - .10, mid.z), m.metal);
    walkRect(parent, 'boarding-pontoon', -50, -.63, -8, 2.6, 2);
    for (const side of [-1, 1]) {
        for (let i = 0; i < points.length; i += 4) {
            const p = points[i];
            k.cylinder(.035, .035, 1.0, 8, m.metal, p.x + side * 1.08, p.y + .5, p.z);
        }
        for (let i = 1; i < points.length; i++) {
            const a = points[i - 1].clone().add(new THREE.Vector3(side * 1.08, .94, 0)), b = points[i].clone().add(new THREE.Vector3(side * 1.08, .94, 0)), d = b.clone().sub(a), g = new THREE.CylinderGeometry(.025, .025, d.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
            k.add(g, m.metal);
        }
        k.box(.06, .95, 2, m.metal, -50 + side * 1.26, -.155, -8);
    }
    k.cylinder(.035, .035, 1.35, 8, m.metal, -48.45, .675, 17.6);
    if (typeof document !== 'undefined') {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(.95, .32), new THREE.MeshBasicMaterial({ map: signTexture('登船处 ↓', '沿栈桥前行'), side: THREE.DoubleSide }));
        sign.position.set(-48.45, 1.25, 17.6);
        sign.userData.noCollision = true;
        parent.add(sign);
    }
    k.build(parent, { name: 'boarding-landing-structure', castShadow: true });
    route(parent, 'dock-boarding-gangway', [new THREE.Vector3(-50, .455, 10), new THREE.Vector3(-50, .455, 3.5075), ...points.slice(1), new THREE.Vector3(-50, -.63, -8.5)], 1.8, 'deck');
}
