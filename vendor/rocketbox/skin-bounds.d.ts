import { type Object3D } from 'three';
/**
 * Keeps the bounding spheres of an avatar's skinned meshes around its body.
 *
 * three computes a skinned mesh's bounding sphere once, in the pose of the
 * first frame it is drawn, and never again: a clip that carries the pelvis
 * away leaves the sphere behind, and the mesh is culled while it is in view
 * (and missed by a Raycaster). Skinning every vertex again each frame would
 * be exact and far too slow (0.8 ms per avatar and frame, measured), and
 * switching culling off draws every avatar that is off screen. Instead each
 * mesh gets one sphere centred on
 * the anchor bone (the pelvis), as large as the mesh can reach from it in
 * any pose (see `measureReach`), and `update` moves the centre with the
 * bone: three vector operations per node between the root and the bone, no
 * matrices and no vertices.
 *
 * The reach assumes the bones keep their lengths, as they do unless clips
 * move or scale bones below the anchor (`rootPositionOnly: false`). Scales
 * on the anchor and on the nodes above it are read in `update`.
 *
 * A scale on the root or above it does not enter the measure (see
 * `measureReach`), so an animator made while the avatar is at scale 0, or
 * growing back one axis at a time, still measures the full reach. A zero
 * scale between the root and the anchor does enter it, and flattens every
 * length under it: such a reach is neither kept nor cached, the sphere
 * stays infinite so nothing is culled, and `update` measures it once the
 * scale is back.
 */
export declare class BodyBounds {
    private readonly root;
    private readonly anchor;
    /** The nodes from the anchor up to below the root. */
    private readonly anchorPath;
    private readonly tracked;
    /**
     * @param root the avatar's root; local matrices below it must be up to date
     * @param anchor the bone the spheres follow: the pelvis
     */
    constructor(root: Object3D, anchor: Object3D);
    /** Whether a scale between the root and the anchor collapses the measure. */
    private collapsed;
    /** Measures the reaches that could not be measured when this was made, once the scale allows it. */
    private measurePending;
    /** Moves every sphere to where the anchor bone is now. Reads positions, rotations and scales, not matrices. */
    update(): void;
    /** Gives the spheres back to three: it computes them again, in the pose of the next frame drawn. */
    dispose(): void;
}
//# sourceMappingURL=skin-bounds.d.ts.map