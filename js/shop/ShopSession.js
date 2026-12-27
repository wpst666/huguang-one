import { SITE_FACILITIES } from '../config/siteLayout.js';
import { commerce } from './CommerceStore.js';
const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shopName = (id) => SITE_FACILITIES.find(f => f.id === id)?.name ?? id;
/** Disposable room UI; the cross-shop cart and stock have a separate persistent lifetime. */
export class ShopSession {
    shop;
    products;
    onExit;
    onView;
    onStock;
    options;
    root;
    productPanel;
    cartPanel;
    catalogue;
    badge;
    toastEl;
    timer;
    selected = null;
    placement;
    unsubscribe;
    stockSignature = '';
    closed = false;
    constructor(shop, products, status, onExit, onView = () => undefined, onStock = () => undefined, options = {}) {
        this.shop = shop;
        this.products = products;
        this.onExit = onExit;
        this.onView = onView;
        this.onStock = onStock;
        this.options = options;
        document.body.classList.add('is-shop');
        this.root = document.createElement('div');
        this.root.className = 'shop-ui';
        this.root.innerHTML = `<header class="shop-ui__header"><div><small>HUGUANG ONE · ${esc(shop.subtitle)}</small><h2>${esc(shop.name)}</h2><p>${esc(shop.function)}</p></div><div class="shop-ui__actions"><span class="shop-ui__status">● ${status.label} · ${status.hours}</span><button data-catalog type="button">商品目录</button><button data-view type="button">第一 / 第三人称</button><button data-cart type="button">跨店购物车 <b>0</b></button><button data-exit type="button">退出商铺 Esc</button></div></header><section class="shop-ui__catalog" hidden><h3>店内商品</h3><label><span>搜索商品</span><input type="search" placeholder="名称或分类" aria-label="搜索商品"></label><div class="catalog-list"></div></section><section class="shop-ui__product" hidden></section><section class="shop-ui__cart" hidden></section><div class="shop-ui__toast" aria-live="polite"></div><div class="shop-ui__hint">WASD / 方向键移动 · 拖动环顾 · V 切换视角 · 点击商品 · 走出门口或 Esc 返回社区</div>`;
        document.body.append(this.root);
        this.productPanel = this.root.querySelector('.shop-ui__product');
        this.cartPanel = this.root.querySelector('.shop-ui__cart');
        this.catalogue = this.root.querySelector('.shop-ui__catalog');
        this.badge = this.root.querySelector('[data-cart] b');
        this.toastEl = this.root.querySelector('.shop-ui__toast');
        this.root.addEventListener('click', this.onClick);
        this.root.querySelector('input')?.addEventListener('input', this.renderCatalog);
        this.unsubscribe = commerce.subscribe(this.onCommerce);
        this.stockSignature = this.signature();
        this.injectStyle();
        this.onCommerce();
        this.renderCatalog();
    }
    injectStyle() {
        if (document.getElementById('shop-ui-style'))
            return;
        const s = document.createElement('style');
        s.id = 'shop-ui-style';
        s.textContent = `
 .shop-ui{position:fixed;inset:0;z-index:90;pointer-events:none;color:#eaece3;font:13px "Microsoft YaHei",system-ui,sans-serif}.shop-ui button{font:inherit;cursor:pointer}.shop-ui button:disabled{opacity:.4;cursor:not-allowed}.shop-ui__header{pointer-events:auto;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:18px 26px;background:linear-gradient(#142820f5,#142820d9);border-bottom:1px solid #b99a5a77}.shop-ui__header h2{font-size:24px;font-weight:500;margin:3px 0}.shop-ui__header small{font-size:9px;letter-spacing:.15em;color:#bca475}.shop-ui__header p{font-size:11px;color:#aebfb1;margin:0}.shop-ui__actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.shop-ui button{border:1px solid #ad965c77;color:#e4d6b5;background:#29463af0;padding:9px 12px}.shop-ui button:hover{background:#47634af0}.shop-ui__status{font-size:11px;color:#bed3ad;margin-right:10px}.shop-ui [data-exit]{color:#e5bda3}.shop-ui__product,.shop-ui__cart,.shop-ui__catalog{pointer-events:auto;position:fixed;background:#14281ff5;border:1px solid #bda05a88;box-shadow:0 12px 40px #0006;padding:20px;max-height:78vh;overflow:auto}.shop-ui__product{right:22px;bottom:22px;width:350px}.shop-ui__product img{width:100%;height:175px;object-fit:contain;background:#e9e4d8;border-radius:4px;margin-bottom:13px}.shop-ui__product h3{font-size:21px;margin:3px 0}.shop-ui__product p{font-size:12px;line-height:1.7;color:#cbd4c8}.shop-ui__product .sub{font-size:10px;color:#b9a274}.shop-ui__product .price{font-size:25px;color:#e0c58a;margin:10px 0}.shop-ui__product .btnrow{display:flex;gap:8px;flex-wrap:wrap}.shop-ui__product .btnrow button{flex:1}.shop-ui__product .stock{color:#c0d5b2}.shop-ui__cart{right:22px;top:108px;width:390px}.shop-ui__cart h3,.shop-ui__catalog h3{margin:0 0 14px;font-weight:500;font-size:19px}.cart-line{display:grid;grid-template-columns:1fr auto;gap:9px;padding:12px 0;border-bottom:1px solid #ffffff18}.cart-line small{display:block;color:#a7baaa;font-size:11px;line-height:1.6}.qty{display:flex;align-items:center;gap:8px;margin-top:7px}.qty button{padding:3px 9px}.qty .remove{font-size:10px;margin-left:9px}.cart-total{display:flex;justify-content:space-between;margin:19px 0;color:#e3c88a;font-size:17px}.checkout{width:100%;padding:13px!important}.shop-ui__catalog{left:22px;top:108px;width:320px}.shop-ui__catalog label span{display:none}.shop-ui__catalog input{width:100%;padding:10px;background:#e9ebdf;color:#253e30;border:0;font:inherit;margin-bottom:10px}.catalog-list button{width:100%;text-align:left;margin:3px 0;display:flex;justify-content:space-between;gap:12px;background:#253e32}.catalog-list small{color:#a7bea9}.shop-ui__hint{position:fixed;bottom:20px;left:24px;font-size:11px;color:#d3d7c9;background:#1c3028c9;padding:8px 11px}.shop-ui__toast{position:fixed;bottom:80px;left:50%;transform:translateX(-50%);padding:11px 18px;background:#173325f5;border:1px solid #bfa27399;opacity:0;transition:opacity .2s;max-width:80vw}.shop-ui__toast.is-on{opacity:1}.shop-ui section[hidden]{display:none}.receipt p{line-height:1.9}.receipt small{color:#a7bba9}body.is-shop .brand,body.is-shop .toolbar,body.is-shop .panel,body.is-shop .walkbar,body.is-shop .tourbar,body.is-shop .hint{display:none!important}@media(max-width:820px){.shop-ui__header{padding:12px;flex-direction:column;align-items:flex-start;gap:8px}.shop-ui__status{display:none}.shop-ui__actions{gap:5px}.shop-ui__actions button{padding:7px;font-size:11px}.shop-ui__product,.shop-ui__cart,.shop-ui__catalog{right:10px;left:auto;width:min(350px,calc(100vw - 20px));max-height:65vh}.shop-ui__cart,.shop-ui__catalog{top:150px}.shop-ui__hint{display:none}}
 `;
        document.head.append(s);
    }
    get productList() { return this.products; }
    get cartTotal() { return commerce.total; }
    get cartCount() { return commerce.count; }
    signature() { return this.products.map(p => p.id + ':' + p.stock).join('|'); }
    onCommerce = () => { this.badge.textContent = String(commerce.count); const sig = this.signature(); if (sig !== this.stockSignature) {
        this.stockSignature = sig;
        this.onStock(this.products);
        if (this.selected)
            this.renderProduct();
        this.renderCatalog();
    } if (!this.cartPanel.hidden)
        this.renderCart(); };
    selectProduct(product, placementId) { this.selected = product; this.placement = placementId; this.options.select?.(product.id, placementId); this.productPanel.hidden = false; this.renderProduct(); }
    renderProduct() { const p = this.selected; if (!p)
        return; let preview = ''; try {
        preview = this.options.preview?.(p) ?? '';
    }
    catch {
        preview = '';
    } this.productPanel.innerHTML = `${preview ? `<img src="${preview}" alt="${esc(p.name)}三维模型">` : ''}<div class="sub">${esc(shopName(p.shopId))} · ${esc(p.category)}</div><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="price">¥ ${p.price.toFixed(2)}</div><p class="stock">库存：<span data-stock>${p.stock}</span> 件</p><p class="sub">商品编号 ${esc(p.id)}</p><div class="btnrow"><button data-add ${p.stock ? '' : 'disabled'}>加入购物车</button><button data-buy ${p.stock ? '' : 'disabled'}>立即购买</button></div><div class="btnrow"><button data-inspect>近看模型</button><button data-close>关闭详情</button></div>`; }
    renderCatalog = () => { const q = this.root.querySelector('input')?.value.trim() ?? ''; const items = this.products.filter(p => (p.name + p.category).includes(q)); this.catalogue.querySelector('.catalog-list').innerHTML = items.map(p => `<button data-product="${esc(p.id)}"><span>${esc(p.name)}<small>${esc(p.category)} · 库存 ${p.stock}</small></span><b>¥${p.price.toFixed(2)}</b></button>`).join(''); };
    openCart() { this.cartPanel.hidden = false; this.renderCart(); }
    renderCart() { if (!commerce.cart.length) {
        this.cartPanel.innerHTML = '<h3>跨店购物车</h3><p>购物车为空。可以到不同商铺挑选商品，退出商铺后仍会保留。</p><button data-cart-close>继续选购</button>';
        return;
    } const rows = commerce.cart.map(l => `<div class="cart-line" data-line="${l.key}"><div><b>${esc(l.product.name)}</b><small>${esc(shopName(l.product.shopId))} · ¥${l.product.price.toFixed(2)} · 库存 ${l.product.stock}</small><div class="qty"><button data-minus="${l.key}">−</button><span>${l.qty}</span><button data-plus="${l.key}" ${l.qty >= l.product.stock ? 'disabled' : ''}>+</button><button class="remove" data-remove="${l.key}">删除</button></div></div><b>¥${(l.product.price * l.qty).toFixed(2)}</b></div>`).join(''); this.cartPanel.innerHTML = `<h3>跨店购物车 · ${commerce.count} 件</h3>${rows}<div class="cart-total"><span>合计</span><b>¥${commerce.total.toFixed(2)}</b></div><button class="checkout" data-checkout>模拟结算</button><p style="font-size:11px;color:#9caf9d">演示交易，不接入真实支付。</p>`; }
    receipt(o) { this.cartPanel.hidden = false; this.cartPanel.innerHTML = `<div class="receipt"><h3>模拟购买成功</h3><p>订单编号：<b>${o.id}</b><br>下单时间：${o.at}<br>合计：<b>¥${o.total.toFixed(2)}</b></p>${o.items.map(i => `<p>${esc(i.name)} × ${i.qty}<br><small>${esc(shopName(i.shopId))}</small></p>`).join('')}<p>库存已更新。演示交易，不接入真实支付。</p><button data-cart-close>继续选购</button></div>`; this.toast('购买成功 · 模拟库存已更新'); }
    onClick = (event) => {
        const b = event.target.closest('button');
        if (!b)
            return;
        try {
            if (b.hasAttribute('data-exit')) {
                this.close();
                return;
            }
            if (b.hasAttribute('data-view')) {
                this.onView();
                return;
            }
            if (b.hasAttribute('data-catalog')) {
                this.catalogue.hidden = !this.catalogue.hidden;
                return;
            }
            if (b.hasAttribute('data-cart')) {
                this.cartPanel.hidden ? this.openCart() : this.cartPanel.hidden = true;
                return;
            }
            if (b.hasAttribute('data-cart-close')) {
                this.cartPanel.hidden = true;
                return;
            }
            if (b.dataset.product) {
                const p = this.products.find(p => p.id === b.dataset.product);
                if (p)
                    this.selectProduct(p);
                return;
            }
            if (b.hasAttribute('data-add') && this.selected) {
                commerce.add(this.selected);
                this.toast(this.selected.name + ' 已加入跨店购物车');
                return;
            }
            if (b.hasAttribute('data-buy') && this.selected) {
                this.receipt(commerce.buyOne(this.selected));
                return;
            }
            if (b.hasAttribute('data-checkout')) {
                this.receipt(commerce.purchase());
                return;
            }
            if (b.hasAttribute('data-close')) {
                this.productPanel.hidden = true;
                this.selected = null;
                this.placement = undefined;
                this.options.deselect?.();
                return;
            }
            if (b.hasAttribute('data-inspect') && this.selected) {
                this.options.inspect?.(this.selected.id);
                return;
            }
            const key = b.dataset.plus ?? b.dataset.minus ?? b.dataset.remove;
            if (key) {
                const line = commerce.cart.find(l => l.key === key);
                if (!line)
                    return;
                if (b.dataset.remove)
                    commerce.remove(key);
                else
                    commerce.setQuantity(key, line.qty + (b.dataset.plus ? 1 : -1));
            }
        }
        catch (e) {
            this.toast(e instanceof Error ? e.message : '操作失败');
        }
    };
    toast(text) { this.toastEl.textContent = text; this.toastEl.classList.add('is-on'); if (this.timer)
        window.clearTimeout(this.timer); this.timer = window.setTimeout(() => this.toastEl.classList.remove('is-on'), 1800); }
    state() { return { shop: this.shop.id, products: this.products.length, ...commerce.state(), selected: this.selected?.id ?? null, placement: this.placement }; }
    close() { this.dispose(); this.onExit(); }
    dispose() { if (this.closed)
        return; this.closed = true; this.unsubscribe(); if (this.timer)
        window.clearTimeout(this.timer); this.root.removeEventListener('click', this.onClick); this.root.querySelector('input')?.removeEventListener('input', this.renderCatalog); this.root.remove(); document.body.classList.remove('is-shop'); }
}
