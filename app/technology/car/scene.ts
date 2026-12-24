import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCar } from './model';
import { bodywork, internal, parts, spread, flapAngle } from './parts';

export type Display = {part:string;mode:string;spread:number;straight:boolean;motion:boolean;spin:boolean;quality:string;steer:number;load:number};
export type CarScene = {update:(state:Display)=>void;view:(angle:string)=>void;focus:(id:string)=>void;zoom:(scale:number)=>void;dispose:()=>void};
export async function mount(canvas:HTMLCanvasElement, stage:HTMLElement, modelUrl:string|undefined, signal:AbortSignal):Promise<CarScene|null>{
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!context || signal.aborted)return null;
  const car=buildCar();
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(37,1,.05,65);
  camera.position.set(7,5,8);
  const controls=new OrbitControls(camera,canvas);
  controls.minDistance=.7;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.49;
  controls.enablePan=false;
  controls.target.set(0,.45,0);controls.update();
  scene.add(car.root,new T.HemisphereLight(0xeaf0ff,0x666272,2));
  const key=new T.DirectionalLight(0xfff2e7,3);
  key.position.set(3,8,5);scene.add(key);
  const pmrem=new T.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.06);
  scene.environment=env.texture;scene.environmentIntensity=.8;
  room.dispose();pmrem.dispose();
  const halo=new T.Mesh(new T.RingGeometry(.19,.24,36),new T.MeshBasicMaterial({color:0xff493e,side:T.DoubleSide,depthTest:false}));
  halo.renderOrder=9;scene.add(halo);
  const air=new T.Group();
  const movers:T.Mesh[]=[];
  const lineMaterial=new T.LineBasicMaterial({color:0x57bdff,transparent:true,opacity:.55});
  const dotMaterial=new T.MeshBasicMaterial({color:0xa2ecff});
  const dotShape=new T.SphereGeometry(.045,8,6);
  const paths:T.CatmullRomCurve3[]=[];
  for(let i=-4;i<=4;i++){
    const x=i*.37;
    const curve=new T.CatmullRomCurve3([new T.Vector3(x,.62,4),new T.Vector3(x*1.17,.82,1.7),new T.Vector3(x*1.3,Math.abs(x)<.5?1.58:1.05,-.3),new T.Vector3(x*1.48,1.35,-3.7)]);
    air.add(new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(42)),lineMaterial));
    const dot=new T.Mesh(dotShape,dotMaterial);air.add(dot);movers.push(dot);paths.push(curve);
  }
  scene.add(air);
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d')!;
  const gradient=ctx.createRadialGradient(64,64,8,64,64,64);
  gradient.addColorStop(0,'#000d');gradient.addColorStop(1,'#0000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(4.6,8.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.035;scene.add(shadow);
  let current:Display;
  let frame=0, visible=true, disposed=false;
  let destination:T.Vector3|undefined, aim:T.Vector3|undefined;
  let external:T.Object3D|undefined;
  const externalController=new AbortController();
  if(modelUrl) void (async()=>{
    try {
      const { GLTFLoader }=await import('three/addons/loaders/GLTFLoader.js');
      const response=await fetch(modelUrl,{signal:AbortSignal.any([signal,externalController.signal,AbortSignal.timeout(8000)])});
      if(!response.ok) return;
      const loaded=(await new GLTFLoader().parseAsync(await response.arrayBuffer(),'/models/')).scene;
      if(disposed||signal.aborted){ release(loaded);return;}
      const bounds=new T.Box3().setFromObject(loaded);
      const size=bounds.getSize(new T.Vector3());
      if(!Number.isFinite(size.z)||size.z<.01){release(loaded);return;}
      const scale=6.6/size.z;
      loaded.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
      loaded.position.y+=size.y*scale*.5;loaded.scale.setScalar(scale);
      external=loaded; scene.add(loaded);loaded.visible=false;schedule();
    } catch { /* The procedural car remains available. */ }
  })();
  const projected=new T.Vector3(), world=new T.Vector3();
  const used:[number,number][]=[];
  const ray=new T.Raycaster();
  const direction=new T.Vector3();
  function draw(time:number){
    frame=0;
    if(disposed||!visible||document.hidden||context.isContextLost()||!current)return;
    if(destination&&aim){
      const factor=current.motion?.14:1;
      camera.position.lerp(destination,factor);controls.target.lerp(aim,factor);
      if(camera.position.distanceTo(destination)<.008&&controls.target.distanceTo(aim)<.008){destination=undefined;aim=undefined;}
    }
    controls.autoRotate=current.spin&&current.motion&&!destination;
    controls.update();
    for(const [i,dot] of movers.entries())dot.position.copy(paths[i].getPoint(((current.motion?time*.00035:0)+i/9)%1));
    const useExternal=Boolean(external&&current.mode==='reference');
    if(external)external.visible=useExternal;
    car.root.visible=!useExternal;
    stage.dataset.model=useExternal?'external':current.mode==='reference'?'procedural-fallback':'procedural';
    halo.visible=!useExternal;
    const selected=car.groups.get(current.part);
    if(selected){selected.getWorldPosition(halo.position);halo.quaternion.copy(camera.quaternion);}
    renderer.render(scene,camera);
    used.length=0;
    for(const item of [...parts].sort((a,b)=>Number(b.id===current.part)-Number(a.id===current.part))){
      const button=stage.querySelector<HTMLButtonElement>('[data-part="'+item.id+'"]');
      if(!button)continue;
      car.groups.get(item.id)!.getWorldPosition(world);
      projected.copy(world).project(camera);
      const x=(projected.x+1)*stage.clientWidth/2,y=(1-projected.y)*stage.clientHeight/2;
      direction.subVectors(world,camera.position);
      const distance=direction.length();
      ray.set(camera.position,direction.normalize());
      ray.far=Math.max(0,distance-.42);
      const occluded=ray.intersectObjects(car.root.children.filter(group=>group.visible&&group.name!==item.id),true).length>0;
      const show=!useExternal&&!occluded&&car.groups.get(item.id)!.visible&&(item.id===current.part||used.length<9)
        &&x>=22&&y>=22&&x<=stage.clientWidth-22&&y<=stage.clientHeight-22
        &&!used.some(([a,b])=>Math.abs(a-x)<44&&Math.abs(b-y)<44);
      button.hidden=!show;
      if(show){used.push([x,y]);button.style.left=x+'px';button.style.top=y+'px';}
    }
    if(destination||(current.motion&&(current.spin||current.mode==='air')))schedule();
  }
  function schedule(){if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
  controls.addEventListener('change',schedule);
  controls.addEventListener('start',()=>{destination=undefined;aim=undefined;});
  function resize(){
    if(!stage.clientWidth||!stage.clientHeight)return;
    camera.aspect=stage.clientWidth/stage.clientHeight;
    camera.fov=camera.aspect<1.3?48:37;camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);schedule();
  }
  const ro=new ResizeObserver(resize);ro.observe(stage);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});io.observe(stage);
  document.addEventListener('visibilitychange',schedule);
  function move(position:T.Vector3,target=new T.Vector3(0,.45,0)){
    destination=position;aim=target;schedule();
  }
  resize();
  return {
    update(state){
      const changeQuality=state.quality!==current?.quality;current=state;
      if(changeQuality){
        const cap=({auto:stage.clientWidth<550?1.2:1.65,low:1,medium:1.4,high:2})[state.quality]??1.4;
        renderer.setPixelRatio(Math.min(devicePixelRatio,cap));resize();
      }
      const cut=state.mode==='cutaway', exploded=state.mode==='explode';
      for(const item of parts){
        const group=car.groups.get(item.id)!;
        group.position.fromArray(item.position);
        if(exploded)group.position.add(new T.Vector3(...spread(item.position,state.spread)));
        group.visible=(cut||exploded||!internal.includes(item.id))&&(!cut||!bodywork.includes(item.id));
      }
      if(state.mode==='air')air.visible=true;else air.visible=false;
      car.flaps.forEach(flap=>{flap.rotation.x=-flapAngle(state.straight);});
      car.steering.forEach(pivot=>{pivot.rotation.y=state.steer*.006;pivot.position.y=-state.load*.0025;});
      const nose=car.groups.get('front-suspension')!;
      nose.rotation.x=state.load*.003;
      schedule();
    },
    view(name){
      const views:Record<string,[number,number,number]>={front:[0,2.5,10],rear:[0,2.5,-10],side:[10,2.8,0],top:[0,11,.01],three:[7,5,8],cockpit:[0,2.2,-.85]};
      move(new T.Vector3(...(views[name]??views.three)),name==='cockpit'?new T.Vector3(0,.9,.72):undefined);
    },
    focus(id){
      const group=car.groups.get(id);
      if(!group)return;
      const target=group.position.clone();
      move(target.clone().add(new T.Vector3(target.x<0?-3.2:3.2,2.6,target.z<0?-3.7:3.7)),target);
    },
    zoom(scale){
      const offset=camera.position.clone().sub(controls.target);
      const distance=T.MathUtils.clamp(offset.length()*scale,controls.minDistance,controls.maxDistance);
      move(controls.target.clone().add(offset.setLength(distance)),controls.target.clone());
    },
    dispose(){
      disposed=true;externalController.abort();cancelAnimationFrame(frame);
      ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',schedule);
      controls.dispose();scene.environment=null;env.dispose();release(scene);renderer.dispose();
    },
  };
}
function release(root:T.Object3D){
  const materials=new Set<T.Material>(),geometries=new Set<T.BufferGeometry>(),textures=new Set<T.Texture>(), bitmaps=new Set<ImageBitmap>();
  root.traverse(item=>{
    if(item instanceof T.Mesh||item instanceof T.Line){
      geometries.add(item.geometry);
      for(const material of [item.material].flat())materials.add(material);
    }
  });
  for(const material of materials){ for(const value of Object.values(material)) if(value instanceof T.Texture)textures.add(value);material.dispose(); }
  for(const geometry of geometries)geometry.dispose();
  for(const texture of textures){
    if(typeof ImageBitmap!=='undefined'&&texture.image instanceof ImageBitmap)bitmaps.add(texture.image);
    texture.dispose();
  }
  for(const bitmap of bitmaps)bitmap.close();
}
