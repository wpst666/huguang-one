const boxes = [];
export function addCollider(x, z, hw, hd, rot = 0, minY = 0, maxY = 20) {
    if (![x, z, hw, hd, rot, minY, maxY].every(Number.isFinite) || hw <= 0 || hd <= 0)
        throw new Error("Invalid collider");
    boxes.push({ x, z, hw, hd, rot, minY, maxY });
}
/** 以楼栋局部坐标登记（楼栋有旋转时自动换算到世界坐标） */
export function addLocalCollider(building, lx, lz, hw, hd) {
    const cos = Math.cos(building.rotation);
    const sin = Math.sin(building.rotation);
    addCollider(building.x + lx * cos + lz * sin, building.z - lx * sin + lz * cos, hw, hd, building.rotation);
}
export function getColliders() {
    return boxes;
}
