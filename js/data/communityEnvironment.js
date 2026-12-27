/** 社区商业与生活配套规划（基于现有 16 栋坐标、道路和入口计算，不移动住宅） */
export const COMMUNITY_NAME = '湖光壹号';
/** 商业中心放在入口西侧空地：x[-63,-29], z[120.5,135.5]，不压 A-01（-18,40）和入口广场 */
export const COMMERCIAL = {
    x: -46,
    z: 128,
    w: 34,
    d: 15,
    h: 9.2,
};
export const CONVENIENCE = { x: 56, z: 137, w: 10, d: 6.5, h: 4.6 };
export const SERVICE_CENTER = { x: 224, z: -75, w: 10, d: 7, h: 4.4 };
export const COMMUNITY_PLACES = [
    { id: 'commercial', name: '社区商业中心', subtitle: 'COMMUNITY MARKET', x: COMMERCIAL.x, z: COMMERCIAL.z, w: COMMERCIAL.w, d: COMMERCIAL.d, h: COMMERCIAL.h, kind: 'commercial' },
    { id: 'convenience', name: '悦境便利店', subtitle: '24H CONVENIENCE', x: CONVENIENCE.x, z: CONVENIENCE.z, w: CONVENIENCE.w, d: CONVENIENCE.d, h: CONVENIENCE.h, kind: 'retail' },
    { id: 'service', name: '社区服务中心', subtitle: 'COMMUNITY SERVICE', x: SERVICE_CENTER.x, z: SERVICE_CENTER.z, w: SERVICE_CENTER.w, d: SERVICE_CENTER.d, h: SERVICE_CENTER.h, kind: 'service' },
    { id: 'property', name: '物业服务处', subtitle: 'PROPERTY OFFICE', x: -235.6, z: -197.6, w: 5.2, d: 4.4, h: 3.6, kind: 'service' },
    { id: 'plaza', name: '中央休闲广场', subtitle: 'CENTRAL PLAZA', x: 5, z: 88, w: 26, d: 26, h: 2, kind: 'plaza' },
    { id: 'parking', name: '公共停车区', subtitle: 'PUBLIC PARKING', x: -205, z: -178, w: 30, d: 18, h: 1, kind: 'parking' },
    { id: 'entrance', name: '南侧主入口', subtitle: COMMUNITY_NAME, x: 35, z: -193, w: 20, d: 8, h: 6, kind: 'entrance' },
];
/** 商业中心一层 6 个独立门面，总宽 34m */
export const COMMERCIAL_SHOPS = [
    { id: 'supermarket', name: '悦境精品超市', subtitle: 'SELECT MARKET', width: 9.0, interior: 'supermarket' },
    { id: 'cafe', name: '湖畔咖啡', subtitle: 'LAKESIDE COFFEE', width: 5.0, interior: 'cafe' },
    { id: 'restaurant', name: '悦境餐厅', subtitle: 'DINING ROOM', width: 6.0, interior: 'restaurant' },
    { id: 'bakery', name: '麦香烘焙', subtitle: 'BAKERY', width: 4.5, interior: 'bakery' },
    { id: 'pharmacy', name: '社区药店', subtitle: 'PHARMACY', width: 4.5, interior: 'pharmacy' },
    { id: 'life', name: '生活服务', subtitle: 'DAILY SERVICE', width: 5.0, interior: 'life' },
];
/** 新增商业支路：从入口广场西缘接到商业中心前场 */
export const COMMERCIAL_ROAD = { id: 'commercial-spur', from: [-18, 142], to: [-66, 142], width: 7 };
export const CONVENIENCE_PATH = { id: 'convenience-path', from: [28, 140], to: [50, 140], width: 4.5 };
export const SERVICE_PATH = { id: 'service-path', from: [-24, 142], to: [-24, 114], width: 3.5 };
