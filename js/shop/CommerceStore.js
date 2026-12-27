import { findProduct, consumeStock, productKey, resetInventory } from '../data/shopAssortments.js';
/** One cart/inventory transaction boundary shared by every shop and every room session. */
class CommerceStore {
    orderSequence = 0;
    lines = new Map();
    listeners = new Set();
    orders = [];
    constructor() { try {
        for (const row of JSON.parse(localStorage.getItem('huguang-demo-cart-v2') ?? '[]')) {
            const p = findProduct(row.shopId, row.id);
            if (p && Number.isInteger(row.qty) && row.qty > 0)
                this.lines.set(productKey(p), { product: p, qty: Math.min(row.qty, p.stock), key: productKey(p) });
        }
    }
    catch { /* first visit */ } }
    get cart() { return [...this.lines.values()].filter(l => l.qty > 0); }
    get count() { return this.cart.reduce((s, l) => s + l.qty, 0); }
    get total() { return this.cart.reduce((s, l) => s + Math.round(l.product.price * 100) * l.qty, 0) / 100; }
    subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    emit() { try {
        localStorage.setItem('huguang-demo-cart-v2', JSON.stringify(this.cart.map(l => ({ shopId: l.product.shopId, id: l.product.id, qty: l.qty }))));
    }
    catch { /* memory cart */ } for (const fn of this.listeners)
        fn(); }
    add(p, qty = 1) { const current = findProduct(p.shopId, p.id); const key = productKey(p), count = (this.lines.get(key)?.qty ?? 0) + qty; if (!Number.isInteger(qty) || qty < 1 || count > current.stock)
        throw new Error('库存不足，无法继续添加'); this.lines.set(key, { key, product: current, qty: count }); this.emit(); }
    setQuantity(key, qty) { const line = this.lines.get(key); if (!line)
        return; if (qty <= 0) {
        this.remove(key);
        return;
    } if (!Number.isInteger(qty) || qty > line.product.stock)
        throw new Error('购买数量超过库存'); line.qty = qty; this.emit(); }
    remove(key) { this.lines.delete(key); this.emit(); }
    purchase(lines = this.cart, fromCart = true) {
        if (!lines.length)
            throw new Error('购物车为空');
        for (const l of lines) {
            const p = findProduct(l.product.shopId, l.product.id);
            if (!p || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > p.stock)
                throw new Error(`${l.product.name} 库存不足，请调整数量`);
        }
        const order = { id: 'HG' + Date.now().toString(36).toUpperCase() + '-' + (++this.orderSequence), at: new Date().toLocaleString('zh-CN'), total: lines.reduce((s, l) => s + Math.round(l.product.price * 100) * l.qty, 0) / 100, items: lines.map(l => ({ shopId: l.product.shopId, productId: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price })) };
        for (const l of lines) {
            consumeStock(l.product.shopId, l.product.id, l.qty);
            if (fromCart)
                this.lines.delete(l.key);
            else {
                const existing = this.lines.get(l.key);
                if (existing)
                    existing.qty = Math.min(existing.qty, l.product.stock);
            }
        }
        this.orders.push(order);
        if (this.orders.length > 100)
            this.orders.shift();
        this.emit();
        return order;
    }
    buyOne(product) { return this.purchase([{ product, qty: 1, key: productKey(product) }], false); }
    state() { return { cart: this.cart.map(l => ({ id: l.product.id, shopId: l.product.shopId, key: l.key, qty: l.qty, price: l.product.price, stock: l.product.stock })), total: this.total, orders: this.orders.length, listeners: this.listeners.size }; }
    reset() { this.lines.clear(); this.orders.length = 0; resetInventory(); this.emit(); }
}
export const commerce = new CommerceStore();
