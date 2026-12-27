export function shopStatus(f) {
    const closed = f.id.includes('health') || f.id.includes('police') ? false : false;
    return {
        open: !closed,
        label: closed ? '休息中' : '营业中',
        hours: f.kind === 'parcel' ? '自助取件 24 小时' : '每日 08:00–21:00',
    };
}
// Per-shop assortment and authoritative demo inventory are kept outside the renderer.
export { productsForShop, consumeStock } from './shopAssortments.js';
