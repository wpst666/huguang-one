import { AnimationClip, type Object3D } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Avatar } from './avatar.js';
/** The two skeletons the Rocketbox clips were made on. */
export type ClipSkeleton = 'female' | 'male';
/** How a clip's pelvis moves: in place, along the ground, or in height too (sitting down). */
export type RootMotion = 'none' | 'xy' | 'xyz';
/**
 * What the build stored with each clip, in the glTF extras. GLTFLoader puts
 * them in `clip.userData` from three r180; on older three `clipSetFromGltf`
 * does.
 */
export interface ClipInfo {
    category: string;
    /** Meant to loop (idles, walks) or to play once (sit down, wave). */
    loop: boolean;
    rootMotion: RootMotion;
    /** Ground speed in m/s on the clip's own skeleton (walk clips), else null. */
    speed: number | null;
    /** The upstream clip, e.g. `f_walk_neutral_01`. */
    source: string;
}
export interface LoadClipSetOptions {
    /** Your own GLTFLoader; it needs the meshopt decoder. One with it is made when left out. */
    loader?: GLTFLoader;
}
/** The clip set URL, with the file name before any query string or fragment. */
export declare function clipSetUrl(skeleton: ClipSkeleton, baseUrl?: string): string;
/** The info the build stored on a clip, or null for a clip from elsewhere. */
export declare function clipInfo(clip: AnimationClip): ClipInfo | null;
/** Body measures of a rig in its bind (rest) pose, in metres. */
export interface RestMeasures {
    /** `Bip01 Pelvis` to `Bip01 L Foot` (the ankle): tells the two clip skeletons apart. */
    legLength: number;
    /** Height of `Bip01 Pelvis` above `Bip01 L Toe0`: what the pelvis track is scaled by. */
    hipHeight: number;
}
/**
 * The avatar's rest measures, read from the skin, so they do not change while
 * it is animated. Each is taken from two bones' inverse bind matrices
 * combined, which cancels whatever mesh-space transform they share (the
 * build's quantization folds a scale and offset into them). Null without
 * `Bip01 Pelvis`, `Bip01 L Foot` and `Bip01 L Toe0`.
 */
export declare function restMeasures(target: Avatar | Object3D): RestMeasures | null;
/**
 * Leg lengths of the two rigs the clips were made on (Female_Adult_01 and
 * Male_Adult_01 in the build), in metres; see `restMeasures`.
 */
export declare const CLIP_RIG_LEG_LENGTHS: Readonly<Record<ClipSkeleton, number>>;
/**
 * The clip set made on this avatar's own skeleton, or null when it matches
 * neither (children, for example: then choose by gender and let `clipFor`
 * scale the pelvis). A few women use the male skeleton (Police_Female_01,
 * for one); the male set fits them exactly.
 */
export declare function clipSkeletonFor(avatar: Avatar | Object3D): ClipSkeleton | null;
/**
 * A clip with the pelvis translation scaled by `scale`, so the hips ride at
 * the right height and the steps cover the right ground on a body of another
 * size. Only the pelvis position track is new (its key times still shared);
 * every other track is the source's own object, so fitting a clip to a body
 * copies no rotation keys. Returns the clip itself when `scale` is 1.
 */
export declare function scaleRootMotion(clip: AnimationClip, scale: number): AnimationClip;
/** The clips of one skeleton, loaded from a `rocketbox-anims-*.glb`. */
export declare class ClipSet {
    /** `female` or `male`, as the build wrote it (null for a file from elsewhere). */
    readonly skeleton: ClipSkeleton | null;
    /** Rest pelvis height of the rig the clips were transferred onto, in metres. */
    readonly restPelvisHeight: number;
    /** That rig's rest measures (see `restMeasures`); null when the file has no such bones. */
    readonly rest: RestMeasures | null;
    /** The clips by name (`idle`, `walk`, `sit_down_chair`, …). */
    readonly clips: ReadonlyMap<string, AnimationClip>;
    private readonly fitted;
    constructor(clips: readonly AnimationClip[], restPelvisHeight: number, rest: RestMeasures | null, skeleton?: ClipSkeleton | null);
    /** Clip names in file order. */
    get names(): string[];
    /** A clip as stored, or undefined. */
    get(name: string): AnimationClip | undefined;
    /** The info stored with a clip, or null. */
    info(name: string): ClipInfo | null;
    /**
     * How much the pelvis track must be scaled for this avatar: its hip height
     * (pelvis above the toes) over the clips' rig's, so the feet meet the
     * ground as they did on the rig. 1 when either is unknown.
     */
    scaleFor(avatar: Avatar | Object3D): number;
    /**
     * The clip fitted to an avatar: the pelvis translation scaled to its body
     * (see `scaleFor`), so a child's hips are not lifted to an adult's height.
     * Cached per clip and scale, so `AvatarAnimator`'s own cache keeps working.
     */
    clipFor(name: string, avatar: Avatar | Object3D): AnimationClip | undefined;
}
/** The part of a loaded GLTF that `clipSetFromGltf` reads. */
export interface ClipSetSource {
    scene: Object3D;
    animations: readonly AnimationClip[];
    /** GLTFLoader's parser: its JSON holds each clip's extras, which three before r180 leaves there. */
    parser?: {
        json?: {
            animations?: readonly {
                name?: string;
                extras?: unknown;
            }[];
        };
    };
}
/**
 * A ClipSet from a loaded GLTF (`rocketbox-anims-*.glb`). Pass the whole
 * object GLTFLoader gives: on three before r180 the clips' info is read from
 * its `parser.json`.
 */
export declare function clipSetFromGltf(gltf: ClipSetSource | GLTF): ClipSet;
/** Loads a clip set: `loadClipSet(clipSetUrl('female', './animations/'))`. */
export declare function loadClipSet(url: string, options?: LoadClipSetOptions): Promise<ClipSet>;
//# sourceMappingURL=clips.d.ts.map