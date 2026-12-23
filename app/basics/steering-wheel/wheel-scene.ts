import * as THREE from 'three';
import { makeWheelDiagram } from './wheel-diagram';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { wheelControls, type WheelControl } from './controls';

export type WheelScene = {
  schematic: boolean;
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
  ctx.fillText('7', 328, 278);
  ctx.font = '700 66px sans-serif';
  ctx.fillText('298', 61, 244);
  ctx.fillStyle = '#35d9b3';
  ctx.font = '700 54px sans-serif';
  ctx.fillText('−0.428', 501, 237);
  ctx.fillStyle = '#9db1c7';
  ctx.font = '600 26px sans-serif';
  ctx.fillText('KM/H', 67, 279);
  ctx.fillText('ERS 69%', 47, 370);
  ctx.fillText('STRAT 2', 313, 370);
  ctx.fillText('BB 55.5%', 585, 370);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(2.66, 1.45), material);
}

export async function mountWheel(stage: HTMLDivElement, canvas: HTMLCanvasElement, signal: AbortSignal, hasModel: boolean): Promise<WheelScene | null> {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context || signal.aborted) return null;

  let original: THREE.Group | undefined;
  if (hasModel) {
    try {
      const response = await fetch('/models/f1_steering_wheel_w11.glb', { signal });
      if (response.ok) {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        original = (await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')).scene;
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
  const display = makeDisplay();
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
  let active: WheelControl['id'] | null = null;
  let frame: number | null = null;
  let previousFrame = 0;

  function draw(time: number) {
    frame = null;
    if (context?.isContextLost()) {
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

    wheel.rotation.x = THREE.MathUtils.clamp(manualTilt.x + pointerTilt.x, -0.33, 0.33);
    wheel.rotation.y = THREE.MathUtils.clamp(manualTilt.y + pointerTilt.y, -0.58, 0.58);
    renderer.render(scene, camera);
    for (const anchor of anchors) {
      const point = wheel.localToWorld(projected.copy(anchor.point)).project(camera);
      const x = (point.x + 1) * 50;
      const y = (1 - point.y) * 50;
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
  resize();

  return {
    schematic: !original,
    follow(horizontal, vertical) {
      if (reducedMotion.matches) return;
      targetTilt.set(THREE.MathUtils.clamp(vertical, -1, 1) * 0.12, THREE.MathUtils.clamp(horizontal, -1, 1) * 0.19);
      scheduleDraw();
    },
    pauseFollow() {
      targetTilt.copy(pointerTilt);
    },
    rotate(horizontal, vertical) {
      manualTilt.y = THREE.MathUtils.clamp(manualTilt.y + horizontal * 0.008, -0.58, 0.58);
      manualTilt.x = THREE.MathUtils.clamp(manualTilt.x + vertical * 0.008, -0.33, 0.33);
      scheduleDraw();
    },
    reset() {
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
      reducedMotion.removeEventListener('change', updateMotionPreference);
      if (frame !== null) cancelAnimationFrame(frame);
      disposeModel(model);
      disposeModel(display);
      environment.dispose();
      renderer.dispose();
    },
  };
}
