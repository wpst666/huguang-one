import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
/**
 * CC0 Kenney Furniture Kit 2.0 / Food Kit 1.2 assets for the three authored villas.
 * The loader is intentionally global: community cutaways and interior walk builds
 * can reuse the same small templates without re-downloading anything.
 */
const FURNITURE = [
    'loungeSofa', 'loungeSofaLong', 'loungeSofaCorner', 'loungeChair', 'loungeChairRelax', 'loungeDesignSofa', 'loungeDesignChair', 'loungeSofaOttoman', 'bench', 'benchCushion',
    'bedDouble', 'bedSingle', 'bedBunk', 'cabinetBed', 'cabinetBedDrawer', 'pillow',
    'table', 'tableCoffee', 'tableCoffeeGlass', 'tableCoffeeSquare', 'tableRound', 'tableGlass', 'tableCross', 'chair', 'chairCushion', 'chairDesk', 'chairModernCushion', 'chairModernFrameCushion', 'desk', 'deskCorner',
    'kitchenCabinet', 'kitchenCabinetDrawer', 'kitchenCabinetUpper', 'kitchenCabinetUpperDouble', 'kitchenFridge', 'kitchenStove', 'kitchenSink', 'kitchenMicrowave', 'kitchenCoffeeMachine', 'kitchenBar',
    'bathroomCabinet', 'bathroomSink', 'bathroomMirror', 'bathtub', 'shower', 'toilet', 'bathroomSinkSquare',
    'lampRoundFloor', 'lampRoundTable', 'lampSquareCeiling', 'lampWall', 'rugRectangle', 'rugRound', 'rugSquare', 'televisionModern', 'televisionAntenna', 'cabinetTelevision',
    'bookcaseOpen', 'bookcaseClosed', 'plantSmall1', 'plantSmall2', 'plantSmall3', 'pottedPlant', 'books',
];
const FOOD = ['apple', 'banana', 'orange', 'grapes', 'strawberry', 'tomato', 'broccoli', 'bread', 'croissant', 'cake', 'cup', 'mug', 'carton', 'bag', 'cheese', 'egg', 'bottleOil', 'bottleKetchup', 'meatRaw', 'cookie', 'cupcake'];
const templates = new Map();
const loading = new Map();
let allLoaded = false;
function loadOne(set, name) {
    const key = `${set}/${name}`;
    const existing = loading.get(key);
    if (existing)
        return existing;
    const promise = new Promise((resolve) => {
        new GLTFLoader().load(`./models/${set}/${name}.glb`, (gltf) => {
            const scene = gltf.scene;
            scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(scene);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const max = Math.max(size.x, size.y, size.z) || 1;
            const scale = 1 / max;
            scene.scale.setScalar(scale);
            scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
            const wrapper = new THREE.Group();
            wrapper.name = `premium-${name}`;
            wrapper.add(scene);
            wrapper.userData.assetName = name;
            wrapper.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                    obj.castShadow = false;
                    obj.receiveShadow = true;
                    // Geometry is shared with the template and must not be disposed by a room teardown.
                    obj.userData.keepGeometry = true;
                }
            });
            templates.set(name, { object: wrapper, width: size.x * scale, height: size.y * scale, depth: size.z * scale, max: 1 });
            resolve();
        }, undefined, () => resolve());
    });
    loading.set(key, promise);
    return promise;
}
export function preloadPremiumAssets() {
    if (allLoaded)
        return Promise.resolve();
    const jobs = [];
    for (const name of FURNITURE)
        jobs.push(loadOne('furniture', name));
    for (const name of FOOD)
        jobs.push(loadOne('food', name));
    return Promise.all(jobs).then(() => { allLoaded = true; });
}
export function premiumAssetReady() {
    return allLoaded;
}
export function assetMetrics(name) {
    return templates.get(name) ?? null;
}
/**
 * Clone a normalized CC0 model and scale it by its largest horizontal dimension.
 * The returned object has its feet on local y=0, centered in X/Z.
 */
export function makePremiumAsset(name, width, height) {
    const template = assetMetrics(name);
    if (!template)
        return null;
    const clone = template.object.clone(true);
    const scale = height
        ? height / Math.max(.001, template.height)
        : width / Math.max(.001, Math.max(template.width, template.depth));
    clone.scale.setScalar(scale);
    clone.userData.assetWidth = template.width * scale;
    clone.userData.assetDepth = template.depth * scale;
    clone.userData.assetHeight = template.height * scale;
    return clone;
}
