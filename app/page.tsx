import { RaceHero } from './race-hero';
import Image from 'next/image';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Suspense } from 'react';
import { buildRoster, formatRaceDate, formatUpdatedAt, qatar, qatarRoster, readSeason } from './_f1/home-data';
import { loadOverview } from './_f1/vercel-overview';
import { Arrow, QatarResult, SiteHeader } from './site-header';
import { RefreshData } from './refresh-data';
import { ShimmerLink } from './magicui/shimmer-link';

type HomeProps = { searchParams: Promise<{ season?: string | string[] }> };
const skipLabel = 'ข้ามไปยังรายชื่อนักขับ';

export default function Home(props: HomeProps) {
  return <Suspense fallback={<HomeLoading />}><HomeContent {...props} /></Suspense>;
}

function HomeLoading() {
  return <>
    <SiteHeader page="roster" skipTo="#drivers" skipLabel={skipLabel} />
    <main className="shell driver-section" id="drivers" tabIndex={-1}>
      <h1>นักขับและทีม F1</h1>
      <p role="status">กำลังโหลดผลการแข่งขัน…</p>
      <section className="card-grid driver-grid roster-skeleton" aria-busy="true" aria-hidden="true" inert>
        {[0, 1, 2, 3].map(index => <article className="card driver-card" key={index}><h2 /><p /></article>)}
      </section>
      <section id="teams" tabIndex={-1} />
      <section id="race-results" tabIndex={-1} />
    </main>
  </>;
}

async function mediaFiles(directory: 'drivers' | 'cars') {
  const entries = await readdir(join(process.cwd(), 'public', directory), { withFileTypes: true }).catch(() => []);
  return new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
}

async function HomeContent({ searchParams }: HomeProps) {
  const query = await searchParams;
  const year = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Bangkok', year: 'numeric' }).format());
  const selected = readSeason(query.season, year);
  const [overview, portraits, cars] = await Promise.all([
    selected === null ? null : loadOverview(selected), mediaFiles('drivers'), mediaFiles('cars'),
  ]);
  const season = overview?.season ?? selected ?? year;
  const hasResult = overview && 'race' in overview;
  const snapshot = overview?.status === 'error' && season === 2026;
  const race = hasResult ? overview.race : snapshot ? qatar : null;
  const roster = hasResult ? buildRoster(overview.race, overview.results) : { teams: snapshot ? qatarRoster : [], unaffiliated: [] };
  const teams = roster.teams;
  const qatarRace = race?.season === 2026 && race.circuitId === 'losail';
  const raceName = qatarRace ? qatar.name : race?.circuitId === 'yas_marina' ? 'อาบูดาบี กรังด์ปรีซ์' : race?.name;
  const message = selected === null ? 'ปีที่ระบุอยู่นอกช่วงที่รองรับ'
    : overview?.status === 'empty' ? 'ยังไม่มีผลการแข่งขันสำหรับฤดูกาลนี้'
    : snapshot ? 'กำลังแสดงรายชื่อจากผลกาตาร์ปี 2026 ที่เก็บไว้'
    : overview?.status === 'error' ? 'โหลดข้อมูลการแข่งขันไม่ได้ในขณะนี้'
    : overview?.status === 'stale' ? 'กำลังแสดงข้อมูลล่าสุดที่ตรวจสอบได้ อาจยังไม่อัปเดต' : null;

  return (
    <>
      <SiteHeader page="roster" skipTo="#drivers" skipLabel={skipLabel} />

      {overview && <RaceHero calendar={overview.calendar ?? []} latest={race} initialTime={Date.now()} snapshot={snapshot} />}

      {race && <a className="race-strip" href="#race-results">
        <span className="shell race-strip-inner">
          <span className="race-label">{snapshot ? 'สนามอ้างอิง' : 'สนามล่าสุดที่มีผล'}</span>
          <span className="race-name">{raceName}</span>
          <time dateTime={race.startsAt ?? race.date}>{formatRaceDate(race)}</time>
          <span className="race-link">ดูผลการแข่งขัน</span>
          <Arrow direction="down" />
        </span>
      </a>}

      <main className="shell">
        <section className="driver-section" id="drivers" aria-labelledby="drivers-title" tabIndex={-1}>
          <div className="section-heading">
            <div>
              <h1 id="drivers-title">นักขับ F1 {season}</h1>
              {race && <p>รายชื่อจากผล {raceName}</p>}
              {hasResult && <p><a href="https://github.com/jolpica/jolpica-f1">แหล่งข้อมูล Jolpica F1</a> · ดึงข้อมูลเมื่อ <time dateTime={new Date(overview.fetchedAt).toISOString()}>{formatUpdatedAt(overview.fetchedAt)}</time></p>}
              {snapshot && <p><a href={QatarResult}>แหล่งข้อมูล Formula 1</a></p>}
              {message && <p role="status">{message}</p>}
              {overview && (overview.status === 'error' || overview.status === 'stale') && <RefreshData />}
            </div>
            <ShimmerLink className="section-link" href="#teams">ดูทีมทั้งหมด <Arrow direction="down" /></ShimmerLink>
          </div>
          <div className="card-grid driver-grid">
            {teams.flatMap((team, teamIndex) => team.drivers.map((driver) => (
              <article className="card driver-card" data-team={team.id} key={driver.id}>
                {driver.assetId && portraits.has(driver.assetId + '.webp') && <Image
                  className="driver-image"
                  src={`/drivers/${driver.assetId}.webp`}
                  sizes="(max-width: 359px) 55vw, (max-width: 1024px) 28vw, 15vw"
                  fill
                  loading={teamIndex < 2 ? 'eager' : 'lazy'}
                  alt=""
                />}
                <h2 className="driver-name" lang="en">
                  <span>{driver.givenName}</span>
                  {driver.familyName}
                </h2>
                <a className="driver-team" href={`#${team.id}`} lang="en">{team.name}</a>
                {driver.number !== null && <p className="driver-number"><span className="visually-hidden">หมายเลขรถ </span>{driver.number}</p>}
              </article>
            )))}
            {roster.unaffiliated.map(driver => <article className="card driver-card" key={driver.id}>
              <h2 className="driver-name" lang="en"><span>{driver.givenName}</span>{driver.familyName}</h2>
              <p className="driver-team">ทีมไม่ระบุ</p>
              {driver.number !== null && <p className="driver-number"><span className="visually-hidden">หมายเลขรถ </span>{driver.number}</p>}
            </article>)}
          </div>
        </section>

        <section className="team-section" id="teams" aria-labelledby="teams-title" tabIndex={-1}>
          <div className="section-heading">
            <div>
              <h2 id="teams-title">ทีม F1 {season}</h2>
              {race && <p>ทีมที่ปรากฏในผลสนามนี้ {teams.length} ทีม</p>}
            </div>
            <ShimmerLink className="section-link" href="#drivers">กลับไปดูนักขับ <Arrow direction="up" /></ShimmerLink>
          </div>
          <div className="card-grid team-grid">
            {teams.map((team) => (
              <article className="card team-card" id={team.id} data-team={team.id} key={team.id} tabIndex={-1}>
                {team.assetId && cars.has(team.assetId + '.webp') && <Image
                  className="car-image"
                  src={`/cars/${team.assetId}.webp`}
                  sizes="(max-width: 660px) 92vw, (max-width: 1700px) 46vw, 765px"
                  fill
                  alt={`รถแข่งของทีม ${team.name}`}
                />}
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
        <section className="team-section race-results" id="race-results" aria-labelledby="race-results-title" tabIndex={-1}>
          <div className="section-heading">
            <div>
              <h2 id="race-results-title">ผลการแข่งขัน</h2>
              {race && <p>{raceName} · รอบ {race.round} · {race.season}</p>}
              {overview?.status === 'stale' && <p>ผลล่าสุดที่ตรวจสอบได้ · ดึงข้อมูลเมื่อ {formatUpdatedAt(overview.fetchedAt)}</p>}
            </div>
          </div>
          {hasResult ? (
            <div className="race-results-scroll" role="region" aria-labelledby="race-results-title" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">อันดับ</th><th scope="col">นักขับ</th><th scope="col">ทีม</th><th scope="col">สถานะ</th><th scope="col">คะแนน</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.results.map((result, index) => (
                    <tr key={result.id + '-' + index}>
                      <td>{result.positionText ?? '–'}</td>
                      <th scope="row" lang="en">{result.givenName} {result.familyName}</th>
                      <td lang="en">{result.team?.name ?? '–'}</td>
                      <td lang="en">{result.status ?? '–'}</td>
                      <td>{result.points ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p role="status">{snapshot ? 'มีเฉพาะรายชื่อนักขับและทีมจากข้อมูลที่เก็บไว้ ตารางผลยังโหลดไม่ได้' : message}</p>}
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <p><strong lang="en">F1 Guide</strong> คู่มือสำหรับคนเริ่มดู F1</p>
          <a href="https://www.formula1.com/en/teams">ภาพประกอบจาก Formula 1 <Arrow /></a>
        </div>
      </footer>
    </>
  );
}
