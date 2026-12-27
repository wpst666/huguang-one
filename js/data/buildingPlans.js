const P = (id, floors, opts) => ({
    id,
    floors,
    pool: opts.pool,
    garden: opts.garden,
    extraFloor: opts.extraFloor,
    floorsProgram: opts.program ?? {},
});
export const BUILDING_PLANS = {
    'A-01': P('A-01', ['B1', '1F', '2F', '3F'], {
        pool: true,
        garden: true,
        program: {
            '1F': { rename: { 家庭厅: '客房', 书房: '车库' } },
            '2F': { rename: { 儿童房: '家庭休闲', 走廊: '衣帽间' } },
            '3F': { rename: { 茶室: '书房' } },
        },
    }),
    'A-02': P('A-02', ['B1', '1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 家庭厅: '茶室', 书房: '客房' } },
            '2F': { rename: { 儿童房: '书房', 走廊: '休闲空间' } },
        },
    }),
    'A-03': P('A-03', ['B1', '1F', '2F', '3F'], {
        pool: true,
        garden: false,
        program: {
            '1F': { rename: { 家庭厅: '客房' } },
            '2F': { rename: { 儿童房: '次卧', 走廊: '走廊' } },
            '3F': { rename: { 茶室: '书房' } },
        },
    }),
    'A-04': P('A-04', ['B1', '1F', '2F'], {
        pool: false,
        garden: false,
        program: {
            '1F': { rename: { 家庭厅: '客房', 书房: '车库' } },
            '2F': { rename: { 儿童房: '次卧', 走廊: '书房' } },
        },
    }),
    'B-01': P('B-01', ['B1', '1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 餐厅: '茶室', 厨房: '开放式厨房' } },
            '2F': { rename: { 衣帽间: '书房', 主卫: '卫生间' } },
        },
    }),
    'B-02': P('B-02', ['B1', '1F', '2F', '3F'], {
        pool: true,
        garden: true,
        extraFloor: true,
        program: {
            '1F': { rename: { 玄关: '门厅' } },
            '2F': { rename: { 衣帽间: '家庭休闲' } },
            '3F': { rename: { 主卧: '休闲室', 主卫: '书房', 衣帽间: '客卧', 次卧: '卫生间', 卫生间: '卫生间', 阳台: '露台' }, remove: ['次卧'] },
        },
    }),
    'B-03': P('B-03', ['B1', '1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 客厅: '家庭客厅', 餐厅: '独立餐厅' } },
            '2F': { rename: { 衣帽间: '衣柜空间' } },
        },
    }),
    'B-04': P('B-04', ['B1', '1F', '2F', '3F'], {
        pool: true,
        garden: false,
        extraFloor: true,
        program: {
            '1F': { rename: { 玄关: '门厅', 餐厅: '独立餐厅' } },
            '2F': { rename: { 衣帽间: '休闲空间' } },
            '3F': { rename: { 主卧: '书房', 主卫: '卫生间', 衣帽间: '休闲室', 次卧: '客卧', 阳台: '露台' }, remove: ['卫生间'] },
        },
    }),
    'B-05': P('B-05', ['B1', '1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 玄关: '入户', 厨房: '开放式厨房' } },
            '2F': { rename: { 衣帽间: '书房', 主卫: '卫生间' } },
        },
    }),
    'B-06': P('B-06', ['B1', '1F', '2F', '3F'], {
        pool: true,
        garden: true,
        extraFloor: true,
        program: {
            '1F': { rename: { 餐厅: '家庭餐厅' } },
            '2F': { rename: { 衣帽间: '家庭休闲厅' } },
            '3F': { rename: { 主卧: '书房', 主卫: '卫生间', 衣帽间: '休闲室', 次卧: '多功能活动空间', 阳台: '露台' } },
        },
    }),
    'C-01': P('C-01', ['1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 餐厅: '茶室', 玄关: '中式玄关' } },
            '2F': { rename: { 衣帽间: '书房', 阳台: '观景阳台' } },
        },
    }),
    'C-02': P('C-02', ['1F', '2F', '3F'], {
        pool: false,
        garden: false,
        extraFloor: true,
        program: {
            '1F': { rename: { 客厅: '弧形客厅', 玄关: '入户' } },
            '2F': { rename: { 衣帽间: '休闲区', 阳台: '弧形阳台' } },
            '3F': { rename: { 主卧: '书房', 主卫: '卫生间', 衣帽间: '休闲室', 次卧: '客卧', 阳台: '露台' }, remove: ['卫生间'] },
        },
    }),
    'C-03': P('C-03', ['1F', '2F'], {
        pool: false,
        garden: true,
        program: {
            '1F': { rename: { 厨房: '厨房' } },
            '2F': { rename: { 衣帽间: '书房', 阳台: '木质阳台' } },
        },
    }),
    'C-04': P('C-04', ['1F', '2F', '3F'], {
        pool: false,
        garden: false,
        extraFloor: true,
        program: {
            '1F': { rename: { 玄关: '工业玄关' } },
            '2F': { rename: { 衣帽间: '书房' } },
            '3F': { rename: { 主卧: '工作室', 主卫: '卫生间', 衣帽间: '休闲室', 次卧: '客卧', 阳台: '露台' }, remove: ['卫生间'] },
        },
    }),
    'C-05': P('C-05', ['1F', '2F', '3F'], {
        pool: true,
        garden: false,
        extraFloor: true,
        program: {
            '1F': { rename: { 玄关: '门厅', 客厅: '大型客厅' } },
            '2F': { rename: { 衣帽间: '衣帽间', 次卧: '次卧' } },
            '3F': { rename: { 主卧: '书房', 主卫: '卫生间', 衣帽间: '私人休闲厅', 次卧: '客卧', 阳台: '露台' }, remove: ['卫生间'] },
        },
    }),
    'C-06': P('C-06', ['1F', '2F'], {
        pool: true,
        garden: true,
        program: {
            '1F': { rename: { 客厅: '家庭客厅' } },
            '2F': { rename: { 衣帽间: '书房', 次卧: '儿童房', 阳台: '阳台' } },
        },
    }),
};
export function planOf(id) {
    return BUILDING_PLANS[id] ?? BUILDING_PLANS['A-01'];
}
