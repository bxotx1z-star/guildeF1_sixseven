'use client';

import { useState } from 'react';
import { teamAliases } from '../../_f1/home-data';
import type { Series, Standing } from '../../_f1/dashboard';
import s from './panel.module.css';

export function Directory({ rows, year, series }: { rows: Standing[]; year: number; series: Series }) {
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');
  const people = series === 'drivers';
  const teams = new Map(rows.flatMap((row) => row.teams.map((t) => [t.id, t.name] as const)));
  const normalized = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const matches = rows.filter(
    (row) =>
      (!team || row.teams.some((t) => t.id === team)) &&
      normalized([row.name, row.id, row.number].join(' ')).includes(normalized(search.trim())),
  );
  return (
    <>
      <div className={s.filters}>
        <label className={s.field}>
          {people ? 'ค้นหานักขับหรือหมายเลข' : 'ค้นหาทีม'}
          <input
            type="search"
            value={search}
            placeholder={people ? 'ชื่อ หรือหมายเลข' : 'ชื่อทีม'}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {people && (
          <label className={s.field}>
            กรองตามทีม
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">ทุกทีม</option>
              {Array.from(teams, ([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p role="status">
        {matches.length ? 'พบ ' + matches.length + ' รายการ' : 'ไม่พบข้อมูล ลองเปลี่ยนคำค้นหาหรือตัวกรอง'}
      </p>
      <div className={s.grid}>
        {matches.map((row) => {
          const id = people ? row.teams[0]?.id : row.id;
          return (
            <a
              className={s.card}
              key={row.id}
              href={'/' + series + '/' + row.id + '?season=' + year}
              data-team={teamAliases.get(id) ?? id}
            >
              <div className={s.heading}>
                <small>{row.position == null ? 'ไม่จัดอันดับ' : 'อันดับ ' + row.position}</small>
                <strong>{people && row.number ? '#' + row.number : row.points + ' PTS'}</strong>
              </div>
              <h2>{row.name}</h2>
              <p>{[row.nationality, ...row.teams.map((t) => t.name)].filter(Boolean).join(' · ')}</p>
              <b>
                {row.points} คะแนน · ชนะ {row.wins} ครั้ง ↗
              </b>
            </a>
          );
        })}
      </div>
    </>
  );
}
