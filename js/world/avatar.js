import * as THREE from 'three';
import { RealPerson } from '../people/realPerson.js';
let shadowMaterial;
export function contactShadow() { if (!shadowMaterial) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const c = canvas.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(15,22,17,.30)');
    g.addColorStop(.45, 'rgba(15,22,17,.16)');
    g.addColorStop(1, 'rgba(15,22,17,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    shadowMaterial = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
} const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.72, .92).rotateX(-Math.PI / 2), shadowMaterial); mesh.name = 'person-contact-shadow'; mesh.position.y = -.008; mesh.userData.noCollision = true; mesh.userData.noMerge = true; return mesh; }
/** Cached realistic GLB for outdoor, villa and shop third-person views. */
export function buildAvatar() {
    const group = new THREE.Group(), person = new RealPerson('woman', .98);
    group.name = 'walker';
    person.group.rotation.y = Math.PI;
    const shadow = contactShadow();
    group.add(person.group, shadow);
    return { group, person, shadow };
}
export function poseAvatar(rig, speed, _phase, _onGround, dt = 1 / 60) {
    rig.shadow.visible = _onGround;
    rig.person.setAction(speed > 3.4 ? 'run' : speed > .08 ? 'walk' : 'idle', speed);
    rig.person.update(dt, 3, rig.group.visible, true);
}
