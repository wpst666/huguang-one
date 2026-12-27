import type { BufferGeometry, Material, Object3D, Texture } from 'three';
/**
 * The GPU resources one loaded glTF owns. SkeletonUtils.clone shares
 * geometries, materials and textures between an avatar and its clones, so the
 * set is reference counted: it is freed when the last handle lets go.
 */
export declare class SharedResources {
    readonly geometries: Set<BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>>;
    readonly materials: Set<Material<import("three").MaterialEventMap>>;
    readonly textures: Set<Texture<unknown, import("three").TextureEventMap>>;
    private users;
    private freed;
    static collect(root: Object3D): SharedResources;
    /** Counts one more handle that uses these resources. */
    retain(): this;
    /** Lets go of one handle; frees everything when it was the last. */
    release(): void;
    get disposed(): boolean;
}
/** Every texture a material holds, in any slot (map, normalMap, uniforms, …). */
export declare function texturesOf(material: Material): Texture[];
//# sourceMappingURL=dispose.d.ts.map