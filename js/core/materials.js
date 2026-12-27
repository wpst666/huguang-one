import * as THREE from 'three';
import * as tex from './textures.js';
export function createWorldMaterials() {
    const plazaMap = tex.plazaTexture();
    const woodMap = tex.woodTexture();
    const roofMap = tex.roofTexture();
    const ground = new THREE.MeshStandardMaterial({
        map: tex.grassTexture(),
        roughness: 0.96,
        metalness: 0,
        color: 0xc9d9b0,
    });
    const lawn = new THREE.MeshStandardMaterial({
        map: tex.grassTexture(),
        roughness: 0.98,
        metalness: 0,
        color: 0xc9d9b0,
    });
    const asphalt = new THREE.MeshStandardMaterial({
        map: tex.asphaltTexture(),
        roughness: 0.88,
        metalness: 0.04,
        color: 0xc2c7cb,
    });
    const sidewalk = new THREE.MeshStandardMaterial({
        map: plazaMap,
        roughness: 0.85,
        metalness: 0.02,
        color: 0xc9c4b7,
    });
    const plaza = new THREE.MeshStandardMaterial({
        map: plazaMap,
        roughness: 0.82,
        metalness: 0.03,
        color: 0xd8d1c2,
    });
    const wood = new THREE.MeshStandardMaterial({
        map: woodMap,
        roughness: 0.72,
        metalness: 0.02,
        color: 0xbfae9e,
    });
    const waterNormal = tex.waterNormalTexture();
    waterNormal.repeat.set(26, 26);
    const water = new THREE.MeshStandardMaterial({
        color: 0x11414e,
        roughness: 0.06,
        metalness: 0.15,
        normalMap: waterNormal,
        normalScale: new THREE.Vector2(0.2, 0.2),
        envMapIntensity: 0.75,
    });
    const stone = new THREE.MeshStandardMaterial({
        map: plazaMap,
        roughness: 0.9,
        metalness: 0.02,
        color: 0xa89f8e,
    });
    const sand = new THREE.MeshStandardMaterial({
        color: 0xa2957a,
        roughness: 0.94,
        metalness: 0,
    });
    const hedge = new THREE.MeshStandardMaterial({
        color: 0x47602f,
        roughness: 0.92,
        metalness: 0,
    });
    const leaf = new THREE.MeshStandardMaterial({
        color: 0x63883f,
        roughness: 0.88,
        metalness: 0,
        flatShading: true,
    });
    const leafDark = new THREE.MeshStandardMaterial({
        color: 0x41602c,
        roughness: 0.9,
        metalness: 0,
        flatShading: true,
    });
    const trunk = new THREE.MeshStandardMaterial({
        color: 0x6b5540,
        roughness: 0.95,
        metalness: 0,
    });
    const metal = new THREE.MeshStandardMaterial({
        color: 0x9aa4a8,
        roughness: 0.36,
        metalness: 0.85,
    });
    const concrete = new THREE.MeshStandardMaterial({
        color: 0xb9b6ae,
        roughness: 0.85,
        metalness: 0.02,
    });
    const roofTile = new THREE.MeshStandardMaterial({
        map: roofMap,
        roughness: 0.68,
        metalness: 0.12,
        color: 0xd8dcde,
    });
    const roadLine = new THREE.MeshStandardMaterial({
        color: 0xe9ecec,
        roughness: 0.7,
        metalness: 0,
        emissive: 0x2a2f31,
        emissiveIntensity: 0.2,
    });
    const glass = new THREE.MeshStandardMaterial({
        color: 0x6f93a3,
        roughness: 0.06,
        metalness: 0.86,
        envMapIntensity: 1.5,
    });
    const waterJet = new THREE.MeshStandardMaterial({
        color: 0xd7f2f7,
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.32,
        envMapIntensity: 1.4,
        depthWrite: false,
    });
    return {
        ground,
        lawn,
        asphalt,
        sidewalk,
        plaza,
        wood,
        water,
        stone,
        sand,
        hedge,
        leaf,
        leafDark,
        trunk,
        metal,
        concrete,
        roofTile,
        roadLine,
        glass,
        waterJet,
    };
}
export function createVillaMaterials(type) {
    const stucco = tex.stuccoTexture();
    const make = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    if (type === 'A') {
        return {
            wall: make(0xe9e2d6, 0.72, 0.02, { map: stucco }),
            wallAlt: make(0xd4ccbc, 0.76, 0.02, { map: stucco }),
            trim: make(0xf6f2ea, 0.62, 0.03),
            glass: make(0xa8c8d6, 0.08, 0.42, { envMapIntensity: 2.0 }),
            frame: make(0x394246, 0.38, 0.7),
            roof: make(0xb6babd, 0.66, 0.16, { map: tex.roofTexture() }),
            wood: make(0xc39a6b, 0.66, 0.03, { map: tex.woodTexture() }),
            stone: make(0xa8a091, 0.85, 0.03, { map: tex.plazaTexture() }),
            base: make(0x6b6f6a, 0.88, 0.02),
            metal: make(0x2f3438, 0.32, 0.8),
            hedge: make(0x4f6d3a, 0.93, 0),
        };
    }
    if (type === 'B') {
        return {
            wall: make(0xe4d2b2, 0.82, 0.02, { map: stucco }),
            wallAlt: make(0xcdb995, 0.84, 0.02, { map: stucco }),
            trim: make(0xf7f1e4, 0.7, 0.02),
            glass: make(0xa6c4cf, 0.09, 0.4, { envMapIntensity: 1.9 }),
            frame: make(0x4a443f, 0.44, 0.55),
            roof: make(0xc2ada0, 0.72, 0.12, { map: tex.roofTexture() }),
            wood: make(0x9a6f4a, 0.7, 0.03, { map: tex.woodTexture() }),
            stone: make(0xb3a48b, 0.88, 0.02, { map: tex.plazaTexture() }),
            base: make(0x7a7264, 0.9, 0.02),
            metal: make(0x3a3431, 0.42, 0.65),
            hedge: make(0x47643a, 0.93, 0),
        };
    }
    return {
        wall: make(0xd2d7d6, 0.78, 0.02, { map: stucco }),
        wallAlt: make(0xbcc3c2, 0.8, 0.02, { map: stucco }),
        trim: make(0xf1f4f3, 0.65, 0.02),
        glass: make(0xa6c3cd, 0.09, 0.4, { envMapIntensity: 1.9 }),
        frame: make(0x3d4549, 0.4, 0.65),
        roof: make(0xb0b7ba, 0.7, 0.14, { map: tex.roofTexture() }),
        wood: make(0x8a6039, 0.72, 0.03, { map: tex.woodTexture() }),
        stone: make(0xa9b0ad, 0.86, 0.02, { map: tex.plazaTexture() }),
        base: make(0x717673, 0.9, 0.02),
        metal: make(0x2e3336, 0.38, 0.72),
        hedge: make(0x4c6b3c, 0.93, 0),
    };
}
/** 每栋楼独立克隆材质，才能做"同户型高亮 / 其他弱化"而互不影响 */
export function cloneVillaMaterials(src) {
    return {
        wall: src.wall.clone(),
        wallAlt: src.wallAlt.clone(),
        trim: src.trim.clone(),
        glass: src.glass.clone(),
        frame: src.frame.clone(),
        roof: src.roof.clone(),
        wood: src.wood.clone(),
        stone: src.stone.clone(),
        base: src.base.clone(),
        metal: src.metal.clone(),
        hedge: src.hedge.clone(),
    };
}
/** 弱化用的"幽灵"材质：筛选时非目标楼栋统一替换 */
export function createGhostMaterial() {
    return new THREE.MeshBasicMaterial({
        color: 0x6f858c,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        fog: true,
    });
}
