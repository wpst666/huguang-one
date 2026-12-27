import type { AnimationClip, Bone, Mesh, Object3D, Skeleton, SkinnedMesh } from 'three';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
/**
 * The detail levels the pipeline writes for every avatar, as
 * `<name>.<lod>.glb`: `high` (2048 px textures), `mid` (1024 px, the
 * default), `low` (512 px, simplified mesh) and `full` (1024 px, all 175 face
 * shapes).
 */
export type AvatarLodLevel = 'high' | 'mid' | 'low' | 'full';
/** An avatar by name instead of URL: resolves to `<baseUrl>/<id>.<lod>.glb`. */
export interface AvatarRef {
    /** File name without the suffix, such as `Business_Female_01`. */
    id: string;
    /** Detail level; `mid` when left out. */
    lod?: AvatarLodLevel;
    /** Folder or URL the files are served from; the page's own folder when left out. */
    baseUrl?: string;
}
/**
 * How the alpha-blended materials (hair cards, eyelashes, glasses) are drawn.
 * three.js sorts transparent objects per object, not per hair card, so a
 * small `alphaTest` cuts the clear texels that would hide what is behind,
 * and a `renderOrder` above the opaque body draws them last.
 */
export interface HairOptions {
    /** `material.alphaTest` for each alpha-blended material. Default 0.02. */
    alphaTest?: number;
    /** `renderOrder` for each mesh with an alpha-blended material. Default 1. */
    renderOrder?: number;
}
export interface AvatarOptions {
    /** Sets `castShadow` on every mesh. Left as loaded when undefined. */
    castShadow?: boolean;
    /** Sets `receiveShadow` on every mesh. Left as loaded when undefined. */
    receiveShadow?: boolean;
    /**
     * Settings for the alpha-blended hair, lash and glasses materials, applied
     * when the avatar is wrapped (defaults: `alphaTest` 0.02, `renderOrder` 1).
     * `false` leaves them as loaded. The materials are shared with every clone,
     * so a later change to one avatar's material shows on all its copies.
     */
    hair?: HairOptions | false;
}
export interface LoadAvatarOptions extends AvatarOptions {
    /** A loader of your own (say, with a LoadingManager or KTX2 support). The default has the meshopt decoder set. */
    loader?: GLTFLoader;
    /**
     * Passed to `GLTFLoader.loadAsync`. On a compressed response `event.total`
     * is the compressed Content-Length while `event.loaded` counts decoded
     * bytes, so `loaded / total` can reach 1 early; divide by the decoded
     * size when you know it.
     */
    onProgress?: (event: ProgressEvent) => void;
}
/** Where one face shape lives: a mesh and its morph target index. */
export interface MorphBinding {
    readonly mesh: Mesh;
    readonly index: number;
}
/** The URL of an avatar file. Throws on an empty id or a level the pipeline does not write. */
export declare function avatarUrl(ref: AvatarRef): string;
/** The loader `loadAvatar` uses when none is given: GLTFLoader with the meshopt decoder. */
export declare function defaultAvatarLoader(): GLTFLoader;
/**
 * The error a failed load throws: it names the URL, keeps the loader's error
 * as `cause`, and hints at the fix the cause points to. A missing meshopt
 * decoder is the loader's setup, not the path; an HTTP error or an HTML page
 * served for a missing file is the path. Anything else gets no hint, rather
 * than a wrong one. Shared by `loadAvatar` and `loadClipSet`.
 */
export declare function loadFailure(url: string, cause: unknown): Error;
/** Loads an avatar by URL or by name and detail level. */
export declare function loadAvatar(source: string | AvatarRef, options?: LoadAvatarOptions): Promise<Avatar>;
/**
 * Wraps a glTF you loaded yourself. The handle owns its GPU resources from
 * here on. A second handle on the same scene shares them: they are freed when
 * the last handle (or clone) is disposed.
 */
export declare function avatarFromGltf(gltf: {
    scene: Object3D;
    animations?: readonly AnimationClip[];
} | GLTF, options?: AvatarOptions): Avatar;
/**
 * One avatar in the scene. Add `avatar.scene` to your scene; drive the face
 * with `setMorph`, the body with an `AvatarAnimator`.
 */
export declare class Avatar {
    /** The avatar's root object. */
    readonly scene: Object3D;
    /** The body's skeleton (the first skinned mesh's); null when the file has no skin. */
    readonly skeleton: Skeleton | null;
    /**
     * Every skinned mesh, all on one set of bones: one per material, usually
     * the body (no face shapes), the head and the hair/eyelashes. Profession
     * avatars add their equipment; Female_Adult_16 has a single material.
     */
    readonly skinnedMeshes: readonly SkinnedMesh[];
    /** Face shapes by name. One shape can live on several meshes (head, hair/eyelashes); `setMorph` sets them all. */
    readonly morphs: ReadonlyMap<string, readonly MorphBinding[]>;
    /** Clips stored in the file itself, if any. */
    readonly animations: readonly AnimationClip[];
    private readonly bones;
    private readonly resources;
    private released;
    /** Not for use: create avatars with `loadAvatar`, `avatarFromGltf` or `clone`. */
    protected constructor(scene: Object3D, animations: readonly AnimationClip[]);
    /**
     * The bone of that name; spaces and underscores count alike ("Bip01 Head" =
     * "Bip01_Head"). Undefined when the rig has no such bone: some rigs lack the
     * face bones (Female_Adult_16 has 53 bones, Police_Female_01 and
     * Police_Male_02 64, without `Bip01 MNose`).
     *
     * `getBone('Bip01')` is undefined too: in the converted files `Bip01` is the
     * root node, a plain `Object3D`, not a bone. Get it with
     * `avatar.scene.getObjectByName('Bip01')`.
     */
    getBone(name: string): Bone | undefined;
    /** Sets a face shape on every mesh that has it. Returns false when no mesh has it. */
    setMorph(name: string, weight: number): boolean;
    /** A face shape's weight (from the first mesh that has it), or undefined. */
    getMorph(name: string): number | undefined;
    /** Sets every face shape back to 0. */
    resetMorphs(): void;
    /**
     * A second copy of this avatar with its own bones and face weights
     * (SkeletonUtils.clone). Geometry, materials and textures are shared; they
     * are freed when the last copy is disposed.
     */
    clone(): Avatar;
    /**
     * Removes the avatar from its parent and frees its skeleton textures. Its
     * geometries, materials and textures are freed too, unless a clone still
     * uses them. When another handle shares this scene, the scene stays in
     * place with its skeletons until that handle is disposed too. Safe to
     * call twice.
     */
    dispose(): void;
    get disposed(): boolean;
}
//# sourceMappingURL=avatar.d.ts.map