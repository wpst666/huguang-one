import { LEISURE_LAYOUT } from '../world/leisureRealm.js';
import { WALK_ROUTES } from '../world/physicsSurfaces.js';
import { BUILDINGS, ROADS, WORLD } from '../data/community.js';
import { LAKE_ISLANDS } from '../data/masterplan.js';
import { SITE_ZONES, SITE_FACILITIES } from '../config/siteLayout.js';
/** Same +X east/+Z north transform as the masterplan. Draw at 10Hz, never in WebGL. */
export class WalkMinimap {
    walk;
    indoor;
    lake;
    build;
    panel = document.createElement('section');
    canvas = document.createElement('canvas');
    label = document.createElement('div');
    ctx;
    last = 0;
    bounds = { minX: WORLD.minX, maxX: WORLD.maxX, minZ: WORLD.minZ, maxZ: WORLD.maxZ };
    inside = false;
    current = null;
    constructor(walk, indoor, lake, build) {
        this.walk = walk;
        this.indoor = indoor;
        this.lake = lake;
        this.build = build;
        this.panel.id = 'walkMinimap';
        this.panel.setAttribute('aria-label', '实时漫游地图');
        this.panel.style.cssText = 'position:fixed;left:16px;top:94px;width:min(248px,35vw);z-index:32;background:#102823ed;color:#f0e8d5;border:1px solid #b8a47e;border-radius:12px;padding:8px;box-shadow:0 8px 32px #0005';
        this.canvas.width = 480;
        this.canvas.height = 360;
        this.canvas.style.cssText = 'display:block;width:100%;cursor:crosshair;touch-action:none';
        this.canvas.setAttribute('aria-label', '点击可通行区域前往');
        this.ctx = this.canvas.getContext('2d');
        this.label.textContent = '点击道路或房间前往 · 金色箭头为当前位置';
        this.label.style.cssText = 'font:12px system-ui;padding:5px 2px;line-height:1.4';
        this.panel.append(this.canvas, this.label);
        document.body.append(this.panel);
        this.canvas.addEventListener('pointerdown', e => { e.stopPropagation(); this.click(e); });
    }
    point(x, z) { const b = this.bounds, s = Math.min(440 / (b.maxX - b.minX), 310 / (b.maxZ - b.minZ)); return [240 + (x - (b.minX + b.maxX) / 2) * s, 180 - (z - (b.minZ + b.maxZ) / 2) * s, s]; }
    click(e) {
        if (this.walk.busy)
            return;
        const r = this.canvas.getBoundingClientRect(), px = (e.clientX - r.left) * 480 / r.width, py = (e.clientY - r.top) * 360 / r.height, b = this.bounds, s = this.point(0, 0)[2], x = (px - 240) / s + (b.minX + b.maxX) / 2, z = (180 - py) / s + (b.minZ + b.maxZ) / 2;
        if (this.inside && this.current) {
            const room = this.current.namedRooms.find(q => Math.abs(x - q.x) < q.hw && Math.abs(z - q.z) < q.hd);
            if (!room) {
                this.label.textContent = '请选择房间内的可通行位置';
                return;
            }
            let best = null, d = Infinity;
            for (let a = room.x - room.hw + .3; a < room.x + room.hw - .3; a += .16)
                for (let c = room.z - room.hd + .3; c < room.z + room.hd - .3; c += .16) {
                    const distance = (a - x) ** 2 + (c - z) ** 2;
                    if (distance < d && this.indoor.canWalk(a, c)) {
                        d = distance;
                        best = { x: a, z: c };
                    }
                }
            if (best) {
                this.indoor.teleport(best.x, best.z);
                this.label.textContent = '已到达 · ' + room.name;
            }
            else
                this.label.textContent = '此房间没有安全落点';
        }
        else if (this.walk.canTeleport(x, z)) {
            this.walk.teleport(x, z);
            this.label.textContent = '已前往安全落点';
        }
        else
            this.label.textContent = '落点不可通行，请选择道路或空地';
    }
    update() {
        const active = this.indoor.active || this.walk.active;
        this.panel.hidden = !active;
        if (!active || performance.now() - this.last < 100)
            return;
        this.last = performance.now();
        this.inside = this.indoor.active;
        this.current = this.inside ? this.build() : null;
        const c = this.ctx;
        c.clearRect(0, 0, 480, 360);
        c.fillStyle = '#29483c';
        c.fillRect(0, 0, 480, 360);
        const rect = (x, z, w, d, color) => { const [a, b, s] = this.point(x, z); c.fillStyle = color; c.fillRect(a - w * s / 2, b - d * s / 2, w * s, d * s); };
        if (this.current) {
            const rooms = this.current.namedRooms;
            this.bounds = { minX: Math.min(...rooms.map(r => r.x - r.hw)) - .5, maxX: Math.max(...rooms.map(r => r.x + r.hw)) + .5, minZ: Math.min(...rooms.map(r => r.z - r.hd)) - .5, maxZ: Math.max(...rooms.map(r => r.z + r.hd)) + .5 };
            for (const r of rooms) {
                rect(r.x, r.z, r.hw * 2, r.hd * 2, '#d6ccaf');
                const [x, y] = this.point(r.x, r.z);
                c.fillStyle = '#183a30';
                c.font = '14px system-ui';
                c.textAlign = 'center';
                c.fillText(r.name, x, y);
            }
            for (const wall of this.current.solidWalls)
                rect(wall.x, wall.z, wall.hw * 2, wall.hd * 2, '#34473d');
            for (const f of this.current.blockers)
                rect(f.x, f.z, f.hw * 2, f.hd * 2, '#938467');
        }
        else {
            this.bounds = { minX: WORLD.minX, maxX: WORLD.maxX, minZ: WORLD.minZ, maxZ: WORLD.maxZ };
            c.beginPath();
            this.lake.forEach(([x, z], i) => { const p = this.point(x, z); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
            c.closePath();
            c.fillStyle = '#5397a5';
            c.fill();
            for (const island of LAKE_ISLANDS) {
                const [x, y, s] = this.point(island.x, island.z);
                c.fillStyle = '#a5b983';
                c.beginPath();
                c.arc(x, y, island.radius * s, 0, Math.PI * 2);
                c.fill();
            }
            for (const shop of SITE_FACILITIES)
                rect(shop.x, shop.z, shop.w, shop.d, '#9a9275');
            for (const road of ROADS) {
                const a = this.point(...road.from), b = this.point(...road.to);
                c.beginPath();
                c.moveTo(a[0], a[1]);
                c.lineTo(b[0], b[1]);
                c.strokeStyle = '#b0ad96';
                c.lineWidth = Math.max(2, road.width * a[2]);
                c.stroke();
            }
            {
                const [x, y, s] = this.point(-85, 25);
                c.fillStyle = '#a5b983';
                c.beginPath();
                c.arc(x, y, 10.1 * s, 0, Math.PI * 2);
                c.fill();
            }
            for (const path of WALK_ROUTES) {
                c.beginPath();
                path.points.forEach((v, i) => { const p = this.point(v.x, v.z); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
                c.lineWidth = Math.max(1.6, path.width * this.point(0, 0)[2]);
                c.strokeStyle = path.kind === 'island' || path.kind === 'bridge' || path.kind === 'deck' ? '#bc9768' : '#d4c9af';
                c.stroke();
            }
            for (const b of BUILDINGS) {
                const [x, y, s] = this.point(b.x, b.z);
                c.save();
                c.translate(x, y);
                c.rotate(b.rotation);
                c.fillStyle = '#efe0b6';
                c.fillRect(-8 * s, -6 * s, 16 * s, 12 * s);
                c.restore();
                c.fillStyle = '#fff4dc';
                c.font = '11px system-ui';
                c.textAlign = 'center';
                c.fillText(b.id, x, y - 7);
            }
            for (const name of ['children', 'senior', 'sports']) {
                const v = SITE_ZONES[name];
                const p = this.point(v.x, v.z);
                c.fillStyle = '#e4b56e';
                c.beginPath();
                c.arc(p[0], p[1], 4, 0, Math.PI * 2);
                c.fill();
            }
        }
        if (!this.inside)
            for (const f of LEISURE_LAYOUT) {
                const p = this.point(f.x, f.z);
                c.fillStyle = '#e4b56e';
                c.fillRect(p[0] - 2, p[1] - 2, 4, 4);
                c.font = '11px system-ui';
                c.fillText(f.name, p[0] + 6, p[1]);
            }
        if (!this.inside)
            for (const [name, x, z] of [['湖心亭', -85, 25], ['亭', -32, 70], ['码头', -50, 10], ['广场', -40, 86], ['网球', 148, 94]]) {
                const p = this.point(x, z);
                c.fillStyle = '#e4b56e';
                c.fillRect(p[0] - 2, p[1] - 2, 4, 4);
                c.font = '12px system-ui';
                c.fillText(name, p[0] + 6, p[1]);
            }
        const p = this.inside ? this.indoor.localPosition : this.walk.position, heading = this.inside ? this.indoor.localHeading : this.walk.heading, [x, y] = this.point(p.x, p.z);
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI + heading);
        c.beginPath();
        c.moveTo(0, -11);
        c.lineTo(7, 8);
        c.lineTo(0, 4);
        c.lineTo(-7, 8);
        c.closePath();
        c.fillStyle = '#ffdb71';
        c.strokeStyle = '#172f27';
        c.lineWidth = 2;
        c.fill();
        c.stroke();
        c.restore();
        c.fillStyle = '#fff0c7';
        c.font = 'bold 16px system-ui';
        c.textAlign = 'left';
        c.fillText(this.inside ? '楼层平面' : '社区地图', 12, 23);
        c.save();
        c.translate(442, 28);
        c.rotate(this.inside ? this.indoor.northRotation : 0);
        c.strokeStyle = '#fff0c7';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, 10);
        c.lineTo(0, -10);
        c.lineTo(-4, -4);
        c.moveTo(0, -10);
        c.lineTo(4, -4);
        c.stroke();
        c.fillText('N', -5, -15);
        c.restore();
        this.panel.dataset.mode = this.inside ? 'inside' : 'outside';
    }
}
