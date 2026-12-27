import * as THREE from 'three';
import { rectangle, intersects } from '../config/spatial.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createProductModel } from './ProductModels.js';
const previewTargets = new WeakMap();
const PRIMARY = 0x94643d, ACCENT = 0xd3b68b, prototypes = new Map();
const sharedMaterials = new Map();
function shapeKey(p) { if (p.model === 'fruit')
    return /banana|grapes|strawberry|orange|tomato|potato/.exec(p.variant ?? '')?.[0] ?? 'apple'; if (p.model === 'vegetable')
    return /carrot|broccoli/.exec(p.variant ?? '')?.[0] ?? 'greens'; if (p.model === 'box')
    return /chips|nuts|coffee/.test(p.id) ? 'pouch' : 'carton'; return p.model; }
function prototype(p) {
    const key = p.model + '/' + shapeKey(p), old = prototypes.get(key);
    if (old)
        return old;
    const source = createProductModel({ ...p, id: 'proto-' + key, name: shapeKey(p), variant: shapeKey(p), price: p.model === 'flower' ? 128 : 0, color: PRIMARY, accent: ACCENT });
    source.updateMatrixWorld(true);
    const meshes = [];
    source.traverse(o => { if (o instanceof THREE.Mesh && o.visible && o.geometry.getAttribute('position') && o.material instanceof THREE.MeshStandardMaterial)
        meshes.push(o); });
    const bounds = new THREE.Box3();
    for (const o of meshes) {
        o.geometry.computeBoundingBox();
        bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
    const size = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
    const normalize = new THREE.Matrix4().makeScale(1 / size.x, 1 / size.y, 1 / size.z).multiply(new THREE.Matrix4().makeTranslation(-centre.x, -bounds.min.y, -centre.z));
    const buckets = new Map();
    for (const o of meshes) {
        const m = o.material, role = m.color.getHex() === PRIMARY || p.model === 'fish' && m.map && m.color.getHex() === 0xffffff ? 'primary' : m.color.getHex() === ACCENT ? 'accent' : 'fixed';
        const materialKey = JSON.stringify([role, role === 'fixed' ? m.color.getHex() : 0xffffff, m.map?.uuid, m.roughness, m.metalness, m.transparent, m.opacity, m.side]);
        let base = sharedMaterials.get(materialKey);
        if (!base) {
            base = m.clone();
            if (role !== 'fixed')
                base.color.setHex(0xffffff);
            base.name = 'shared-goods-' + materialKey;
            sharedMaterials.set(materialKey, base);
        }
        const k = materialKey;
        const b = buckets.get(k) ?? { m: base, role, geos: [] };
        let geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(normalize, o.matrixWorld));
        if (geo.index)
            geo = geo.toNonIndexed();
        b.geos.push(geo);
        buckets.set(k, b);
    }
    const parts = [];
    for (const b of buckets.values()) {
        const geometry = mergeGeometries(b.geos, false);
        if (!geometry)
            throw new Error('Product prototype merge ' + key);
        parts.push({ geometry, material: b.m, role: b.role });
        for (const g of b.geos)
            g.dispose();
    }
    const geos = new Set();
    source.traverse(o => { if (o instanceof THREE.Mesh)
        geos.add(o.geometry); });
    for (const g of geos)
        g.dispose();
    const result = { key, parts };
    prototypes.set(key, result);
    return result;
}
export function productCacheState() { return { prototypes: prototypes.size, geometries: [...prototypes.values()].reduce((s, p) => s + p.parts.length, 0), materials: sharedMaterials.size }; }
const fits = (p, b) => { const [w, h, d] = p.dimensions; return w <= b.w - .04 && d <= b.d - .02 && h <= b.height && (!b.models || b.models.includes(p.model)); };
export function buildShopProducts(products, bays, renderer) {
    const group = new THREE.Group();
    group.name = 'interactive-instanced-merchandise';
    const placements = [], issues = [];
    const occupancy = new Map();
    const byProduct = new Map();
    const ordered = [...products].sort((a, b) => (b.model === 'coffeeMachine' ? 100 : b.dimensions[0] * b.dimensions[2]) - (a.model === 'coffeeMachine' ? 100 : a.dimensions[0] * a.dimensions[2]));
    const place = (p, b) => {
        const list = occupancy.get(b.id) ?? [], [w, h, d] = p.dimensions, gap = p.model === 'fruit' || p.model === 'vegetable' ? .035 : .045;
        const stepU = w + gap, stepV = d + .07;
        const columns = [];
        for (let u = -b.w / 2 + w / 2 + .025; u <= b.w / 2 - w / 2 - .015; u += stepU)
            columns.push(u);
        const peers = products.filter(q => q.displayGroup === p.displayGroup), index = peers.indexOf(p), preferred = -b.w / 2 + w / 2 + (b.w - w) * index / Math.max(1, peers.length - 1);
        columns.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
        for (let v = b.d / 2 - d / 2 - .065; v >= -b.d / 2 + d / 2 + .015; v -= stepV)
            for (const u of columns) {
                if (list.some(r => Math.abs(u - r.u) < (w + r.w) / 2 + .025 && Math.abs(v - r.v) < (d + r.d) / 2 + .025))
                    continue;
                list.push({ u, v, w, d });
                occupancy.set(b.id, list);
                const c = Math.cos(b.rotation), s = Math.sin(b.rotation), y = b.hanging ? b.y - h : b.y;
                const r = { id: placements.length, product: p, x: b.x + u * c + v * s, y, z: b.z - u * s + v * c, rotation: b.rotation + (b.d >= .7 && v < -.05 ? Math.PI : 0), w, h, d, bay: b.id, fixture: b.fixture, visible: true };
                placements.push(r);
                (byProduct.get(p.id) ?? byProduct.set(p.id, []).get(p.id)).push(r);
                if (!p.displayPosition)
                    p.displayPosition = { x: r.x, y: r.y, z: r.z, rotation: r.rotation };
                return true;
            }
        return false;
    };
    for (const p of ordered) {
        const matches = bays.filter(b => fits(p, b) && b.sections.includes(p.displayGroup ?? 'retail'));
        const fallback = bays.filter(b => fits(p, b) && b.sections.includes('retail'));
        const selected = matches.length ? matches : fallback;
        const pref = selected.sort((a, b) => (occupancy.get(a.id)?.length ?? 0) - (occupancy.get(b.id)?.length ?? 0));
        if (!pref.some(b => place(p, b)))
            issues.push('没有合适的商品陈列位 ' + p.id);
    }
    for (let round = 1; round < 40; round++)
        for (const p of products) {
            const desired = ['coffeeMachine', 'grinder', 'catTree', 'petBed'].includes(p.model) ? 1 : p.model === 'fish' || p.model === 'shrimp' || p.model === 'salmon' || p.model === 'squid' ? 4 : p.model === 'flower' || p.model === 'plant' ? 6 : p.model === 'fruit' || p.model === 'vegetable' ? 28 : p.category === '服务' ? 2 : p.model === 'book' ? 36 : 28;
            if (round >= desired || round >= p.stock)
                continue;
            const matching = bays.filter(b => fits(p, b) && b.sections.includes(p.displayGroup ?? 'retail'));
            const targets = (matching.length ? matching : bays.filter(b => fits(p, b) && b.sections.includes('retail'))).sort((a, b) => (occupancy.get(a.id)?.length ?? 0) - (occupancy.get(b.id)?.length ?? 0));
            targets.some(b => place(p, b));
        }
    const polygons = placements.map(r => rectangle(r.x, r.z, r.w, r.d, r.rotation));
    for (const [i, a] of placements.entries()) {
        const b = bays.find(b => b.id === a.bay);
        if (Math.abs((b.hanging ? b.y - a.h : b.y) - a.y) > .001 || a.y < -.001)
            issues.push('商品支撑高度错误 ' + a.product.id);
        for (let j = i + 1; j < placements.length; j++) {
            const c = placements[j];
            if (Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > .006 && intersects(polygons[i], polygons[j], .004))
                issues.push('商品重叠 ' + a.product.id + ' / ' + c.product.id);
        }
    }
    const materialSet = new Set(), geometrySet = new Set(), textures = new Set(), instances = [];
    const grid = Math.ceil(Math.sqrt(products.length)), cellW = 256, cellH = 160, canvas = document.createElement('canvas');
    canvas.width = grid * cellW;
    canvas.height = Math.ceil(products.length / grid) * cellH;
    const ctx = canvas.getContext('2d');
    const atlas = new THREE.CanvasTexture(canvas);
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.anisotropy = 4;
    textures.add(atlas);
    const rects = new Map();
    const paint = () => { for (const [i, p] of products.entries()) {
        const x = (i % grid) * cellW, y = Math.floor(i / grid) * cellH;
        ctx.fillStyle = '#' + p.color.toString(16).padStart(6, '0');
        ctx.fillRect(x, y, cellW, cellH);
        ctx.fillStyle = '#f4ecd9';
        ctx.fillRect(x + 7, y + 7, cellW - 14, cellH - 14);
        ctx.fillStyle = '#30483e';
        ctx.font = '600 14px Microsoft YaHei';
        ctx.fillText('湖光精选 / ' + p.category, x + 17, y + 28);
        ctx.font = '700 23px Microsoft YaHei';
        ctx.fillText(p.name, x + 17, y + 65, cellW - 34);
        ctx.font = '600 22px Microsoft YaHei';
        ctx.fillStyle = p.stock > 0 ? '#8a643b' : '#9b5c51';
        ctx.fillText('¥' + p.price.toFixed(2), x + 17, y + 104, 138);
        ctx.font = '13px Microsoft YaHei';
        ctx.fillText(p.stock > 0 ? '库存 ' + p.stock : '已售罄', x + 166, y + 104);
        ctx.fillStyle = '#4a5046';
        for (let b = 0; b < 46; b++)
            if ((b * 7 + p.id.charCodeAt(b % p.id.length)) % 3 !== 0)
                ctx.fillRect(x + 18 + b * 3.1, y + 121, 1 + (b % 2), 17);
        ctx.font = '10px sans-serif';
        ctx.fillText(p.id.slice(-13), x + 163, y + 136, 78);
        rects.set(p.id, new THREE.Vector4(x / canvas.width, 1 - (y + cellH) / canvas.height, cellW / canvas.width, cellH / canvas.height));
    } atlas.needsUpdate = true; };
    paint();
    const tmp = new THREE.Object3D(), color = new THREE.Color();
    const batches = new Map();
    for (const r of placements) {
        const proto = prototype(r.product);
        proto.parts.forEach((part, i) => { const key = proto.key + '/' + i, b = batches.get(key) ?? { part, rows: [] }; b.rows.push(r); batches.set(key, b); });
    }
    for (const b of batches.values()) {
        const mesh = new THREE.InstancedMesh(b.part.geometry, b.part.material, b.rows.length);
        mesh.name = 'stock-batch';
        mesh.userData.instanceProducts = b.rows.map(r => r.product.id);
        mesh.userData.placementIds = b.rows.map(r => r.id);
        for (const [r, i] of b.rows.map((r, i) => [r, i])) {
            tmp.position.set(r.x, r.y, r.z);
            tmp.rotation.set(0, r.rotation, 0);
            tmp.scale.set(r.w, r.h, r.d);
            tmp.updateMatrix();
            mesh.setMatrixAt(i, tmp.matrix);
            color.setHex(b.part.role === 'primary' ? r.product.color : b.part.role === 'accent' ? r.product.accent : 0xffffff);
            mesh.setColorAt(i, color);
        }
        mesh.computeBoundingSphere();
        mesh.castShadow = false;
        group.add(mesh);
        instances.push(mesh);
    }
    const labelMat = new THREE.MeshBasicMaterial({ map: atlas, side: THREE.FrontSide, toneMapped: false });
    labelMat.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 atlasRect;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = atlasRect.xy + uv * atlasRect.zw;'); };
    labelMat.customProgramCacheKey = () => 'retail-atlas-rect-v1';
    materialSet.add(labelMat);
    const packaging = placements.filter(r => !['fruit', 'vegetable', 'meat', 'fish', 'shrimp', 'salmon', 'squid', 'salad', 'soup', 'sandwich', 'stethoscope', 'catTree', 'leash', 'petToy', 'brush', 'coffeeMachine', 'grinder', 'petBed', 'toolkit', 'medicalKit', 'bloodPressure', 'safetyKit'].includes(r.product.model));
    const labelBatch = (rows, price) => { const geo = new THREE.PlaneGeometry(1, 1); geometrySet.add(geo); const uv = new Float32Array(rows.length * 4); rows.forEach((r, i) => rects.get(r.product.id).toArray(uv, i * 4)); geo.setAttribute('atlasRect', new THREE.InstancedBufferAttribute(uv, 4)); const m = new THREE.InstancedMesh(geo, labelMat, rows.length); m.userData.instanceProducts = rows.map(r => r.product.id); m.userData.placementIds = rows.map(r => r.id); rows.forEach((r, i) => { const small = ['plant', 'flower', 'vase'].includes(r.product.model), w = price ? .18 : Math.min(r.w * .75, .25), h = price ? .10 : Math.min(r.h * (small ? .24 : .42), .17), cx = r.x + Math.sin(r.rotation) * (r.d / 2 + .003), cz = r.z + Math.cos(r.rotation) * (r.d / 2 + .003); tmp.position.set(cx, r.y + (price ? .055 : small ? r.h * .18 : r.h * .52), cz); tmp.rotation.set(0, r.rotation, 0); tmp.scale.set(w, h, 1); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.computeBoundingSphere(); group.add(m); instances.push(m); return m; };
    const packageLabels = labelBatch(packaging, false);
    const priceRows = products.map(p => byProduct.get(p.id)?.[0]).filter((r) => !!r);
    labelBatch(priceRows, true);
    const standParts = [new THREE.BoxGeometry(.18, .006, .07).translate(0, .003, -.022), new THREE.BoxGeometry(.012, .085, .012).translate(0, .045, -.008)];
    const standGeo = mergeGeometries(standParts, false);
    for (const g of standParts)
        g.dispose();
    geometrySet.add(standGeo);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x9eaa9f, roughness: .48, metalness: .38 });
    materialSet.add(standMat);
    const stand = new THREE.InstancedMesh(standGeo, standMat, priceRows.length);
    priceRows.forEach((r, i) => { tmp.position.set(r.x + Math.sin(r.rotation) * (r.d / 2 + .003), r.y, r.z + Math.cos(r.rotation) * (r.d / 2 + .003)); tmp.rotation.set(0, r.rotation, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); stand.setMatrixAt(i, tmp.matrix); });
    stand.name = 'stock-label-stand';
    group.add(stand);
    instances.push(stand);
    const selection = new THREE.Box3Helper(new THREE.Box3(), 0xe6b66c);
    selection.visible = false;
    group.add(selection);
    const anchors = new Map();
    for (const p of products) {
        const r = byProduct.get(p.id)?.[0];
        if (!r)
            continue;
        const anchor = new THREE.Group();
        anchor.position.set(r.x, r.y + r.h * .5, r.z);
        anchor.userData.rotation = r.rotation;
        anchors.set(p.id, anchor);
    }
    let selected;
    const select = (id, placementId) => { if (!id) {
        selected = undefined;
        selection.visible = false;
        return;
    } selected = placementId !== undefined ? placements[placementId] : byProduct.get(id)?.[0]; if (!selected)
        return; const r = selected, hw = (Math.abs(Math.cos(r.rotation)) * r.w + Math.abs(Math.sin(r.rotation)) * r.d) * .55, hd = (Math.abs(Math.sin(r.rotation)) * r.w + Math.abs(Math.cos(r.rotation)) * r.d) * .55; selection.box.set(new THREE.Vector3(r.x - hw, r.y - .01, r.z - hd), new THREE.Vector3(r.x + hw, r.y + r.h + .025, r.z + hd)); selection.visible = true; };
    const previewCache = new Map();
    const preview = (p) => { const cached = previewCache.get(p.id); if (cached)
        return cached; const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9e4d8); scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8c79, 2.5)); const light = new THREE.DirectionalLight(0xffffff, 3); light.position.set(3, 5, 4); scene.add(light); const ps = prototype(p), owned = []; for (const part of ps.parts) {
        const m = part.material.clone();
        if (part.role !== 'fixed')
            m.color.setHex(part.role === 'primary' ? p.color : p.accent);
        const mesh = new THREE.Mesh(part.geometry, m);
        mesh.scale.set(...p.dimensions);
        scene.add(mesh);
        owned.push(m);
    } const size = Math.max(...p.dimensions), camera = new THREE.PerspectiveCamera(36, 256 / 190, .01, 10); camera.position.set(size * 1.6, size * 1.05, size * 2.0); camera.lookAt(0, p.dimensions[1] * .45, 0); let target = previewTargets.get(renderer); if (!target) {
        target = new THREE.WebGLRenderTarget(256, 190);
        target.texture.colorSpace = THREE.SRGBColorSpace;
        previewTargets.set(renderer, target);
    } const old = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), view = renderer.getViewport(new THREE.Vector4()); renderer.setRenderTarget(target); renderer.render(scene, camera); const bytes = new Uint8Array(256 * 190 * 4); renderer.readRenderTargetPixels(target, 0, 0, 256, 190, bytes); renderer.setRenderTarget(old); renderer.setClearColor(clear, alpha); renderer.setViewport(view); const c = document.createElement('canvas'); c.width = 256; c.height = 190; const context = c.getContext('2d'), data = context.createImageData(256, 190); for (let y = 0; y < 190; y++)
        data.data.set(bytes.subarray(y * 256 * 4, (y + 1) * 256 * 4), (189 - y) * 256 * 4); context.putImageData(data, 0, 0); const url = c.toDataURL(); for (const m of owned)
        m.dispose(); previewCache.set(p.id, url); if (previewCache.size > 24)
        previewCache.delete(previewCache.keys().next().value); return url; };
    const syncStock = () => { paint(); for (const p of products) {
        let i = 0;
        for (const r of byProduct.get(p.id) ?? [])
            r.visible = i++ < p.stock;
    } for (const m of instances) {
        if (m === packageLabels || m.name === 'stock-batch') {
            const ids = m.userData.placementIds;
            ids.forEach((id, i) => { const r = placements[id]; if (!r.visible) {
                m.getMatrixAt(i, tmp.matrix);
                tmp.matrix.scale(new THREE.Vector3(0, 0, 0));
                m.setMatrixAt(i, tmp.matrix);
            }
            else if (m.name === 'stock-batch') {
                tmp.position.set(r.x, r.y, r.z);
                tmp.rotation.set(0, r.rotation, 0);
                tmp.scale.set(r.w, r.h, r.d);
                tmp.updateMatrix();
                m.setMatrixAt(i, tmp.matrix);
            } });
            m.instanceMatrix.needsUpdate = true;
        }
    } };
    syncStock();
    return { group, products: instances, placements, issues, anchors, select, selection: () => ({ product: selected?.product.id ?? null, placement: selected?.id, visible: selection.visible }), preview, syncStock, hit: (hit) => { const ids = hit.object.userData.instanceProducts; return ids && hit.instanceId !== undefined ? { id: ids[hit.instanceId], placementId: hit.object.userData.placementIds[hit.instanceId] } : null; }, dispose() { for (const m of instances)
            m.dispose(); for (const g of geometrySet)
            g.dispose(); for (const m of materialSet)
            m.dispose(); for (const t of textures)
            t.dispose(); selection.geometry.dispose(); selection.material.dispose(); previewCache.clear(); group.removeFromParent(); } };
}
