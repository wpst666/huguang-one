import { CATALOGS } from './shopCatalogBase.js';
import { SITE_FACILITIES } from '../config/siteLayout.js';
const item = (id, name, category, model, price, stock = 24, color = 0x8a7659, accent = 0xe6d6b7) => ({ id, name, category, model, price, stock, color, accent, description: `${name}，${category}精选。商品、服务与库存仅用于本数字沙盘模拟体验。` });
const all = new Map(Object.values(CATALOGS).flat().map(p => [p.id, { ...p }]));
const add = (p) => { all.set(p.id, p); return p.id; };
for (const p of [
    item('coffee-espresso', '意式浓缩', '咖啡', 'cup', 22, 40, 0x604329), item('coffee-mocha', '榛果摩卡', '咖啡', 'cup', 36, 30, 0x9b7050), item('coffee-coldbrew', '冷萃咖啡', '咖啡', 'sealedDrink', 32, 28, 0x684b35),
    item('coffee-machine', '双头意式咖啡机', '咖啡设备', 'coffeeMachine', 12800, 3, 0x394e4a, 0xc6b893), item('coffee-grinder', '定量磨豆机', '咖啡设备', 'grinder', 1680, 5, 0x343f3a), item('coffee-mug', '手作陶瓷杯', '器物', 'cup', 78, 18, 0xc5bc9e), item('coffee-cheesecake', '巴斯克芝士蛋糕', '甜品', 'cake', 32, 18, 0xc8a674), item('coffee-beans-dark', '深焙拼配咖啡豆', '零售', 'box', 98, 22, 0x4c4135),
    item('bakery-toast', '北海道牛乳吐司', '面包', 'toast', 32, 20, 0xcea067), item('bakery-croissant', '法式黄油可颂', '面包', 'croissant', 18, 32, 0xbf8145), item('bakery-eggtart', '葡式蛋挞', '甜品', 'eggTart', 12, 40, 0xd1a05b), item('bakery-pretzel', '碱水结', '面包', 'bread', 16, 26, 0xab6c39), item('bakery-brioche', '布里欧修', '面包', 'bread', 22, 24, 0xcf9656), item('bakery-macarons', '手作马卡龙', '甜品', 'cookie', 38, 16, 0xb39ca0), item('bakery-chocolate', '可可磅蛋糕', '甜品', 'cake', 29, 18, 0x684733), item('bakery-cookie-tin', '奶油曲奇铁盒', '礼盒', 'box', 68, 14, 0x92a9a1),
    item('tea-tin', '桂花乌龙茶罐', '茶叶', 'teaTin', 128, 22, 0x5f7868), item('tea-puer', '陈香普洱茶饼', '茶叶', 'teaTin', 188, 16, 0x8e6846), item('tea-white', '白牡丹白茶', '茶叶', 'teaTin', 158, 18, 0xc4b58c), item('tea-pot', '青瓷西施壶', '茶器', 'teapot', 238, 8, 0x85a79d), item('tea-cup', '白瓷闻香杯', '茶器', 'cup', 68, 22, 0xe7dfce), item('tea-milk', '桂花鲜奶茶', '茶饮', 'sealedDrink', 28, 32, 0xbc9e73), item('tea-fruit', '青柠茉莉冰茶', '茶饮', 'sealedDrink', 26, 30, 0xa1b275), item('tea-cookie', '茶香小酥', '茶点', 'cookie', 28, 20, 0xc4a06c), item('tea-cake', '桂花米糕', '茶点', 'cake', 26, 24, 0xe1d7b8),
    item('food-grain', '烤蔬谷物碗', '轻食', 'salad', 46, 26, 0x7e9d55), item('food-noodle', '菌菇汤面', '热食', 'soup', 42, 22, 0xb0925b), item('food-curry', '南瓜咖喱饭', '热食', 'salad', 45, 24, 0xd6aa55), item('food-toast', '烟熏鸡肉开放三明治', '轻食', 'sandwich', 39, 24, 0xba8b53), item('food-lemon', '柠檬气泡水', '饮品', 'sealedDrink', 18, 40, 0xc4bc73), item('food-dessert', '酸奶水果杯', '甜品', 'yogurt', 24, 28, 0xe2cdb8), item('food-pasta', '番茄意面', '热食', 'salad', 48, 20, 0xc6744e), item('food-chicken', '香草鸡胸餐', '热食', 'salad', 52, 20, 0xa8935d), item('food-tea', '桂花红茶', '饮品', 'cup', 22, 30, 0xa47f51),
    item('flower-hydrangea', '绣球花束', '鲜花', 'flower', 168, 12, 0xa6a8cc, 0x67865a), item('flower-tulip', '奶油郁金香', '鲜花', 'flower', 138, 18, 0xe9d5a4, 0x6a8b5b), item('flower-orchid', '白色蝴蝶兰', '绿植', 'plant', 228, 8, 0xe7e0cf, 0x6b8b5d), item('flower-fern', '波士顿蕨', '绿植', 'plant', 88, 18, 0x6c935a), item('flower-monstera', '龟背竹', '绿植', 'plant', 128, 14, 0x486d4e), item('flower-vase-tall', '釉陶长颈花瓶', '器物', 'vase', 148, 12, 0xb7a78d), item('flower-shears', '花艺修枝剪', '工具', 'toolkit', 58, 20, 0x354b3b), item('flower-course', '花艺体验预约', '服务', 'ticket', 188, 12, 0xd6b3a9),
    item('pet-catfood', '室内猫全价粮', '主粮', 'petFood', 138, 28, 0x80927b), item('pet-treats', '冻干鸡肉零食', '零食', 'petFood', 68, 24, 0xb9a26d), item('pet-cat-tree', '实木猫爬架', '家居', 'catTree', 398, 8, 0xb9a180), item('pet-ball', '耐咬发声球', '玩具', 'petToy', 29, 38, 0x7d9e99), item('pet-blanket', '舒适宠物毯', '家居', 'linen', 88, 16, 0xb59d8e), item('pet-carrier', '便携宠物出行箱', '出行', 'petBed', 228, 10, 0x8d9b8c), item('pet-brush', '圆头护理梳', '护理', 'brush', 48, 24, 0x9da98c), item('pet-shampoo', '温和宠物香波', '护理', 'shampoo', 78, 26, 0xa8b8aa), item('groom-bath', '宠物沐浴预约', '服务', 'ticket', 128, 16, 0x9fbbb6), item('groom-trim', '精细美容修剪', '服务', 'ticket', 198, 12, 0xb3a3bd), item('groom-nail', '指甲护理', '服务', 'ticket', 38, 20, 0xc8b4a0), item('groom-towel', '快干宠物浴巾', '护理', 'linen', 68, 24, 0xc9d6cb), item('groom-dryer', '护理吹风设备说明', '设备', 'toolkit', 0, 10, 0x91a5a6),
    item('laundry-shirt', '衬衫精洗熨烫', '服务', 'shirt', 48, 30, 0xd5e0df), item('laundry-coat', '外套干洗护理', '服务', 'shirt', 88, 18, 0x7c8d92), item('laundry-silk', '真丝衣物护理', '服务', 'linen', 78, 18, 0xb8a7b6), item('laundry-steam', '蒸汽熨烫服务', '服务', 'shirt', 28, 28, 0xd1c4b6), item('laundry-detergent', '中性衣物清洁液', '洗护', 'detergent', 58, 26, 0x8db5b4), item('laundry-bag', '可循环洗衣袋', '洗护', 'linen', 28, 30, 0xb6c9ba), item('laundry-linen', '床品深度清洁', '服务', 'linen', 168, 12, 0xd7d5bd), item('laundry-softener', '衣物柔顺液', '洗护', 'detergent', 48, 20, 0xc0b0cc),
    item('parcel-small', '小号加厚寄件箱', '包装', 'parcel', 6, 80, 0xb28d61), item('parcel-large', '大号加厚寄件箱', '包装', 'parcel', 12, 60, 0xa67e52), item('parcel-mailer', '防水气泡信封', '包装', 'parcel', 5, 80, 0xd1ba8d), item('parcel-tape', '封箱胶带', '耗材', 'stationery', 12, 42, 0xb7975f), item('parcel-marker', '快递记号笔', '耗材', 'stationery', 6, 52, 0x425459), item('parcel-print', '电子面单打印', '服务', 'ticket', 1, 99, 0x93afbb), item('parcel-shipping', '社区寄件预约', '服务', 'ticket', 12, 40, 0x8d9dba), item('parcel-wrap', '易碎品防护包装', '服务', 'parcel', 18, 32, 0xc4b59b), item('parcel-envelope', '商务文件袋', '包装', 'parcel', 4, 60, 0xc6ae8a),
    item('health-pressure', '电子血压计体验', '健康设备', 'bloodPressure', 0, 20, 0xe0e7e0), item('health-firstaid', '家庭急救包', '便民用品', 'medicalKit', 98, 16, 0xf0e5d4, 0x9b524b), item('health-bandage', '应急敷料套装', '便民用品', 'medicalKit', 38, 24, 0xd7dfd7), item('health-record', '居民健康档案服务', '服务', 'book', 0, 60, 0x78978c), item('health-followup', '健康随访预约', '服务', 'ticket', 0, 30, 0x94b8ac), item('health-guide', '社区健康生活手册', '科普', 'book', 0, 50, 0xb6c6b5), item('health-device', '听诊设备展示', '健康设备', 'stethoscope', 0, 10, 0x365e61), item('health-care', '家庭护理咨询', '服务', 'ticket', 0, 24, 0xabc1b7),
    item('police-safety', '居家安全手册', '科普', 'book', 0, 60, 0x536f89), item('police-map', '社区联络图册', '科普', 'map', 0, 60, 0x9eada3), item('police-firstaid', '应急物资体验包', '安全体验', 'safetyKit', 0, 20, 0x8fa099), item('police-visit', '安全咨询预约', '服务', 'ticket', 0, 30, 0x536c83), item('police-lost', '失物登记受理', '服务', 'ticket', 0, 99, 0xc4d2d4), item('police-fraud', '防骗知识读本', '科普', 'book', 0, 50, 0x7c929b), item('police-reflector', '反光安全用品', '便民用品', 'safetyKit', 0, 40, 0xc2b77b), item('police-notebook', '社区联络便签', '便民用品', 'stationery', 0, 50, 0xb9c6d0),
    item('visitor-guide', '湖光社区导览册', '导览', 'book', 0, 80, 0x688c77), item('visitor-map', '湖畔步行地图', '导览', 'map', 0, 80, 0xd2c59f), item('visitor-tour', '社区讲解预约', '服务', 'ticket', 0, 24, 0xb39c70), item('visitor-culture', '园林文化明信片', '文创', 'stationery', 28, 32, 0xb99b7f), item('visitor-mug', '湖光纪念杯', '文创', 'cup', 68, 22, 0xa8b4a1), item('visitor-gift', '湖光纪念礼盒', '文创', 'gift', 128, 16, 0x8a7659), item('visitor-book', '城市生活读本', '文化', 'book', 58, 24, 0xa99573), item('visitor-reservation', '访客接待预约', '服务', 'ticket', 0, 40, 0x99b4a5),
    item('property-clean', '居家保洁预约', '服务', 'ticket', 128, 20, 0x99b9b0), item('property-garden', '庭园养护预约', '服务', 'plant', 168, 16, 0x739169), item('property-key', '门禁卡服务', '服务', 'ticket', 20, 40, 0xb09b75), item('property-tools', '家庭维修工具套件', '便民用品', 'toolkit', 128, 16, 0x7f9184), item('property-guide', '业主服务手册', '服务', 'book', 0, 80, 0xa1b29b), item('property-water', '用水维护预约', '服务', 'ticket', 0, 30, 0x8faeb3), item('property-inspect', '居家巡检预约', '服务', 'ticket', 68, 20, 0xc0b08c), item('property-umbrella', '便民借用登记', '服务', 'ticket', 0, 40, 0x8d9b82),
    item('logistics-tools', '物业维护工具箱', '维护', 'toolkit', 0, 16, 0x8a9c88), item('logistics-parts', '公共设施配件包', '维护', 'toolkit', 0, 24, 0x999b8d), item('logistics-sign', '维护导视用品', '维护', 'safetyKit', 0, 30, 0xc4b075), item('logistics-clean', '公共区域清洁预约', '服务', 'detergent', 0, 40, 0x8faeaa), item('logistics-garden', '绿地养护服务', '服务', 'plant', 0, 30, 0x71876b), item('logistics-repair', '设施维护登记', '服务', 'ticket', 0, 60, 0xa99b78), item('logistics-manual', '设施维保手册', '维护', 'book', 0, 30, 0x788c7e), item('logistics-record', '公共物资领用登记', '服务', 'ticket', 0, 60, 0xbdb391),
    item('culture-ceramic', '东方手作花器', '文创', 'vase', 168, 14, 0xb99c80), item('culture-notebook', '节气手账', '文创', 'book', 58, 28, 0xb49c70), item('culture-poster', '园林艺术折页', '展览', 'map', 38, 22, 0x9a9f8d), item('culture-workshop', '社区艺术工坊预约', '服务', 'ticket', 88, 18, 0xa9b59d), item('culture-teaset', '青瓷茶具', '文创', 'teapot', 228, 10, 0x90ada4), item('culture-plant', '微景观盆栽', '文创', 'plant', 88, 20, 0x739364), item('book-journal', '建筑观察笔记', '文创', 'book', 68, 28, 0xb6a279), item('book-garden', '四季花园图鉴', '园艺', 'book', 118, 18, 0x728c6d), item('book-city', '慢行城市', '生活', 'book', 88, 24, 0x739293), item('book-art', '东方艺术简史', '艺术', 'book', 138, 18, 0x9b7a66), item('book-children', '小小自然探索家', '儿童', 'book', 58, 28, 0xb6ac73), item('book-landscape', '景观与材料', '设计', 'book', 128, 18, 0x7d8f87), item('book-card', '阅读书签套装', '文创', 'stationery', 28, 35, 0xc7b88b),
])
    add(p);
const ids = (key) => CATALOGS[key].map(p => p.id);
const coffee = [...ids('coffee'), 'coffee-espresso', 'coffee-mocha', 'coffee-coldbrew', 'coffee-machine', 'coffee-grinder', 'coffee-mug', 'coffee-cheesecake', 'coffee-beans-dark'];
const bakery = [...ids('bakery'), 'bakery-toast', 'bakery-croissant', 'bakery-eggtart', 'bakery-pretzel', 'bakery-brioche', 'bakery-macarons', 'bakery-chocolate', 'bakery-cookie-tin'];
const flowers = [...ids('flower'), 'flower-hydrangea', 'flower-tulip', 'flower-orchid', 'flower-fern', 'flower-monstera', 'flower-vase-tall', 'flower-shears', 'flower-course'];
const books = [...ids('book'), 'book-journal', 'book-garden', 'book-city', 'book-art', 'book-children', 'book-landscape', 'book-card'];
const curated = {
    'a1-cafe': coffee, 'b4-cafe': [...coffee.filter(id => id !== 'coffee-mocha'), 'tea-milk', 'bakery-eggtart'],
    'a2-shop': ids('market').filter(id => /milk|water|bread|egg|chips|cookie|juice|tea|coffee|tissue|detergent|nuts|yogurt|instant|toothpaste|papercup|bags|candy|cereal|shampoo/.test(id)),
    'b3-shop': ids('market').filter(id => /milk|water|bread|egg|chips|juice|tea|tissue|yogurt|instant|candy|nuts|cereal|clean|cookie|coffee/.test(id)),
    'b1-market': ids('market'), 'a6-bakery': bakery, 'b2-bakery': [...bakery.filter(id => id !== 'bakery-pretzel'), 'coffee-latte', 'coffee-coldbrew'],
    'a3-food': [...ids('food'), 'food-grain', 'food-curry', 'food-lemon', 'food-dessert', 'food-pasta', 'food-chicken', 'food-tea', 'coffee-americano'],
    'b5-food': [...ids('food'), 'food-noodle', 'food-toast', 'food-lemon', 'food-dessert', 'food-chicken', 'food-tea', 'bakery-eggtart', 'tea-fruit'],
    'c1-tea': [...ids('tea'), 'tea-tin', 'tea-puer', 'tea-white', 'tea-pot', 'tea-cup', 'tea-milk', 'tea-fruit', 'tea-cookie', 'tea-cake'],
    'a7-flower': flowers, 'c4-flower': [...flowers.filter(id => id !== 'flower-tulip'), 'culture-ceramic', 'culture-plant'],
    'c2-book': books, 'c3-culture': [...books.slice(0, 8), 'culture-ceramic', 'culture-notebook', 'culture-poster', 'culture-workshop', 'culture-teaset', 'culture-plant'],
    'd1-pet': [...ids('pet'), 'pet-catfood', 'pet-treats', 'pet-cat-tree', 'pet-ball', 'pet-blanket', 'pet-carrier', 'pet-brush', 'pet-shampoo'],
    'd2-groom': ['groom-bath', 'groom-trim', 'groom-nail', 'groom-towel', 'groom-dryer', 'pet-shampoo', 'pet-brush', 'pet-bowl', 'pet-treats', 'pet-toy', 'pet-leash', 'pet-bed'],
    'd3-laundry': [...ids('laundry'), 'laundry-shirt', 'laundry-coat', 'laundry-silk', 'laundry-steam', 'laundry-detergent', 'laundry-bag', 'laundry-linen', 'laundry-softener'],
    'd4-parcel': [...ids('parcel'), 'parcel-small', 'parcel-large', 'parcel-mailer', 'parcel-tape', 'parcel-marker', 'parcel-print', 'parcel-shipping', 'parcel-wrap', 'parcel-envelope'],
    'c5-health': [...ids('health'), 'health-pressure', 'health-firstaid', 'health-bandage', 'health-record', 'health-followup', 'health-guide', 'health-device', 'health-care'],
    'd5-police': [...ids('police'), 'police-safety', 'police-map', 'police-firstaid', 'police-visit', 'police-lost', 'police-fraud', 'police-reflector', 'police-notebook'],
    'a4-visitor': ['service-visit', 'visitor-guide', 'visitor-map', 'visitor-tour', 'visitor-culture', 'visitor-mug', 'visitor-gift', 'visitor-book', 'visitor-reservation', 'culture-ceramic'],
    'a5-property': ['service-repair', 'property-clean', 'property-garden', 'property-key', 'property-tools', 'property-guide', 'property-water', 'property-inspect', 'property-umbrella', 'visitor-map'],
    'd6-logistics': ['logistics-tools', 'logistics-parts', 'logistics-sign', 'logistics-clean', 'logistics-garden', 'logistics-repair', 'logistics-manual', 'logistics-record', 'service-repair', 'property-tools'],
};
const defaults = { bottle: [.09, .27, .09], cup: [.13, .12, .11], bread: [.26, .12, .15], cake: [.16, .13, .16], fruit: [.09, .09, .09], vegetable: [.15, .21, .14], meat: [.30, .08, .23], fish: [.63, .27, .22], shrimp: [.32, .15, .19], book: [.18, .26, .034], box: [.17, .25, .11], rice: [.23, .34, .13], oil: [.13, .30, .12], egg: [.29, .10, .21], cheese: [.16, .12, .15], flower: [.24, .50, .22], pet: [.16, .22, .12], gift: [.23, .20, .18], yogurt: [.09, .14, .09], coffeeMachine: [.90, .62, .55], grinder: [.25, .53, .32], teaTin: [.13, .20, .13], teapot: [.22, .16, .16], sealedDrink: [.09, .19, .09], croissant: [.18, .09, .13], toast: [.22, .23, .14], baguette: [.43, .09, .10], cookie: [.12, .055, .11], eggTart: [.10, .055, .10], soup: [.20, .11, .20], salad: [.26, .10, .24], sandwich: [.18, .14, .12], vase: [.16, .32, .16], plant: [.22, .48, .22], petFood: [.21, .30, .13], petToy: [.11, .10, .10], petBed: [.65, .28, .50], catTree: [.65, 1.28, .55], leash: [.16, .19, .08], bowl: [.16, .065, .16], shampoo: [.10, .23, .08], brush: [.07, .20, .04], shirt: [.29, .40, .05], linen: [.30, .12, .23], parcel: [.25, .18, .20], stationery: [.15, .09, .10], medicalKit: [.25, .17, .14], bloodPressure: [.23, .13, .18], stethoscope: [.18, .28, .05], safetyKit: [.25, .20, .16], toolkit: [.28, .18, .16], map: [.28, .20, .02], ticket: [.18, .12, .015], detergent: [.13, .26, .09], salmon: [.28, .08, .20], squid: [.42, .12, .22] };
const bookEditions = [['园林中的四季', '园艺', 58, 0x74917b], ['东方建筑笔记', '建筑', 88, 0x999477], ['城市与人', '人文', 52, 0xa7a39c], ['湖畔散文集', '文学', 42, 0x7e9195], ['童年的自然课', '亲子', 49, 0xb5b589], ['光影摄影课', '摄影', 79, 0x898898], ['一日一茶', '生活', 68, 0x8eaa93], ['家庭料理', '生活', 56, 0xba9e86], ['山水画入门', '艺术', 76, 0xa4a18a], ['植物图鉴', '自然', 92, 0x6f906f], ['中国诗词选', '文学', 46, 0xa19275], ['儿童星空百科', '亲子', 65, 0x7d91ab], ['室内设计年鉴', '设计', 158, 0x979684], ['时间的纹理', '文学', 48, 0xb29f8e], ['手作陶艺', '艺术', 72, 0xaa8e74], ['周末行旅', '旅行', 68, 0x87a5a1], ['世界经典短篇', '文学', 55, 0x8b929e], ['木作与器物', '设计', 98, 0xb6a38b], ['美术馆漫步', '艺术', 86, 0x9b9f8d], ['亲子共读故事', '亲子', 48, 0xb4a28f]];
for (const [i, row] of bookEditions.entries()) {
    const id = 'book-edition-' + i;
    all.set(id, item(id, row[0], row[1], 'book', row[2], 36, row[3]));
    curated['c2-book'].push(id);
    if (i % 2 === 0)
        curated['c3-culture'].push(id);
}
const inventory = new Map(), products = new Map();
try {
    const saved = JSON.parse(localStorage.getItem('huguang-demo-stock-v2') ?? '{}');
    for (const [k, v] of Object.entries(saved))
        if (typeof v === 'number' && Number.isInteger(v) && v >= 0)
            inventory.set(k, v);
}
catch { /* clean demo inventory */ }
export const productKey = (p) => p.shopId + '/' + p.id;
function adapt(p) { const q = { ...p }; const overrides = { 'coffee-croissant': 'croissant', 'bakery-sourdough': 'toast', 'bakery-baguette': 'baguette', 'bakery-cookie': 'cookie', 'food-salad': 'salad', 'food-sandwich': 'sandwich', 'food-soup': 'soup', 'flower-vase': 'vase', 'flower-plant': 'plant', 'flower-potted': 'plant', 'pet-food': 'petFood', 'pet-toy': 'petToy', 'pet-bed': 'petBed', 'pet-leash': 'leash', 'pet-bowl': 'bowl', 'laundry-wash': 'shirt', 'laundry-quilt': 'linen', 'parcel-pickup': 'parcel', 'health-check': 'bloodPressure', 'health-consult': 'stethoscope', 'police-help': 'ticket', 'service-repair': 'toolkit', 'service-visit': 'map', 'market-salmon': 'salmon', 'market-squid': 'squid', 'market-detergent': 'detergent', 'market-shampoo': 'shampoo' }; q.model = overrides[q.id] ?? q.model; q.variant = q.id.replace(/^(market|coffee|bakery|flower|pet|book|tea|food)-/, ''); return q; }
function section(p) { if (p.model === 'coffeeMachine' || p.model === 'grinder')
    return 'equipment'; if (p.model === 'catTree' || p.model === 'petBed')
    return 'habitat'; if (['fish', 'shrimp', 'salmon', 'squid'].includes(p.model))
    return 'seafood'; if (p.model === 'meat')
    return 'meat'; if (['fruit', 'vegetable'].includes(p.model))
    return 'produce'; if (['book', 'map', 'stationery'].includes(p.model))
    return 'books'; if (['flower', 'vase', 'plant'].includes(p.model))
    return 'flowers'; if (['bread', 'cake', 'croissant', 'toast', 'baguette', 'cookie', 'eggTart'].includes(p.model))
    return 'bakery'; if (p.section === 'yogurt' || p.model === 'yogurt' || p.model === 'cheese')
    return 'cold'; return 'retail'; }
export function productsForShop(f) { return (curated[f.id] ?? []).map(id => { const key = f.id + '/' + id; let p = products.get(key); if (!p) {
    const source = all.get(id);
    if (!source)
        throw new Error('Unknown SKU ' + id);
    const q = adapt(source);
    p = { ...q, shopId: f.id, displayGroup: section(q), dimensions: defaults[q.model] ?? [.18, .22, .12], stock: inventory.get(key) ?? q.stock, interaction: 'available' };
    if (q.variant === 'banana')
        p.dimensions = [.22, .12, .10];
    if (q.variant === 'grapes')
        p.dimensions = [.14, .18, .13];
    if (q.variant === 'carrot')
        p.dimensions = [.10, .25, .10];
    if (q.variant === 'broccoli')
        p.dimensions = [.16, .19, .16];
    products.set(key, p);
    inventory.set(key, p.stock);
} p.stock = inventory.get(key) ?? p.stock; p.interaction = p.stock > 0 ? 'available' : 'sold-out'; return p; }); }
export function findProduct(shopId, id) { const f = SITE_FACILITIES.find(f => f.id === shopId); return f ? productsForShop(f).find(p => p.id === id) : undefined; }
export function consumeStock(shopId, id, qty) { const p = findProduct(shopId, id); if (!p || !Number.isInteger(qty) || qty < 0 || qty > p.stock)
    throw new Error('库存不足'); p.stock -= qty; p.interaction = p.stock ? 'available' : 'sold-out'; inventory.set(productKey(p), p.stock); try {
    localStorage.setItem('huguang-demo-stock-v2', JSON.stringify(Object.fromEntries(inventory)));
}
catch { /* memory inventory remains valid */ } return p.stock; }
export function resetInventory() { inventory.clear(); products.clear(); try {
    localStorage.removeItem('huguang-demo-stock-v2');
}
catch { /* no persistence */ } }
