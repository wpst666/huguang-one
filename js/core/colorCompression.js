import * as THREE from 'three';
let supported = false;
const stats = { supported: false, compressed: 0, fallback: 0, originalBytes: 0, compressedBytes: 0, minPSNR: Infinity };
export function configureColorCompression(renderer) { supported = renderer.extensions.has('WEBGL_compressed_texture_s3tc') && renderer.extensions.has('WEBGL_compressed_texture_s3tc_srgb'); stats.supported = supported; }
const rgb565 = (r, g, b) => ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
const expand = (v) => { const r = (v >> 11) & 31, g = (v >> 5) & 63, b = v & 31; return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)]; };
/** BC1 opaque colour blocks, with error measurement before choosing the compressed representation. */
export function encodeBC1(data, width, height) {
    const bx = Math.ceil(width / 4), by = Math.ceil(height / 4), bytes = new Uint8Array(bx * by * 8), view = new DataView(bytes.buffer);
    let error = 0;
    for (let y = 0; y < by; y++)
        for (let x = 0; x < bx; x++) {
            const pixels = [];
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const p = (Math.min(height - 1, y * 4 + j) * width + Math.min(width - 1, x * 4 + i)) * 4;
                    pixels.push([data[p], data[p + 1], data[p + 2]]);
                }
            const dist = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
            let a = pixels[0], b = a;
            for (const p of pixels)
                if (dist(p, a) > dist(b, a))
                    b = p;
            for (const p of pixels)
                if (dist(p, b) > dist(a, b))
                    a = p;
            let c0 = rgb565(...a), c1 = rgb565(...b);
            if (c0 < c1)
                [c0, c1] = [c1, c0];
            if (c0 === c1) {
                if (c0 < 65535)
                    c0++;
                else
                    c1--;
            }
            const p0 = expand(c0), p1 = expand(c1), palette = [p0, p1, p0.map((v, i) => (2 * v + p1[i]) / 3), p0.map((v, i) => (v + 2 * p1[i]) / 3)];
            let indices = 0;
            for (let i = 0; i < 16; i++) {
                let best = 0;
                for (let j = 1; j < 4; j++)
                    if (dist(pixels[i], palette[j]) < dist(pixels[i], palette[best]))
                        best = j;
                indices |= best << (i * 2);
                if (x * 4 + i % 4 < width && y * 4 + Math.floor(i / 4) < height)
                    error += dist(pixels[i], palette[best]);
            }
            const offset = (y * bx + x) * 8;
            view.setUint16(offset, c0, true);
            view.setUint16(offset + 2, c1, true);
            view.setUint32(offset + 4, indices >>> 0, true);
        }
    return { data: bytes, psnr: error ? 10 * Math.log10(255 ** 2 / (error / (width * height * 3))) : Infinity };
}
const linear = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
function smaller(data, w, h) { const width = Math.max(1, w >> 1), height = Math.max(1, h >> 1), next = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
        for (let c = 0; c < 3; c++) {
            let v = 0;
            for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]])
                v += linear[data[(Math.min(h - 1, y * 2 + dy) * w + Math.min(w - 1, x * 2 + dx)) * 4 + c]];
            v /= 4;
            next[(y * width + x) * 4 + c] = Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
        }
        next[(y * width + x) * 4 + 3] = 255;
    } return { data: next, width, height }; }
export function canvasColorTexture(canvas) {
    if (!supported) {
        stats.fallback++;
        return new THREE.CanvasTexture(canvas);
    }
    const context = canvas.getContext('2d'), original = context.getImageData(0, 0, canvas.width, canvas.height);
    if (original.data.some((v, i) => i % 4 === 3 && v !== 255)) {
        stats.fallback++;
        return new THREE.CanvasTexture(canvas);
    }
    const first = encodeBC1(original.data, canvas.width, canvas.height);
    if (first.psnr < 36) {
        stats.fallback++;
        return new THREE.CanvasTexture(canvas);
    }
    const mipmaps = [{ data: first.data, width: canvas.width, height: canvas.height }];
    let current = { data: original.data, width: canvas.width, height: canvas.height }, size = canvas.width * canvas.height * 4;
    while (current.width > 1 || current.height > 1) {
        current = smaller(current.data, current.width, current.height);
        const level = encodeBC1(current.data, current.width, current.height);
        mipmaps.push({ data: level.data, width: current.width, height: current.height });
        size += current.width * current.height * 4;
    }
    const texture = new THREE.CompressedTexture(mipmaps, canvas.width, canvas.height, THREE.RGB_S3TC_DXT1_Format);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    stats.compressed++;
    stats.originalBytes += size;
    stats.compressedBytes += mipmaps.reduce((s, m) => s + m.data.byteLength, 0);
    stats.minPSNR = Math.min(stats.minPSNR, first.psnr);
    return texture;
}
export function textureCompressionState() { return { ...stats, minPSNR: Number.isFinite(stats.minPSNR) ? stats.minPSNR : null }; }
