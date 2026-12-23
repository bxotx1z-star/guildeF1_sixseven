import { createCache, integer, jolpica, object, raceOf, string, type Race } from './jolpica.ts';

export type Series = 'drivers' | 'teams';
export type Session = 'results' | 'qualifying' | 'sprint';
type Team = { id: string; name: string; nationality?: string };
export type Standing = Team & {
  number?: string;
  teams: Team[];
  position: number | null;
  points: number;
  wins: number;
  gap: number | null;
  round: number;
};
export type Finish = {
  race: Race;
  driver: string;
  name: string;
  team: Team;
  number?: string;
  position: string;
  grid?: number;
  points?: number;
  status?: string;
  times: (string | undefined)[];
};
export type Feed<T> = { rows: T[]; updated?: number; stale?: boolean; error?: string };

const list = (value: unknown) => {
  if (!Array.isArray(value)) throw new Error('Invalid rows');
  return value.map(object);
};
const optional = (v: unknown) => (v == null ? undefined : string(v));
function points(v: unknown) {
  const n = Number(string(v));
  if (!Number.isFinite(n)) throw new Error('Invalid points');
  return n;
}
function id(v: unknown) {
  if (!/^[a-zA-Z0-9_-]+$/.test(string(v))) throw new Error('Invalid identifier');
  return string(v);
}
function team(row: Record<string, unknown>): Team {
  return { id: id(row.constructorId), name: string(row.name), nationality: optional(row.nationality) };
}
function driver(row: Record<string, unknown>) {
  return {
    id: id(row.driverId),
    number: optional(row.permanentNumber),
    nationality: optional(row.nationality),
    name: [optional(row.givenName), string(row.familyName)].filter(Boolean).join(' '),
  };
}
export function parseStandings(meta: Record<string, unknown>, year: number, series: Series): Standing[] {
  const table = object(meta.StandingsTable);
  const groups = list(table.StandingsLists);
  if (!groups.length) return [];
  if (groups.length !== 1 || integer(groups[0].season) !== year) throw new Error('Wrong season');
  const round = integer(groups[0].round);
  const drivers = series === 'drivers';
  return list(groups[0][drivers ? 'DriverStandings' : 'ConstructorStandings']).map((row) => {
    const person = drivers ? driver(object(row.Driver)) : team(object(row.Constructor));
    return {
      ...person,
      teams: drivers ? list(row.Constructors).map(team) : [],
      position: row.position == null && row.positionText === '-' ? null : integer(row.position),
      points: points(row.points),
      wins: integer(row.wins),
      gap: 0,
      round,
    };
  });
}

export function parseFinishes(
  meta: Record<string, unknown>,
  year: number,
  session: Session,
  round?: number,
): Finish[] {
  const key = { results: 'Results', qualifying: 'QualifyingResults', sprint: 'SprintResults' }[session];
  return list(object(meta.RaceTable).Races).flatMap((row) => {
    const race = raceOf(row);
    if (race.season !== year || (round && race.round !== round)) throw new Error('Wrong race');
    return list(row[key]).map((item) => {
      const person = driver(object(item.Driver));
      return {
        race,
        driver: person.id,
        name: person.name,
        team: team(object(item.Constructor)),
        number: optional(item.number),
        position: string(item.positionText ?? item.position),
        grid: item.grid == null ? undefined : integer(item.grid),
        points: item.points == null ? undefined : points(item.points),
        status: optional(item.status),
        times: [item.Q1, item.Q2, item.Q3].map((v) => (v ? string(v) : undefined)),
      };
    });
  });
}

function failure(error: unknown) {
  const reason = error instanceof Error ? error.message : '';
  if (reason.includes('403')) return 'Jolpica ปฏิเสธคำขอ (403) พักคำขอ 5 นาที';
  if (/cooldown|budget/.test(reason)) return 'ถึงขีดจำกัดคำขอ กรุณารอตามเวลาที่ผู้ให้บริการกำหนด';
  if (error instanceof Error && /Timeout|Abort/.test(error.name)) return 'หมดเวลารอข้อมูล';
  return 'โหลดหรือยืนยันข้อมูลจาก Jolpica ไม่สำเร็จ';
}

export function createDashboard(source = jolpica, now = Date.now) {
  const standingsCache = createCache<Standing[]>(now);
  const raceCache = createCache<Finish[]>(now);
  async function load<T>(
    read: () => Promise<{ value: T[]; fetchedAt: number; stale: boolean }>,
  ): Promise<Feed<T>> {
    try {
      const entry = await read();
      return { rows: entry.value, updated: entry.fetchedAt, stale: entry.stale };
    } catch (error) {
      return { rows: [], error: failure(error) };
    }
  }
  async function pages<T>(path: string, parse: (meta: Record<string, unknown>) => T[]) {
    const rows: T[] = [];
    const deadline = now() + 10000;
    let total: number | undefined;
    for (let page = 0; page < 10; page++) {
      const payload = await source.get(path + '.json', rows.length, deadline, 3);
      if (payload === null && !page) return [];
      const meta = object(object(payload).MRData);
      const table = object(meta.RaceTable ?? meta.StandingsTable);
      if (table.season != null && integer(table.season) !== Number(path.split('/')[0]))
        throw new Error('Wrong season');
      const count = integer(meta.total),
        limit = integer(meta.limit);
      if (!limit || integer(meta.offset) !== rows.length || (total != null && total !== count))
        throw new Error('Invalid offset');
      total = count;
      const part = parse(meta);
      if (part.length !== Math.min(limit, count - rows.length)) throw new Error('Truncated result');
      rows.push(...part);
      if (rows.length === count) return rows;
    }
    throw new Error('Excess pages');
  }
  const ttl = (rows: unknown[]) => (rows.length ? 900000 : 60000);
  const staleWindow = 3 * 86400000;
  function standings(year: number, series: Series) {
    const path = year + '/' + (series === 'drivers' ? 'driverstandings' : 'constructorstandings');
    return load(() =>
      standingsCache(
        path,
        async () => {
          const rows = await pages(path, (meta) => parseStandings(meta, year, series));
          if (
            new Set(rows.map((row) => row.id)).size !== rows.length ||
            rows.some((row) => row.round !== rows[0].round)
          )
            throw new Error('Mixed standings');
          rows.sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
          return rows.map((row) => ({
            ...row,
            gap: rows[0].position !== 1 ? null : Number((rows[0].points - row.points).toFixed(4)),
          }));
        },
        ttl,
        staleWindow,
      ),
    );
  }
  function session(year: number, round: number, kind: Session) {
    const path = [year, round, kind].join('/');
    return load(() =>
      raceCache(path, () => pages(path, (meta) => parseFinishes(meta, year, kind, round)), ttl, staleWindow),
    );
  }
  function history(year: number, series: Series, key: string) {
    return load(() => {
      const path = [year, series === 'drivers' ? 'drivers' : 'constructors', id(key), 'results'].join('/');
      return raceCache(
        path,
        async () => {
          const rows = await pages(path, (meta) => parseFinishes(meta, year, 'results'));
          if (rows.some((row) => (series === 'drivers' ? row.driver : row.team.id) !== key))
            throw new Error('Wrong profile');
          return rows.sort((a, b) => b.race.round - a.race.round);
        },
        ttl,
        staleWindow,
      );
    });
  }
  return { standings, history, session, calendar: (year: number) => load(() => source.loadCalendar(year)) };
}

export const dashboard = createDashboard();
