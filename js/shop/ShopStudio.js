import * as THREE from 'three';
const studios = new WeakMap();
/** One shared neutral studio reflection map, retained across room switches. */
export function shopStudio(renderer) { let target = studios.get(renderer); if (target)
    return target.texture; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ecebe4'); g.addColorStop(.48, '#a8aba4'); g.addColorStop(1, '#747a71'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); for (const [p, w] of [[60, 70], [220, 40], [380, 90]]) {
    const v = x.createLinearGradient(p, 0, p + w, 0);
    v.addColorStop(0, 'rgba(255,255,245,0)');
    v.addColorStop(.4, 'rgba(255,255,245,.95)');
    v.addColorStop(.6, 'rgba(255,255,245,.95)');
    v.addColorStop(1, 'rgba(255,255,245,0)');
    x.fillStyle = v;
    x.fillRect(p, 20, w, 180);
} const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; const pmrem = new THREE.PMREMGenerator(renderer); target = pmrem.fromEquirectangular(t); t.dispose(); pmrem.dispose(); studios.set(renderer, target); return target.texture; }
