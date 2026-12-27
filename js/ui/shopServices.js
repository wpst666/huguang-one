export function shopProfile(f) {
    const intro = { coffee: '通透玻璃咖啡屋连接户外露台，提供日常咖啡与邻里会客空间。', market: '以宽敞购物入口和分区陈列服务社区日常采购，后场设置独立收货区。', tea: '围合茶庭与木格栅创造安静的东方会客空间。', book: '双层通高阅读立面连接书架、文创橱窗与独立阅读角。', bakery: '坡屋顶下的暖木面包坊，展示橱窗呈现每日烘焙。', flower: '花艺工作室、温室展廊及户外花架组成开放花园商店。', pet: '为宠物家庭提供用品选购、洗护预约和休息饮水服务。', health: '社区基础健康咨询、健康管理与预约服务空间。', parcel: '智能寄存柜与独立取件入口分流收发件人群。', laundry: '透明洗护展示区与独立收送台提供衣物护理。', police: '独立公共服务塔楼与清晰入口提供社区警务咨询。', service: '独立接待前厅与咨询窗口，为业主、访客和后勤人员提供服务。', food: '室内轻食餐厅与户外餐桌共同形成社区餐饮会客节点。' };
    return { area: Math.round(f.w * f.d * (f.kind === 'book' ? 1.45 : .86)), intro: f.id === 'c3-culture' ? '文化展示橱窗与邻里活动空间，提供展览、交流和社区文化服务。' : f.kind === 'market' && f.id !== 'b1-market' ? '通透的社区便利商店，提供日常百货、食品与饮品分类快购。' : intro[f.kind], hours: f.kind === 'parcel' ? '自助取件 24 小时' : '每日 08:00–21:00' };
}
export function mountShopServices(card, f) {
    const section = document.createElement('section');
    section.className = 'shop-services';
    section.dataset.shop = f.id;
    const title = document.createElement('h3');
    title.textContent = '服务内容';
    section.append(title);
    const tabs = document.createElement('div');
    tabs.className = 'service-tabs';
    tabs.setAttribute('role', 'tablist');
    section.append(tabs);
    const content = document.createElement('div');
    content.className = 'service-content';
    content.setAttribute('aria-live', 'polite');
    section.append(content);
    const status = document.createElement('p');
    status.className = 'service-status';
    status.setAttribute('role', 'status');
    section.append(status);
    const button = (text, action) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = action; return b; };
    const showList = (heading, items, action = '选择') => { content.replaceChildren(); const h = document.createElement('p'); h.textContent = heading; content.append(h); for (const item of items) {
        const row = document.createElement('div');
        row.className = 'service-row';
        const name = document.createElement('span');
        name.textContent = item;
        row.append(name, button(action, () => { status.textContent = `已选择「${item}」 · 演示服务已加入本次清单`; row.dataset.selected = 'true'; }));
        content.append(row);
    } };
    const groups = { coffee: ['咖啡菜单', '露台座位'], market: ['生鲜食品', '日用百货', '饮品零食'], book: ['阅读空间', '图书文创'], pet: ['宠物用品', '洗护服务'], parcel: ['自助取件', '寄件服务'], health: ['健康咨询', '健康预约'], tea: ['茶饮品鉴', '庭院雅座'], flower: ['鲜花花束', '花艺课程'], bakery: ['每日烘焙', '下午茶'], laundry: ['衣物护理', '上门收送'], police: ['警务咨询', '服务时间'], service: ['服务办理', '来访预约'], food: ['轻食菜单', '用餐座位'] };
    const render = (label) => {
        status.textContent = '';
        for (const b of Array.from(tabs.children))
            b.setAttribute('aria-selected', String(b.textContent === label));
        if (f.kind === 'parcel' && label === '自助取件') {
            content.replaceChildren();
            const p = document.createElement('p');
            p.textContent = '演示取件码：123456。输入后可查看柜门和取件进度。';
            const input = document.createElement('input');
            input.type = 'text';
            input.inputMode = 'numeric';
            input.maxLength = 6;
            input.placeholder = '请输入六位取件码';
            input.setAttribute('aria-label', '取件码');
            const take = button('查询包裹', () => { status.textContent = input.value === '123456' ? 'A 区 08 号柜 · 包裹待取。点击开柜完成演示取件。' : '未找到包裹，请核对六位演示取件码。'; if (input.value === '123456') {
                const open = button('打开 A08 柜门', () => { status.textContent = 'A08 柜门已打开 · 本次演示取件完成'; open.disabled = true; });
                content.append(open);
                take.disabled = true;
            } });
            content.append(p, input, take);
        }
        else if (label.includes('座位') || label.includes('雅座') || label === '阅读空间')
            showList('选择空间并加入本次清单', label === '阅读空间' ? ['静读窗边 · 2 人', '共享长桌 · 4 人', '亲子阅读角 · 3 人'] : ['露台双人席 · 09:00', '庭院会客席 · 14:00', '室内四人席 · 16:00'], '预留');
        else if (label.includes('预约') || label.includes('洗护') || label.includes('课程') || label === '健康咨询')
            showList('选择服务时段（演示）', ['今日 10:00 · ' + label, '今日 14:30 · ' + label, '明日 09:30 · ' + label], '预约');
        else {
            const catalog = { '咖啡菜单': ['美式咖啡 · ¥28', '拿铁 · ¥32', '手冲单品 · ¥42'], '生鲜食品': ['当季水果', '蔬菜鲜食', '乳品鸡蛋'], '日用百货': ['居家清洁', '个人护理', '纸品日用'], '饮品零食': ['矿泉水与饮品', '坚果与饼干'], '图书文创': ['文学艺术', '建筑与生活', '东方文创'], '宠物用品': ['宠物主粮', '户外牵引', '宠物玩具'], '鲜花花束': ['季节花束', '绿植盆栽'], '每日烘焙': ['可颂 · ¥18', '酸种吐司 · ¥36'], '茶饮品鉴': ['龙井清茶', '乌龙品鉴'], '轻食菜单': ['时蔬沙拉 · ¥38', '三明治 · ¥32'] };
            showList(label, catalog[label] ?? [label + ' · 咨询', label + ' · 登记']);
        }
    };
    for (const label of groups[f.kind] ?? ['服务咨询']) {
        const b = button(label, () => render(label));
        b.setAttribute('role', 'tab');
        tabs.append(b);
    }
    card.append(section);
    render(groups[f.kind]?.[0] ?? '服务咨询');
}
