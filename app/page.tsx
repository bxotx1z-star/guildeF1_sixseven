import Image from 'next/image';
import { teams } from './season';
import { Arrow, raceResult, SiteHeader } from './site-header';

const season = 2026;

export default function Home() {
  return (
    <>
      <SiteHeader page="roster" skipTo="#drivers" skipLabel="ข้ามไปยังรายชื่อนักขับ" />

      <a className="race-strip" href={raceResult}>
        <span className="shell race-strip-inner">
          <span className="race-label">การแข่งขันล่าสุด</span>
          <span className="race-name">กาตาร์ กรังด์ปรีซ์</span>
          <time dateTime="2026-11-29">29 พ.ย. 2026</time>
          <span className="race-link">ดูผลการแข่งขัน</span>
          <Arrow />
        </span>
      </a>

      <main className="shell">
        <section className="driver-section" id="drivers" aria-labelledby="drivers-title" tabIndex={-1}>
          <div className="section-heading">
            <div>
              <h1 id="drivers-title">นักขับ F1 {season}</h1>
              <p>รายชื่อช่วงท้ายฤดูกาล ณ กาตาร์กรังด์ปรีซ์</p>
            </div>
            <a className="section-link" href="#teams">ดูทีมทั้งหมด <Arrow direction="down" /></a>
          </div>
          <div className="card-grid driver-grid">
            {teams.flatMap((team, teamIndex) => team.drivers.map((driver) => (
              <article className="card driver-card" data-team={team.id} key={driver.id}>
                <Image
                  className="driver-image"
                  src={`/drivers/${driver.id}.webp`}
                  sizes="(max-width: 359px) 55vw, (max-width: 1024px) 28vw, 15vw"
                  fill
                  loading={teamIndex < 2 ? 'eager' : 'lazy'}
                  alt=""
                />
                <h2 className="driver-name" lang="en">
                  <span>{driver.givenName}</span>
                  {driver.familyName}
                </h2>
                <a className="driver-team" href={`#${team.id}`} lang="en">{team.name}</a>
                <p className="driver-number"><span className="visually-hidden">หมายเลขรถ </span>{driver.number}</p>
              </article>
            )))}
          </div>
        </section>

        <section className="team-section" id="teams" aria-labelledby="teams-title" tabIndex={-1}>
          <div className="section-heading">
            <div>
              <h2 id="teams-title">ทีม F1 {season}</h2>
              <p>รถแข่งและนักขับของทั้ง 11 ทีม</p>
            </div>
            <a className="section-link" href="#drivers">กลับไปดูนักขับ <Arrow direction="up" /></a>
          </div>
          <div className="card-grid team-grid">
            {teams.map((team) => (
              <article className="card team-card" id={team.id} data-team={team.id} key={team.id} tabIndex={-1}>
                <Image
                  className="car-image"
                  src={`/cars/${team.id}.webp`}
                  sizes="(max-width: 660px) 92vw, (max-width: 1700px) 46vw, 765px"
                  fill
                  alt={`รถแข่งของทีม ${team.name}`}
                />
                <h3 lang="en">{team.name}</h3>
                <ul className="team-drivers" lang="en">
                  {team.drivers.map((driver) => (
                    <li key={driver.id}>{driver.givenName} {driver.familyName}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <p><strong lang="en">F1 Guide</strong> คู่มือสำหรับคนเริ่มดู F1</p>
          <a href="https://www.formula1.com/en/teams">ภาพและข้อมูลจาก Formula 1 <Arrow /></a>
        </div>
      </footer>
    </>
  );
}
