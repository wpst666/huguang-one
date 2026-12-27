# 人物与宠物资产来源

人物原始模型、贴图与动作：Microsoft Rocketbox，MIT License，Copyright (c) 2020 Microsoft。
https://github.com/microsoft/Microsoft-Rocketbox
固定源版本：0943055db6ec570bcef9f2c8b41c9e5467c808f9。
完整许可见 LICENSE-ROCKETBOX.md；发布文件逐个通过 manifest.json 中的 SHA256 校验。

GLB 转换与加载库：rocketbox-threejs 0.1.4，MIT License，Copyright (c) 2026 bassem chagra。
https://github.com/ch-bas/rocketbox-threejs
发行版本：https://github.com/ch-bas/rocketbox-threejs/releases/tag/v0.1.4
加载库许可包含在 node_modules/rocketbox-threejs/LICENSE 和 dist/vendor/rocketbox/LICENSE。

本工程额外将原库 f_run_slow_01.max.fbx / m_run_slow_01.max.fbx 重定向至同一男女标准骨骼，使用 Blender 自动导出 run-female.glb / run-male.glb。
run-*.json 保存原始动作时长、位移、脚部最低点与缺失骨骼检查记录。健身动作为原呼吸站姿上叠加的轻度肩部舒展循环。

比格犬：Mint Modeler 自动生成的免费 CC0 1.0 资产。
https://mint.gg/free-3d-models/beagle-dog
https://creativecommons.org/publicdomain/zero/1.0/
源文件：beagle-source.glb；本工程通过 tools/rig-community-dog.py 自动生成骨骼、蒙皮和站立/步行动作，输出 beagle.glb。
该资产为 AI 生成模型；来源页面明确允许修改、商业使用及再分发。

人物的 GLB 文件包含五官、头发、服装、鞋子、人体蒙皮和独立骨骼。high/mid/low 为三个真实资源等级，不使用方块人替身。
