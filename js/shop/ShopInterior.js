import * as THREE from 'three';
import { shopDesign } from '../data/shopDesigns.js';
import { ShopResources, buildShopShell, buildShopFixtures } from './ShopFitout.js';
import { buildShopProducts } from './ShopProducts.js';
import { fixtureIssues, walkSurvey } from './ShopSpace.js';
import { shopStudio } from './ShopStudio.js';
export function buildShopInterior(f, products, renderer) {
    const d = shopDesign(f), resources = new ShopResources(), group = new THREE.Group();
    group.name = 'shop-interior-' + f.id;
    const layoutErrors = fixtureIssues(d);
    if (layoutErrors.length)
        throw new Error(layoutErrors.join('; '));
    const fixtures = buildShopFixtures(d, resources), shell = buildShopShell(d, resources);
    group.add(shell, fixtures.group);
    for (const p of products)
        delete p.displayPosition;
    const goods = buildShopProducts(products, fixtures.bays, renderer);
    group.add(goods.group);
    const collisions = d.fixtures.map(f => ({ id: f.id, x: f.x, z: f.z, hw: f.w / 2, hd: f.d / 2, rotation: f.rotation }));
    const wall = .10;
    collisions.push({ id: 'back-wall', x: 0, z: -d.d / 2, hw: d.w / 2, hd: wall }, { id: 'left-wall', x: -d.w / 2, z: 0, hw: wall, hd: d.d / 2 }, { id: 'right-wall', x: d.w / 2, z: 0, hw: wall, hd: d.d / 2 });
    for (const sign of [-1, 1])
        collisions.push({ id: 'front-glass-' + sign, x: sign * (d.w / 4 + .5125), z: d.d / 2, hw: (d.w - 2.05) / 4, hd: .10 });
    const spawn = { x: 0, z: d.d / 2 - .9, yaw: 0 }, survey = walkSurvey(d, collisions, [spawn.x, spawn.z]);
    const ownedGeos = new Set();
    for (const node of [shell, fixtures.group])
        node.traverse(o => { if (o instanceof THREE.Mesh)
            ownedGeos.add(o.geometry); });
    const productMap = new Map(products.map(p => [p.id, p]));
    let disposed = false;
    return { group, products: goods.products, productMap, productGroups: goods.anchors, collisions, bounds: { minX: -d.w / 2 + .10, maxX: d.w / 2 - .10, minZ: -d.d / 2 + .10, maxZ: d.d / 2 + .65 }, spawn, environment: shopStudio(renderer), selectProduct: goods.select, preview: goods.preview, hit: goods.hit,
        syncStock() { goods.syncStock(); }, audit: () => ({ id: f.id, style: d.style, selection: goods.selection(), room: { w: d.w, d: d.d, h: d.h, floor: d.floor, ceiling: d.ceiling }, fixtures: d.fixtures, bays: fixtures.bays, skuCount: products.length, displayedUnits: goods.placements.filter(r => r.visible).length, productRecords: goods.placements.map(r => ({ id: r.product.id, shopId: r.product.shopId, instance: r.id, x: r.x, y: r.y, z: r.z, w: r.w, h: r.h, d: r.d, rotation: r.rotation, bay: r.bay, fixture: r.fixture })), issues: [...layoutErrors, ...goods.issues], walk: survey }),
        dispose() { if (disposed)
            return; disposed = true; goods.dispose(); for (const g of ownedGeos)
            g.dispose(); resources.dispose(); group.removeFromParent(); }
    };
}
