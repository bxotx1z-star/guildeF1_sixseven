import { PowerFlow } from './power-flow';
import s from '../technology.module.css';
import { fia,formula1 } from '../car/parts';
export const metadata={title:'Power Unit 2026 | F1 Guide'};
export default function Page(){return <div className={s.page}>
  <header><small className={s.accent}>Formula 1 · ฤดูกาล 2026</small><h1>Power Unit</h1><p>สำรวจการส่งกำลังและการเก็บพลังงานในระบบไฮบริด</p></header>
  <PowerFlow/>
  <a href="/telemetry">ดูรอบเครื่องและตำแหน่งคันเร่งใน Telemetry Analyzer ↗</a>
  <p>กติกา 2026 ยกเลิก MGU-H ที่เคยเชื่อมกับชุดเทอร์โบ ระบบยังมีเทอร์โบและใช้ MGU-K สำหรับเก็บและจ่ายพลังงานไฟฟ้า</p>
  <footer><a href={fia}>FIA Section C · C5 และ C9 ↗</a> · <a href={formula1}>Formula 1 · ชุดขับเคลื่อน 2026 ↗</a></footer>
</div>}
