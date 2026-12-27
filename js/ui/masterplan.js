import { BUILDINGS, CLUBHOUSE, ENTRANCE, EXTERNAL_ROADS, GARDEN, PARKING, ROADS, WORLD, VILLA_CLUSTER_BY_ID } from '../data/community.js';
import { CONTEXT_BLOCKS, LAKE_ISLANDS } from '../data/masterplan.js';
import { SITE_FACILITIES, SITE_ZONES, GARDEN_ZONES } from '../config/siteLayout.js';
import { WALK_PATHS } from '../config/pedestrian.js';
import { lakePolygon } from '../world/terrain.js';
import { ALL_LANDSCAPE_PARCELS, VILLA_GARDEN_DESIGNS } from '../config/landscapePlan.js';
const n = (value) => value.toFixed(1);
const xy = (x, z) => `${n(x)},${n(-z)}`;
const roadPath = (from, to) => `M ${xy(...from)} L ${xy(...to)}`;
/** 直接由三维场景坐标生成 SVG，避免二维总图与实际沙盘位置脱节。 */
export function masterplanSvg() {
    const lake = lakePolygon();
    const lakePath = `M ${lake.map(([x, z]) => xy(x, z)).join(' L ')} Z`;
    const districts = [
        { id: 'A', name: '濒水组团', x: -257, y: -111, w: 45, h: 222, color: '#dbe9c1' },
        { id: 'B', name: '林荫湖居组团', x: -166, y: -190, w: 190, h: 37, color: '#e2eac2' },
        { id: 'C', name: '南苑组团', x: -166, y: 153, w: 190, h: 38, color: '#e8dec1' },
        { id: 'D', name: '森境组团', x: 63, y: -105, w: 37, h: 213, color: '#d8e8d0' },
    ].map((zone) => `<g><rect x="${zone.x}" y="${zone.y}" width="${zone.w}" height="${zone.h}" rx="10" fill="${zone.color}" opacity=".72"/><text x="${zone.x + 6}" y="${zone.y + 10}" font-size="5.3" font-weight="700" fill="#506453">${zone.id} · ${zone.name}</text></g>`).join('');
    const roads = [...EXTERNAL_ROADS, ...ROADS].map((road) => `
    <path d="${roadPath(road.from, road.to)}" stroke="#eee6d3" stroke-width="${road.width + 4}" fill="none" stroke-linecap="round"/>
    <path d="${roadPath(road.from, road.to)}" stroke="${road.id.startsWith('city-') ? '#52616c' : '#899b9d'}" stroke-width="${road.width}" fill="none" stroke-linecap="round"/>
    <path d="${roadPath(road.from, road.to)}" stroke="#e7dec9" stroke-width="0.45" stroke-dasharray="4 6" fill="none"/>`).join('');
    const context = CONTEXT_BLOCKS.map((block) => `<g opacity=".65"><rect x="${n(block.x - block.w / 2 - 3)}" y="${n(-block.z - block.d / 2 - 3)}" width="${block.w + 6}" height="${block.d + 6}" rx="2" fill="#e2dccb"/><rect x="${n(block.x - block.w / 2)}" y="${n(-block.z - block.d / 2)}" width="${block.w}" height="${block.d}" rx="1.2" fill="${block.kind === 'civic' ? '#b4c2b7' : '#c9bca6'}" stroke="#fff8e9" stroke-width="1"/></g>`).join('');
    const shops = SITE_FACILITIES.map((shop) => `<g><rect x="${n(shop.x - shop.w / 2 - 2)}" y="${n(-shop.z - shop.d / 2 - 2)}" width="${shop.w + 4}" height="${shop.d + 4}" rx="1.5" fill="#e7d7b6"/><rect x="${n(shop.x - shop.w / 2)}" y="${n(-shop.z - shop.d / 2)}" width="${shop.w}" height="${shop.d}" rx="1" fill="${shop.district === 'east' ? '#c6a474' : shop.district === 'north' ? '#9ba98b' : shop.district === 'west' ? '#baa28c' : '#caa875'}" stroke="#775e45" stroke-width=".8"/><title>${shop.name}</title></g>`).join('');
    const villaColors = { A: '#f8f2dd', B: '#f2e8d0', C: '#ede5d2' };
    const villas = BUILDINGS.map((villa) => {
        const size = villa.type === 'A' ? 15 : villa.type === 'B' ? 13 : 11;
        const angle = -villa.rotation * 180 / Math.PI;
        return `<g class="villa" data-villa="${villa.id}" data-cluster="${VILLA_CLUSTER_BY_ID[villa.id]}" transform="translate(${n(villa.x)} ${n(-villa.z)}) rotate(${n(angle)})" tabindex="0" role="button" aria-label="查看 ${villa.id} ${villa.type} 型别墅"><rect x="${-size / 2 - 2}" y="${-size / 2 - 2}" width="${size + 4}" height="${size + 4}" rx="3" fill="#a8b88d" opacity=".9"/><rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="1.3" fill="${villaColors[villa.type]}" stroke="#3b4a43" stroke-width="1.1"/><path d="M ${-size / 2 + 1} 0 L 0 ${-size / 2 + 1} L ${size / 2 - 1} 0" fill="none" stroke="#9c8e73" stroke-width=".8"/><text y="2.2" text-anchor="middle" fill="#26352e" font-size="4.1" font-weight="700" transform="rotate(${-n(angle)})">${villa.id}</text><title>${villa.id} · ${villa.name} · ${villa.status}</title></g>`;
    }).join('');
    const islands = LAKE_ISLANDS.map((island) => `<g><circle cx="${island.x}" cy="${-island.z}" r="${island.radius + 1}" fill="#d6cba1"/><circle cx="${island.x}" cy="${-island.z}" r="${island.radius - 1}" fill="#89a86c"/><circle cx="${island.x - 2}" cy="${-island.z - 1}" r="2.4" fill="#4e7754"/><circle cx="${island.x + 2}" cy="${-island.z + 2}" r="2.8" fill="#537d55"/></g>`).join('');
    const canopy = (x, z, r, dark = false) => `<circle cx="${x}" cy="${-z}" r="${r}" fill="${dark ? '#6c8e61' : '#92ad72'}" opacity=".78"/>`;
    const trees = [];
    for (let x = -265; x < 231; x += 18) {
        if (Math.abs(x + 245) > 13 && Math.abs(x - 160) > 13)
            trees.push(canopy(x, 220, 3.1), canopy(x, -242, 3.1, true));
    }
    for (let z = -178; z < 183; z += 18) {
        trees.push(canopy(-292, z, 3.1, true));
        if (Math.abs(z + 25) > 14)
            trees.push(canopy(202, z, 3));
    }
    for (let z = -119; z <= 117; z += 17) {
        trees.push(canopy(-2, z, 2.8), canopy(20, z, 2.8, true));
    }
    const label = (x, z, lines, extra = '') => `<text x="${x}" y="${-z}" class="map-label ${extra}" text-anchor="middle">${lines.map((line, i) => `<tspan x="${x}" dy="${i ? 5.3 : 0}">${line}</tspan>`).join('')}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORLD.minX} ${-WORLD.maxZ} ${WORLD.maxX - WORLD.minX} ${WORLD.maxZ - WORLD.minZ}" role="img" aria-label="湖光壹号社区总平面图，包含 16 栋别墅、四侧商业服务、湖泊、公园和外围道路">
    <title>湖光壹号 · 别墅社区总平面图</title>
    <desc>规划示意，建筑及道路坐标与三维数字沙盘一致。点击楼栋可在沙盘中查看房源。</desc>
    <defs>
      <pattern id="grass" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#c9d9b5"/><circle cx="2" cy="3" r=".6" fill="#b5cca3"/><circle cx="6" cy="6" r=".5" fill="#b0c69e"/></pattern>
      <linearGradient id="lake" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#99ced0"/><stop offset=".55" stop-color="#72b4c1"/><stop offset="1" stop-color="#4c97ac"/></linearGradient>
      <style>.map-label{font:600 5.5px 'Microsoft YaHei',sans-serif;fill:#334b42;paint-order:stroke;stroke:#edf2d9;stroke-width:1.7px;stroke-linejoin:round}.map-label.light{fill:#fff;stroke:#356d78}.villa{cursor:pointer}.villa:hover rect:nth-child(2),.villa:focus rect:nth-child(2){fill:#f5cf82;stroke:#8a5e31;stroke-width:1.5}.villa:focus{outline:none}</style>
    </defs>
    <rect x="-330" y="-248" width="590" height="500" fill="#e5e8d8"/>
    <rect x="-270" y="-190" width="445" height="380" rx="15" fill="url(#grass)" stroke="#9da984" stroke-width="2"/>
    ${districts}
    ${ALL_LANDSCAPE_PARCELS.filter(p => !p.id.startsWith('retained-lake')).map(p => `<path d="M ${p.polygon.map(v => xy(...v)).join(' L ')} Z" fill="${p.use === 'B' ? '#c9d8b7' : p.use === 'C' ? '#ced5b9' : '#bdd0ab'}" stroke="#a7bb94" stroke-width=".35"><title>${p.name}</title></path>`).join('')}
    ${roads}
    ${context}
    <path d="${lakePath}" fill="#d1c59f" stroke="#b5a77c" stroke-width="8" stroke-linejoin="round"/>
    <path d="${lakePath}" fill="url(#lake)" stroke="#e1dbbb" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="${lakePath}" fill="none" stroke="#eee0bc" stroke-width="4.5" stroke-linejoin="round" opacity=".85"/>
    ${islands}
    <circle cx="-85" cy="-25" r="11.5" fill="#d0c094"/><circle cx="-85" cy="-25" r="10" fill="#80ab69"/>
    <path d="M -85 -25 L -49 -25" stroke="#795842" stroke-width="4" fill="none"/>
    <path d="M -85 -25 L -49 -25" stroke="#dcb88b" stroke-width="2.5" fill="none"/>
    <circle cx="-85" cy="-25" r="4" fill="#9c7651" stroke="#f2e0ae" stroke-width="1"/>
    <circle cx="-102" cy="-4" r="7" fill="none" stroke="#ddf9f5" stroke-width="1.5"/><circle cx="-102" cy="-4" r="2" fill="#f8fbf2"/>
    <rect x="-186" y="-144" width="31" height="16" rx="6" fill="#c893a2" stroke="#f2d6ce" stroke-width="1.5"/>
    <rect x="-184" y="120" width="28" height="20" rx="8" fill="#9fc5a0" stroke="#d5e8c2" stroke-width="1.5"/>
    <rect x="-87" y="104" width="24" height="16" rx="4" fill="#e9c676"/>
    <rect x="-125" y="-136" width="26" height="17" rx="4" fill="#bec5a4"/>
    <rect x="${SITE_ZONES.sports.x - SITE_ZONES.sports.w / 2}" y="${-SITE_ZONES.sports.z - SITE_ZONES.sports.d / 2}" width="${SITE_ZONES.sports.w}" height="${SITE_ZONES.sports.d}" rx="2" fill="#b96b58" stroke="#fff3dc" stroke-width="1.2"/>
    <rect x="154" y="158" width="12" height="30" rx="2" fill="#657071" stroke="#f2d3a2" stroke-width="1.5"/>
    <rect x="${PARKING.x - PARKING.w / 2}" y="${-PARKING.z - PARKING.d / 2}" width="${PARKING.w}" height="${PARKING.d}" rx="2" fill="#738083"/>
    <circle cx="${ENTRANCE.x}" cy="${-ENTRANCE.z}" r="7" fill="#d3a375" stroke="#fff2d9" stroke-width="1.5"/>
    <circle cx="${GARDEN.x}" cy="${-GARDEN.z}" r="${GARDEN.ring}" fill="#b2c99a" stroke="#d8c4a0" stroke-width="6"/>
    <circle cx="${GARDEN.x}" cy="${-GARDEN.z}" r="${GARDEN.plaza - 5}" fill="#90ad78" stroke="#e8d8b7" stroke-width="2"/>
    <circle cx="${CLUBHOUSE.x}" cy="${-CLUBHOUSE.z}" r="15" fill="#d9cfae"/>
    <rect x="${CLUBHOUSE.x - CLUBHOUSE.w / 2}" y="${-CLUBHOUSE.z - CLUBHOUSE.d / 2}" width="${CLUBHOUSE.w}" height="${CLUBHOUSE.d}" fill="#bba983" stroke="#f9f4e5" stroke-width="1"/>
    <rect x="${SITE_ZONES.pets.x - SITE_ZONES.pets.w / 2}" y="${-SITE_ZONES.pets.z - SITE_ZONES.pets.d / 2}" width="${SITE_ZONES.pets.w}" height="${SITE_ZONES.pets.d}" fill="#91ada1" stroke="#fff" stroke-width=".8"/>
    <rect x="${SITE_ZONES.children.x - SITE_ZONES.children.w / 2}" y="${-SITE_ZONES.children.z - SITE_ZONES.children.d / 2}" width="${SITE_ZONES.children.w}" height="${SITE_ZONES.children.d}" fill="#dfb971"/>
    <rect x="${SITE_ZONES.senior.x - SITE_ZONES.senior.w / 2}" y="${-SITE_ZONES.senior.z - SITE_ZONES.senior.d / 2}" width="${SITE_ZONES.senior.w}" height="${SITE_ZONES.senior.d}" fill="#bec5a4"/>
    ${WALK_PATHS.map(p => `<path d="M ${p.points.map(v => xy(...v)).join(' L ')}" fill="none" stroke="#e3d0aa" stroke-width="${p.width}"/>`).join('')}
    ${BUILDINGS.map(b => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), p = VILLA_GARDEN_DESIGNS[b.id].walk.map(([u, v]) => xy(b.x + u * c + v * s, b.z - u * s + v * c)); return `<path d="M ${p.join(' L ')}" stroke="#e7d9bd" stroke-width="1.7" fill="none"/>`; }).join('')}
    ${GARDEN_ZONES.map(z => label(z.x, z.z, [z.name])).join('')}
    ${label(-242, 166, ['松风共享花园'])}${label(91, -171, ['礼序景观园'])}
    ${label(60, 190, ['北苑次入口'])}
    ${shops}${trees.join('')}${villas}
    ${label(-119, 8, ['中央湖景公园'], 'light')}
    ${label(-85, 25, ['湖心亭'], 'light')}
    ${label(-102, -6, ['喷泉'], 'light')}
    ${label(5, 88, ['中央花园'])}
    ${label(88, 141, ['社区会所'])}
    ${label(SITE_ZONES.sports.x, SITE_ZONES.sports.z, ['运动场'])}
    ${label(SITE_ZONES.children.x, SITE_ZONES.children.z, ['儿童乐园'])}
    ${label(SITE_ZONES.senior.x, SITE_ZONES.senior.z, ['适老活动'])}
    ${label(SITE_ZONES.pets.x, SITE_ZONES.pets.z, ['宠物草坪'])}
    ${label(-171, 120, ['四季花境'])}
    ${label(-170, -130, ['生态雨水花园'])}
    ${label(225, 164, ['东侧生活服务区'])}
    ${label(-60, -230, ['南侧主入口商业街'])}
    ${label(-80, 233, ['北侧文化生活服务'])}
    ${label(-308, 8, ['西侧便民服务'])}
    ${label(160, -173, ['地下停车入口'])}
    ${label(ENTRANCE.x, ENTRANCE.z + 18, ['南侧主入口'])}
    ${label(SITE_ZONES.eastGate.x, SITE_ZONES.eastGate.z + 18, ['东侧次入口'])}
    ${label(SITE_ZONES.rearGate.x, SITE_ZONES.rearGate.z + 18, ['后勤消防入口'])}
    <g transform="translate(-302 -231)"><rect width="113" height="28" rx="3" fill="#233b39" opacity=".92"/><text x="6" y="11" fill="#fff6df" font-size="8" font-weight="700">湖光壹号 · V7 园林总平面</text><text x="6" y="21" fill="#cbd8c4" font-size="4.3">16 栋庭园 · 连续绿廊 · 湖岸公园 · 城市生活</text></g>
    <g transform="translate(245 -219)"><path d="M 0 0 L -4 11 L 0 8 L 4 11 Z" fill="#324e4b"/><text x="0" y="-3" text-anchor="middle" font-size="5" font-weight="700" fill="#324e4b">北</text></g>
  </svg>`;
}
export function mountMasterplan(onSelectVilla) {
    const panel = document.getElementById('masterplanPanel');
    const canvas = document.getElementById('masterplanCanvas');
    if (!panel || !canvas)
        return;
    canvas.innerHTML = masterplanSvg();
    const open = () => {
        panel.hidden = false;
        panel.setAttribute('aria-hidden', 'false');
        document.getElementById('btnMasterplanClose')?.focus();
    };
    const close = () => {
        panel.hidden = true;
        panel.setAttribute('aria-hidden', 'true');
        document.getElementById('btnMasterplan')?.focus();
    };
    document.getElementById('btnMasterplan')?.addEventListener('click', open);
    document.getElementById('btnMasterplanClose')?.addEventListener('click', close);
    panel.addEventListener('click', (event) => {
        if (event.target === panel)
            close();
        const target = event.target;
        const villa = target.closest('[data-villa]');
        if (villa) {
            const id = villa.getAttribute('data-villa');
            if (id) {
                close();
                onSelectVilla(id);
            }
        }
    });
    panel.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            close();
        }
        if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('[data-villa]')) {
            event.preventDefault();
            event.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
    });
    document.getElementById('btnMasterplanDownload')?.addEventListener('click', () => {
        const blob = new Blob([masterplanSvg()], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = '湖光壹号-总平面图.svg';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}
