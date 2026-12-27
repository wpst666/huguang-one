import * as THREE from 'three';
import { Kit } from '../core/kit.js';
import { route, walkProxy, upward, WALK_ROUTES, routeDistance } from './physicsSurfaces.js';
import { pointInPolygon } from '../core/utils.js';
import { lakePolygon } from './terrain.js';
export const SHORE_BRIDGE_POINTS = new THREE.CatmullRomCurve3([new THREE.Vector3(-38, 0, -54), new THREE.Vector3(-54, 0, -47), new THREE.Vector3(-58, 0, -35), new THREE.Vector3(-38, 0, -25)]).getSpacedPoints(140).map((p, i) => p.setY(.16 + .90 * Math.sin(Math.PI * i / 140) ** 2));
export function bridgeProfile(x, z) { let distance = Infinity, height = .16; for (let i = 1; i < SHORE_BRIDGE_POINTS.length; i++) {
    const a = SHORE_BRIDGE_POINTS[i - 1], b = SHORE_BRIDGE_POINTS[i], dx = b.x - a.x, dz = b.z - a.z, t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < distance) {
        distance = d;
        height = THREE.MathUtils.lerp(a.y, b.y, t);
    }
} return { distance, height }; }
export function promenadeHeight(x, z) { const b = bridgeProfile(x, z), blend = 1 - THREE.MathUtils.smoothstep(b.distance, 1.4, 5.4); return .16 + (b.height - .16) * blend - (b.distance < 1.4 ? .018 : 0); }
export function accessibleBridge(parent, m) {
    // Stop at the two promenade junctions; the old ends continued across the path into grass.
    const loop = WALK_ROUTES.find(r => r.id === 'lake-loop');
    let first = 0, last = SHORE_BRIDGE_POINTS.length - 1;
    if (loop) {
        let startDistance = Infinity, endDistance = Infinity;
        for (let i = 0; i < SHORE_BRIDGE_POINTS.length; i++) {
            const p = SHORE_BRIDGE_POINTS[i], d = routeDistance(p.x, p.z, loop);
            if (i < SHORE_BRIDGE_POINTS.length * .35 && d < startDistance) {
                first = i;
                startDistance = d;
            }
            if (i > SHORE_BRIDGE_POINTS.length * .65 && d < endDistance) {
                last = i;
                endDistance = d;
            }
        }
    }
    const pts = SHORE_BRIDGE_POINTS.slice(first, last + 1);
    const kit = new Kit(), lake = lakePolygon(), half = 1.4;
    const edge = (i, side) => { const tangent = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); return pts[i].clone().add(new THREE.Vector3(tangent.z, 0, -tangent.x).normalize().multiplyScalar(half * side)); };
    const rod = (a, b, r, material) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); kit.add(g, material); };
    // Shared edge vertices remove the wedge-shaped cracks between rotated box planks.
    const topVertices = [], topUv = [], sideVertices = [], sideUv = [];
    const emit = (target, uv, triangle) => { for (const p of triangle) {
        target.push(p.x, p.y, p.z);
        uv.push(p.x * .32, p.z * .32);
    } };
    for (let i = 1; i < pts.length; i++) {
        const a = edge(i - 1, -1), b = edge(i - 1, 1), c = edge(i, 1), d = edge(i, -1);
        emit(topVertices, topUv, [a, b, c, a, c, d]);
        const low = (p) => p.clone().add(new THREE.Vector3(0, -.18, 0));
        for (const [p, q] of [[a, d], [c, b], ...(i === 1 ? [[b, a]] : []), ...(i === pts.length - 1 ? [[d, c]] : [])])
            emit(sideVertices, sideUv, [p, q, low(q), p, low(q), low(p)]);
        emit(sideVertices, sideUv, [low(c), low(b), low(a), low(d), low(c), low(a)]);
    }
    const geometry = (vertices, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
    const rawTop = geometry(topVertices, topUv), top = upward(rawTop);
    rawTop.dispose();
    kit.add(top, m.wood);
    kit.add(geometry(sideVertices, sideUv), m.wood);
    walkProxy(parent, top, 'bridge-deck-continuous');
    const junction = (p) => WALK_ROUTES.some(r => (r.kind === 'loop' || r.kind === 'connector') && routeDistance(p.x, p.z, r) < r.width / 2 + .55);
    for (const side of [-1, 1]) {
        for (let i = 0; i < pts.length; i += 7) {
            const p = edge(i, side);
            if (junction(p))
                continue;
            rod(p, p.clone().add(new THREE.Vector3(0, 1.08, 0)), .045, m.metal);
        }
        for (let i = 1; i < pts.length; i++)
            for (const y of [.55, 1.05]) {
                if (junction(edge(i - 1, side)) || junction(edge(i, side)))
                    continue;
                rod(edge(i - 1, side).add(new THREE.Vector3(0, y, 0)), edge(i, side).add(new THREE.Vector3(0, y, 0)), .028, m.metal);
            }
    }
    for (let i = 5; i < pts.length - 4; i += 12)
        for (const side of [-1, 1]) {
            const p = edge(i, side).addScaledVector(new THREE.Vector3(side, 0, 0), -.3);
            const bottom = pointInPolygon(p.x, p.z, lake) ? -2.4 : 0;
            rod(new THREE.Vector3(p.x, bottom, p.z), p.clone().add(new THREE.Vector3(0, -.1, 0)), .13, m.wood);
        }
    kit.build(parent, { name: 'bridge-structure', castShadow: true });
    route(parent, 'shore-bridge', pts, 2.3, 'bridge');
    return pts;
}
