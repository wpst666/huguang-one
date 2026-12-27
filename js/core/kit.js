import { joinedWalkProxy, upward } from '../world/physicsSurfaces.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/**
 * 几何拼装工具：
 * 把成千上万个 box/cylinder 按材质合并成极少数 Mesh，
 * 既保证建模精度，又把 draw call 控制在可控范围（第4-5周性能指标）。
 */
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const cylinders = new Map();
export const geometryCleanup = { duplicatePrimitives: 0, duplicateFaces: 0 };
export class Kit {
    authored = new Set();
    unique(kind, values, mat) { if (!values.every(Number.isFinite))
        throw new Error('Non-finite ' + kind + ' transform'); const key = kind + '/' + mat.uuid + '/' + values.map(v => Math.round(v * 100000)).join('/'); if (this.authored.has(key)) {
        geometryCleanup.duplicatePrimitives++;
        return false;
    } this.authored.add(key); return true; }
    walkGeometries = [];
    buckets = new Map();
    add(geo, mat) {
        if (geo.userData.walkable && !mat.transparent)
            this.walkGeometries.push(geo.clone());
        let list = this.buckets.get(mat);
        if (!list) {
            list = [];
            this.buckets.set(mat, list);
        }
        list.push(geo);
    }
    box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
        if (!this.unique('box', [w, h, d, x, y, z, ry], mat))
            return;
        const g = unitBox.clone().scale(w, h, d);
        if (ry !== 0)
            g.rotateY(ry);
        g.translate(x, y, z);
        this.add(g, mat);
    }
    cylinder(radiusTop, radiusBottom, height, segments, mat, x = 0, y = 0, z = 0) {
        if (!this.unique('cylinder', [radiusTop, radiusBottom, height, segments, x, y, z], mat))
            return;
        const key = radiusTop + ':' + radiusBottom + ':' + height + ':' + segments;
        let shared = cylinders.get(key);
        if (!shared) {
            shared = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
            cylinders.set(key, shared);
        }
        const g = shared.clone();
        g.translate(x, y, z);
        this.add(g, mat);
    }
    /** 水平面（朝上） */
    plane(w, d, mat, x = 0, y = 0, z = 0, ry = 0) {
        if (!this.unique('plane', [w, d, x, y, z, ry], mat))
            return;
        const g = new THREE.PlaneGeometry(w, d);
        g.rotateX(-Math.PI / 2);
        if (ry !== 0)
            g.rotateY(ry);
        g.translate(x, y, z);
        g.userData.walkable = true;
        this.add(g, mat);
    }
    walkBox(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { this.box(w, h, d, mat, x, y, z, ry); this.walkGeometries.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(ry).translate(x, y + h / 2, z)); }
    get empty() {
        return this.buckets.size === 0;
    }
    /** 合并并挂到 parent 上；返回生成的 Mesh 列表 */
    build(parent, opts = {}) {
        const meshes = [];
        for (const [mat, geos] of this.buckets) {
            const prepared = geos.map((g) => (g.index ? g.toNonIndexed() : g));
            const merged = mergeGeometries(prepared, false);
            if (!merged)
                throw new Error('geometry merge failed');
            // Collapse coincident triangles produced by overlapping authored primitives.
            const positions = merged.getAttribute('position'), seen = new Set(), indices = [];
            let duplicates = 0;
            const vertex = (i) => [positions.getX(i), positions.getY(i), positions.getZ(i)].map(v => Math.round(v * 10000)).join(',');
            for (let i = 0; i < positions.count; i += 3) {
                const key = [vertex(i), vertex(i + 1), vertex(i + 2)].sort().join('/');
                if (seen.has(key)) {
                    duplicates++;
                    continue;
                }
                seen.add(key);
                indices.push(i, i + 1, i + 2);
            }
            if (duplicates) {
                merged.setIndex(indices);
                geometryCleanup.duplicateFaces += duplicates;
            }
            merged.computeVertexNormals();
            const mesh = new THREE.Mesh(merged, mat);
            mesh.castShadow = opts.castShadow ?? true;
            mesh.receiveShadow = opts.receiveShadow ?? true;
            if (opts.name)
                mesh.name = opts.name;
            parent.add(mesh);
            meshes.push(mesh);
            for (const g of geos)
                g.dispose();
        }
        joinedWalkProxy(parent, this.walkGeometries, opts.name ?? parent.name);
        this.walkGeometries = [];
        this.buckets.clear();
        this.authored.clear();
        return meshes;
    }
}
/** 按世界尺寸缩放 UV，避免长条路面被拉伸 */
export function scaleUV(geo, su, sv) {
    const uv = geo.getAttribute('uv');
    if (uv) {
        for (let i = 0; i < uv.count; i += 1) {
            uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
        }
        uv.needsUpdate = true;
    }
    return geo;
}
function quad(positions, uvs, a, b, c, d, uvScale = 0.16) {
    const tri = (p, q, r) => {
        positions.push(...p, ...q, ...r);
        uvs.push(p[0] * uvScale, p[2] * uvScale, q[0] * uvScale, q[2] * uvScale, r[0] * uvScale, r[2] * uvScale);
    };
    tri(a, b, c);
    tri(a, c, d);
}
function buildTriGeometry(positions, uvs) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
}
/** 四坡屋顶（脊线沿 X 轴），底面在 y=0 */
export function hipRoofGeometry(w, d, h) {
    const hw = w / 2;
    const hd = d / 2;
    const ridge = Math.max(w - d, 0.001) / 2;
    const positions = [];
    const uvs = [];
    const A = [-hw, 0, hd];
    const B = [hw, 0, hd];
    const C = [hw, 0, -hd];
    const D = [-hw, 0, -hd];
    const R1 = [-ridge, h, 0];
    const R2 = [ridge, h, 0];
    quad(positions, uvs, A, B, R2, R1);
    quad(positions, uvs, C, D, R1, R2);
    const tri = (p, q, r) => {
        positions.push(...p, ...q, ...r);
        uvs.push(p[0] * 0.16, p[2] * 0.16, q[0] * 0.16, q[2] * 0.16, r[0] * 0.16, r[2] * 0.16);
    };
    tri(D, A, R1);
    tri(B, C, R2);
    return buildTriGeometry(positions, uvs);
}
/** 双坡屋顶（脊线沿 X 轴），底面在 y=0，山墙面需另补 */
export function gableRoofGeometry(w, d, h) {
    const hw = w / 2;
    const hd = d / 2;
    const positions = [];
    const uvs = [];
    const A = [-hw, 0, hd];
    const B = [hw, 0, hd];
    const C = [hw, 0, -hd];
    const D = [-hw, 0, -hd];
    const R1 = [-hw, h, 0];
    const R2 = [hw, h, 0];
    quad(positions, uvs, A, B, R2, R1);
    quad(positions, uvs, C, D, R1, R2);
    return buildTriGeometry(positions, uvs);
}
/** 山墙三角形（双坡屋顶两端封口） */
export function gableEndGeometry(w, h, z, flip = false) {
    const hw = w / 2;
    const positions = flip
        ? [-hw, 0, z, hw, 0, z, 0, h, z]
        : [hw, 0, z, -hw, 0, z, 0, h, z];
    const uvs = [0, 0, 1, 0, 0.5, 1];
    return buildTriGeometry(positions, uvs);
}
/** 三角面片（任意三点） */
export function triangleGeometry(a, b, c) {
    const positions = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
    const uvs = [0, 0, 1, 0, 0.5, 1];
    return buildTriGeometry(positions, uvs);
}
/** 沿折线生成带状几何（步道 / 木栈道） */
export function ribbonGeometry(points, width, y = 0.05, uvScale = 0.35) {
    const positions = [];
    const uvs = [];
    const left = [];
    const right = [];
    let distance = 0;
    for (let i = 0; i < points.length; i += 1) {
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];
        let dx = next[0] - prev[0];
        let dz = next[1] - prev[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        const nx = -dz;
        const nz = dx;
        left.push([points[i][0] + nx * width * 0.5, points[i][1] + nz * width * 0.5]);
        right.push([points[i][0] - nx * width * 0.5, points[i][1] - nz * width * 0.5]);
        if (i > 0) {
            distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        }
    }
    let u = 0;
    for (let i = 0; i < points.length - 1; i += 1) {
        const d = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
        const u0 = u * uvScale;
        const u1 = (u + d) * uvScale;
        const l0 = left[i];
        const r0 = right[i];
        const l1 = left[i + 1];
        const r1 = right[i + 1];
        // 逆时针（从上方看）
        positions.push(l0[0], y, l0[1], r0[0], y, r0[1], r1[0], y, r1[1]);
        uvs.push(u0, 0, u0, 1, u1, 1);
        positions.push(l0[0], y, l0[1], r1[0], y, r1[1], l1[0], y, l1[1]);
        uvs.push(u0, 0, u1, 1, u1, 0);
        u += d;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const surface = upward(geo);
    geo.dispose();
    return surface;
}
