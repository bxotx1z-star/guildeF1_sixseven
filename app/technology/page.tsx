import s from './technology.module.css';
export const metadata={title:'เทคโนโลยี Formula 1 | F1 Guide'};
const topics=[
 ['F1 Car Explorer','หมุนรถ 3D และแยกชิ้นส่วนของรถแนวคิดปี 2026','/technology/car'],
 ['Steering Wheel','สำรวจตัวควบคุมบนพวงมาลัย Mercedes W11 ปี 2020','/basics/steering-wheel'],
 ['Power Unit','ติดตามการส่งกำลังและการเก็บพลังงานปี 2026','/technology/power-unit'],
 ['Aerodynamics','เปรียบเทียบ Corner Mode และ Straight Mode','/technology/car?part=front-wing'],
 ['Braking System','ดูจานเบรก คาลิเปอร์ และการถ่ายน้ำหนัก','/technology/car?part=brake-ducts#chassis'],
 ['Suspension','ทดลองปรับการยุบตัวและมุมเลี้ยว','/technology/car?part=front-suspension#chassis'],
 ['Tyres','ทำความเข้าใจบทบาทของยางหน้าและหลัง','/technology/car?part=front-tyres'],
];
export default function Page(){return <div className={s.page}><header><h1>เทคโนโลยี Formula 1</h1><p>สำรวจรถแข่งผ่านโมเดลที่หมุนและแยกชิ้นส่วนได้</p></header>
<div className={s.cards}>{topics.map(([title,desc,href])=><a key={title} href={href}><h2>{title}</h2><p>{desc} ↗</p></a>)}</div></div>}
