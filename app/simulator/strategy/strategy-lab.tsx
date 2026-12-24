'use client';
import {useState} from 'react';
import {circuitFacts,tyreRules} from '../../_engineer/circuit-facts';
import {compounds,preset,compare,raceTime,type Compound,type Scenario,type Stint} from '../../_engineer/strategy';
import s from '../../_engineer/engineer.module.css';

const names=['One-stop','Two-stop','Three-stop','Custom'];
const colors=['#ff6970','#80d4ff','#f3dc78','#a9f4a5'];
const tyres={Soft:'#ff6268',Medium:'#ffdc63',Hard:'#e1e4ef',Intermediate:'#61d585',Wet:'#61adff'};
const defaultConfig:Scenario={laps:53,base:82,pit:22,rain:0,wetness:'damp',temperature:32,traffic:0,caution:0,cautionType:'SC',wear:1};
export function StrategyLab({circuit}:{circuit?:string}){
 const [track,setTrack]=useState(circuit==='monaco'?'monaco':circuit&&circuit!=='monza'?'custom':'monza');
 const [config,setConfig]=useState({...defaultConfig,laps:circuit==='monaco'?78:53});
 const [first,setFirst]=useState<Compound>('Medium');
 const [custom,setCustom]=useState<Stint[]>(preset(config.laps,1,'Medium'));
 const [focus,setFocus]=useState(3),[lap,setLap]=useState(1);
 const [metric,setMetric]=useState<'time'|'degradation'|'total'>('time');
 const [challenge,setChallenge]=useState('');
 const [error,setError]=useState('');
 function changeLaps(next:number){
  setConfig(prev=>({...prev,laps:next,rain:Math.min(prev.rain,next),traffic:Math.min(prev.traffic,next),caution:Math.min(prev.caution,next)}));
  setCustom(preset(next,Math.min(custom.length-1,next-1),first));setLap(1);setError('');
 }
 const plans=[1,2,3].map(stops=>preset(config.laps,stops,first)).concat([custom]);
 const results=compare(config,plans);
 const best=Math.min(...results.map(result=>result.total));
 const row=results[focus].rows[lap-1];
 const domain=results.flatMap(r=>r.rows.map(l=>l[metric]));
 const min=Math.min(...domain),span=Math.max(.01,Math.max(...domain)-min);
 function updateStint(index:number,patch:Partial<Stint>){
  const next=custom.map((stint,i)=>i===index?{...stint,...patch}:stint);
  if(next.some((stint,i)=>stint.end<=(next[i-1]?.end??0)||stint.end>config.laps)){
    setError('รอบเข้าพิทต้องเรียงตามลำดับและเหลืออย่างน้อยหนึ่งรอบต่อช่วง');return;
  }
  setError('');setCustom(next);
 }
 function exercise(value:string){
  setChallenge(value);
  const start=Math.max(2,Math.floor(config.laps*.44));
  setConfig({...config,caution:value==='sc'?start:0,rain:value==='rain'?start:0,wear:value==='wear'?1.8:1,traffic:value==='pit'?start:0});
  if(value==='rain')setCustom([{end:start-1,tyre:first},{end:config.laps,tyre:config.wetness==='wet'?'Wet':'Intermediate'}]);
  else setCustom(preset(config.laps,1,first));
 }
 return <>
  <p>แบบจำลองเพื่อการศึกษา เวลาและค่าพารามิเตอร์เป็นสมมติฐานของแบบจำลองนี้</p>
  <div className={s.split+' '+s.strategyWorkspace}>
   <section className={s.panel}><h2>ตั้งค่าแข่ง</h2>
    <label>สนาม<select aria-label="สนาม" value={track} onChange={e=>{setTrack(e.target.value);changeLaps(circuitFacts[e.target.value]?.laps??53)}}>
      <option value="monza">Monza 2026</option><option value="monaco">Monaco 2026</option><option value="custom">{circuit&&!circuitFacts[circuit]?circuit:'กำหนดเอง'}</option>
    </select></label>
    {circuitFacts[track]&&<a href={circuitFacts[track].source}>อ้างอิงจำนวนรอบ Formula 1 ↗</a>}
    <label>จำนวนรอบ {config.laps}<input type="range" min="4" max="100" value={config.laps} onChange={e=>changeLaps(+e.target.value)}/></label>
    <label>ยางออกตัว<select aria-label="ยางออกตัว" value={first} onChange={e=>{const tyre=e.target.value as Compound;setFirst(tyre);updateStint(0,{tyre})}}>{compounds.map(tyre=><option key={tyre}>{tyre}</option>)}</select></label>
    {([['base','เวลาพื้นฐาน (วินาที)',45,180],['pit','เวลาที่เสียในพิท (วินาที)',0,80],['temperature','อุณหภูมิพื้นสนาม (°C)',5,65],['rain','ฝนเริ่มที่รอบ (0 = ไม่มี)',0,config.laps],['traffic','เจอรถขวางที่รอบ (0 = ไม่มี)',0,config.laps],['caution','เริ่มลดความเร็วที่รอบ (0 = ไม่มี)',0,config.laps]] as const).map(([key,label,low,high])=>
      <label key={key}>{label} · {config[key]}<input type="range" aria-label={label} min={low} max={high} value={config[key]} onChange={e=>setConfig({...config,[key]:+e.target.value})}/></label>)}
    <div className={s.row}>
     <label>สภาพฝน<select value={config.wetness} onChange={e=>setConfig({...config,wetness:e.target.value as Scenario['wetness']})}><option value="damp">เปียกบางส่วน</option><option value="wet">ฝนหนัก</option></select></label>
     <label>ประเภทลดความเร็ว<select value={config.cautionType} onChange={e=>setConfig({...config,cautionType:e.target.value as Scenario['cautionType']})}><option>SC</option><option>VSC</option></select></label>
    </div>
   </section>
   <section className={s.panel}>
    <h2>เปรียบเทียบแผน</h2>
    <div className={s.row}>{names.map((name,i)=><button type="button" key={name} aria-pressed={i===focus} onClick={()=>setFocus(i)}>{name}</button>)}</div>
    <div className={s.comparisonGrid}>{results.map((result,i)=><div key={i} className={s.comparison}>
     <strong>{names[i]} · {raceTime(result.total)}</strong>
     <p>+{(result.total-best).toFixed(1)} วิ · เสียในพิท {result.pitLoss.toFixed(1)} วิ</p>
     <span className={s.bar} style={{width:(best/result.total*100)+'%',background:colors[i]}}/>
     {result.needsSecondDry&&<small className={s.status}>ใช้ยางแห้งชนิดเดียว</small>}
    </div>)}</div>
    <label>ค่าบนกราฟ<select value={metric} onChange={e=>setMetric(e.target.value as typeof metric)}>
     <option value="time">เวลาต่อรอบ</option><option value="degradation">เวลาที่เสียจากยางเสื่อม</option><option value="total">เวลาสะสม</option>
    </select></label>
    <svg className={s.chart} viewBox="0 0 640 240" role="img" aria-label={'กราฟ '+metric+' หน่วยวินาที เปรียบเทียบสี่แผน'}>
     <text x="8" y="17" fill="white" fontSize="13">{(min+span).toFixed(1)} s</text><text x="8" y="219" fill="white" fontSize="13">{min.toFixed(1)} s</text>
     {results.map((result,i)=><polyline key={i} fill="none" stroke={colors[i]} strokeWidth={focus===i?3:1.5}
       strokeDasharray={['none','8 3','4 3','2 3'][i]} points={result.rows.map((r,j)=>(52+568*j/(config.laps-1))+','+(215-192*(r[metric]-min)/span)).join(' ')}/>)}
     <path d={'M'+(52+568*(lap-1)/(config.laps-1))+' 20v200'} stroke="white" opacity=".65"/>
     {results[focus].rows.filter(r=>r.stop).map(r=><text key={r.lap} x={52+568*(r.lap-1)/(config.laps-1)} y="235" fill="white" fontSize="10">P{r.lap-1}</text>)}
    </svg>
    <label>ดูรอบ {lap}<input type="range" min="1" max={config.laps} value={lap} onChange={e=>setLap(+e.target.value)}/></label>
    <p>{row.compound} · อายุ {row.age} รอบ · รอบนี้ {row.time.toFixed(2)} วิ · สะสม {raceTime(row.total)}{row.stop?' · ออกจากพิท':''}{row.underCaution?' · ลดความเร็ว':''}</p>
    <div className={s.timeline} aria-label="ช่วงยาง">
     {plans[focus].map((stint,i)=>{const start=(plans[focus][i-1]?.end??0)+1;return <button type="button" key={i} style={{borderBottomColor:tyres[stint.tyre]}}
      aria-pressed={lap>=start&&lap<=stint.end} onClick={()=>setLap(start)}><span className={s.stintBadge}><span aria-hidden="true" className={s.stintLetter} style={{borderColor:tyres[stint.tyre]}}>{stint.tyre[0]}</span>{stint.tyre} · {start}–{stint.end}</span></button>})}
    </div>
   </section>
  </div>
  <section className={s.panel}>
   <h2>แผนกำหนดเอง</h2>
   <label>จำนวนครั้งเข้า Pit<select value={custom.length-1} onChange={e=>{setCustom(preset(config.laps,+e.target.value,first));setError('')}}>
    {Array.from({length:Math.min(config.laps,7)},(_,i)=><option key={i}>{i}</option>)}
   </select></label>
   <div className={s.grid}>{custom.map((stint,i)=><div key={i}>
    <label>ยางช่วง {i+1}<select value={stint.tyre} onChange={e=>updateStint(i,{tyre:e.target.value as Compound})}>{compounds.map(tyre=><option key={tyre}>{tyre}</option>)}</select></label>
    {i<custom.length-1&&<label>เข้าพิทหลังรอบ {stint.end}<input type="range" aria-label={'เข้าพิทช่วง '+(i+1)} min={(custom[i-1]?.end??0)+1} max={custom[i+1].end-1} value={stint.end} onChange={e=>updateStint(i,{end:+e.target.value})}/></label>}
   </div>)}</div>
   {error&&<p role="alert">{error}</p>}
  </section>
  <section className={s.panel}><h2>โจทย์ Race Engineer</h2>
   <label>สถานการณ์<select value={challenge} onChange={e=>exercise(e.target.value)}>
    <option value="">สนามปกติ</option><option value="sc">Safety Car</option><option value="rain">ฝนเริ่มตก</option><option value="wear">ยางเสื่อมเร็ว</option><option value="pit">Undercut หรือ Overcut</option>
   </select></label>
   {challenge==='sc'&&<p>ลองเลื่อนจุดเข้าพิทให้รถกลับออกมาในช่วง SC โมเดลลดเวลาเสียในพิท แต่เวลาบนสนามช้าลง</p>}
   {challenge==='rain'&&<p>ลองสลับยางฝนเร็วขึ้นหรือช้าลง ดูเวลาที่เสียจากยางไม่เหมาะกับพื้นสนาม</p>}
   {challenge==='wear'&&<p>อัตราเสื่อมเชิงเส้นเพิ่ม 80% ลองแบ่ง stint ให้สั้นลงเทียบกับเวลาที่เสียไปในพิท</p>}
   {challenge==='pit'&&<p>ลองเข้าพิทก่อนเจอรถขวาง หรืออยู่ต่อและเข้าทีหลัง โมเดลเปรียบเทียบผลของยางใหม่กับรถขวางโดยไม่มีตำแหน่งคู่แข่ง</p>}
  </section>
  <details className={s.panel}><summary>สมมติฐานและกติกาที่เกี่ยวข้อง</summary>
   <p>เวลาต่อรอบรวมเวลาพื้นฐาน ค่าต่างของยาง การเสื่อมตามอายุและอุณหภูมิ เชื้อเพลิงที่ลดลง รถขวาง ฝน การลดความเร็ว และเวลาในพิทตามเงื่อนไข ตัวเลขทุกค่าเป็นสมมติฐาน ยกเว้นจำนวนรอบอ้างอิงของสนามที่ระบุ</p>
   <p>FIA ปี 2026 ข้อ B6.3.6 กำหนดอย่างน้อยสองสเปกยางแห้งเมื่อไม่ได้ใช้ยางฝน และต้องมีสเปกบังคับของสนามอย่างน้อยหนึ่งชนิด ตัวจำลองเตือนเมื่อใช้ยางแห้งชนิดเดียว การจัดสรรจริงขึ้นกับประกาศรายสนาม</p>
   <a href={tyreRules}>กติกา FIA ปี 2026 ↗</a>
  </details>
 </>;
}
