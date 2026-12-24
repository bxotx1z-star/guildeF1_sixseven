import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wheelControls } from './controls';

// Original schematic in wheelControls coordinates. No dimensions inferred from a missing GLB.
export function makeWheelDiagram() {
  const group = new THREE.Group();
  function part(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, roughness: .58, metalness: .32 }));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    return part(new RoundedBoxGeometry(w, h, d, 3, .18), color, x, y, z);
  }
  function dial(r: number, color: number, x: number, y: number, z: number) {
    const mesh=part(new THREE.CylinderGeometry(r, r, .09, 32), color, x, y, z);
    mesh.rotation.x=Math.PI/2;return mesh;
  }
  const body = box(5.2, 3.5, .5, 0x363942, 0, 0, 0);
  const weave = document.createElement('canvas');
  weave.width = weave.height = 32;
  const pattern = weave.getContext('2d')!;
  for(let y=0;y<4;y++) for(let x=0;x<4;x++){
    pattern.fillStyle=(x+y)%4<2?'#b8b8b8':'#777777';
    pattern.fillRect(x*8,y*8,8,8);
  }
  const fiber=new THREE.CanvasTexture(weave);
  fiber.wrapS=fiber.wrapT=THREE.RepeatWrapping;fiber.repeat.set(38,25);
  body.material.map=fiber;
  box(2.9,2.1,.65,0x24262c,0,.08,-.41);
  part(new THREE.CylinderGeometry(.62,.66,.65,32),0x515762,0,.1,-.91).rotation.x=Math.PI/2;
  box(3.05, 1.76, .12, 0x090a10, 0, .72, .27);
  for (const sign of [-1, 1]) {
    box(1.86, .95, .54, 0x222730, sign * 2.85, 1.43, 0).rotation.z = sign * .14;
    box(1.6, .62, .5, 0x222730, sign * 2.92, -1.4, 0);
    const grip=box(.71, 3.52, .74, 0x12151a, sign * 3.64, .05, 0);
    grip.rotation.z=-sign*.055;grip.material.roughness=.92;grip.material.metalness=0;
    box(1.35,.32,.16,0x626875,sign*2.16,.56,-.59).rotation.z=sign*.35;
    box(1.15,.27,.15,0x353c46,sign*1.96,-.57,-.68).rotation.z=-sign*.32;
    box(.55, 1.32, .11, 0x797c83, sign * 2.78, .36, -.2);
    box(.73, .13, .77, 0x00bbaa, sign * 3.65, .39, 0);
  }
  for (let i = -7; i <= 7; i++) {
    dial(.06, i < -2 ? 0x00ef94 : i < 3 ? 0xff3333 : 0x6699ff, i * .16, 1.7, .32).userData.shiftIndex=i+7;
  }
  const colors = [0xff3030, 0x00bba9, 0xffd440, 0x417afa, 0xe1e6ef];
  for (const [i, control] of wheelControls.entries()) {
    const { x, y, id, label } = control;
    if (id === 'screen' || id === 'led') continue;
    const r = Math.abs(x) < 1.5 ? .39 : .19;
    dial(r + .037, 0x050608, x, y, .33);
    dial(r, colors[i % colors.length], x, y, .41);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0b1016';
    ctx.beginPath();
    ctx.arc(64, 64, 63, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(label, 64, 66, 112);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.6, r * 1.6),
      new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    face.position.set(x, y, .46);
    group.add(face);
  }
  return group;
}
