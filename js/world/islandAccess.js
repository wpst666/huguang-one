import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { WALK_ROUTES, route, walkProxy, gradedRibbon, routeDistance } from './physicsSurfaces.js';
/** One continuous shore-to-island alignment, derived from the actual promenade. */
export function islandAccess(parent, m) {
    const loop = WALK_ROUTES.find(r => r.kind === 'loop');
    if (!loop)
        throw Error('Island access requires promenade');
    let entry = new THREE.Vector3(), best = Infinity;
    for (let i = 1; i < loop.points.length; i++) {
        const a = loop.points[i - 1], b = loop.points[i], d = b.clone().sub(a), t = THREE.MathUtils.clamp(new THREE.Vector3(-44, 0, 25).sub(a).dot(d) / d.lengthSq(), 0, 1), p = a.clone().addScaledVector(d, t), dist = Math.hypot(p.x + 44, p.z - 25);
        if (dist < best) {
            best = dist;
            entry = p;
        }
    }
    const end = new THREE.Vector3(-77.8, .54, 25), length = entry.distanceTo(end), points = Array.from({ length: 81 }, (_, i) => entry.clone().lerp(end, i / 80));
    const height = (x, z) => { const t = THREE.MathUtils.clamp(new THREE.Vector2(x - entry.x, z - entry.z).dot(new THREE.Vector2(end.x - entry.x, end.z - entry.z)) / (length * length), 0, 1); return THREE.MathUtils.lerp(entry.y, .54, THREE.MathUtils.smoothstep(t, 0, .23)); };
    points.forEach(p => p.y = height(p.x, p.z));
    const geo = gradedRibbon(points.map(p => [p.x, p.z]), 3.2, height), top = new THREE.Mesh(geo, m.wood);
    top.name = 'island-continuous-deck';
    top.receiveShadow = true;
    parent.add(top);
    walkProxy(parent, geo, 'island-bridge');
    const k = new Kit(), forward = end.clone().sub(entry).setY(0).normalize(), side = new THREE.Vector3(forward.z, 0, -forward.x);
    const rod = (a, b, r, mat) => { const delta = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, delta.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); k.add(g, mat); };
    // Leave both landings fully open, with rails only over water.
    for (let i = 4; i < points.length - 4; i++) {
        const a = points[i - 1], b = points[i];
        for (const s of [-1, 1]) {
            const aa = a.clone().addScaledVector(side, s * 1.52), bb = b.clone().addScaledVector(side, s * 1.52);
            if (routeDistance(aa.x, aa.z, loop) < loop.width / 2 + .55 || routeDistance(bb.x, bb.z, loop) < loop.width / 2 + .55)
                continue;
            for (const y of [.55, 1.05])
                rod(aa.clone().add(new THREE.Vector3(0, y, 0)), bb.clone().add(new THREE.Vector3(0, y, 0)), .028, m.metal);
            if (i % 8 === 0) {
                rod(bb, bb.clone().add(new THREE.Vector3(0, 1.1, 0)), .045, m.metal);
                rod(new THREE.Vector3(bb.x, -2.4, bb.z), bb.clone().add(new THREE.Vector3(0, -.12, 0)), .14, m.wood);
            }
        }
    }
    k.build(parent, { name: 'island-access-structure' });
    walkProxy(parent, new THREE.CircleGeometry(10.1, 32).rotateX(-Math.PI / 2).translate(-85, .51, 25), 'island-lawn');
    walkProxy(parent, new THREE.CircleGeometry(4.2, 12).rotateX(-Math.PI / 2).translate(-85, .63, 25), 'island-pavilion-floor');
    const approach = [...points, new THREE.Vector3(-80, .51, 25), new THREE.Vector3(-81.2, .63, 25), new THREE.Vector3(-85, .63, 25)];
    route(parent, 'lake-island-access', approach, 2.4, 'island');
}
