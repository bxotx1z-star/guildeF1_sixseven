'use client';

import { Component, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimationContext } from '../../animations';
import { wheelControls, type WheelControl } from './controls';
import type { WheelScene } from './wheel-scene';
import s from './experience.module.css';

const tour = ['drs','screen','led','shift-up','brake-balance','talk','strategy'];
const sessionGroups = [
  ['ระบบเบรก','brake-balance brake-minus brake-plus brake-migration engine-brake'],
  ['เกียร์และดิฟเฟอเรนเชียล','shift-up shift-down neutral entry mid high-speed'],
  ['การจัดการกำลัง','strategy hpp overtake'],
  ['หน้าจอและการตั้งค่า','screen led menu accept plus-one plus-ten'],
  ['วิทยุและข้อมูลรถ','talk mark'],
];

function ComponentInfo({ control }: { control: WheelControl }) {
  const category = sessionGroups.find(([, ids]) => ids.split(' ').includes(control.id))?.[0] ?? 'การจัดการการแข่งขัน';
  return <>
    <small>{category} · W11 / 2020</small>
    <h2><span lang="en">{control.label}</span> · {control.name}</h2>
    <p>{control.description}</p>
  </>;
}

class ViewerBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Diagram({ active, select }: { active?: WheelControl; select: (control: WheelControl) => void }) {
  return <div className={s.diagram} role="group" aria-label="ผังพวงมาลัย 2D">
    {wheelControls.map(control => <button key={control.id} type="button" aria-pressed={active?.id===control.id}
      aria-label={control.label+' '+control.name} onClick={()=>select(control)}
      style={{left:(50+control.x*11)+'%', top:(50-control.y*22)+'%'}}>{control.label}</button>)}
  </div>;
}

export function WheelViewer({ modelUrl }: { modelUrl?: string }) {
  const [version,setVersion]=useState(0);
  const [fallback,setFallback]=useState<WheelControl>(wheelControls[0]);
  return <ViewerBoundary key={version} fallback={<div className="shell">
    <p role="status">ตัวแสดง 3D เกิดข้อผิดพลาด ใช้ผัง 2D ได้</p>
    <Diagram active={fallback} select={setFallback}/><ComponentInfo control={fallback}/>
    <button type="button" onClick={()=>setVersion(n=>n+1)}>ลองเปิด 3D ใหม่</button>
  </div>}><Experience modelUrl={modelUrl}/></ViewerBoundary>;
}

function Experience({ modelUrl }: { modelUrl?: string }) {
  const {enabled}=useContext(AnimationContext);
  const stage=useRef<HTMLDivElement>(null);
  const shell=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const scene=useRef<WheelScene>(null);
  const points=useRef(new Map<number,[number,number]>());
  const [status,setStatus]=useState('loading');
  const [reason,setReason]=useState('');
  const [schematic,setSchematic]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [active,setActive]=useState<WheelControl>();
  const [mode,setMode]=useState('explore');
  const [step,setStep]=useState(0);
  const [quality,setQuality]=useState('auto');
  const [spin,setSpin]=useState(false);
  const [gear,setGear]=useState(3);
  const [throttle,setThrottle]=useState(35);
  const rpm=3600+throttle*85;
  const ready=status==='ready';

  useEffect(()=>{
    const surface=canvas.current, container=stage.current;
    const controller=new AbortController();
    function lost(event:Event){
      event.preventDefault();
      setReason('WebGL สูญเสียการเชื่อมต่อกับอุปกรณ์กราฟิก');
      setStatus('unavailable');
    }
    function restored(){setStatus('loading');setAttempt(n=>n+1);}
    surface.addEventListener('webglcontextlost',lost);
    surface.addEventListener('webglcontextrestored',restored);
    import('./wheel-scene').then(async ({mountWheel})=>{
      if(controller.signal.aborted) return;
      const result=await mountWheel(container,surface,controller.signal,modelUrl);
      if(controller.signal.aborted){result?.dispose();return;}
      scene.current=result;
      setSchematic(Boolean(result?.schematic));
      setReason(result?'':'เบราว์เซอร์หรืออุปกรณ์เปิด WebGL2 ไม่ได้');
      setStatus(result?'ready':'unavailable');
    }).catch(()=>{
      if(controller.signal.aborted) return;
      setReason('เริ่มต้นตัวแสดง 3D ไม่สำเร็จ');
      setStatus('unavailable');
    });
    return ()=>{
      controller.abort();
      surface.removeEventListener('webglcontextlost',lost);
      surface.removeEventListener('webglcontextrestored',restored);
      scene.current?.dispose();
      scene.current=null;
      points.current.clear();
    };
  },[modelUrl,attempt]);
  useEffect(()=>{scene.current?.quality(quality)},[quality,status]);
  useEffect(()=>{scene.current?.motion(enabled,spin)},[enabled,spin,status]);
  useEffect(()=>{scene.current?.telemetry(gear,rpm)},[gear,rpm,status]);
  useEffect(()=>{scene.current?.select(active?.id??null)},[active,status]);

  function choose(control:WheelControl){
    setActive(control);
    setSpin(false);
    scene.current?.preset(control.x*.08);
  }
  function activate(control: WheelControl) {
    choose(control);
    if (mode === 'demo' && control.id === 'shift-up') setGear(n => Math.min(8, n + 1));
    if (mode === 'demo' && control.id === 'shift-down') setGear(n => Math.max(1, n - 1));
  }
  function guide(index:number){
    setStep(index);
    choose(wheelControls.find(control=>control.id===tour[index]));
  }
  function changeMode(value:string){
    setMode(value);
    if(value==='tour') guide(0);
  }
  async function fullscreen(){
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(shell.current.requestFullscreen) await shell.current.requestFullscreen();
      else setReason('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ');
    } catch {setReason('ไม่สามารถเปิดโหมดเต็มจอได้');}
  }
  return <div className={'shell '+s.experience} ref={shell} onKeyDown={event=>{
    if(event.key==='Escape'){setActive(undefined);setSpin(false);}
  }}>
    <div className={s.tools} role="group" aria-label="โหมดการเรียนรู้">
      {[['explore','สำรวจ'],['tour','ทัวร์แนะนำ'],['demo','ทดลองใช้']].map(([value,label])=>
        <button key={value} type="button" aria-pressed={mode===value} onClick={()=>changeMode(value)}>{label}</button>)}
    </div>
    <div className={s.layout}>
      <div className={s.viewer}>
        <div className={s.stage} ref={stage} data-state={status}
          onPointerDown={event=>{
            if(!ready||event.button!==0||(event.target as Element).closest('button'))return;
            setSpin(false);
            points.current.set(event.pointerId,[event.clientX,event.clientY]);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event=>{
            const old=points.current.get(event.pointerId);
            if(!old)return;
            const pair=[...points.current.entries()].find(([id])=>id!==event.pointerId)?.[1];
            if(pair){
              const before=Math.hypot(old[0]-pair[0],old[1]-pair[1]);
              if(before>4)scene.current?.zoom(Math.hypot(event.clientX-pair[0],event.clientY-pair[1])/before);
            } else scene.current?.rotate(event.clientX-old[0],event.clientY-old[1]);
            points.current.set(event.pointerId,[event.clientX,event.clientY]);
          }}
          onLostPointerCapture={event=>points.current.delete(event.pointerId)}>
          <canvas key={attempt} ref={canvas} aria-hidden="true"/>
          <div className={s.hotspots} hidden={!ready}>
            {wheelControls.map(control=><button type="button" key={control.id} data-control={control.id}
              aria-label={control.label+' '+control.name} aria-pressed={active?.id===control.id}
              aria-controls="wheel-info" title={control.label+' · '+control.name} onClick={()=>activate(control)}
              className={s.hotspot}/>)}
          </div>
          {status==='loading'&&<p className={s.loading} role="status">กำลังเตรียมพวงมาลัย 3D…</p>}
        </div>
        {status==='unavailable'&&<Diagram active={active} select={activate}/>}
        {reason&&<p role="status">{reason}</p>}
        {status==='unavailable'&&<button type="button" onClick={()=>{setStatus('loading');setAttempt(n=>n+1)}}>ลองเปิด 3D ใหม่</button>}
        {ready&&<>
          <p>{schematic?'แบบจำลองเพื่อการศึกษา · รูปทรงและตำแหน่งโดยประมาณ':'โมเดล GLB · จุดอ้างอิงของเว็บไซต์'} · ลากเพื่อหมุน ใช้สองนิ้วหรือปุ่มเพื่อซูม</p>
          <div className={s.tools} aria-label="มุมมอง" role="group">
            {[['ด้านหน้า',0],['สามส่วน',.65],['ด้านข้าง',Math.PI/2],['ด้านหลัง',Math.PI]].map(([label,angle])=>
              <button key={label} type="button" onClick={()=>{setSpin(false);scene.current?.preset(Number(angle));}}>{label}</button>)}
            <button type="button" aria-label="ซูมเข้า" onClick={()=>scene.current?.zoom(1.2)}>+</button>
            <button type="button" aria-label="ซูมออก" onClick={()=>scene.current?.zoom(1/1.2)}>−</button>
            <button type="button" onClick={()=>{setSpin(false);setActive(undefined);scene.current?.reset()}}>มุมเดิม</button>
            <button type="button" aria-pressed={spin&&enabled} disabled={!enabled} onClick={()=>setSpin(v=>!v)}>หมุนอัตโนมัติ</button>
            <button type="button" onClick={fullscreen}>เต็มจอ</button>
            <label>กราฟิก <select value={quality} onChange={event=>setQuality(event.target.value)}>
              {['auto','low','medium','high'].map(level=><option key={level}>{level}</option>)}
            </select></label>
          </div>
        </>}
      </div>
      <aside className={s.info} id="wheel-info">
        <div className={s.selection} aria-live="polite">
          {active?<ComponentInfo control={active}/>:<h2>เลือกจุดบนพวงมาลัย</h2>}
        </div>
        {mode==='tour'&&<div className={s.tools}>
          <button type="button" disabled={!step} onClick={()=>guide(step-1)}>ก่อนหน้า</button>
          <span>{step+1} / {tour.length}</span>
          <button type="button" disabled={step===tour.length-1} onClick={()=>guide(step+1)}>ถัดไป</button>
        </div>}
        {mode==='demo'&&<div className={s.demo}>
          <h2>ทดลอง LCD</h2>
          <p>ข้อมูลจำลองเพื่อการศึกษา</p>
          <p>เกียร์ {gear} · {gear*32} km/h · {rpm} RPM</p>
          <p>รอบ 37 / 53 · Δ −0.428 s · พลังงาน 69%</p>
          <div className={s.tools}>
            <button type="button" disabled={gear<=1} onClick={()=>setGear(n=>n-1)}>ลดเกียร์</button>
            <button type="button" disabled={gear>=8} onClick={()=>setGear(n=>n+1)}>เพิ่มเกียร์</button>
          </div>
          <label>ปรับรอบเครื่องจำลอง <input type="range" value={throttle} onChange={e=>setThrottle(Number(e.target.value))}/></label>
          <progress aria-label="ไฟเปลี่ยนเกียร์" max={15} value={Math.floor(rpm/800)}/>
        </div>}
        <label>ตัวควบคุมทั้ง 25 รายการ
          <select value={active?.id??''} onChange={event=>{
            const control=wheelControls.find(item=>item.id===event.target.value);
            if(control)choose(control);
          }}><option value="" disabled>เลือกตัวควบคุม</option>
          {wheelControls.map(control=><option key={control.id} value={control.id}>{control.label} · {control.name}</option>)}
          </select>
        </label>
      </aside>
    </div>
    <details className={s.directory}><summary>คำอธิบายตัวควบคุมทั้งหมด</summary>
      <dl>{wheelControls.map(control=><div key={control.id}>
        <dt><button type="button" onClick={()=>{choose(control);shell.current.querySelector('#wheel-info')?.scrollIntoView()}}>{control.label} · {control.name}</button></dt>
        <dd>{control.description}</dd>
      </div>)}</dl>
    </details>
  </div>;
}
