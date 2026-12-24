import { dashboard, type Feed, type Finish } from '../../_f1/dashboard';
import { Heading, Info, Invalid, Results, selection, Explanation, type Query } from '../_dashboard/shared';
import { LocalTime, NextRace, Selector, Tabs } from '../_dashboard/controls';
import s from '../_dashboard/panel.module.css';

export const metadata = { title: 'ปฏิทินและผลแข่ง | F1 Guide' };

export default async function RaceCenter({ searchParams }: { searchParams: Query }) {
  const { year, round } = await selection(searchParams);
  const heading = <Heading title="ปฏิทินและผลแข่ง" path="/race-center" year={year} />;
  if (!year)
    return (
      <>
        {heading}
        <Invalid />
      </>
    );
  const calendar = await dashboard.calendar(year);
  const races = calendar.rows;
  const now = Date.now();
  const selected =
    round == null
      ? (races.findLast((r) => Date.parse(r.startsAt ?? r.date) <= now) ?? races[0])
      : races.find((r) => String(r.round) === round);
  const url = (n: number) => '/race-center?season=' + year + '&round=' + n;
  if (!selected)
    return (
      <>
        {heading}
        <Info feed={calendar} />
        {!!races.length && <a href={'/race-center?season=' + year}>ไม่พบรอบนี้ กลับไปยังปฏิทิน</a>}
      </>
    );
  const { venue } = selected;
  const future = Date.parse(selected.startsAt ?? selected.date) > now;
  const none: Feed<Finish> = { rows: [] };
  const [race, qualifying, sprint] = await Promise.all([
    future ? none : dashboard.session(year, selected.round, 'results'),
    (selected.qualifyingStart ?? Date.parse(selected.date)) > now
      ? none
      : dashboard.session(year, selected.round, 'qualifying'),
    selected.sprint && (selected.sprintStart ?? Date.parse(selected.date)) <= now
      ? dashboard.session(year, selected.round, 'sprint')
      : none,
  ]);
  return (
    <>
      {heading}
      <NextRace races={races} initial={now} />
      <section className={s.panel}>
        <div className={s.heading}>
          <div>
            <small>
              ROUND {selected.round} / {year}
            </small>
            <h2>{selected.name}</h2>
            <LocalTime race={selected} />
            {venue && (
              <p>
                <a href={'https://www.google.com/maps/search/?api=1&query=' + venue.lat + ',' + venue.lon}>
                  {[venue.name, venue.city, venue.country].filter(Boolean).join(' · ')} ↗
                </a>
              </p>
            )}
          </div>
          <Selector
            label="กรังด์ปรีซ์"
            value={url(selected.round)}
            options={races.map((r) => [url(r.round), r.round + ' · ' + r.name])}
          />
        </div>
        <div className="actions">
          <a href={'/circuits/'+encodeURIComponent(selected.circuitId)+'?season='+year}>โปรไฟล์สนาม</a>
          <a href={'/simulator/strategy?circuit='+encodeURIComponent(selected.circuitId)}>วางแผนแข่ง</a>
          {year>=2023&&<a href={'/telemetry?season='+Math.min(year,new Date().getUTCFullYear())}>ค้นหาเทเลเมทรีย้อนหลัง</a>}
        </div>
        <Tabs
          key={selected.round}
          title="ประเภทรอบ"
          labels={['ผลแข่ง', 'ควอลิฟาย', 'สปรินต์', 'กริดสตาร์ท']}
          panels={[
            future ? <p>ยังไม่ถึงกำหนดการแข่งขัน</p> : <Results feed={race} mode="results" />,
            <Results feed={qualifying} mode="qualifying" />,
            selected.sprint ? <Results feed={sprint} mode="sprint" /> : <p>ปฏิทินไม่ระบุสปรินต์ที่สนามนี้</p>,
            <Results feed={race} mode="grid" />,
          ]}
        />
        <Explanation />
      </section>
      <section className={s.stack}>
        <h2>ปฏิทินการแข่งขัน {year}</h2>
        <Info feed={calendar} />
        <div className={s.grid}>
          {races.map((r) => (
            <a
              key={r.round}
              className={s.event}
              href={url(r.round)}
              aria-current={r.round === selected.round ? 'page' : undefined}
            >
              <small>
                R{String(r.round).padStart(2, '0')} {r.sprint ? ' · SPRINT' : ''}
              </small>
              <b>{r.name}</b>
              <LocalTime race={r} />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
