import * as THREE from 'three';
import { stylePalette } from '../data/styles.js';
export function createFurnitureMats(style = 0) {
    const pal = stylePalette(style);
    const make = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    return {
        white: make(0xf3f0e9, 0.72),
        wood: make(pal.wood, 0.7),
        fabric: make(pal.fabric, 0.95),
        stone: make(0xdedad1, 0.7),
        metal: make(0x9aa1a3, 0.38, 0.7),
        dark: make(0x2a2f33, 0.62),
        rug: make(pal.rug, 1),
        plant: make(0x51793c, 0.9),
        glow: new THREE.MeshStandardMaterial({
            color: 0xfff2d6,
            emissive: 0xffe9c0,
            emissiveIntensity: 1.5,
            roughness: 0.5,
        }),
        art: make(pal.art, 0.8),
        glass: new THREE.MeshStandardMaterial({
            color: 0x9fc3cf,
            roughness: 0.05,
            metalness: 0.4,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
        }),
    };
}
/** 房间内的大件家具占地，用于室内行走碰撞 */
export function roomBlockers(room) {
    const { x, z, w, d, kind } = room;
    const out = [];
    const min = Math.min;
    switch (kind) {
        case 'bedroom': {
            const bw = min(1.9, w * 0.56);
            const bd = min(2.1, d * 0.62);
            out.push({ x, z: z + 0.15, hw: bw / 2, hd: bd / 2 });
            out.push({ x: x + w * 0.25, z: z - d / 2 + 0.35, hw: min(1.2, w * 0.25), hd: 0.32 });
            for (const side of [-1, 1]) {
                out.push({ x: x + side * (bw / 2 + 0.35), z: z + 0.15 - bd * 0.3, hw: 0.26, hd: 0.24 });
            }
            out.push({ x, z: z + 0.15 + bd / 2 + 0.5, hw: bw / 2, hd: 0.24 });
            break;
        }
        case 'living':
        case 'family':
        case 'basement': {
            const sw = min(2.4, w * 0.42);
            const sx = x - w * 0.16;
            const sz = z + d * 0.22;
            out.push({ x: sx, z: sz, hw: sw / 2 + 0.1, hd: 0.52 });
            out.push({ x: sx + w * 0.22, z: sz - 0.15, hw: 0.62, hd: 0.36 });
            out.push({ x: x + w * 0.27, z: z - d * 0.32, hw: min(1.15, w * 0.22), hd: 0.28 });
            out.push({ x: x + w * 0.4, z: z + d * 0.36, hw: 0.22, hd: 0.22 });
            break;
        }
        case 'dining':
            out.push({ x, z, hw: 0.95, hd: 0.55 });
            out.push({ x, z: z - d / 2 + 0.35, hw: min(0.95, w * 0.24), hd: 0.28 });
            break;
        case 'kitchen':
            out.push({ x, z: z - d / 2 + 0.4, hw: w / 2 - 0.25, hd: 0.38 });
            out.push({ x: x + w * 0.05, z: z + d * 0.08, hw: 0.9, hd: 0.5 });
            out.push({ x: x - w / 2 + 0.55, z: z + d / 2 - 0.55, hw: 0.38, hd: 0.38 });
            break;
        case 'bath':
            out.push({ x: x - w * 0.2, z: z - d * 0.3, hw: 0.62, hd: 0.28 });
            out.push({ x: x + w * 0.28, z: z - d * 0.2, hw: 0.24, hd: 0.32 });
            out.push({ x: x + w * 0.05, z: z + d * 0.2, hw: 0.58, hd: 0.42 });
            break;
        case 'study':
            out.push({ x, z, hw: 0.82, hd: 0.38 });
            out.push({ x: x - w * 0.27, z: z - d / 2 + 0.3, hw: min(1.05, w * 0.26), hd: 0.22 });
            out.push({ x, z: z + 0.55, hw: 0.3, hd: 0.3 });
            break;
        case 'balcony':
        case 'terrace':
            for (const side of [-1, 1]) {
                out.push({ x: x + side * min(1.6, w * 0.25), z, hw: 0.38, hd: 0.85 });
            }
            out.push({ x, z: z + min(1.0, d * 0.3), hw: 0.3, hd: 0.3 });
            break;
        case 'hall':
            out.push({ x, z: z - d / 2 + 0.3, hw: min(0.78, w * 0.26), hd: 0.22 });
            out.push({ x: x + w * 0.3, z: z + d / 2 - 0.3, hw: 0.6, hd: 0.22 });
            break;
        case 'cloak':
            for (const side of [-1, 1]) {
                out.push({ x, z: z + side * (d / 2 - 0.35), hw: (w - 0.5) / 2, hd: 0.3 });
            }
            out.push({ x, z, hw: 0.92, hd: 0.48 });
            break;
        case 'stair':
            out.push({ x, z, hw: 0.48, hd: 0.48 });
            break;
        case 'storage':
        case 'laundry':
            out.push({ x, z: z - d / 2 + 0.35, hw: (w - 0.6) / 2, hd: 0.28 });
            out.push({ x: x - 0.5, z: z + d / 2 - 0.5, hw: 0.34, hd: 0.34 });
            break;
        case 'garage':
            out.push({ x, z, hw: 0.92, hd: 2.15 });
            break;
        default:
            break;
    }
    return out;
}
export function furnishRoom(kit, m, room) {
    const { x, z, w, d } = room;
    if (room.kind === 'bedroom') {
        const bw = Math.min(1.9, w * 0.56);
        const bd = Math.min(2.1, d * 0.62);
        const bx = x;
        const bz = z + 0.15;
        kit.box(bw, 0.34, bd, m.wood, bx, 0.17, bz);
        kit.box(bw - 0.08, 0.2, bd - 0.08, m.fabric, bx, 0.44, bz);
        kit.box(bw - 0.1, 0.1, bd * 0.6, m.white, bx, 0.58, bz + bd * 0.16);
        kit.box(0.6, 0.1, 0.34, m.white, bx - bw * 0.24, 0.64, bz - bd * 0.28);
        kit.box(0.6, 0.1, 0.34, m.white, bx + bw * 0.24, 0.64, bz - bd * 0.28);
        kit.box(bw + 0.1, 0.95, 0.1, m.wood, bx, 0.5, bz - bd / 2 - 0.02);
        for (const side of [-1, 1]) {
            kit.box(0.48, 0.5, 0.42, m.wood, bx + side * (bw / 2 + 0.35), 0.25, bz - bd * 0.3);
            kit.cylinder(0.05, 0.05, 0.32, 8, m.metal, bx + side * (bw / 2 + 0.35), 0.66, bz - bd * 0.3);
            kit.cylinder(0.15, 0.19, 0.22, 10, m.white, bx + side * (bw / 2 + 0.35), 0.92, bz - bd * 0.3);
        }
        kit.box(Math.min(2.4, w * 0.5), 2.2, 0.6, m.wood, x + w * 0.25, 1.1, z - d / 2 + 0.35);
        kit.box(2.8, 0.02, 2.0, m.rug, x, 0.09, z + 0.4);
        kit.box(1.5, 0.62, 0.05, m.dark, x, 1.9, z - d / 2 + 0.1);
        kit.box(1.36, 0.5, 0.06, m.art, x, 1.9, z - d / 2 + 0.13);
        kit.box(bw - 0.2, 0.36, 0.42, m.fabric, x, 0.2, z + bd / 2 + 0.5);
        kit.cylinder(0.2, 0.16, 0.36, 10, m.stone, x + w * 0.4, 0.18, z + d * 0.36);
        kit.cylinder(0.2, 0.26, 0.55, 7, m.plant, x + w * 0.4, 0.62, z + d * 0.36);
        return;
    }
    if (room.kind === 'living' || room.kind === 'family' || room.kind === 'basement') {
        const sw = Math.min(2.4, w * 0.42);
        const sx = x - w * 0.16;
        const sz = z + d * 0.22;
        kit.box(sw, 0.38, 0.9, m.fabric, sx, 0.26, sz);
        kit.box(sw, 0.5, 0.18, m.fabric, sx, 0.52, sz + 0.36);
        kit.box(0.18, 0.55, 0.9, m.fabric, sx - sw / 2, 0.3, sz);
        kit.box(0.18, 0.55, 0.9, m.fabric, sx + sw / 2, 0.3, sz);
        for (const off of [-0.55, 0.55]) {
            kit.box(0.5, 0.16, 0.5, m.white, sx + off, 0.5, sz + 0.05);
        }
        kit.box(1.15, 0.32, 0.62, m.wood, sx + w * 0.22, 0.22, sz - 0.15);
        kit.box(0.4, 0.05, 0.3, m.dark, sx + w * 0.22, 0.4, sz - 0.15);
        kit.box(Math.min(2.2, w * 0.4), 0.42, 0.42, m.wood, x + w * 0.27, 0.21, z - d * 0.32);
        kit.box(Math.min(1.8, w * 0.34), 0.95, 0.06, m.dark, x + w * 0.27, 1.12, z - d * 0.32);
        kit.box(3.4, 0.02, 2.6, m.rug, x, 0.09, z + 0.1);
        kit.cylinder(0.18, 0.22, 1.6, 10, m.metal, x + w * 0.4, 0.8, z + d * 0.36);
        kit.cylinder(0.02, 0.28, 0.3, 10, m.white, x + w * 0.4, 1.72, z + d * 0.36);
        kit.box(1.7, 0.9, 0.05, m.dark, x - w * 0.18, 1.75, z - d / 2 + 0.12);
        kit.box(1.54, 0.76, 0.06, m.art, x - w * 0.18, 1.75, z - d / 2 + 0.15);
        kit.cylinder(0.24, 0.19, 0.45, 10, m.stone, x - w * 0.42, 0.22, z - d * 0.36);
        kit.cylinder(0.26, 0.34, 0.8, 7, m.plant, x - w * 0.42, 0.82, z - d * 0.36);
        return;
    }
    if (room.kind === 'dining') {
        kit.box(1.8, 0.08, 1.0, m.wood, x, 0.74, z);
        for (const dx of [-0.7, 0.7]) {
            for (const dz of [-0.3, 0.3]) {
                kit.box(0.1, 0.7, 0.1, m.wood, x + dx, 0.37, z + dz);
            }
        }
        for (const dx of [-0.55, 0.55]) {
            for (const dz of [-0.75, 0.75]) {
                kit.box(0.44, 0.06, 0.44, m.fabric, x + dx, 0.44, z + dz);
                kit.box(0.06, 0.44, 0.44, m.fabric, x + dx, 0.66, z + dz + (dz > 0 ? 0.19 : -0.19));
                for (const lx of [-0.17, 0.17]) {
                    for (const lz of [-0.17, 0.17]) {
                        kit.box(0.05, 0.44, 0.05, m.dark, x + dx + lx, 0.22, z + dz + lz);
                    }
                }
            }
        }
        kit.box(Math.min(1.8, w * 0.45), 0.8, 0.42, m.wood, x, 0.4, z - d / 2 + 0.35);
        kit.box(2.6, 0.02, 2.0, m.rug, x, 0.09, z);
        kit.cylinder(0.02, 0.02, 0.7, 6, m.metal, x, 2.4, z);
        kit.cylinder(0.34, 0.42, 0.22, 14, m.glow, x, 2.0, z);
        return;
    }
    if (room.kind === 'kitchen') {
        kit.box(w - 0.6, 0.86, 0.6, m.wood, x, 0.43, z - d / 2 + 0.4);
        kit.box(w - 0.5, 0.06, 0.66, m.stone, x, 0.89, z - d / 2 + 0.4);
        kit.box(w - 1.2, 0.7, 0.34, m.white, x, 2.1, z - d / 2 + 0.28);
        kit.box(0.7, 1.9, 0.7, m.metal, x - w / 2 + 0.55, 0.95, z + d / 2 - 0.55);
        kit.box(1.7, 0.86, 0.9, m.wood, x + w * 0.05, 0.43, z + d * 0.08);
        kit.box(1.8, 0.06, 1.0, m.stone, x + w * 0.05, 0.89, z + d * 0.08);
        kit.box(0.5, 0.02, 0.4, m.metal, x - 0.3, 0.93, z - d / 2 + 0.4);
        return;
    }
    if (room.kind === 'bath') {
        const vx = x - w * 0.2;
        const vz = z - d * 0.3;
        kit.box(1.2, 0.8, 0.5, m.wood, vx, 0.4, vz);
        kit.box(1.0, 0.06, 0.4, m.stone, vx, 0.85, vz);
        kit.cylinder(0.16, 0.13, 0.12, 12, m.white, vx, 0.94, vz);
        kit.box(1.0, 0.8, 0.04, m.glass, vx, 1.5, vz - 0.24);
        kit.box(0.4, 0.4, 0.6, m.white, x + w * 0.28, 0.2, z - d * 0.2);
        kit.box(0.4, 0.35, 0.16, m.white, x + w * 0.28, 0.4, z - d * 0.2 + 0.3);
        kit.box(1.1, 2.0, 0.05, m.glass, x + w * 0.05, 1.0, z + d * 0.2);
        kit.box(1.1, 0.08, 0.8, m.stone, x + w * 0.05, 0.04, z + d * 0.2);
        kit.cylinder(0.02, 0.02, 1.6, 6, m.metal, x + w * 0.05 - 0.5, 1.0, z + d * 0.2 - 0.35);
        kit.box(0.7, 0.02, 0.45, m.rug, x - w * 0.15, 0.09, z + d * 0.25);
        return;
    }
    if (room.kind === 'study') {
        kit.box(1.6, 0.06, 0.7, m.wood, x, 0.74, z);
        for (const dx of [-0.7, 0.7]) {
            kit.box(0.06, 0.72, 0.6, m.wood, x + dx, 0.36, z);
        }
        kit.box(0.5, 0.06, 0.5, m.fabric, x, 0.45, z + 0.55);
        kit.box(0.5, 0.5, 0.06, m.fabric, x, 0.7, z + 0.78);
        kit.cylinder(0.16, 0.2, 0.4, 8, m.dark, x, 0.2, z + 0.55);
        kit.box(Math.min(2.0, w * 0.5), 2.0, 0.36, m.wood, x - w * 0.27, 1.0, z - d / 2 + 0.3);
        for (let i = 0; i < 4; i += 1) {
            kit.box(Math.min(1.8, w * 0.45), 0.04, 0.3, m.wood, x - w * 0.27, 0.4 + i * 0.45, z - d / 2 + 0.3);
        }
        kit.box(2.2, 0.02, 1.8, m.rug, x, 0.09, z + 0.3);
        kit.box(1.3, 0.7, 0.05, m.dark, x, 1.8, z - d / 2 + 0.1);
        kit.box(1.16, 0.56, 0.06, m.art, x, 1.8, z - d / 2 + 0.13);
        return;
    }
    if (room.kind === 'balcony' || room.kind === 'terrace') {
        for (const side of [-1, 1]) {
            const lx = x + side * Math.min(1.6, w * 0.25);
            kit.box(0.7, 0.12, 1.6, m.wood, lx, 0.3, z);
            kit.box(0.7, 0.32, 0.5, m.white, lx, 0.45, z + 0.7);
        }
        kit.box(0.55, 0.42, 0.55, m.wood, x, 0.21, z + Math.min(1.0, d * 0.3));
        for (const side of [-1, 1]) {
            const px = x + side * Math.min(2.2, w * 0.36);
            kit.cylinder(0.24, 0.2, 0.42, 10, m.stone, px, 0.21, z - d * 0.3);
            kit.cylinder(0.05, 0.06, 0.5, 6, m.plant, px, 0.6, z - d * 0.3);
            kit.cylinder(0.22, 0.28, 0.45, 7, m.plant, px, 1.0, z - d * 0.3);
        }
        return;
    }
    if (room.kind === 'stair') {
        const steps = 11;
        for (let i = 0; i < steps; i += 1) {
            kit.box(Math.min(1.5, w * 0.55), 0.18, 0.3, m.stone, x, 0.09 + (i * 2.72) / steps, z - d * 0.38 + i * 0.3);
        }
        for (const side of [-1, 1]) {
            kit.box(0.05, 0.05, d * 0.9, m.metal, x + side * Math.min(0.8, w * 0.3), 1.0, z);
            for (let i = 0; i < 4; i += 1) {
                kit.box(0.04, 0.95, 0.04, m.metal, x + side * Math.min(0.8, w * 0.3), 0.48 + i * 0.6, z - d * 0.35 + i * 0.55);
            }
        }
        return;
    }
    if (room.kind === 'hall') {
        kit.box(Math.min(1.5, w * 0.5), 0.8, 0.4, m.wood, x, 0.4, z - d / 2 + 0.3);
        kit.box(0.9, 1.1, 0.05, m.glass, x, 1.4, z - d / 2 + 0.12);
        kit.box(1.2, 1.2, 0.4, m.white, x + w * 0.3, 0.6, z + d / 2 - 0.3);
        kit.box(1.6, 0.02, 0.9, m.rug, x, 0.09, z);
        return;
    }
    if (room.kind === 'cloak') {
        for (const side of [-1, 1]) {
            kit.box(w - 0.5, 2.2, 0.55, m.wood, x, 1.1, z + side * (d / 2 - 0.35));
        }
        kit.box(1.8, 0.9, 0.9, m.wood, x, 0.45, z);
        kit.box(1.9, 0.05, 1.0, m.stone, x, 0.92, z);
        return;
    }
    if (room.kind === 'storage' || room.kind === 'laundry') {
        kit.box(w - 0.6, 1.8, 0.5, m.metal, x, 0.9, z - d / 2 + 0.35);
        kit.box(0.62, 0.85, 0.62, m.white, x - 0.5, 0.43, z + d / 2 - 0.5);
        kit.box(0.62, 0.85, 0.62, m.white, x + 0.35, 0.43, z + d / 2 - 0.5);
        return;
    }
    if (room.kind === 'garage') {
        kit.box(1.8, 0.6, 4.2, m.dark, x, 0.38, z);
        kit.box(1.6, 0.45, 2.0, m.glass, x, 0.9, z - 0.2);
        return;
    }
}
