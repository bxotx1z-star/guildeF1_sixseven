import { teams as snapshot } from '../season.ts';
import type { Race, Result } from './jolpica.ts';

const driverIds = [
  'russell', 'antonelli', 'leclerc', 'hamilton', 'norris', 'piastri', 'max_verstappen', 'hadjar',
  'lawson', 'arvid_lindblad', 'gasly', 'colapinto', 'bearman', 'rafael_camara', 'hulkenberg', 'bortoleto',
  'sainz', 'albon', 'alonso', 'stroll', 'perez', 'bottas',
];
export const driverMedia = new Map(snapshot.flatMap(team => [...team.drivers]).map((driver, index) => [driverIds[index], driver.id]));
export const teamAliases = new Map([['red_bull', 'redbullracing'], ['rb', 'racingbulls'], ['haas', 'haasf1team'], ['aston_martin', 'astonmartin']]);
const teamOrder = snapshot.map(team => String(team.id));
const dateOptions = { timeZone: 'Asia/Bangkok', calendar: 'gregory' } as const;
const dateFormat = new Intl.DateTimeFormat('th-TH', { ...dateOptions, day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('th-TH', { ...dateOptions, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function readSeason(value: string | string[] | undefined, year: number) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^\d{4}$/.test(value) || Number(value) < 1950 || Number(value) > year + 1) return null;
  return Number(value);
}

export function formatRaceDate(race: Pick<Race, 'date' | 'startsAt'>) {
  const instant = race.startsAt ?? race.date + 'T00:00:00Z';
  return dateFormat.format(new Date(instant)) + (race.startsAt ? ' · ' + timeFormat.format(new Date(instant)) + ' น.' : '');
}

export function formatUpdatedAt(value: number) {
  return dateFormat.format(value) + ' ' + timeFormat.format(value) + ' น.';
}

export const qatar: Race = { season: 2026, round: 22, circuitId: 'losail', venue: { name: 'Lusail International Circuit', city: 'Lusail', country: 'Qatar', lat: 25.49, lon: 51.45 }, name: 'กาตาร์ กรังด์ปรีซ์', date: '2026-11-29', startsAt: '2026-11-29T16:00:00Z' };
export const qatarRoster = snapshot.map(team => ({ ...team, assetId: team.id, drivers: team.drivers.map(driver => ({ ...driver, assetId: driver.id })) }));

export function buildRoster(race: Race, results: Result[]) {
  const teams = new Map<string, { id: string; name: string; assetId: string | undefined; drivers: ReturnType<typeof mapDriver>[] }>();
  const unaffiliated: ReturnType<typeof mapDriver>[] = [];
  function mapDriver(result: Result) {
    return {
      id: result.id, givenName: result.id === 'antonelli' ? 'Kimi' : result.givenName, familyName: result.familyName, number: result.number,
      assetId: race.season === 2026 ? driverMedia.get(result.id) : undefined,
    };
  }
  for (const result of results) {
    if (!result.team) {
      if (!unaffiliated.some(driver => driver.id === result.id)) unaffiliated.push(mapDriver(result));
      continue;
    }
    const id = teamAliases.get(result.team.id) ?? result.team.id;
    const known = snapshot.find(team => team.id === id);
    const team = teams.get(id) ?? { id, name: race.season === 2026 && known ? known.name : result.team.name, assetId: race.season === 2026 ? known?.id : undefined, drivers: [] };
    if (!team.drivers.some(driver => driver.id === result.id)) team.drivers.push(mapDriver(result));
    teams.set(id, team);
  }
  for (const team of teams.values()) {
    const order = id => driverIds.includes(id) ? driverIds.indexOf(id) : Infinity;
    team.drivers.sort((a, b) => order(a.id) - order(b.id) || a.familyName.localeCompare(b.familyName));
  }
  const order = id => teamOrder.includes(id) ? teamOrder.indexOf(id) : Infinity;
  return { teams: [...teams.values()].sort((a, b) => order(a.id) - order(b.id) || a.name.localeCompare(b.name)), unaffiliated };
}
