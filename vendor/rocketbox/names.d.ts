/**
 * Bone names as one key, whatever wrote them.
 *
 * The rigs are 3ds Max Biped ("Bip01 L Thigh"). GLTFLoader sanitises node
 * names ("Bip01_L_Thigh"), FBXLoader and other tools keep the space or add a
 * namespace ("mixamorig:Hips", "Armature|Bip01 Pelvis"). The key drops any
 * such prefix, lowercases, and treats spaces, underscores and dashes alike.
 */
export declare function boneKey(name: string): string;
//# sourceMappingURL=names.d.ts.map