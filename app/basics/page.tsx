import SpotlightCard from '../react-bits/SpotlightCard';
import ShinyText from '../react-bits/ShinyText';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Arrow, SiteHeader } from '../site-header';

export const metadata: Metadata = {
  title: 'เบสิค F1 | F1 Guide',
  description: 'คู่มือเริ่มดู Formula 1 ปี 2026 ตั้งแต่วันซ้อม ควอลิฟาย การนับคะแนน ธง ไปจนถึงพวงมาลัย 3D',
};

const flags = [
  { id: 'green', title: 'ธงเขียว', text: 'สนามเคลียร์ ขับต่อได้ตามปกติ' },
  { id: 'yellow', title: 'ธงเหลือง', text: 'มีอันตรายข้างหน้า ต้องลดความเร็วและห้ามแซง' },
  { id: 'red', title: 'ธงแดง', text: 'หยุดเซสชัน ลดความเร็วและทำตามคำสั่งของกรรมการ' },
  { id: 'blue', title: 'ธงฟ้า', text: 'ในวันแข่ง ให้เปิดทางรถข้างหลังที่กำลังจะแซงขึ้นรอบ' },
  { id: 'finish', title: 'ธงตาหมากรุก', text: 'สิ้นสุดเซสชันหรือการแข่งขัน' },
];

const racePoints = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export default function BasicsPage() {
  return (
    <>
      <SiteHeader page="basics" skipTo="#basics" skipLabel="ข้ามไปยังเนื้อหาเบสิค F1" />
      <main className="shell basics-page" id="basics" tabIndex={-1}>
        <SpotlightCard role="region" shape="beam" intensity={0.11} spotlightSize={360} className="basics-hero" aria-labelledby="basics-title">
          <div className="basics-hero-copy">
            <h1 className="guide-title" id="basics-title"><ShinyText text="เบสิค F1" color="#cac9d1" delay={3} /></h1>
            <p>เริ่มดู Formula 1 ฤดูกาล 2026 ตั้งแต่หาอันดับออกสตาร์ท ไปจนถึงปุ่มที่นักขับใช้ระหว่างแข่ง</p>
            <Link className="guide-action" href="/basics/steering-wheel">สำรวจพวงมาลัย 3D <Arrow /></Link>
          </div>
          <figure className="basics-car">
            {existsSync(join(process.cwd(), 'public/cars/redbullracing.webp')) &&
              <Image src="/cars/redbullracing.webp" width={1040} height={231} sizes="(max-width: 720px) 88vw, 61vw" loading="eager" alt="รถแข่ง Oracle Red Bull Racing ฤดูกาล 2026 จากด้านข้าง" />}
            <figcaption lang="en">Oracle Red Bull Racing <strong>RB22</strong></figcaption>
          </figure>
        </SpotlightCard>

        <nav className="basics-index" aria-label="หัวข้อเบสิค F1">
          <a href="#weekend">วันแข่ง</a>
          <a href="#qualifying">ควอลิฟาย</a>
          <a href="#points">คะแนน</a>
          <a href="#flags">ธงในสนาม</a>
        </nav>

        <section className="basics-section" id="weekend" aria-labelledby="weekend-title">
          <h2 id="weekend-title">หนึ่งสุดสัปดาห์แข่งอะไรบ้าง</h2>
          <div className="weekend-flow">
            <article><h3>วันศุกร์</h3><p className="weekend-session">ซ้อม</p><p>ทีมลองยางและตั้งค่ารถใน FP1 และ FP2</p></article>
            <article><h3>วันเสาร์</h3><p className="weekend-session">ควอลิฟาย</p><p>ซ้อมรอบสุดท้ายใน FP3 แล้วจับเวลาจัดกริดสตาร์ท</p></article>
            <article><h3>วันอาทิตย์</h3><p className="weekend-session">กรังด์ปรีซ์</p><p>แข่งจริง ชิงอันดับและสะสมคะแนนแชมป์</p></article>
          </div>
          <p className="guide-note">บางสนามใช้ตารางต่างจากนี้ ในสัปดาห์ Sprint จะมีซ้อมครั้งเดียว ตามด้วย Sprint Qualifying และจัดแข่ง Sprint ก่อนควอลิฟายกรังด์ปรีซ์</p>
        </section>

        <section className="basics-section" id="qualifying" aria-labelledby="qualifying-title">
          <h2 id="qualifying-title">ควอลิฟายหาใครออกตัวก่อน</h2>
          <p>นักขับพยายามทำเวลาต่อรอบให้เร็วที่สุด ผลควอลิฟายเป็นฐานของกริดสตาร์ท ซึ่งอาจเปลี่ยนได้จากโทษปรับกริด</p>
          <ol className="qualifying-flow">
            <li><strong lang="en">Q1</strong><span>22 คันลงสนาม</span><span>ตัด 6 คันที่ช้าที่สุด</span></li>
            <li><strong lang="en">Q2</strong><span>16 คันไปต่อ</span><span>ตัดอีก 6 คัน</span></li>
            <li><strong lang="en">Q3</strong><span>10 คันสุดท้าย</span><span>ชิงโพลโพซิชัน</span></li>
          </ol>
        </section>

        <section className="basics-section" id="points" aria-labelledby="points-title">
          <h2 id="points-title">จบอันดับไหน ได้กี่คะแนน</h2>
          <p>เมื่อกรังด์ปรีซ์เข้าเงื่อนไขให้คะแนนเต็ม นักขับ 10 อันดับแรกได้คะแนนตามนี้</p>
          <ol className="race-points" aria-label="คะแนนกรังด์ปรีซ์ตามอันดับ">
            {racePoints.map((points, index) => <li key={points}><span>ที่ {index + 1}</span><strong>{points}</strong></li>)}
          </ol>
          <p className="guide-note">Sprint ให้คะแนน 8 อันดับแรก จาก 8 ถึง 1 คะแนนเมื่อเข้าเงื่อนไข คะแนนของนักขับทั้งสองคนรวมกันเป็นคะแนนของทีม</p>
        </section>

        <section className="basics-section" id="flags" aria-labelledby="flags-title">
          <h2 id="flags-title">อ่านธงระหว่างดูแข่ง</h2>
          <ul className="flag-list">
            {flags.map((flag) => <li key={flag.id}><span className="flag-swatch" data-flag={flag.id} aria-hidden="true" /><strong>{flag.title}</strong><span>{flag.text}</span></li>)}
          </ul>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <p><strong lang="en">F1 Guide</strong> เบสิคฤดูกาล 2026</p>
          <div className="guide-sources">
            <a href="https://www.formula1.com/en/latest/article/drivers-teams-cars-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc">คู่มือ Formula 1</a>
            <a href="https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-flags.T5DqOqbWI6S4Va8Y5yMld">ธงในสนาม</a>
          </div>
        </div>
      </footer>
    </>
  );
}
