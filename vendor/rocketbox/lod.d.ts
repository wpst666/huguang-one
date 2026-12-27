import { type Camera, type Object3D } from 'three';
type LodTarget = Object3D | {
    readonly scene: Object3D;
};
export interface AvatarLodDistances {
    /** Beyond this distance (world units, metres for these avatars) the low level shows. */
    low: number;
    /**
     * A band around `low`, as a fraction of it, inside which the level does not
     * change, so an avatar at the threshold does not flicker. Default 0.1;
     * clamped to 0 to 0.9.
     */
    hysteresis?: number;
}
/**
 * Shows the `mid` or `low` copy of an avatar by its distance to the camera,
 * and hides the other. Call it each frame (or less often); it returns the
 * level showing. The near copy may be any level (`high`, `full`) loaded into
 * the `mid` slot; the function only switches between the two it is given. `avatar` is what the distance is measured to: usually the
 * group both copies sit in, or the mid copy itself.
 *
 * Both copies keep their own skeleton: animate both, or the shown one.
 *
 * It sets `visible` on the two copies every call, so to hide the avatar, hide
 * the group they sit in, not the copies. Throws when the distance is negative
 * or NaN; `Infinity` keeps the near copy.
 */
export declare function avatarLod(camera: Camera, avatar: LodTarget, levels: {
    mid: LodTarget;
    low: LodTarget;
}, distances: AvatarLodDistances | number): 'mid' | 'low';
export {};
//# sourceMappingURL=lod.d.ts.map