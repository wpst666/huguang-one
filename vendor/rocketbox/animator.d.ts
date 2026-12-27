import { type AnimationAction, AnimationClip, AnimationMixer, type Object3D } from 'three';
import { Avatar } from './avatar.js';
export interface AvatarAnimatorOptions {
    /**
     * The node that carries the walk (root motion): `Bip01` when left out. It
     * may be a bone or, when the converter turned it into the armature, a
     * plain node. The skeleton's top bone counts as a root too.
     */
    rootBone?: string;
    /** Default for `play`: hold the root bone's horizontal travel so a walk stays in place. Default false. */
    inPlace?: boolean;
    /** Default crossfade, in seconds. Default 0.3. */
    fade?: number;
    /**
     * Keep position tracks only on the root bone (default true), so every bone
     * keeps the length of this avatar's own skeleton, not the one the clip was
     * made on. Set false to apply every position track.
     */
    rootPositionOnly?: boolean;
    /**
     * Keep the skinned meshes' bounding spheres around the body (default
     * true): one sphere per mesh, centred on `Bip01 Pelvis` and as large as the
     * mesh can reach from it, moved in `update`. Without it three keeps the
     * spheres of the first frame drawn, and a clip that carries the pelvis
     * away (a walk, sitting down) gets the avatar culled while it is in view.
     * Set false to manage the bounds yourself.
     */
    bounds?: boolean;
}
export interface PlayOptions {
    /** Crossfade from the clip playing now, in seconds. 0 cuts. Defaults to the animator's `fade`. */
    fade?: number;
    /**
     * `true` loops, `false` plays once and holds the last frame. Defaults to the
     * clip's own `loop` (see `clipInfo`), and to `true` when the clip carries none.
     */
    loop?: boolean;
    /** Hold the root bone's horizontal travel. Defaults to the animator's `inPlace`. */
    inPlace?: boolean;
    /** Playback speed; 1 by default. */
    timeScale?: number;
    /**
     * Start again from the first frame when this clip is already playing,
     * crossfading from the pose it is in over `fade`. Default false: playing
     * it again changes nothing, `loop` and `timeScale` included.
     */
    restart?: boolean;
}
/**
 * Plays shared clips on one avatar, matched by bone name (Biped "Bip01 …"
 * names, with or without GLTFLoader's underscores), with crossfades. Call
 * `update(delta)` every frame.
 *
 * Tracks for bones the rig lacks are dropped, so one clip plays on every rig:
 * the 80-bone one, and those without face bones (53 or 64 bones).
 */
export declare class AvatarAnimator {
    readonly mixer: AnimationMixer;
    readonly root: Object3D;
    private readonly options;
    /** The meshes' bounding spheres, kept around the pelvis; null when `bounds` is false or the target has no bones. */
    private readonly bounds;
    /** Bones (and the root node) by `boneKey`. */
    private readonly nodes;
    /** Nodes whose position tracks carry the travel: the root node and the top bone(s). */
    private readonly motionNodes;
    /** Each motion node's "up", in its parent's space, captured at rest in the constructor. */
    private readonly restUp;
    private readonly bound;
    /**
     * A bound clip and its copies (the same tracks under another clip object).
     * The mixer keeps one action per clip, and an action cannot fade into its
     * own first frame: a restart plays a copy and fades the old run out.
     */
    private readonly copies;
    /**
     * Runs that fade out under a new run of the same clip. `update` holds one
     * where it is before it would end or wrap, so the mixer's `finished` and
     * `loop` events come from the new run only.
     */
    private readonly superseded;
    /** Weight ramps run by `update`: crossfades and fade-outs. */
    private readonly ramps;
    private active;
    constructor(target: Avatar | Object3D, options?: AvatarAnimatorOptions);
    /** The action playing now (or fading in), if any. */
    get current(): AnimationAction | null;
    /**
     * The clip rewritten for this avatar: track names point at its bones,
     * tracks for bones it lacks are dropped, position tracks are kept only on
     * the root nodes (see `rootPositionOnly`), and with `inPlace` their
     * horizontal travel is held at the first frame (vertical bob kept).
     * Cached per clip. Throws when it is not given a clip.
     */
    bind(clip: AnimationClip, inPlace?: boolean): AnimationClip;
    /**
     * Plays a clip, crossfading from what plays now. A crossfade that
     * interrupts another starts from the weights each action has at that
     * moment, so nothing snaps; a clip that is still fading out is taken back
     * where it is, without starting over. Playing the clip that is already
     * playing changes nothing (not even `loop` or `timeScale`) unless
     * `restart` is set.
     *
     * A restart, and playing a play-once clip again after it has finished,
     * crossfade too: from the pose the clip is in to its first frame. The new
     * run is a second action on the same clip, so the action returned (and
     * `current`) is not always the one an earlier `play` of this clip gave.
     */
    play(clip: AnimationClip, options?: PlayOptions): AnimationAction;
    /** Fades the current clip out (or stops it at once with 0). */
    stop(fade?: number): void;
    /**
     * Advances the animation; call once per frame with seconds since the last.
     * Runs the crossfades too, stops an action once it has faded out, and
     * moves the meshes' bounding spheres to where the pelvis is now (see the
     * `bounds` option).
     */
    update(delta: number): void;
    /**
     * Stops everything and frees the mixer's cached bindings. The avatar itself
     * is untouched, but for its bounding spheres: three computes them again
     * when it next draws the avatar.
     */
    dispose(): void;
    /**
     * The action `play` uses for a bound clip. Without `restart`, the run that
     * is going on: the current action, or one that is fading out (it is taken
     * back). Otherwise an action that can start from the first frame. With a
     * fade that must be one that holds no part of the pose now, so the runs
     * that do can fade out under it: the clip's own action when it is free,
     * else a copy of the clip (made once, then reused).
     */
    private actionFor;
    /**
     * Actions that hold part of the pose now, or are about to: one that has
     * just been started fades in from weight 0, and counts.
     */
    private playing;
    private rampTo;
    private halt;
    /**
     * Holds the horizontal part of a root position track at its first value.
     * "Up" is the avatar's up axis expressed in the root bone's parent space at
     * rest, so a Biped rig under a rotated armature (Z up in Max) still works.
     */
    private holdHorizontal;
}
//# sourceMappingURL=animator.d.ts.map