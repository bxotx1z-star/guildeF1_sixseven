'use client';

import { useContext,useEffect,useRef,useState } from 'react';
import { AnimationContext } from '../../animations';
import { fia, formula1, internal, parts, tour } from './parts';
import type { CarScene } from './scene';
import s from '../technology.module.css';

const modes=[['exterior','ภายนอก'],['explode','แยกชิ้นส่วน'],['cutaway','เปิดตัวถัง'],['air','ทิศทางลม']];
const views=[['front','หน้า'],['rear','หลัง'],['side','ข้าง'],['top','บน'],['three','สามส่วน'],['cockpit','ห้องนักขับ']];
const steps=['ภาพรวมรถ F1','ปีกหน้าและอากาศพลศาสตร์','ยางและช่วงล่าง','ห้องนักขับและ Halo','พื้นรถและดิฟฟิวเซอร์','ชุดขับเคลื่อน','ปีกหลัง','Active Aerodynamics'];

export function Explorer({initial,modelUrl}:{initial?:string;modelUrl?:string}){
  const {enabled}=useContext(AnimationContext);
  const [part,setPart]=useState(parts.some(item=>item.id===initial)?initial!:'nose');
  const [mode,setMode]=useState(internal.includes(part)?'cutaway':part==='front-wing'?'air':'exterior');
  const [spread,setSpread]=useState(.65), [straight,setStraight]=useState(false), [spin,setSpin]=useState(false);
  const [quality,setQuality]=useState('auto'),[attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState('loading'),[message,setMessage]=useState('');
  const [steer,setSteer]=useState(0),[load,setLoad]=useState(0),[step,setStep]=useState(-1);
  const stage=useRef<HTMLDivElement>(null), canvas=useRef<HTMLCanvasElement>(null), full=useRef<HTMLDivElement>(null);
  const scene=useRef<CarScene>(null);
  const item=parts.find(row=>row.id===part)!;
  useEffect(()=>{
    const surface=canvas.current!,element=stage.current!;
    const controller=new AbortController();
    function lost(event:Event){
      event.preventDefault();setMessage('WebGL สูญเสียการเชื่อมต่อกับอุปกรณ์กราฟิก');setStatus('unavailable');
    }
    surface.addEventListener('webglcontextlost',lost);
    import('./scene').then(async ({mount})=>{
      if(controller.signal.aborted)return;
      const result=await mount(surface,element,modelUrl,controller.signal);
      if(controller.signal.aborted){result?.dispose();return;}
      scene.current=result;
      if(!result)setMessage('เบราว์เซอร์เปิด WebGL2 ไม่ได้');
      setStatus(result?'ready':'unavailable');
    }).catch(()=>{
      if(!controller.signal.aborted){setMessage('เริ่มตัวแสดง 3D ไม่สำเร็จ');setStatus('unavailable');}
    });
    return ()=>{controller.abort();surface.removeEventListener('webglcontextlost',lost);scene.current?.dispose();scene.current=null;};
  },[attempt,modelUrl]);
  useEffect(()=>{
    scene.current?.update({part,mode,spread,straight,motion:enabled,spin,quality,steer,load});
  },[part,mode,spread,straight,enabled,spin,quality,steer,load,status]);
  function choose(id:string){
    setPart(id);setSpin(false);
    if(internal.includes(id))setMode(old=>old==='explode'?old:'cutaway');
    else setMode(old=>old==='reference'?'exterior':old);
    scene.current?.focus(id);
  }
  function guide(index:number){
    setStep(index);choose(tour[index]);
    setMode(index===5?'cutaway':index===7?'air':'exterior');
    setStraight(index===7);
    if(index===0)scene.current?.view('three');
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(full.current?.requestFullscreen) await full.current.requestFullscreen();
      else setMessage('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ');
    }catch{setMessage('เปิดโหมดเต็มจอไม่ได้');}
  }
  return <div className={s.page}>
    <header><small className={s.accent}>กติกา Formula 1 · ฤดูกาล 2026</small><h1>F1 Car Explorer</h1>
      <p>หมุนรถ เลือกชิ้นส่วน และดูการทำงานของปีกกับชุดขับเคลื่อน · แบบจำลองเพื่อการศึกษา</p></header>
    <div className={s.layout}>
      <div className={s.viewer} ref={full}>
        <div className={s.stage} ref={stage} data-status={status}>
          <canvas key={attempt} ref={canvas} aria-hidden="true"/>
          {parts.map(row=><button key={row.id} type="button" className={s.spot} hidden={status!=='ready'}
            data-part={row.id} aria-label={row.en+' · '+row.th} title={row.en}
            aria-controls="car-details" aria-pressed={part===row.id} onClick={()=>choose(row.id)}/>)}
          {status==='loading'&&<p role="status">กำลังเตรียมโมเดลรถ…</p>}
        </div>
        {status==='unavailable'&&<div className={s.diagram}>
          <svg viewBox="0 0 440 140" role="img" aria-label="ผังตัวรถจากด้านบน">
            <path fill="#a5192a" d="M210 48 60 53 60 44 27 44 27 96 60 96 60 87 210 92 277 113 365 95 365 106 408 106 408 34 365 34 365 45 277 27Z"/>
            <path fill="#434953" d="M140 41h39v19h-39z M140 80h39v19h-39z M328 37h41v24h-41z M328 79h41v24h-41z"/>
            <ellipse fill="#202329" cx="245" cy="70" rx="37" ry="16"/>
            <circle fill="#fafafa" cx={220-item.position[2]*56} cy={70+item.position[0]*40} r="7"/>
          </svg>
          <p role="status">{message} · ผังรถ 2D</p>
          <div className={s.parts}>{parts.map(row=><button key={row.id} type="button" aria-pressed={part===row.id} onClick={()=>choose(row.id)}>{row.en}</button>)}</div>
          <button type="button" onClick={()=>{setMessage('');setStatus('loading');setAttempt(n=>n+1)}}>ลองเปิด 3D ใหม่</button>
        </div>}
        {status==='ready'&&<div className={s.controls}>
          <div className={s.row} role="group" aria-label="การแสดงผล">
            {[...modes,...(modelUrl?[['reference','โมเดลภายนอก']]:[])].map(([id,label])=>
              <button key={id} type="button" aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
          </div>
          {mode==='explode'&&<label>ระดับการแยกชิ้นส่วน<input type="range" min="0" max="1.4" step=".05" value={spread} onChange={event=>setSpread(Number(event.target.value))}/></label>}
          {mode==='air'&&<p>แนวทางไหลของอากาศเพื่ออธิบายหลักการ · ไม่ใช่ผล CFD</p>}
          <div className={s.row} role="group" aria-label="มุมมอง">
            {views.map(([id,label])=><button key={id} type="button" onClick={()=>{setSpin(false);scene.current?.view(id)}}>{label}</button>)}
            <button type="button" aria-label="ซูมเข้า" onClick={()=>scene.current?.zoom(.8)}>＋</button>
            <button type="button" aria-label="ซูมออก" onClick={()=>scene.current?.zoom(1.25)}>−</button>
            <button type="button" onClick={()=>{setSpin(false);scene.current?.view('three')}}>มุมเดิม</button>
            <button type="button" aria-pressed={spin&&enabled} disabled={!enabled} onClick={()=>setSpin(v=>!v)}>หมุนอัตโนมัติ</button>
            <button type="button" onClick={fullscreen}>เต็มจอ</button>
          </div>
          <label>คุณภาพกราฟิก<select value={quality} onChange={e=>setQuality(e.target.value)}>
            {['auto','low','medium','high'].map(level=><option key={level}>{level}</option>)}</select></label>
          {message&&<p role="status">{message}</p>}
        </div>}
      </div>
      <aside className={s.panel} id="car-details">
        <label>เลือกชิ้นส่วน<select value={part} onChange={e=>choose(e.target.value)}>
          {parts.map(row=><option value={row.id} key={row.id}>{row.en} · {row.th}</option>)}
        </select></label>
        <div aria-live="polite">
          <small>{item.category} · FIA {item.rule}</small>
          <h2>{item.en}</h2><h3>{item.th}</h3>
          <p>{item.role}</p><p>{item.effect}</p>
        </div>
        <a href={fia}>กติกา FIA ปี 2026 · {item.rule} ↗</a>
        {part==='power-unit'&&<a href="/technology/power-unit">สำรวจการไหลของพลังงาน ↗</a>}
        {(part==='cockpit'||part==='steering')&&<a href="/basics/steering-wheel">เปรียบเทียบกับพวงมาลัย Mercedes W11 ปี 2020 ↗</a>}
        <h2>ทัวร์แนะนำ</h2>
        {step>=0&&<><p>{step+1} / {tour.length} · {steps[step]}</p><progress max={tour.length} value={step+1} aria-label="ความคืบหน้าทัวร์"/></>}
        <div className={s.row}>
          {step<0?<button type="button" onClick={()=>guide(0)}>เริ่มทัวร์</button>:<>
            <button type="button" disabled={step===0} onClick={()=>guide(step-1)}>ก่อนหน้า</button>
            <button type="button" disabled={step===tour.length-1} onClick={()=>guide(step+1)}>ถัดไป</button>
            <button type="button" onClick={()=>guide(0)}>เริ่มใหม่</button>
            <button type="button" onClick={()=>setStep(-1)}>ออกจากทัวร์</button></>}
        </div>
      </aside>
    </div>
    <section className={s.panel}>
      <h2>Active Aerodynamics</h2>
      <div className={s.row} role="group" aria-label="องศาปีก">
        <button type="button" aria-pressed={!straight} onClick={()=>{setStraight(false);if(status==='ready'){setMode('air');scene.current?.view('three');}}}>Corner Mode</button>
        <button type="button" aria-pressed={straight} onClick={()=>{setStraight(true);if(status==='ready'){setMode('air');scene.current?.view('three');}}}>Straight Mode</button>
      </div>
      <p aria-live="polite">{straight?'ปีกหน้าและปีกหลังลดมุมปะทะเพื่อลดแรงต้านบนทางตรง':'มุมปีกสูงขึ้นเพื่อช่วยสร้างแรงกดและเพิ่มการยึดเกาะในโค้ง'}</p>
      <p>ภาพสาธิตแสดงแนวกลไก มุมในโมเดลเป็นค่าประกอบภาพ</p>
      <a href={fia}>FIA C3.10 และ C3.11 ↗</a>
    </section>
    <section id="chassis" className={s.panel}>
      <h2>ช่วงล่างและเบรก</h2>
      <label>มุมเลี้ยวจำลอง<input type="range" min="-100" max="100" value={steer} onChange={e=>setSteer(Number(e.target.value))}/></label>
      <label>การถ่ายน้ำหนักขณะเบรก<input type="range" min="0" max="100" value={load} onChange={e=>setLoad(Number(e.target.value))}/></label>
      <svg viewBox="0 0 340 95" width="340" style={{maxWidth:'100%'}} role="img" aria-label="ผังจานเบรก คาลิเปอร์ และการยุบของช่วงล่างหน้า">
        <circle cx="56" cy="47" r="33" fill="#939caa" transform={'rotate('+steer*.2+' 56 47)'}/>
        <path d="M39 20 56 47 72 65 M37 62 56 47 70 31" stroke="#20252e" strokeWidth="5" transform={'rotate('+steer*.2+' 56 47)'}/>
        <rect x="70" y="28" width="21" height="37" rx="5" fill="#db3542"/>
        <path d={'M122 68 L151 '+(67-load*.28)+' L293 42'} fill="none" stroke="#f08485" strokeWidth="5"/>
        <path d={'M151 '+(65-load*.25)+' L158 15 L165 '+(65-load*.25)} fill="none" stroke="#a2acb9" strokeWidth="4"/>
      </svg>
      <p>จานหมุนตามล้อ ส่วนคาลิเปอร์บีบผ้าเบรกให้เสียดสีกับจาน ขณะชะลอภาระที่เพลาหน้าเพิ่มขึ้น ผังแสดงทิศทางการเปลี่ยนแปลงโดยประมาณ</p>
    </section>
    <footer><a href={fia}>FIA Section C · กติกาเทคนิค 2026</a> · <a href={formula1}>Formula 1 · คำอธิบายชุดขับเคลื่อน 2026</a></footer>
  </div>;
}
