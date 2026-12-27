export function validateRecord(record) {
    const errors = [];
    if (!record.id)
        errors.push('missing id');
    if (!record.type)
        errors.push(`${record.id}: missing type`);
    if (!(record.area > 0))
        errors.push(`${record.id}: invalid area`);
    if (!(record.totalPrice > 0))
        errors.push(`${record.id}: invalid totalPrice`);
    if (!(record.unitPrice > 0))
        errors.push(`${record.id}: invalid unitPrice`);
    if (!Number.isFinite(record.x) || !Number.isFinite(record.z))
        errors.push(`${record.id}: invalid position`);
    if (record.floorPlans.length === 0)
        errors.push(`${record.id}: missing floorPlans`);
    if (record.facilities.length === 0)
        errors.push(`${record.id}: missing facilities`);
    return errors;
}
