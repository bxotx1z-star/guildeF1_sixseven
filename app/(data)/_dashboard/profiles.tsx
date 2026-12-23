import { existsSync } from 'node:fs';
import { dashboard, type Series } from '../../_f1/dashboard';
import { driverMedia, teamAliases } from '../../_f1/home-data';
import { Media } from '../../media';
import { Heading, Info, Invalid, Results, selection, Explanation, type Query } from './shared';
import { Directory } from './directory';
import s from './panel.module.css';

export async function Index({ query, series }: { query: Query; series: Series }) {
  const { year } = await selection(query);
  const heading = (
    <Heading title={series === 'drivers' ? 'นักขับ' : 'ทีมผู้สร้าง'} path={'/' + series} year={year} />
  );
  if (!year)
    return (
      <>
        {heading}
        <Invalid />
      </>
    );
  const data = await dashboard.standings(year, series);
  return (
    <>
      {heading}
      <Info feed={data} />
      {!!data.rows.length && (
        <>
          <p>
            รายชื่อตามตารางคะแนนหลังรอบ {data.rows[0].round} ฤดูกาล {year}
          </p>
          <Directory key={year} rows={data.rows} series={series} year={year} />
        </>
      )}
    </>
  );
}

export async function Profile({ query, series, id }: { query: Query; series: Series; id: string }) {
  const { year } = await selection(query);
  const drivers = series === 'drivers';
  const path = '/' + series;
  const heading = <Heading title={drivers ? 'โปรไฟล์นักขับ' : 'โปรไฟล์ทีม'} path={path} year={year} />;
  if (!year || !/^[a-zA-Z0-9_-]+$/.test(id))
    return (
      <>
        {heading}
        <Invalid />
      </>
    );
  const data = await dashboard.standings(year, series);
  const row = data.rows.find((r) => r.id === id);
  if (!row)
    return (
      <>
        {heading}
        <Info feed={data} />
        {!data.error && <p>ไม่พบรหัสนี้ในตารางคะแนนปี {year}</p>}
        <a href={path + '?season=' + year}>กลับไปดูรายชื่อ</a>
      </>
    );
  const history = await dashboard.history(year, series, id);
  const last = history.rows[0];
  const latest = history.rows.filter((r) => r.race.round === last.race.round);
  const teamId = drivers ? (last?.team.id ?? row.teams[0]?.id) : id;
  const accent = teamAliases.get(teamId) ?? teamId;
  const photo = drivers && year === 2026 ? driverMedia.get(id) : undefined;
  const rounds = new Set(history.rows.map((r) => r.race.round));
  return (
    <>
      <Heading title={row.name} path={path + '/' + id} year={year} />
      <a href={path + '?season=' + year}>← รายชื่อทั้งหมดปี {year}</a>
      <section className={s.profile} data-team={accent}>
        <div className={s.portrait}>
          {photo && existsSync('public/drivers/' + photo + '.webp') ? (
            <Media alt={row.name} team={accent} driver={photo} local localOnly />
          ) : (
            <span aria-hidden="true">
              {row.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 3)
                .join('')}
            </span>
          )}
        </div>
        <div className={s.stack}>
          <p>
            {drivers && row.number ? 'หมายเลขประจำตัว ' + row.number + ' · ' : ''}
            {row.nationality || 'ไม่ระบุสัญชาติ'}
          </p>
          <div className={s.stats}>
            <span>
              อันดับ<b>{row.position ?? '—'}</b>
            </span>
            <span>
              คะแนน<b>{row.points}</b>
            </span>
            <span>
              ชนะ<b>{row.wins}</b>
            </span>
            {history.rows.length > 0 && (
              <span>
                สนามที่มีผล<b>{rounds.size}</b>
              </span>
            )}
          </div>
          <p>
            คะแนนหลังรอบ {row.round} · ตามผู้นำ {row.gap ?? '—'} คะแนน
          </p>
          {drivers ? (
            <div>
              ทีมในฤดูกาลนี้{' '}
              {row.teams.map((t) => (
                <a key={t.id} href={'/teams/' + t.id + '?season=' + year}>
                  {t.name} ↗
                </a>
              ))}
            </div>
          ) : (
            last && (
              <div>
                นักขับสนามล่าสุดที่มีผล · {last.race.name}
                <br />
                {latest.map((r, i) => (
                  <a key={i} href={'/drivers/' + r.driver + '?season=' + year}>
                    {r.name} ↗
                  </a>
                ))}
              </div>
            )
          )}
          {year === 2026 && id === 'red_bull' && !drivers && (
            <a href="https://www.redbullracing.com/int-en/cars/rb22">
              RB22 · ชุดขับเคลื่อน Red Bull Ford DM01 ↗
            </a>
          )}
          <Info feed={data} />
        </div>
      </section>
      <h2>ประวัติกรังด์ปรีซ์ {year}</h2>
      <Results feed={history} mode="history" />
      <Explanation />
    </>
  );
}
