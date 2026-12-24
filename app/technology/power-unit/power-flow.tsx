'use client';
import {useState} from 'react';
import s from '../technology.module.css';

const systems=[
 ['ICE','เครื่องยนต์สันดาปภายใน','เผาไหม้เชื้อเพลิงเพื่อสร้างแรงบิดที่เพลาข้อเหวี่ยง'],
 ['Turbo','เทอร์โบชาร์จเจอร์','ไอเสียหมุนเทอร์ไบน์เพื่อขับคอมเพรสเซอร์อัดอากาศเข้าเครื่องยนต์'],
 ['MGU-K','มอเตอร์และเครื่องกำเนิดไฟฟ้า','แลกเปลี่ยนพลังงานระหว่างระบบไฟฟ้ากับระบบส่งกำลัง'],
 ['Energy Store','แบตเตอรี่','เก็บไฟฟ้าที่เก็บคืนและจ่ายไฟเมื่อระบบต้องการความช่วยเหลือในการขับเคลื่อน'],
 ['Control Electronics','อิเล็กทรอนิกส์ควบคุม','จัดการการแลกเปลี่ยนกำลังไฟฟ้า การแปลงไฟ และคำสั่งควบคุม'],
 ['Gearbox','กระปุกเกียร์','ทดรอบและส่งแรงบิดไปยังล้อหลัง เป็นส่วนของระบบส่งกำลัง'],
];
const states=[
 ['เร่งด้วยเครื่องยนต์',['ไอเสีย','Turbo','อากาศอัด','ICE','Gearbox','ล้อหลัง'],'แรงจากเครื่องยนต์ไปยังล้อ เทอร์โบใช้ไอเสียช่วยอัดอากาศ'],
 ['เบรก',['ล้อหลัง','จานเบรก','ความร้อน'],'เบรกเสียดทานเปลี่ยนพลังงานจลน์เป็นความร้อน การเบรกสามารถทำร่วมกับการเก็บไฟได้'],
 ['เก็บพลังงาน',['ล้อหลัง','Gearbox','MGU-K','Control Electronics','Energy Store'],'MGU-K ทำงานเป็นเครื่องกำเนิด ระบบเก็บไฟไว้ใช้ภายหลัง'],
 ['จ่ายพลังงานไฟฟ้า',['Energy Store','Control Electronics','MGU-K','Gearbox','ล้อหลัง'],'MGU-K ทำงานเป็นมอเตอร์และช่วยส่งแรงบิดไปยังล้อหลัง'],
] as const;
export function PowerFlow(){
 const [mode,setMode]=useState(0),[part,setPart]=useState(0);
 return <>
  <section className={s.panel}>
   <h2>เส้นทางพลังงาน</h2>
   <div role="group" aria-label="สถานการณ์" className={s.row}>
    {states.map(([name],i)=><button type="button" key={name} aria-pressed={i===mode} onClick={()=>setMode(i)}>{name}</button>)}
   </div>
   <div aria-live="polite"><div className={s.flow}>{states[mode][1].map((node,i)=>{
    const index=systems.findIndex(([name])=>name===node);
    return <div key={node} className={s.row}>{i>0&&<b aria-label="ส่งต่อไปยัง">→</b>}{index>=0?<button type="button" onClick={()=>setPart(index)}>{node}</button>:<span>{node}</span>}</div>
   })}</div><p>{states[mode][2]}</p></div>
   <small>ภาพสาธิตเพื่อการศึกษา แสดงเส้นทางกำลังในแต่ละสถานการณ์</small>
  </section>
  <section className={s.panel}>
   <h2>องค์ประกอบ</h2>
   <div className={s.row}>{systems.map(([name],i)=><button type="button" aria-pressed={i===part} onClick={()=>setPart(i)} key={name}>{name}</button>)}</div>
   <div aria-live="polite"><h3>{systems[part][1]}</h3><p>{systems[part][2]}</p></div>
  </section>
 </>;
}
