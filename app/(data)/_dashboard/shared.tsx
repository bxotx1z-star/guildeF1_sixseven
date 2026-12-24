import type { ReactNode } from 'react';
import { readSeason } from '../../_f1/home-data';
import type { Feed, Finish } from '../../_f1/dashboard';
import { RefreshData } from '../../refresh-data';
import { Selector } from './controls';
import s from './panel.module.css';

export type Query = Promise<{ season?: string | string[]; round?: string }>;
export function currentYear() {
  return Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Bangkok' }).format());
}
export async function selection(query: Query) {
  const { season, round } = await query;
  const current = currentYear();
  const year = readSeason(season, current);
  return { year: year === undefined ? current : year, round };
}
export function Heading({ title, path, year, secondary = false }: { title: string; path: string; year: number; secondary?: boolean }) {
  const latest = Math.max(currentYear(), year || 0);
  const options: [string, string][] = Array.from({ length: latest - 1949 }, (_, i) => {
    const n = latest - i;
    return [path + '?season=' + n, String(n)];
  });
  return (
    <div className={s.heading}>
      <div>
        <small>F1 GUIDE / {year ?? '—'}</small>
        {secondary ? <h2>{title}</h2> : <h1>{title}</h1>}
      </div>
      <Selector label="ฤดูกาล" value={path + '?season=' + year} options={options} />
    </div>
  );
}
export function Invalid() {
  return <p role="alert">ปีหรือรหัสที่ระบุไม่ถูกต้อง กรุณาเลือกฤดูกาลใหม่</p>;
}
export function Info({
  feed,
  empty = 'ยังไม่มีข้อมูลที่เผยแพร่สำหรับรายการนี้',
}: {
  feed: Feed<unknown>;
  empty?: string;
}) {
  return (
    <div className={s.note} role="status">
      {feed.error || (!feed.rows.length && empty)}
      {feed.stale && <strong>ใช้ข้อมูลที่เก็บไว้ อาจไม่ใช่ผลล่าสุด </strong>}
      {feed.updated != null && (
        <span>
          {' '}
          {feed.stale || !feed.rows.length ? '· ' : ''}ดึงข้อมูล{' '}
          {new Date(feed.updated).toLocaleString('th-TH-u-ca-gregory', { timeZone: 'Asia/Bangkok' })} เวลาไทย
        </span>
      )}
      {(feed.stale || feed.error) && <RefreshData />}
    </div>
  );
}
export function Table({
  label,
  heads,
  children,
  ranking = false,
}: {
  ranking?: boolean;
  label: string;
  heads: string[];
  children: ReactNode;
}) {
  return (
    <div
      className={s.scroll}
      data-ranking={ranking || undefined}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table aria-label={label}>
        <thead>
          <tr>
            {heads.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Explanation() {
  return (
    <details className={s.explain}>
      <summary>อ่านผลการแข่งขันอย่างไร</summary>
      <p>DNF หรือ R · แข่งไม่จบ / DNS · ไม่ได้ออกสตาร์ท / DSQ หรือ D · ถูกตัดสิทธิ์</p>
      <p>Lapped · ถูกน็อกรอบ เช่น +1 Lap คือตามหลังผู้ชนะหนึ่งรอบ</p>
      <p>
        กริดคืออันดับออกตัวจริงตามผลที่เผยแพร่ ค่า 0 ไม่ระบุตำแหน่งบนกริด เครื่องหมาย — หมายถึงไม่มีข้อมูล
      </p>
    </details>
  );
}
export function Results({
  feed,
  mode,
}: {
  feed: Feed<Finish>;
  mode: 'results' | 'qualifying' | 'sprint' | 'grid' | 'history';
}) {
  const grid = mode === 'grid',
    qualifying = mode === 'qualifying',
    history = mode === 'history';
  const rows = grid
    ? feed.rows.filter((r) => r.grid != null).sort((a, b) => (a.grid || Infinity) - (b.grid || Infinity))
    : feed.rows;
  const heads = [
    ...(history ? ['สนาม'] : []),
    grid ? 'กริด' : 'อันดับ',
    'นักขับ',
    'ทีม',
    ...(grid ? [] : qualifying ? ['Q1', 'Q2', 'Q3'] : ['สถานะ', 'คะแนน']),
  ];
  return (
    <div className={s.stack}>
      <Info
        feed={{ ...feed, rows }}
        empty={grid ? 'ยังไม่มีข้อมูลกริดจากผลแข่ง' : 'ยังไม่มีผลที่เผยแพร่สำหรับรายการนี้'}
      />
      {!!rows.length && (
        <Table heads={heads} label={grid ? 'ตำแหน่งออกสตาร์ท' : 'ผลการแข่งขัน'}>
          {rows.map((r, i) => (
            <tr key={i}>
              {history && (
                <td>
                  <a href={'/race-center?season=' + r.race.season + '&round=' + r.race.round}>
                    {r.race.name}
                  </a>
                </td>
              )}
              <td>{grid ? r.grid || '—' : r.position}</td>
              <th scope="row">
                <a href={'/drivers/' + r.driver + '?season=' + r.race.season}>{r.name}</a>
              </th>
              <td>
                <a href={'/teams/' + r.team.id + '?season=' + r.race.season}>{r.team.name}</a>
              </td>
              {qualifying
                ? r.times.map((v, j) => <td key={j}>{v || '—'}</td>)
                : !grid && (
                    <>
                      <td>{r.status || '—'}</td>
                      <td>{r.points ?? '—'}</td>
                    </>
                  )}
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
