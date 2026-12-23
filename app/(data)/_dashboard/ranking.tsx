import { dashboard, type Feed, type Series, type Standing } from '../../_f1/dashboard';
import { teamAliases } from '../../_f1/home-data';
import { Info, Table } from './shared';
import s from './panel.module.css';

export function Rankings({
  data,
  year,
  series,
  compact = false,
}: {
  data: Feed<Standing>;
  year: number;
  series: Series;
  compact?: boolean;
}) {
  const people = series === 'drivers';
  const rows = compact ? data.rows.filter((r) => r.position != null && r.position <= 3) : data.rows;
  const title = people ? 'นักขับ' : 'ทีม';
  const best = Math.max(1, ...rows.map((r) => r.points));
  return (
    <div className={s.stack}>
      <h2>
        {compact ? 'Top 3 · ' : ''}
        {title}
        {rows[0] && (
          <span className={s.sub}>
            {' '}
            หลังรอบ {rows[0].round} · {year}
          </span>
        )}
      </h2>
      <Info feed={data} />
      {!!rows.length && (
        <Table
          ranking
          label={'อันดับ' + title}
          heads={[
            'อันดับ',
            title,
            'คะแนน',
            ...(people && !compact ? ['หมายเลขประจำตัว', 'สัญชาติ', 'ทีมในฤดูกาล'] : []),
            ...(!compact ? ['ชนะ', 'ตามผู้นำ'] : []),
          ]}
        >
          {rows.map((row) => {
            const id = people ? row.teams[0]?.id : row.id;
            return (
              <tr key={row.id} data-team={teamAliases.get(id) ?? id}>
                <td>{row.position ?? 'ไม่จัดอันดับ'}</td>
                <th scope="row">
                  <a href={'/' + series + '/' + row.id + '?season=' + year}>{row.name}</a>
                </th>
                <td>
                  <b>{row.points}</b>
                  <div className={s.bar} aria-hidden="true">
                    <i style={{ width: Math.max(0, (row.points / best) * 100) + '%' }} />
                  </div>
                </td>
                {people && !compact && (
                  <>
                    <td>{row.number ?? '—'}</td>
                    <td>{row.nationality ?? '—'}</td>
                    <td>{row.teams.map((t) => t.name).join(' / ') || '—'}</td>
                  </>
                )}
                {!compact && (
                  <>
                    <td>{row.wins}</td>
                    <td>{row.gap ?? '—'}</td>
                  </>
                )}
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}

export async function TopThree({ year }: { year: number }) {
  const [drivers, teams] = await Promise.all([
    dashboard.standings(year, 'drivers'),
    dashboard.standings(year, 'teams'),
  ]);
  return (
    <section className={s.preview}>
      <div className={s.heading}>
        <h2>ชิงแชมป์โลก {year}</h2>
        <a href={'/standings?season=' + year}>ดูอันดับทั้งหมด →</a>
      </div>
      <div className={s.duo}>
        <Rankings data={drivers} year={year} series="drivers" compact />
        <Rankings data={teams} year={year} series="teams" compact />
      </div>
      <p className={s.note}>
        ข้อมูล Jolpica F1 · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
      </p>
    </section>
  );
}
