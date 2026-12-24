import { EngineerPage } from '../_engineer/ui';
import s from '../_engineer/engineer.module.css';
export const metadata={title:'Race Engineer | F1 Guide'};
const tools=[['/simulator/strategy','Race Strategy','ลองเลือกยางและรอบเข้า Pit แล้วเปรียบเทียบผล'],['/circuits','Circuit Explorer','ค้นหาสนาม ดูข้อมูลตามฤดูกาลและผลการแข่งขัน'],['/telemetry','Telemetry Analyzer','อ่านรอบขับและเปรียบเทียบข้อมูลจาก OpenF1']];
export default function Page(){return <EngineerPage title="Race Engineer"><p>ทดลองวางแผนแข่ง สำรวจสนาม และอ่านข้อมูลการขับ</p><div className={s.grid}>
 {tools.map(([href,title,detail])=><a className={s.card} key={href} href={href}><h2>{title} ↗</h2><p>{detail}</p></a>)}
 </div></EngineerPage>}
