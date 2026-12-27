import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
/**
 * V6 / A-01 高精度外立面样板
 * ------------------------------------------------------------------
 * V6 的 A-01 已有 luxury.ts 私家泳池和 premiumA01.ts 精装室内；
 * 本模块只增加建筑外立面 GLB 包壳，不重复泳池、不改楼层/室内/点击。
 */
export const A01_SHELL_NAME = 'a01-premium-shell';
export async function attachPremiumA01Shell(community) {
    const villa = community.byId.get('A-01');
    if (!villa)
        return null;
    try {
        const url = new URL('models/villa_a01.glb', document.baseURI).href;
        const gltf = await new GLTFLoader().loadAsync(url);
        const shell = gltf.scene;
        shell.name = A01_SHELL_NAME;
        // Blender +Y 入户面 → glTF -Z；旋转 180° 对齐 V6 的局部 +Z 入户面。
        shell.rotation.y = Math.PI;
        // 包壳略高于原 A 型屋顶，遮住通用壳；不改变楼层数据。
        shell.scale.y = 1.26;
        // 细颗粒石材 + 深色木饰面；V6 已有材质体系，复用其贴图。
        const stone = villa.materials.wall.clone();
        stone.color.setHex(0xcfc5b4);
        stone.roughness = 0.8;
        const stoneDark = villa.materials.base.clone();
        stoneDark.color.setHex(0x4f4b44);
        const teak = villa.materials.wood.clone();
        teak.color.setHex(0x6b4328);
        teak.map = null;
        teak.roughness = 0.68;
        const oak = villa.materials.wood.clone();
        oak.color.setHex(0x9b6b3f);
        oak.map = null;
        oak.roughness = 0.72;
        const alias = {
            Limestone: stone,
            LightStone: stone,
            DarkStone: stoneDark,
            WarmWhite: villa.materials.trim,
            Teak: teak,
            Oak: oak,
            BronzeMetal: villa.materials.metal,
            BlackFrame: villa.materials.frame,
            Glass: villa.materials.glass,
            GlassRail: villa.materials.glass,
            Hedge: villa.materials.hedge,
        };
        shell.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh))
                return;
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.raycast = () => undefined;
            const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (let i = 0; i < materials.length; i += 1) {
                const material = materials[i];
                const replacement = material?.name ? alias[material.name] : undefined;
                if (replacement) {
                    materials[i] = replacement;
                }
                else if (material instanceof THREE.MeshStandardMaterial) {
                    material.envMapIntensity = 1.15;
                    material.needsUpdate = true;
                }
            }
            obj.material = Array.isArray(obj.material) ? materials : materials[0];
        });
        // 屋顶露台压顶：遮住原 A 型深色屋面，形成浅色屋顶平台。
        const roofCap = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.30, 15.2), new THREE.MeshStandardMaterial({ color: 0xd8cfbe, roughness: 0.82, metalness: 0.02 }));
        roofCap.name = 'a01-roof-cap';
        roofCap.position.y = 8.62;
        roofCap.castShadow = true;
        roofCap.receiveShadow = true;
        roofCap.raycast = () => undefined;
        shell.add(roofCap);
        // 屋顶种植槽
        const planterMat = new THREE.MeshStandardMaterial({ color: 0x5d7050, roughness: 0.9 });
        for (const x of [-6.2, 6.2]) {
            const planter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.9), planterMat);
            planter.position.set(x, 8.95, 5.4);
            planter.castShadow = true;
            planter.raycast = () => undefined;
            shell.add(planter);
        }
        shell.userData.isUpgradeShell = true;
        shell.userData.buildingId = 'A-01';
        villa.root.add(shell);
        villa.root.userData.upgradeShell = shell;
        if (villa.root.userData.interiorActive)
            shell.visible = false;
        // 让原有筛选弱化逻辑也能隐藏包壳
        shell.traverse((obj) => {
            if (obj instanceof THREE.Mesh)
                villa.dimTargets.push(obj);
        });
        return shell;
    }
    catch (error) {
        console.warn('[A-01] 高精度包壳加载失败，继续使用原通用模型：', error);
        return null;
    }
}
