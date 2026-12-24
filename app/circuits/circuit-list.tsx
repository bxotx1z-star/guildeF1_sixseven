'use client';
import {useState} from 'react';
import dynamic from 'next/dynamic';
import type { Race } from '../_f1/jolpica';
import s from '../_engineer/engineer.module.css';
const Globe=dynamic(()=>import('../race-hero').then(module=>module.Globe),{ssr:false});

export function CircuitList({races,year}:{races:Race[];year:number}){
 const [search,setSearch]=useState(''),[country,setCountry]=useState(''),[preview,setPreview]=useState('');
 const circuits=[...new Map(races.map(r=>[r.circuitId,r])).values()];
 const countries=[...new Set(circuits.map(r=>r.venue?.country).filter(Boolean))].sort();
 const results=circuits.filter(r=>(!country||r.venue?.country===country)&&[r.name,r.circuitId,r.venue?.name,r.venue?.city,r.venue?.country].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 const race=results.find(r=>r.circuitId===preview);
 const link=(id:string)=>'/circuits/'+encodeURIComponent(id)+'?season='+year;
 return <>
  <div className={s.row}>
   <label>ค้นหาสนาม<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
   <label>ประเทศ<select value={country} onChange={e=>setCountry(e.target.value)}><option value="">ทุกประเทศ</option>
    {countries.map(c=><option key={c}>{c}</option>)}
   </select></label>
  </div>
  <p role="status">พบ {results.length} สนาม</p>
  {race?.venue&&<section className={s.panel+' '+s.atlasPreview}>
    <a href={link(race.circuitId)}>{race.venue.name||race.name} · ดูโปรไฟล์ ↗</a>
    <Globe lat={race.venue.lat} lon={race.venue.lon}/>
  </section>}
  <div className={s.grid}>{results.map(r=><article className={s.panel} key={r.circuitId}>
    <h2><a href={link(r.circuitId)}>{r.venue?.name||r.name}</a></h2>
    <p>{[r.venue?.city,r.venue?.country].filter(Boolean).join(' · ')}</p>
    {r.venue&&<button type="button" aria-pressed={preview===r.circuitId} onClick={()=>setPreview(r.circuitId)}>ดูตำแหน่งบนลูกโลก</button>}
  </article>)}</div>
 </>;
}
