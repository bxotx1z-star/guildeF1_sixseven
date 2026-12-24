const maxCache = 180;
export const provider = 'https://openf1.org/docs/';
type RecordRow = Record<string,unknown>;
type Driver = {driver_number:number;full_name:string;team_name:string};
type Meeting = {meeting_key:number;meeting_name:string};
export type SessionRow = {session_key:number;session_name:string;date_start:string;date_end:string;meeting_key:number};
export type LapRow = {lap_number:number;date_start:string;lap_duration:number};
export type Sample = {t:number;speed:number|null;rpm:number|null;gear:number|null;throttle:number|null;brake:number|null};
export type Point = {t:number;x:number;y:number};
type Entry={value:unknown[];at:number;expires:number};

function instant(value:unknown){return typeof value==='string'?Date.parse(value):NaN;}
function num(value:unknown,min:number,max:number):number|null {
 return typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max?value:null;
}
function validInt(value:unknown,min:number,max:number):value is number{
 return num(value,min,max)!==null&&Number.isInteger(value);
}
export function parseCar(value:unknown,start:number,end:number,session:number,driver:number):Sample[]{
 if(!Array.isArray(value)||value.length>6000)throw new Error('รูปแบบข้อมูลรถไม่ถูกต้อง');
 const unique=new Map<number,Sample>();
 for(const raw of value){
  if(!raw||typeof raw!=='object')continue;
  const row=raw as RecordRow, date=instant(row.date);
  if(row.session_key!==session||row.driver_number!==driver||!Number.isFinite(date)||date<start||date>=end)continue;
  const item={t:(date-start)/1000,speed:num(row.speed,0,450),rpm:num(row.rpm,0,20000),gear:num(row.n_gear,0,8),
   throttle:num(row.throttle,0,100),brake:num(row.brake,0,100)};
  if(Object.values(item).slice(1).some(metric=>metric!==null))unique.set(item.t,item);
 }
 return [...unique.values()].sort((a,b)=>a.t-b.t);
}
export { nearest } from './time-cursor.ts';

export function createOpenF1({fetcher=globalThis.fetch,now=Date.now}={}){
 const cache=new Map<string,Entry>();
 const pending=new Map<string,Promise<{value:unknown[];at:number}>>();
 const sent:number[]=[];
 let blockedUntil=0,last=0;
 function fetchRows(path:string,limit:number,expires:number){
  const previous=cache.get(path);
  const time=now();
  if(previous&&previous.expires>time)return Promise.resolve(previous);
  const running=pending.get(path);
  if(running)return running;
  const request=(async()=>{
   while(sent.length&&sent[0]<=time-60000)sent.shift();
   if(blockedUntil>time||sent.length>=25)throw new Error('OpenF1 ถึงขีดจำกัดคำขอชั่วคราว กรุณาลองใหม่ภายหลัง');
   const slot=Math.max(time,last+400);
   if(slot-time>2000)throw new Error('คำขอ OpenF1 หนาแน่น กรุณาลองใหม่');
   last=slot;sent.push(slot);
   if(slot>time)await new Promise(resolve=>setTimeout(resolve,slot-time));
   if(blockedUntil>now())throw new Error('OpenF1 อยู่ระหว่างพักคำขอ');
   const response=await fetcher('https://api.openf1.org/v1/'+path,{signal:AbortSignal.timeout(6000),cache:'no-store',redirect:'error'});
   if(response.status===429){
    const retry=response.headers.get('Retry-After');
    const delay=retry&&/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry??'')-now();
    blockedUntil=now()+Math.max(1000,Number.isFinite(delay)?delay:60000);
    throw new Error('OpenF1 จำกัดจำนวนคำขอ (429)');
   }
   if(response.status===401||response.status===403)throw new Error('OpenF1 ไม่อนุญาตให้เข้าถึงชุดข้อมูลนี้');
   if(!response.ok&&response.status!==404)throw new Error('OpenF1 ตอบ HTTP '+response.status);
   let value:unknown=[];
   if(response.ok){
    const reader=response.body?.getReader();
    if(!reader)throw new Error('OpenF1 ไม่มีเนื้อหาตอบกลับ');
    let size=0,json='';const decoder=new TextDecoder();
    try{
     for(;;){
      const chunk=await reader.read();if(chunk.done)break;
      size+=chunk.value.byteLength;
      if(size>1800000){await reader.cancel();throw new Error('ข้อมูล OpenF1 เกินขนาดที่กำหนด');}
      json+=decoder.decode(chunk.value,{stream:true});
     }
    }finally{reader.releaseLock();}
    value=JSON.parse(json+decoder.decode());
   }
   if(!Array.isArray(value)||value.length>limit||value.some(r=>!r||typeof r!=='object'||Array.isArray(r)))
    throw new Error('โครงสร้างข้อมูล OpenF1 ไม่ตรงที่คาด');
   const at=now(), entry={value,at,expires:at+(value.length?expires:60000)};
   cache.delete(path);cache.set(path,entry);
   if(cache.size>maxCache)cache.delete(cache.keys().next().value);
   return entry;
  })().finally(()=>pending.delete(path));
  pending.set(path,request);
  return request;
 }
 const day=86400000;
 function records<T>(entry:{value:unknown[]},check:(row:RecordRow)=>boolean):T[]{
  return (entry.value as RecordRow[]).filter(check) as T[];
 }
 return {
  async meetings(year:number){
   if(!validInt(year,2023,new Date(now()).getUTCFullYear()))throw new Error('ปีไม่มีข้อมูล OpenF1');
   return records<Meeting>(await fetchRows('meetings?year='+year,60,day),r=>r.year===year&&validInt(r.meeting_key,1,1e6)&&typeof r.meeting_name==='string');
  },
  async sessions(year:number,meeting:number){
   if(!validInt(year,2023,new Date(now()).getUTCFullYear())||!validInt(meeting,1,1e6))throw new Error('การเลือก session ไม่ถูกต้อง');
   return records<SessionRow>(await fetchRows('sessions?year='+year+'&meeting_key='+meeting,25,day),
    r=>r.year===year&&r.meeting_key===meeting&&validInt(r.session_key,1,1e6)&&typeof r.session_name==='string'&&Number.isFinite(instant(r.date_start))&&instant(r.date_end)<now()-3600000&&r.is_cancelled!==true);
  },
  async drivers(session:number){
   if(!validInt(session,1,1e6))throw new Error('รหัส session ไม่ถูกต้อง');
   return records<Driver>(await fetchRows('drivers?session_key='+session,40,day),r=>r.session_key===session&&validInt(r.driver_number,1,999)&&typeof r.full_name==='string');
  },
  async laps(session:number,driver:number){
   if(!validInt(session,1,1e6)||!validInt(driver,1,999))throw new Error('รหัสนักขับหรือ session ไม่ถูกต้อง');
   return records<LapRow>(await fetchRows('laps?session_key='+session+'&driver_number='+driver,220,day),
    r=>r.session_key===session&&r.driver_number===driver&&validInt(r.lap_number,1,220)&&Number.isFinite(instant(r.date_start))&&num(r.lap_duration,20,600)!==null);
  },
  async lapSamples(session:number,driver:number,lap:LapRow,location=false){
   const start=instant(lap.date_start), duration=num(lap.lap_duration,20,600);
   if(!validInt(session,1,1e6)||!validInt(driver,1,999)||!Number.isFinite(start)||duration===null||start<1672531200000||start>=now())
    throw new Error('ช่วงข้อมูลรอบไม่ถูกต้อง');
   const end=start+duration*1000;
   const bounds='?session_key='+session+'&driver_number='+driver+'&date%3E'+encodeURIComponent(new Date(start).toISOString())
    +'&date%3C'+encodeURIComponent(new Date(end).toISOString());
   const feed=await fetchRows('car_data'+bounds,3500,day);
   let points:Point[]=[];
   if(location){
    try{
     const map=await fetchRows('location'+bounds,4000,day);
     points=(map.value as RecordRow[]).flatMap(r=>{
      const x=num(r.x,-1e7,1e7),y=num(r.y,-1e7,1e7),t=(instant(r.date)-start)/1000;
      return r.driver_number===driver&&r.session_key===session&&x!==null&&y!==null&&t>=0&&t<duration?[{x,y,t}]:[];
     }).sort((a,b)=>a.t-b.t);
    }catch{/* Telemetry remains available when the optional position feed is unavailable. */}
   }
   return {rows:parseCar(feed.value,start,end,session,driver),points,at:feed.at,duration,start};
  },
 };
}
export const openF1=createOpenF1();
