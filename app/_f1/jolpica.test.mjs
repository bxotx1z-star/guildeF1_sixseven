import assert from 'node:assert/strict';
import test from 'node:test';
import { createJolpicaOverview } from './jolpica.ts';
import { buildRoster, formatRaceDate, readSeason } from './home-data.ts';

const hour = 60 * 60 * 1000;
const qatar = { season: '2026', round: '22', raceName: 'Qatar Grand Prix', date: '2026-11-29', time: '16:00:00Z', Circuit: { circuitId: 'losail' } };
const abuDhabi = { ...qatar, round: '23', raceName: 'Abu Dhabi Grand Prix', date: '2026-12-06', time: '13:00:00Z', Circuit: { circuitId: 'yas_marina' } };
const norris = {
  Driver: { driverId: 'norris', givenName: 'Lando', familyName: 'Norris', permanentNumber: '4' },
  Constructor: { constructorId: 'mclaren', name: 'McLaren' },
  number: '1', positionText: 'R', status: 'Retired', points: '0',
};
const hamilton = {
  Driver: { driverId: 'hamilton', givenName: 'Lewis', familyName: 'Hamilton' },
  Constructor: { constructorId: 'ferrari', name: 'Ferrari' }, number: '44', positionText: '2', points: '18.5',
};

function json(races, { total = races.length, offset = 0, limit = 100 } = {}) {
  return Response.json({ MRData: { limit: String(limit), offset: String(offset), total: String(total), RaceTable: { Races: races } } });
}

function setup(reply) {
  let time = Date.parse('2026-12-11T12:00:00Z');
  const calls = [];
  const service = createJolpicaOverview({
    now: () => time,
    sleep: async duration => { time += duration; },
    fetch: async (url, options) => {
      const parsed = new URL(url);
      const path = parsed.pathname.replace('/ergast/f1/', '');
      calls.push(path);
      assert.equal(new Headers(options.headers).get('user-agent'), 'F1Guide/0.1.0');
      assert.equal(options.cache, 'no-store');
      return reply(path, parsed.searchParams, calls.length);
    },
  });
  return { service, calls, advance: ms => { time += ms; } };
}

test('uses one calendar and one classification for concurrent default loads, with the race number and retired drivers', async () => {
  const { service, calls } = setup(path => path.includes('races')
    ? json([qatar, abuDhabi]) : json([{ ...abuDhabi, Results: [norris, hamilton] }], { total: 2 }));
  const [overview, second] = await Promise.all([service.load(), service.load()]);
  assert.equal(overview.status, 'fresh');
  assert.equal(overview.race.round, 23);
  assert.deepEqual(overview, second);
  const { teams } = buildRoster(overview.race, overview.results);
  assert.equal(teams.find(team => team.id === 'mclaren').drivers[0].number, 1);
  assert.equal(teams.find(team => team.id === 'mclaren').drivers[0].assetId, 'lannor01');
  assert.equal(overview.results[0].status, 'Retired');
  assert.equal(overview.results[0].positionText, 'R');
  assert.equal(overview.results[0].points, 0);
  assert.equal(overview.results[1].points, 18.5);
  await service.load();
  assert.deepEqual(calls, ['current/races.json', '2026/last/results.json']);
});

test('merges result pages and falls back to a published round when last is empty', async () => {
  const { service, calls } = setup((path, query) => {
    if (path.includes('races')) return json([qatar, abuDhabi]);
    if (path.includes('last') || path.includes('/23/')) return json([]);
    const offset = Number(query.get('offset'));
    return json([{ ...qatar, Results: [offset ? hamilton : norris] }], { total: 2, limit: 1, offset });
  });
  const overview = await service.load(2026);
  assert.equal(overview.status, 'fresh');
  assert.equal(overview.race.round, 22);
  assert.equal(overview.results.length, 2);
  assert.deepEqual(calls, ['2026/races.json', '2026/last/results.json', '2026/23/results.json', '2026/22/results.json', '2026/22/results.json']);
});

test('honors 429 Retry-After and reuses the last verified result during cooldown', async () => {
  const { service, calls, advance } = setup((path, _, count) => {
    if (path.includes('races')) return json([qatar, abuDhabi]);
    if (count === 2) return json([{ ...abuDhabi, Results: [norris] }], { total: 1 });
    return new Response(null, { status: 429, headers: { 'Retry-After': '120' } });
  });
  const fresh = await service.load();
  advance(hour + 1);
  const stale = await service.load();
  assert.equal(stale.status, 'stale');
  assert.equal(stale.fetchedAt, fresh.fetchedAt);
  assert.equal((await service.load()).status, 'stale');
  assert.equal(calls.length, 3);
});

test('retries transient errors once and does not publish malformed classifications', async () => {
  const { service, calls } = setup((path, _, count) => {
    if (path.includes('races')) return json([qatar, abuDhabi]);
    if (count === 2) return new Response(null, { status: 500 });
    return json([{ ...abuDhabi, Results: [{ ...norris, Driver: {} }] }], { total: 1 });
  });
  assert.equal((await service.load()).status, 'error');
  assert.deepEqual(calls, ['current/races.json', '2026/last/results.json', '2026/last/results.json']);
});

test('does not substitute another season or call results for an unknown season', async () => {
  const { service, calls } = setup(() => json([]));
  assert.deepEqual(await service.load(2027), { status: 'empty', season: 2027 });
  assert.deepEqual(calls, ['2027/races.json']);
  assert.equal(readSeason(['2025', '2026'], 2026), null);
  assert.equal(readSeason('2025', 2026), 2025);
  assert.equal(readSeason('2050', 2026), null);
});

test('renders Bangkok dates across midnight and preserves the precision of date-only races', () => {
  const dateOnly = { date: '2026-12-06', startsAt: null };
  const timestamp = { ...dateOnly, startsAt: '2026-12-06T23:00:00.000Z' };
  assert.match(formatRaceDate(timestamp), /7 ธ\.ค\. 2026.*06:00/);
  assert.equal(formatRaceDate(dateOnly), '6 ธ.ค. 2026');
});

test('retains circuit coordinates before results are available', async () => {
  const Circuit = { circuitId: 'americas', circuitName: 'Circuit of the Americas', Location: { lat: '30.13', long: '-97.64', locality: 'Austin', country: 'USA' } };
  const { service } = setup(path => path.includes('races') ? json([{ ...qatar, date: '2026-12-30', Circuit }]) : json([]));
  const overview = await service.load();
  assert.deepEqual(overview.calendar[0].venue, { name: Circuit.circuitName, lat: 30.13, lon: -97.64, city: 'Austin', country: 'USA' });
});

test('uses the Bangkok year to recover results when the first calendar fails', async () => {
  const { service, calls } = setup(path => path.includes('races')
    ? new Response(null, { status: 502 })
    : json([{ ...abuDhabi, Results: [norris] }]));
  const overview = await service.load();
  assert.equal(overview.status, 'stale');
  assert.equal(overview.race.season, 2026);
  assert.deepEqual(calls, ['current/races.json', 'current/races.json', '2026/last/results.json']);
});

test('respects a cold calendar cooldown and rejects a different season', async () => {
  const { service, calls, advance } = setup((path, _, count) =>
    count === 1 ? new Response(null, { status: 429, headers: { 'Retry-After': '60' } })
    : path.includes('races') ? new Response(null, { status: 502 })
    : json([{ ...abuDhabi, season: '2025', Results: [norris] }]));
  assert.equal((await service.load()).status, 'error');
  assert.equal(calls.length, 1);
  advance(61000);
  assert.equal((await service.load()).status, 'error');
  assert.equal(calls.at(-1), '2026/last/results.json');
});
