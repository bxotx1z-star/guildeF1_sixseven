import * as THREE from 'three';
import { makeWheelDiagram } from './wheel-diagram';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { wheelControls, type WheelControl } from './controls';

export type WheelScene = {
  schematic: boolean;
  preset: (angle: number) => void;
  zoom: (factor: number) => void;
  motion: (enabled: boolean, spin: boolean) => void;
  quality: (level: string) => void;
  telemetry: (gear: number, rpm: number) => void;
  follow: (horizontal: number, vertical: number) => void;
  pauseFollow: () => void;
  rotate: (horizontal: number, vertical: number) => void;
  reset: () => void;
  select: (id: WheelControl['id'] | null) => void;
  dispose: () => void;
};

function disposeModel(model: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) {
      for (const property of Object.values(material)) {
        if (property instanceof THREE.Texture) textures.add(property);
      }
      material.dispose();
    }
  });

  const bitmaps = new Set<ImageBitmap>();
  textures.forEach(texture => {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) bitmaps.add(texture.image);
    texture.dispose();
  });
  bitmaps.forEach(bitmap => bitmap.close());
}

function makeDisplay() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;
  function paint(gear: number, rpm: number) {
  ctx.clearRect(0,0,768,420);
  ctx.fillStyle = '#090f1a';
  ctx.beginPath();
  ctx.roundRect(0, 0, 768, 420, 19);
  ctx.fill();
  ctx.fillStyle = '#182338';
  ctx.fillRect(26, 68, 716, 3);
  ctx.fillRect(26, 333, 716, 56);

  ctx.font = '700 28px sans-serif';
  ctx.fillStyle = '#9db1c7';
  ctx.fillText('LAP 37 / 53', 38, 47);
  ctx.fillText('SPEED', 67, 174);
  ctx.fillText('DELTA', 501, 174);
  ctx.fillStyle = '#e9bf52';
  ctx.fillText('DEMO', 640, 47);

  ctx.fillStyle = '#f0f5fa';
  ctx.font = '700 198px sans-serif';
  ctx.fillText(String(gear), 328, 278);
  ctx.font = '700 66px sans-serif';
  ctx.fillText(String(gear * 32), 61, 244);
  ctx.fillStyle = '#35d9b3';
  ctx.font = '700 54px sans-serif';
  ctx.fillText('−0.428', 501, 237);
  ctx.fillStyle = '#9db1c7';
  ctx.font = '600 26px sans-serif';
  ctx.fillText('KM/H', 67, 279);
  ctx.fillText('ERS 69%', 47, 370);
  ctx.fillText('RPM ' + rpm, 313, 370);
  ctx.fillText('BB 55.5%', 585, 370);

  }
  paint(3, 6000);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(2.66, 1.45), material), paint(gear: number, rpm: number) {
    paint(gear,rpm);
    texture.needsUpdate = true;
  } };
}

export async function mountWheel(stage: HTMLDivElement, canvas: HTMLCanvasElement, signal: AbortSignal, modelUrl?: string): Promise<WheelScene | null> {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context || signal.aborted) return null;

  let original: THREE.Group | undefined;
  if (modelUrl) {
    try {
      const response = await fetch(modelUrl, { signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]) });
      if (response.ok) {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        original = (await new GLTFLoader().parseAsync(await response.arrayBuffer(), '/models/')).scene;
      }
    } catch {
      if (signal.aborted) return null;
    }
  }
  const model = original ?? makeWheelDiagram();
  if (signal.aborted) {
    disposeModel(model);
    return null;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 50);
  camera.position.z = 14;
  camera.lookAt(0, 0, 0);

  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.85;
  room.dispose();
  generator.dispose();

  const key = new THREE.DirectionalLight('#f3f6ff', 2.4);
  key.position.set(-4, 5, 8);
  scene.add(key);

  const oriented = new THREE.Group();
  if (original) oriented.rotation.x = Math.PI / 2;
  oriented.add(model);
  if (original) {
    const bounds = new THREE.Box3().setFromObject(oriented, true);
    const scale = 8 / bounds.getSize(new THREE.Vector3()).x;
    oriented.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
    oriented.scale.setScalar(scale);
  }

  const wheel = new THREE.Group();
  wheel.add(oriented);
  scene.add(wheel);
  wheel.updateMatrixWorld(true);

  // This GLB has a single baked mesh. Project each calibrated point from its real surface.
  const ray = new THREE.Raycaster();
  const forward = new THREE.Vector3(0, 0, -1);
  const anchors = wheelControls.map(control => {
    ray.set(new THREE.Vector3(control.x, control.y, 7), forward);
    const surface = ray.intersectObject(oriented, true)[0];
    return {
      control,
      point: new THREE.Vector3(control.x, control.y, (surface?.point.z ?? 0.4) + 0.015),
      target: stage.querySelector<HTMLButtonElement>('[data-control="' + control.id + '"]'),
    };
  });
  const lcd = makeDisplay();
  const display = lcd.mesh;
  const screen = anchors.find(anchor => anchor.control.id === 'screen');
  if (screen) {
    display.position.copy(screen.point);
    display.position.z += 0.012;
    wheel.add(display);
  }
  const projected = new THREE.Vector3();
  const view = stage.parentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const manualTilt = new THREE.Vector2();
  const pointerTilt = new THREE.Vector2();
  const targetTilt = new THREE.Vector2();
  scene.add(new THREE.HemisphereLight(0xecf1ff,0x40404b,1));
  let animate = false, spin = false, visible = true;
  let desiredZoom = 1;
  const angles = new THREE.Vector2();
  const used: [number,number][] = [];
  const highlight = new THREE.Mesh(new THREE.RingGeometry(.19,.23,32), new THREE.MeshBasicMaterial({color:0xff493f, side:THREE.DoubleSide, depthTest:false}));
  highlight.visible = false;
  wheel.add(highlight);
  let active: WheelControl['id'] | null = null;
  let frame: number | null = null;
  let previousFrame = 0;

  function draw(time: number) {
    frame = null;
    if (!visible || document.hidden || context?.isContextLost()) {
      previousFrame = 0;
      return;
    }

    if (pointerTilt.distanceToSquared(targetTilt) > 0.000001) {
      const seconds = previousFrame ? Math.min((time - previousFrame) / 1000, 0.05) : 1 / 60;
      pointerTilt.lerp(targetTilt, 1 - Math.exp(-13 * seconds));
      previousFrame = time;
      scheduleDraw();
    } else {
      pointerTilt.copy(targetTilt);
      previousFrame = 0;
    }

    if (spin && animate) manualTilt.y += .008;
    const goal = manualTilt.clone().add(pointerTilt);
    angles.lerp(goal, animate ? .17 : 1);
    camera.zoom += (desiredZoom-camera.zoom)*(animate ? .17 : 1);
    camera.updateProjectionMatrix();
    wheel.rotation.set(angles.x, angles.y, 0);
    if (animate && (spin || angles.distanceTo(goal)>.001 || Math.abs(desiredZoom-camera.zoom)>.001)) scheduleDraw();
    const selected = anchors.find(a=>a.control.id===active);
    highlight.visible = Boolean(selected && Math.cos(angles.y)>.12);
    if (selected) highlight.position.copy(selected.point).add(new THREE.Vector3(0,0,.05));
    used.length=0;
    renderer.render(scene, camera);
    for (const anchor of [...anchors].sort((a,b)=>Number(b.control.id===active)-Number(a.control.id===active))) {
      const point = wheel.localToWorld(projected.copy(anchor.point)).project(camera);
      const x = (point.x + 1) * 50;
      const y = (1 - point.y) * 50;
      const px=x*stage.clientWidth/100, py=y*stage.clientHeight/100;
      const show=Math.cos(angles.y)>.22 && px>=22 && py>=22 && px<=stage.clientWidth-22 && py<=stage.clientHeight-22 &&
        !used.some(([a,b])=>Math.abs(a-px)<44 && Math.abs(b-py)<44);
      if(anchor.target) anchor.target.hidden=!show;
      if(show) used.push([px,py]);
      anchor.target?.style.setProperty('--hotspot-x', x + '%');
      anchor.target?.style.setProperty('--hotspot-y', y + '%');
      if (active === anchor.control.id && view) {
        view.style.setProperty('--tip-x', x + '%');
        view.style.setProperty('--tip-y', y + '%');
        view.dataset.tipSide = x > 50 ? 'right' : 'left';
      }
    }
  }

  function scheduleDraw() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  function updateMotionPreference() {
    if (!reducedMotion.matches) return;
    targetTilt.set(0, 0);
    pointerTilt.set(0, 0);
    scheduleDraw();
  }

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (width === 0 || height === 0) return;
    const aspect = width / height;
    const halfHeight = Math.max(2.68, 4.62 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    scheduleDraw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  reducedMotion.addEventListener('change', updateMotionPreference);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)scheduleDraw()});
  intersection.observe(stage);
  document.addEventListener('visibilitychange',scheduleDraw);
  resize();

  return {
    schematic: !original,
    preset(angle) { manualTilt.set(0,angle); pointerTilt.set(0,0);targetTilt.set(0,0);scheduleDraw(); },
    zoom(factor) {desiredZoom=THREE.MathUtils.clamp(desiredZoom*factor,.75,2);scheduleDraw();},
    motion(enabled, rotating) {animate=enabled;spin=rotating;scheduleDraw();},
    quality(level) {
      const cap=({low:1,medium:1.4,high:2,auto:stage.clientWidth<600?1.25:1.75})[level] ?? 1.5;
      renderer.setPixelRatio(Math.min(devicePixelRatio,cap));
      resize();
    },
    telemetry(gear,rpm) {
      lcd.paint(gear,rpm);
      model.traverse(part=>{
        if(part instanceof THREE.Mesh && typeof part.userData.shiftIndex==='number') {
          part.material.emissive.copy(part.material.color);
          part.material.emissiveIntensity=part.userData.shiftIndex < Math.floor(rpm/800)? .65:0;
        }
      });
      scheduleDraw();
    },
    follow(horizontal, vertical) {
      if (reducedMotion.matches) return;
      targetTilt.set(THREE.MathUtils.clamp(vertical, -1, 1) * 0.12, THREE.MathUtils.clamp(horizontal, -1, 1) * 0.19);
      scheduleDraw();
    },
    pauseFollow() {
      targetTilt.copy(pointerTilt);
    },
    rotate(horizontal, vertical) {
      manualTilt.y = manualTilt.y + horizontal * 0.008;
      manualTilt.x = THREE.MathUtils.clamp(manualTilt.x + vertical * 0.008, -1.35, 1.35);
      scheduleDraw();
    },
    reset() {
      desiredZoom=1;
      manualTilt.set(0, 0);
      targetTilt.set(0, 0);
      pointerTilt.set(0, 0);
      scheduleDraw();
    },
    select(id) {
      active = id;
      scheduleDraw();
    },
    dispose() {
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange',scheduleDraw);
      disposeModel(highlight);
      reducedMotion.removeEventListener('change', updateMotionPreference);
      if (frame !== null) cancelAnimationFrame(frame);
      disposeModel(model);
      disposeModel(display);
      environment.dispose();
      renderer.dispose();
    },
  };
}
