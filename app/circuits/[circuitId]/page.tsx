import { dashboard } from '../../_f1/dashboard';
import { formatRaceDate } from '../../_f1/home-data';
import { EngineerPage } from '../../_engineer/ui';
import { circuitFacts } from '../../_engineer/circuit-facts';
import { Heading,Info,Invalid,selection,Results,type Query } from '../../(data)/_dashboard/shared';
import s from '../../_engineer/engineer.module.css';

export const metadata={title:'ข้อมูลสนามแข่ง | F1 Guide'};
export default async function Page({params,searchParams}:{params:Promise<{circuitId:string}>;searchParams:Query}){
 const {circuitId}=await params;
 const {year}=await selection(searchParams);
 if(!year||!/^[a-z0-9_-]+$/i.test(circuitId))return <EngineerPage title="ข้อมูลสนาม"><Invalid/><a href="/circuits">กลับไปค้นหาสนาม</a></EngineerPage>;
 const calendar=await dashboard.calendar(year);
 const races=calendar.rows.filter(r=>r.circuitId===circuitId);
 const race=races[0];
 const facts=Object.hasOwn(circuitFacts,circuitId)?circuitFacts[circuitId as keyof typeof circuitFacts]:null;
 const known=facts?.season===year?facts:null;
 const title=race?.venue?.name||race?.name||facts?.name||'ข้อมูลสนาม';
 const history=await Promise.all(races.filter(r=>Date.parse(r.startsAt??r.date)<=Date.now()).map(async r=>({
  race:r, data:await dashboard.session(year,r.round,'results'),
 })));
 return <EngineerPage title={title}>
  <Heading title="ผลและข้อมูลตามฤดูกาล" path={'/circuits/'+circuitId} year={year} secondary/>
  <a href={'/circuits?season='+year}>← สนามทั้งหมด</a>
  <Info feed={calendar}/>
  {!race&&!calendar.error&&<p>ไม่พบสนามนี้ในปฏิทินปี {year}</p>}
  {race&&<section className={s.panel+' '+s.circuitHero}>
   <h2>{race.name}</h2><p>{formatRaceDate(race)}</p>
   {race.venue&&<p>{race.venue.city} · {race.venue.country} · <a href={'https://www.google.com/maps/search/?api=1&query='+race.venue.lat+','+race.venue.lon}>ดูตำแหน่งสนาม ↗</a></p>}
   {known?<><p>ความยาว {known.length} กม. · {known.corners} โค้ง · {known.laps} รอบ · ระยะทางแข่ง {known.distance} กม.</p>
    <p><a href={known.source}>ข้อมูลสนาม Formula 1 ↗</a> · <a href={known.guide}>คู่มือโค้ง ↗</a></p></>:<p>ยังไม่มีตัวเลขระยะทางและจำนวนโค้งที่ยืนยันแล้วสำหรับสนามและปีนี้</p>}
   <p>หน้านี้แสดงตำแหน่งสนามจาก Jolpica ยังไม่มีชุดพิกัดแผนผังที่ยืนยันสิทธิ์และรุ่นสนามแล้ว</p>
   <a href={'/simulator/strategy?circuit='+circuitId}>ทดลองวางแผนแข่ง ↗</a>
  </section>}
  {history.map(entry=><section key={entry.race.round} className={s.panel}>
   <h2>ผลรอบ {entry.race.round} · {year}</h2><a href={'/race-center?season='+year+'&round='+entry.race.round}>เปิด Race Center ↗</a>
   <Results feed={entry.data} mode="results"/>
  </section>)}
 </EngineerPage>;
}
