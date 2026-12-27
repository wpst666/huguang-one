import { BUILDINGS } from './community.js';
/** 16 栋各配一种装修风格，风格名 + 室内配色（顺序与 A01→C06 楼栋一一对应） */
export const STYLE_NAMES = [
    '现代简约',
    '新中式',
    '法式',
    '现代轻奢',
    '日式',
    '地中海',
    '美式',
    '法式轻奢',
    '现代原木',
    '园艺休闲',
    '园林雅居',
    '现代奶油',
    '北欧',
    '英式',
    '现代雅奢',
    '亲子家庭',
];
const PALETTES = [
    // 0 A-01 现代简约
    { wall: 0xf2efe7, floor: 0xd8bd98, door: 0x9c7350, frame: 0x8d6b4c, wood: 0xb08a62, fabric: 0xc9b6a2, rug: 0x9b8a78, art: 0x7f97ab },
    // 1 A-02 新中式
    { wall: 0xefe6d6, floor: 0xb98a5e, door: 0x5a3b28, frame: 0x6b4a32, wood: 0x7a5236, fabric: 0xcfc3ad, rug: 0x8a6f52, art: 0x9a5b45 },
    // 2 A-03 法式
    { wall: 0xf8f3ea, floor: 0xe3d6c2, door: 0xc9b49a, frame: 0xb9a98e, wood: 0xc4a882, fabric: 0xe0d4c2, rug: 0xbea98f, art: 0x8a9bb0 },
    // 3 A-04 现代轻奢
    { wall: 0xf3eee4, floor: 0xd2c4ae, door: 0x6b5a4a, frame: 0x8f7c62, wood: 0x9a7a54, fabric: 0xd8c8ae, rug: 0xa3947c, art: 0xb08a62 },
    // 4 B-01 日式
    { wall: 0xf5f1e6, floor: 0xd9c39c, door: 0xb08a62, frame: 0x9a7a52, wood: 0xcaa87c, fabric: 0xd9d2c3, rug: 0xa89a7c, art: 0x8a9a8c },
    // 5 B-02 地中海
    { wall: 0xf6f4ee, floor: 0xe6dfd2, door: 0x9a8a7a, frame: 0x8a7a6a, wood: 0xa88a62, fabric: 0xcfe0e4, rug: 0x8aa6b0, art: 0x4f7a9a },
    // 6 B-03 美式
    { wall: 0xefe7d9, floor: 0xb9895c, door: 0x6a4a32, frame: 0x5a3a28, wood: 0x7a4f35, fabric: 0xb9a27c, rug: 0x7d5a3c, art: 0x5a6b4a },
    // 7 B-04 法式轻奢
    { wall: 0xfbf4e8, floor: 0xe8dac4, door: 0xc9b49a, frame: 0xb9a98e, wood: 0xd0b48c, fabric: 0xeadcc8, rug: 0xcbb79c, art: 0x9aa8b8 },
    // 8 B-05 现代原木
    { wall: 0xf4efe2, floor: 0xd8c09a, door: 0x9a7a52, frame: 0x8a6a44, wood: 0xc09a6a, fabric: 0xded6c4, rug: 0xb0a184, art: 0x8a9a7c },
    // 9 B-06 园艺休闲
    { wall: 0xeff0e6, floor: 0xc9b592, door: 0x8a6a4a, frame: 0x7a5a3a, wood: 0x9a7a54, fabric: 0xb9c3a8, rug: 0x7d8a6a, art: 0x6f8a5c },
    // 10 C-01 园林雅居
    { wall: 0xe9efe2, floor: 0xb9a97e, door: 0x8a6a4a, frame: 0x7a5a3a, wood: 0x7f6a44, fabric: 0xa9b897, rug: 0x6f7f5a, art: 0x5f7a4c },
    // 11 C-02 现代奶油
    { wall: 0xfbf3e6, floor: 0xeadcc8, door: 0xc9b49a, frame: 0xb9a98e, wood: 0xd0b48c, fabric: 0xf0e4d2, rug: 0xd8c8b0, art: 0xc0a080 },
    // 12 C-03 北欧
    { wall: 0xf7f6f0, floor: 0xe8e2d6, door: 0x9a8a7a, frame: 0x8a7a6a, wood: 0xd8c6a4, fabric: 0xd6e0e2, rug: 0xb8c4c2, art: 0x8a9ba8 },
    // 13 C-04 英式
    { wall: 0xeee7d9, floor: 0x8a6549, door: 0x503727, frame: 0x8c7145, wood: 0x624330, fabric: 0x42584d, rug: 0x845444, art: 0x7a8b63 },
    // 14 C-05 现代雅奢
    { wall: 0xf4f0e8, floor: 0xd6c6ac, door: 0x6b5a4a, frame: 0x5a4a3a, wood: 0x8a6a4a, fabric: 0xd8c09a, rug: 0xa8946f, art: 0xc09a5a },
    // 15 C-06 亲子家庭
    { wall: 0xf7f0e4, floor: 0xdcc49a, door: 0xb08a62, frame: 0x9a7a52, wood: 0xc0a078, fabric: 0xe2d3bc, rug: 0xbfae90, art: 0xa88a62 },
];
export function styleIndexOf(building) {
    const index = BUILDINGS.findIndex((b) => b.id === building.id);
    return index >= 0 ? index % STYLE_NAMES.length : 0;
}
export function styleNameOf(building) {
    return STYLE_NAMES[styleIndexOf(building)];
}
export function stylePalette(index) {
    return PALETTES[((index % PALETTES.length) + PALETTES.length) % PALETTES.length];
}
export function residentialFamily(index) { return ['modern', 'chinese', 'french', 'luxe', 'japanese', 'mediterranean', 'american', 'french', 'japanese', 'american', 'chinese', 'modern', 'modern', 'english', 'luxe', 'modern'][((index % 16) + 16) % 16]; }
