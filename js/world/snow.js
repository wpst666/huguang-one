import * as THREE from 'three';
import { BUILDINGS, GARDEN, LAKE_OUTLINE } from '../data/community.js';
/**
 * 积雪与雪地交互（阶段 4 扩展）
 * ------------------------------------------------------------------
 * - 下雪时地面积雪逐渐变厚、屋顶逐渐变白；
 * - 草坪上出现雪堆，雪越厚雪堆越大；
 * - 户外漫游时按 B 堆雪人、按 G 扔雪球，雪球命中雪人计分；
 * - 晴天/雨天积雪逐渐融化。
 */
const SNOW_MAX_CM = 25;
export class SnowSystem {
    scene;
    depth = 0;
    target = 0;
    weather = 'clear';
    overlay;
    mounds;
    moundBase = [];
    snowmen = [];
    balls = [];
    roofBase = new Map();
    roofSnow = [];
    capLayers = [];
    matrix = new THREE.Matrix4();
    scale = new THREE.Vector3();
    hits = 0;
    onToast = () => undefined;
    constructor(scene, villas, props) {
        this.scene = scene;
        // 地面积雪：覆盖整个可见区域（含远处森林），带湖面缺口
        const extent = 620;
        const shape = new THREE.Shape();
        shape.moveTo(-extent, -extent);
        shape.lineTo(extent, -extent);
        shape.lineTo(extent, extent);
        shape.lineTo(-extent, extent);
        shape.closePath();
        const hole = new THREE.Path();
        LAKE_OUTLINE.forEach(([x, z], index) => {
            if (index === 0)
                hole.moveTo(x, -z);
            else
                hole.lineTo(x, -z);
        });
        hole.closePath();
        shape.holes.push(hole);
        const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
        this.overlay = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
            color: 0xf4f7fa,
            roughness: 0.92,
            metalness: 0,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: THREE.DoubleSide,
        }));
        this.overlay.position.y = 0.16;
        this.overlay.renderOrder = 3;
        this.overlay.visible = false;
        scene.add(this.overlay);
        // 草坪雪堆
        const positions = [];
        for (const building of BUILDINGS) {
            const cos = Math.cos(building.rotation);
            const sin = Math.sin(building.rotation);
            for (const [lx, lz, scale] of [
                [-(building.type === 'A' ? 9 : 7), -6, 1.2],
                [building.type === 'A' ? 8 : 6, 7, 1],
                [-5, 8, 0.8],
            ]) {
                positions.push({
                    x: building.x + lx * cos + lz * sin,
                    z: building.z - lx * sin + lz * cos,
                    scale,
                });
            }
        }
        for (let i = 0; i < 14; i += 1) {
            const angle = (i / 14) * Math.PI * 2;
            positions.push({
                x: GARDEN.x + Math.cos(angle) * GARDEN.ring * 0.82,
                z: GARDEN.z + Math.sin(angle) * GARDEN.ring * 0.82,
                scale: 0.9,
            });
        }
        this.moundBase = positions;
        const moundGeometry = new THREE.SphereGeometry(1, 10, 8).scale(1, 0.42, 1);
        this.mounds = new THREE.InstancedMesh(moundGeometry, new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.95 }), positions.length);
        this.mounds.visible = false;
        this.mounds.frustumCulled = false;
        scene.add(this.mounds);
        for (const villa of villas) {
            const roof = villa.materials.roof;
            if (roof && !this.roofBase.has(roof))
                this.roofBase.set(roof, roof.color.clone());
            if (villa.root)
                this.buildRoofSnow(villa.root, roof);
        }
        this.buildTreeAndCarSnow(props);
        // 雪球对象池
        const ballGeometry = new THREE.SphereGeometry(0.16, 10, 8);
        const ballMaterial = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.8 });
        for (let i = 0; i < 12; i += 1) {
            const mesh = new THREE.Mesh(ballGeometry, ballMaterial);
            mesh.visible = false;
            scene.add(mesh);
            this.balls.push({ mesh, velocity: new THREE.Vector3(), alive: false });
        }
    }
    setToast(handler) {
        this.onToast = handler;
    }
    setWeather(weather) {
        this.weather = weather;
        this.target = weather === 'snow' ? 1 : 0;
    }
    get centimeters() {
        return Math.round(this.depth * SNOW_MAX_CM);
    }
    /** 验收/调试用：直接设置积雪深度 0–1 */
    setDepth(value) {
        this.depth = Math.max(0, Math.min(1, value));
        this.target = this.depth;
        this.applyDepth();
    }
    state() {
        return {
            depth: Math.round(this.depth * 100) / 100,
            centimeters: this.centimeters,
            snowmen: this.snowmen.length,
            hits: this.hits,
            weather: this.weather,
        };
    }
    buildRoofSnow(root, roof) {
        if (!roof)
            return;
        const targets = [];
        root.traverse((child) => {
            if (!(child instanceof THREE.Mesh) || child instanceof THREE.Sprite)
                return;
            const material = child.material;
            const isRoof = Array.isArray(material) ? material.includes(roof) : material === roof;
            if (isRoof)
                targets.push(child);
        });
        for (const source of targets) {
            const material = new THREE.MeshStandardMaterial({
                color: 0xf4f8fc,
                roughness: 0.9,
                metalness: 0,
                transparent: true,
                opacity: 0,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -1,
                polygonOffsetUnits: -1,
            });
            const mesh = new THREE.Mesh(source.geometry, material);
            mesh.position.copy(source.position);
            mesh.quaternion.copy(source.quaternion);
            mesh.scale.copy(source.scale).multiplyScalar(1.003);
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            mesh.visible = false;
            mesh.renderOrder = 2;
            source.parent?.add(mesh);
            this.roofSnow.push({ mesh, material });
        }
    }
    buildTreeAndCarSnow(props) {
        if (!props)
            return;
        const treeMeshes = [];
        const carMeshes = [];
        props.traverse((child) => {
            if (!(child instanceof THREE.InstancedMesh))
                return;
            if (child.name === 'canopy-broadleaf' || child.name === 'canopy-conifer')
                treeMeshes.push(child);
            if (child.name === 'cars')
                carMeshes.push(child);
        });
        const treeBases = [];
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3();
        const quaternion = new THREE.Quaternion();
        const scale = new THREE.Vector3();
        for (const mesh of treeMeshes) {
            mesh.geometry.computeBoundingBox();
            const box = mesh.geometry.boundingBox;
            if (!box)
                continue;
            const broad = mesh.name === 'canopy-broadleaf';
            for (let index = 0; index < mesh.count; index += 1) {
                mesh.getMatrixAt(index, matrix);
                matrix.decompose(position, quaternion, scale);
                const width = (box.max.x - box.min.x) * scale.x;
                const depth = (box.max.z - box.min.z) * scale.z;
                const top = box.max.y * scale.y;
                treeBases.push({
                    position: new THREE.Vector3(position.x, position.y + top * 0.94, position.z),
                    quaternion: quaternion.clone(),
                    sx: width * (broad ? 0.52 : 0.44),
                    sy: broad ? 0.5 : 0.38,
                    sz: depth * (broad ? 0.52 : 0.44),
                });
            }
        }
        if (treeBases.length > 0) {
            const geometry = new THREE.SphereGeometry(1, 6, 4).scale(1, 0.38, 1);
            const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.95 }), treeBases.length);
            mesh.visible = false;
            mesh.frustumCulled = false;
            mesh.name = 'snow-tree-caps';
            this.scene.add(mesh);
            this.capLayers.push({ mesh, bases: treeBases });
        }
        const carMesh = carMeshes[0];
        if (carMesh) {
            carMesh.geometry.computeBoundingBox();
            const box = carMesh.geometry.boundingBox;
            const bases = [];
            if (box) {
                for (let index = 0; index < carMesh.count; index += 1) {
                    carMesh.getMatrixAt(index, matrix);
                    matrix.decompose(position, quaternion, scale);
                    const width = (box.max.x - box.min.x) * scale.x;
                    const depth = (box.max.z - box.min.z) * scale.z;
                    bases.push({
                        position: new THREE.Vector3(position.x, position.y + box.max.y * scale.y + 0.04, position.z),
                        quaternion: quaternion.clone(),
                        sx: width * 0.78,
                        sy: 0.09,
                        sz: depth * 0.72,
                    });
                }
            }
            if (bases.length > 0) {
                const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.9 }), bases.length);
                mesh.visible = false;
                mesh.frustumCulled = false;
                mesh.name = 'snow-car-caps';
                this.scene.add(mesh);
                this.capLayers.push({ mesh, bases });
            }
        }
    }
    updateSnowCaps() {
        const grow = Math.max(0, Math.min(1, (this.depth - 0.05) / 0.35));
        for (const layer of this.capLayers) {
            layer.mesh.visible = grow > 0.01;
            if (!layer.mesh.visible)
                continue;
            layer.bases.forEach((base, index) => {
                this.scale.set(base.sx * grow, base.sy * (0.25 + grow * 0.75), base.sz * grow);
                this.matrix.compose(base.position, base.quaternion, this.scale);
                layer.mesh.setMatrixAt(index, this.matrix);
            });
            layer.mesh.instanceMatrix.needsUpdate = true;
        }
        for (const roof of this.roofSnow) {
            roof.mesh.visible = this.depth > 0.02;
            roof.material.opacity = Math.min(0.96, this.depth * 1.05);
        }
    }
    applyDepth() {
        const visible = this.depth > 0.015;
        this.overlay.visible = visible;
        const material = this.overlay.material;
        material.opacity = visible ? Math.min(0.92, this.depth * 0.95) : 0;
        this.overlay.scale.y = 1;
        for (const [roof, base] of this.roofBase) {
            roof.color.copy(base).lerp(new THREE.Color(0xf2f6fa), Math.min(0.85, this.depth * 0.95));
        }
        this.mounds.visible = this.depth > 0.08;
        if (this.mounds.visible) {
            this.moundBase.forEach((item, index) => {
                const size = (0.6 + this.depth * 1.8) * item.scale;
                this.scale.set(size, Math.max(0.05, size * 0.5), size);
                this.matrix.compose(new THREE.Vector3(item.x, 0.26, item.z), new THREE.Quaternion(), this.scale);
                this.mounds.setMatrixAt(index, this.matrix);
            });
            this.mounds.instanceMatrix.needsUpdate = true;
        }
        this.updateSnowCaps();
    }
    update(dt) {
        const alpha = 1 - Math.exp(-dt * (this.weather === 'snow' ? 0.35 : 0.5));
        this.depth += (this.target - this.depth) * alpha;
        if (Math.abs(this.depth - this.target) < 0.002)
            this.depth = this.target;
        this.applyDepth();
        for (const ball of this.balls) {
            if (!ball.alive)
                continue;
            ball.velocity.y -= 18 * dt;
            ball.mesh.position.addScaledVector(ball.velocity, dt);
            if (ball.mesh.position.y < 0.12) {
                ball.alive = false;
                ball.mesh.visible = false;
                continue;
            }
            for (const snowman of this.snowmen) {
                const dx = ball.mesh.position.x - snowman.position.x;
                const dz = ball.mesh.position.z - snowman.position.z;
                const near = Math.hypot(dx, dz) < 1.5 && ball.mesh.position.y > 0.2 && ball.mesh.position.y < 2.8;
                if (near) {
                    ball.alive = false;
                    ball.mesh.visible = false;
                    this.hits += 1;
                    this.onToast(`命中雪人！累计 ${this.hits} 次`);
                    break;
                }
            }
        }
    }
    /** 复原雪地：移除所有雪人、雪球，命中数与雪人计数归零 */
    clearSnowmen() {
        const count = this.snowmen.length;
        for (const snowman of this.snowmen) {
            this.scene.remove(snowman.group);
            snowman.group.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    child.geometry.dispose();
                    const material = child.material;
                    if (Array.isArray(material))
                        material.forEach((item) => item.dispose());
                    else
                        material?.dispose();
                }
            });
        }
        this.snowmen.length = 0;
        this.hits = 0;
        for (const ball of this.balls) {
            ball.alive = false;
            ball.mesh.visible = false;
        }
        return count;
    }
    canBuild() {
        return this.depth >= 0.28;
    }
    canThrow() {
        return this.depth >= 0.12;
    }
    buildSnowman(origin, forward) {
        if (!this.canBuild()) {
            this.onToast('雪还不够厚，等雪再下一会儿');
            return false;
        }
        const position = origin.clone().addScaledVector(forward.clone().setY(0).normalize(), 2.4);
        position.y = 0;
        const group = new THREE.Group();
        group.position.copy(position);
        const snow = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.9 });
        const coal = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.6 });
        const carrot = new THREE.MeshStandardMaterial({ color: 0xe07a2e, roughness: 0.7 });
        const base = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), snow);
        base.position.y = 0.6;
        const middle = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 12), snow);
        middle.position.y = 1.5;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), snow);
        head.position.y = 2.15;
        group.add(base, middle, head);
        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), coal);
            eye.position.set(side * 0.11, 2.24, 0.24);
            group.add(eye);
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), coal);
            arm.position.set(side * 0.55, 1.55, 0);
            arm.rotation.z = side * 0.9;
            group.add(arm);
        }
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), carrot);
        nose.position.set(0, 2.14, 0.32);
        nose.rotation.x = Math.PI / 2;
        group.add(nose);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 12), coal);
        hat.position.y = 2.45;
        group.add(hat);
        this.scene.add(group);
        this.snowmen.push({ group, position });
        this.onToast(`堆好第 ${this.snowmen.length} 个雪人！按 G 扔雪球试试`);
        return true;
    }
    throwSnowball(origin, direction) {
        if (!this.canThrow()) {
            this.onToast('雪还不够厚，先等积雪');
            return false;
        }
        const ball = this.balls.find((item) => !item.alive);
        if (!ball)
            return false;
        ball.alive = true;
        ball.mesh.visible = true;
        ball.mesh.position.copy(origin);
        ball.velocity.copy(direction).normalize().multiplyScalar(16).add(new THREE.Vector3(0, 5, 0));
        return true;
    }
}
