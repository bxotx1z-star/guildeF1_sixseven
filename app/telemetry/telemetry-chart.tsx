'use client';

import {useEffect,useState} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import type { Sample,Point } from '../_engineer/openf1';
import { nearest } from '../_engineer/time-cursor';
import s from '../_engineer/engineer.module.css';
const filters=['season','meeting','session','driver','lap','other','otherLap','location'];
export function QuerySelect({name,label,value,options}:{name:string;label:string;value?:number;options:[number,string][]}){
 const router=useRouter(),current=useSearchParams();
 return <label>{label}<select aria-label={label} value={value===undefined?'':String(value)} onChange={e=>{
  const params=new URLSearchParams(current.toString());
  const reset=name==='lap'?[]:name==='other'?['otherLap']:filters.slice(filters.indexOf(name)+1);
  for(const filter of reset)params.delete(filter);
  if(e.target.value)params.set(name,e.target.value);else params.delete(name);
  router.push('/telemetry?'+params.toString(),{scroll:false});
 }}>
  <option value="">เลือก{label}</option>
  {options.map(([id,text])=><option key={id} value={id}>{text}</option>)}
 </select></label>;
}
const channels=[['speed','ความเร็ว','km/h',450],['rpm','รอบเครื่อง','RPM',20000],['gear','เกียร์','',8],
 ['throttle','คันเร่ง','%',100],['brake','เบรก','%',100]] as const;
export function TelemetryChart({a,b,points,nameA,nameB}:{a:Sample[];b:Sample[];points:Point[];nameA:string;nameB:string}){
 const end=Math.max(0,a.at(-1)?.t??0,b.at(-1)?.t??0);
 const [time,setTime]=useState(0),[playing,setPlaying]=useState(false),[zoom,setZoom]=useState(1);
 const window=end/zoom,left=Math.min(Math.max(0,end-window),Math.max(0,time-window/2)),right=left+window;
 useEffect(()=>{
  if(!playing)return;
  let frame=0,last=0;
  function tick(now:number){
   if(!document.hidden&&last)setTime(t=>Math.min(end,t+Math.min(now-last,70)/1000));
   last=now;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
 },[playing,end]);
 useEffect(()=>{if(time>=end&&playing)setPlaying(false)},[time,end,playing]);

 if(!a.length&&!b.length)return <p role="status">ไม่พบตัวอย่างเทเลเมทรีในช่วงรอบที่เลือก</p>;
 const samples=[nearest(a,time),nearest(b,time)];
 const cursor=window>0?(time-left)/window:0;
 function line(rows:Sample[],key:typeof channels[number][0],max:number){
  let path='',last=-Infinity;
  for(const row of rows){
   const value=row[key];
   if(row.t<left||row.t>right||value===null)continue;
   const x=44+574*(row.t-left)/Math.max(.001,window),y=103-83*value/max;
   path+=(row.t-last>.8?'M':'L')+x.toFixed(1)+' '+y.toFixed(1)+' ';
   last=row.t;
  }
  return path;
 }
 const track=points.length?profile(points,nearest(points,time)):null;
 return <>
  <p>A เส้นทึบ · {nameA}{nameB&&b.length?' / B เส้นประ · '+nameB:''}</p>
  <details><summary>วิธีเทียบเวลาและอ่านจุดข้อมูล</summary><p>แกนเวลาเริ่มจากเวลาเริ่มรอบของแต่ละคน ตัวชี้ใช้ตัวอย่างใกล้สุดภายใน 0.45 วินาที ไม่มีการประมาณตัวเลขระหว่าง sample และตัดเส้นเมื่อช่องว่างเกิน 0.8 วินาที</p></details>
  <div className={s.playback}><div className={s.row}>
   <button type="button" onClick={()=>{if(time>=end)setTime(0);setPlaying(!playing)}}>{playing?'หยุด':'เล่น'}</button>
   <button type="button" disabled={zoom>=8} onClick={()=>setZoom(z=>z*2)}>ซูมกราฟ</button>
   <button type="button" onClick={()=>{setZoom(1);setTime(0);setPlaying(false)}}>รีเซ็ตมุมมอง</button>
  </div>
  <label>ตัวชี้เวลา {time.toFixed(2)} วินาที<input type="range" min="0" max={end} step=".05" value={time} onChange={e=>setTime(+e.target.value)}/></label></div>
  <div className={s.channels}>{channels.map(([key,label,unit,max])=><div key={key}>
    <h3>{label}</h3>
    <svg className={s.chart} style={{height:'clamp(110px,17vw,190px)'}} viewBox="0 0 640 130" role="img" aria-label={'กราฟ'+label}>
     <text fill="white" fontSize="12" x="5" y="20">{max}</text><text fill="white" fontSize="12" x="5" y="106">0</text>
     <path d="M42 20v83h576" fill="none" stroke="#535865"/>
     <path d={line(a,key,max)} fill="none" stroke="#ff6570" strokeWidth="2"/>
     <path d={line(b,key,max)} fill="none" stroke="#76dbff" strokeWidth="2" strokeDasharray="6 4"/>
     <path d={'M'+(44+574*cursor)+' 20v83'} stroke="white"/>
     <text x="44" y="125" fill="white" fontSize="12">{left.toFixed(1)} s</text><text x="555" y="125" fill="white" fontSize="12">{right.toFixed(1)} s</text>
    </svg>
    <p>A · {samples[0]?.[key]??'—'} {unit}{b.length?' / B · '+(samples[1]?.[key]??'—')+' '+unit:''}</p>
  </div>)}</div>
  {track&&<div><h3>ตำแหน่งรถ A จากตัวอย่าง OpenF1</h3><svg className={s.chart} viewBox="0 0 640 240" role="img" aria-label="เส้นทางที่รถ A วิ่งในรอบนี้">
   <path d={track.path} fill="none" stroke="#969fad" strokeWidth="2"/>
   {track.marker&&<circle cx={track.marker[0]} cy={track.marker[1]} r="6" fill="#ff656d"/>}
  </svg><p>พิกัดสัมพัทธ์ตามผู้ให้บริการ เส้นขาดเมื่อจุดห่างกันเกิน 0.8 วินาที</p></div>}
 </>;
}

function profile(points:Point[],selected?:Point){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const minX=Math.min(...xs),minY=Math.min(...ys);
 const width=Math.max(1,Math.max(...xs)-minX),height=Math.max(1,Math.max(...ys)-minY);
 const scale=Math.min(590/width,195/height);
 const location=(p:Point)=>[320+(p.x-minX-width/2)*scale,120-(p.y-minY-height/2)*scale];
 return {path:points.map((p,i)=>(i&&p.t-points[i-1].t<=.8?'L':'M')+location(p).join(' ')).join(' '),marker:selected&&location(selected)};
}
