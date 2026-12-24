import { EngineerPage } from '../_engineer/ui';
import { openF1,provider } from '../_engineer/openf1';
import { RefreshData } from '../refresh-data';
import s from '../_engineer/engineer.module.css';
import { QuerySelect,TelemetryChart } from './telemetry-chart';

export const metadata={title:'Telemetry Analyzer | F1 Guide'};
type Query=Record<string,string|string[]|undefined>;
function integer(value:Query[string],minimum:number,maximum:number){
 const n=typeof value==='string'&&/^\d+$/.test(value)?Number(value):NaN;
 return Number.isSafeInteger(n)&&n>=minimum&&n<=maximum?n:undefined;
}
async function load(query:Query){
 const latest=new Date().getUTCFullYear();
 const year=integer(query.season,2023,latest)??latest;
 const selection={year,latest,meetings:[] as Awaited<ReturnType<typeof openF1.meetings>>,sessions:[] as Awaited<ReturnType<typeof openF1.sessions>>,
   drivers:[] as Awaited<ReturnType<typeof openF1.drivers>>,laps:[] as Awaited<ReturnType<typeof openF1.laps>>,alternate:[] as Awaited<ReturnType<typeof openF1.laps>>,
   meeting:undefined as number|undefined,session:undefined as number|undefined,driver:undefined as number|undefined,other:undefined as number|undefined,
   lap:undefined as number|undefined,otherLap:undefined as number|undefined,
   a:undefined as Awaited<ReturnType<typeof openF1.lapSamples>>|undefined,b:undefined as Awaited<ReturnType<typeof openF1.lapSamples>>|undefined,
   error:''};
 try{
  selection.meetings=await openF1.meetings(year);
  selection.meeting=selection.meetings.find(r=>r.meeting_key===integer(query.meeting,1,1e6))?.meeting_key;
  if(!selection.meeting)return selection;
  selection.sessions=await openF1.sessions(year,selection.meeting);
  selection.session=selection.sessions.find(r=>r.session_key===integer(query.session,1,1e6))?.session_key;
  if(!selection.session)return selection;
  selection.drivers=await openF1.drivers(selection.session);
  selection.driver=selection.drivers.find(r=>r.driver_number===integer(query.driver,1,999))?.driver_number;
  selection.other=selection.drivers.find(r=>r.driver_number!==selection.driver&&r.driver_number===integer(query.other,1,999))?.driver_number;
  if(!selection.driver)return selection;
  [selection.laps,selection.alternate]=await Promise.all([openF1.laps(selection.session,selection.driver),
   selection.other?openF1.laps(selection.session,selection.other):[]]);
  const a=selection.laps.find(r=>r.lap_number===integer(query.lap,1,220));
  const b=selection.alternate.find(r=>r.lap_number===integer(query.otherLap,1,220));
  selection.lap=a?.lap_number;selection.otherLap=b?.lap_number;
  if(!a)return selection;
  selection.a=await openF1.lapSamples(selection.session,selection.driver,a,query.location==='1');
  if(b&&selection.other)selection.b=await openF1.lapSamples(selection.session,selection.other,b);
 }catch(error){
  const safe=error instanceof Error&&/^(OpenF1|คำขอ OpenF1|รูปแบบข้อมูล|โครงสร้างข้อมูล|ข้อมูล OpenF1)/.test(error.message);
  selection.error=safe?(error as Error).message:'โหลด OpenF1 ไม่สำเร็จหรือหมดเวลารอ';
 }
 return selection;
}
export default async function Page({searchParams}:{searchParams:Promise<Query>}){
 const query=await searchParams;
 const t=await load(query);
 const driver=(number:number)=>t.drivers.find(r=>r.driver_number===number)?.full_name??'';
 return <EngineerPage title="Telemetry Analyzer" workspace>
  <p>ข้อมูลย้อนหลัง OpenF1 ตั้งแต่ปี 2023 เลือกสนาม เซสชัน นักขับ และรอบที่สมบูรณ์</p>
  <section className={s.panel}><div className={s.grid}>
   <QuerySelect name="season" label="ฤดูกาล" value={t.year} options={Array.from({length:t.latest-2022},(_,i)=>[t.latest-i,String(t.latest-i)])}/>
   <QuerySelect name="meeting" label="กรังด์ปรีซ์" value={t.meeting} options={t.meetings.map(r=>[r.meeting_key,r.meeting_name])}/>
   {t.meeting&&<QuerySelect name="session" label="เซสชันย้อนหลัง" value={t.session} options={t.sessions.map(r=>[r.session_key,r.session_name+' · '+r.date_start.slice(0,10)])}/>}
   {t.session&&<QuerySelect name="driver" label="นักขับ A" value={t.driver} options={t.drivers.map(r=>[r.driver_number,r.full_name])}/>}
   {t.driver&&<>
    <QuerySelect name="lap" label="รอบ A" value={t.lap} options={t.laps.map(r=>[r.lap_number,'รอบ '+r.lap_number+' · '+r.lap_duration+' s'])}/>
    <QuerySelect name="other" label="นักขับ B (เปรียบเทียบ)" value={t.other} options={t.drivers.filter(r=>r.driver_number!==t.driver).map(r=>[r.driver_number,r.full_name])}/>
   </>}
   {t.other&&<QuerySelect name="otherLap" label="รอบ B" value={t.otherLap} options={t.alternate.map(r=>[r.lap_number,'รอบ '+r.lap_number+' · '+r.lap_duration+' s'])}/>}
   {t.lap&&<QuerySelect name="location" label="ตำแหน่งรถ A" value={query.location==='1'?1:0} options={[[0,'ปิด'],[1,'โหลดตำแหน่งรอบนี้']]}/>}
  </div>
  {t.error&&<div role="alert"><p className={s.status}>{t.error}</p><RefreshData/></div>}
  {!t.error&&((!t.meetings.length)||(t.meeting&&!t.sessions.length)||(t.session&&!t.drivers.length)||(t.driver&&!t.laps.length))&&<p role="status">ไม่พบข้อมูลย้อนหลังสำหรับตัวเลือกนี้</p>}
  </section>
  {t.a&&(
   <section className={s.panel}>
    <h2>{t.sessions.find(r=>r.session_key===t.session)?.session_name} · {t.meetings.find(r=>r.meeting_key===t.meeting)?.meeting_name}</h2>
    <p>A · {driver(t.driver)} · รอบ {t.lap} · {t.a.duration} วิ · เริ่ม {new Date(t.a.start).toISOString()} · ดึงข้อมูล {new Date(t.a.at).toISOString()}</p>
    {t.b&&<p>B · {driver(t.other)} · รอบ {t.otherLap} · {t.b.duration} วิ · เริ่ม {new Date(t.b.start).toISOString()} · ดึงข้อมูล {new Date(t.b.at).toISOString()}</p>}
    <TelemetryChart key={[t.session,t.driver,t.lap,t.other,t.otherLap].join('-')} a={t.a.rows} b={t.b?.rows??[]} points={t.a.points} nameA={driver(t.driver)} nameB={driver(t.other)}/>
    {query.location==='1'&&!t.a.points.length&&<p>ตำแหน่งรถ A ยังใช้ไม่ได้ในรอบนี้</p>}
   </section>
  )}
  <footer><a href={provider}>OpenF1 · แหล่งข้อมูลและ schema ↗</a> · <a href="https://openf1.org/">แผน Community สำหรับข้อมูลย้อนหลัง ↗</a></footer>
 </EngineerPage>;
}
