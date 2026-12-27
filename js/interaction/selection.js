import { BUILDINGS, TYPE_META } from '../data/community.js';
/**
 * 纯状态模型（不含 three / DOM），负责：
 *  - 当前悬停、选中、户型筛选
 *  - 谁能被高亮、谁需要被弱化
 * 第6-7周的"连续点击 / 切换对象 / 面板刷新"问题都在这里收敛。
 */
export class SandboxModel {
    buildings = BUILDINGS;
    hoveredId = null;
    selectedId = null;
    filter = 'ALL';
    get selected() {
        return this.selectedId ? this.buildings.find((b) => b.id === this.selectedId) : undefined;
    }
    get hovered() {
        return this.hoveredId ? this.buildings.find((b) => b.id === this.hoveredId) : undefined;
    }
    get matches() {
        return this.filter === 'ALL' ? this.buildings : this.buildings.filter((b) => b.type === this.filter);
    }
    isDimmed(b) {
        return this.filter !== 'ALL' && b.type !== this.filter;
    }
    select(id) {
        if (this.selectedId === id)
            return false;
        this.selectedId = id;
        return true;
    }
    hover(id) {
        if (this.hoveredId === id)
            return false;
        this.hoveredId = id;
        return true;
    }
    setFilter(filter) {
        if (this.filter === filter)
            return false;
        this.filter = filter;
        return true;
    }
    reset() {
        this.hoveredId = null;
        this.selectedId = null;
        this.filter = 'ALL';
    }
    get filterLabel() {
        if (this.filter === 'ALL')
            return '全部';
        return `${this.filter} 型 · ${TYPE_META[this.filter].name}`;
    }
}
