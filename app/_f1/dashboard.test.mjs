import test from 'node:test';
import assert from 'node:assert/strict';
import { createJolpicaOverview } from './jolpica.ts';
import { createDashboard, parseFinishes } from './dashboard.ts';

const Driver = {
  driverId: 'alpha',
  givenName: 'A',
  familyName: 'Test',
  nationality: 'Thai',
  permanentNumber: '17',
};
const Constructor = { constructorId: 'club', name: 'Test team' };
const result = { Driver, Constructor, grid: '0', position: '3', points: '2.5', status: '+1 Lap' };
const race = {
  season: '2025',
  round: '2',
  date: '2025-01-02',
  raceName: 'Test GP',
  Circuit: { circuitId: 'track' },
  Results: [result],
};
function ranking(season = '2025') {
  const row = { Driver, Constructors: [Constructor], position: '1', points: '100.5', wins: '1' };
  return Response.json({
    MRData: {
      limit: '100',
      offset: '0',
      total: '2',
      StandingsTable: {
        StandingsLists: [
          {
            season,
            round: '2',
            DriverStandings: [
              { ...row, Driver: { ...Driver, driverId: 'beta' }, position: '2', points: '80.2' },
              row,
            ],
          },
        ],
      },
    },
  });
}
function setup(reply) {
  let clock = Date.parse('2026-03-20');
  const calls = [];
  const advance = (ms) => {
    clock += ms;
  };
  const now = () => clock;
  const source = createJolpicaOverview({
    now,
    sleep: async (ms) => advance(ms),
    fetch: async (url, opts) => {
      calls.push({ url, time: clock });
      assert.ok(opts.signal);
      return reply(calls.length, url);
    },
  });
  return { api: createDashboard(source, now), calls, advance };
}

test('standings sort, retain nationality, calculate fractional gap and deduplicate reads', async () => {
  const { api, calls } = setup(() => ranking());
  const [a, b] = await Promise.all([api.standings(2025, 'drivers'), api.standings(2025, 'drivers')]);
  assert.equal(a.rows[0].nationality, 'Thai');
  assert.equal(a.rows[1].gap, 20.3);
  assert.deepEqual(a, b);
  assert.equal(calls.length, 1);
});

test('reject wrong season, invalid ids, malformed or truncated tables', async () => {
  const { api, calls } = setup((i) =>
    i === 1
      ? ranking('2024')
      : Response.json({
          MRData: { limit: '100', offset: '0', total: '1', StandingsTable: { StandingsLists: [] } },
        }),
  );
  assert.ok((await api.standings(2025, 'drivers')).error);
  assert.ok((await api.standings(2025, 'drivers')).error);
  assert.ok((await api.history(2025, 'drivers', '../other')).error);
  assert.equal(calls.length, 2);
});

test('race and grid preserve 0 and refuse mismatched round or season', () => {
  const data = { RaceTable: { Races: [race] } };
  const rows = parseFinishes(data, 2025, 'results', 2);
  assert.equal(rows[0].grid, 0);
  assert.equal(rows[0].points, 2.5);
  assert.throws(() => parseFinishes(data, 2025, 'results', 3));
  assert.throws(() => parseFinishes(data, 2024, 'results', 2));
});

test('history matches requested driver and supports pagination', async () => {
  const { api } = setup((i, url) => {
    const offset = new URL(url).searchParams.get('offset');
    return Response.json({
      MRData: {
        limit: '1',
        offset,
        total: '2',
        RaceTable: { Races: [{ ...race, round: String(Number(offset) + 1) }] },
      },
    });
  });
  assert.deepEqual(
    (await api.history(2025, 'drivers', 'alpha')).rows.map((r) => r.race.round),
    [2, 1],
  );
  assert.ok((await api.history(2025, 'drivers', 'wrong')).error);
});

test('403 blocks other endpoints without retries, then revalidates', async () => {
  const { api, calls, advance } = setup((i) => (i === 1 ? new Response(null, { status: 403 }) : ranking()));
  assert.match((await api.standings(2025, 'drivers')).error, /403/);
  assert.match((await api.calendar(2025)).error, /403/);
  assert.equal(calls.length, 1);
  advance(300001);
  assert.equal((await api.standings(2025, 'drivers')).rows.length, 2);
});

test('429 honors Retry-After and falls back to verified rows with original timestamp', async () => {
  const { api, calls, advance } = setup((i) =>
    i === 1 ? ranking() : new Response(null, { status: 429, headers: { 'Retry-After': '90' } }),
  );
  const first = await api.standings(2025, 'drivers');
  advance(901000);
  const stale = await api.standings(2025, 'drivers');
  assert.equal(stale.stale, true);
  assert.equal(stale.updated, first.updated);
  assert.deepEqual(stale.rows, first.rows);
  advance(40000);
  await api.standings(2025, 'teams');
  assert.equal(calls.length, 2);
  advance(4 * 86400000);
  assert.equal((await api.standings(2025, 'drivers')).rows.length, 0);
});

test('timeout retries are bounded and do not cache failed requests', async () => {
  const { api, calls } = setup((i) => {
    if (i < 4) throw new DOMException('timeout', 'TimeoutError');
    return ranking();
  });
  assert.match((await api.standings(2025, 'drivers')).error, /หมดเวลา/);
  assert.equal(calls.length, 3);
  assert.ok(calls[2].time - calls[1].time >= 500);
  assert.equal((await api.standings(2025, 'drivers')).rows.length, 2);
});

test('empty results are distinct from a failed response', async () => {
  const { api } = setup(() =>
    Response.json({ MRData: { offset: '0', total: '0', limit: '100', RaceTable: { Races: [] } } }),
  );
  const feed = await api.session(2025, 1, 'results');
  assert.deepEqual(feed.rows, []);
  assert.equal(feed.error, undefined);
});

test('temporary empty standings do not wipe a recent verified result', async () => {
  const { api, advance } = setup((i) =>
    i === 1
      ? ranking()
      : Response.json({
          MRData: { offset: '0', limit: '100', total: '0', StandingsTable: { StandingsLists: [] } },
        }),
  );
  const first = await api.standings(2025, 'drivers');
  advance(901000);
  const feed = await api.standings(2025, 'drivers');
  assert.equal(feed.stale, true);
  assert.deepEqual(feed.rows, first.rows);
});

test('historical entries marked unclassified stay unranked behind the leader', async () => {
  const { api } = setup(async () => {
    const payload = await ranking('1950').json();
    const row = payload.MRData.StandingsTable.StandingsLists[0].DriverStandings[0];
    delete row.position;
    row.positionText = '-';
    return Response.json(payload);
  });
  const feed = await api.standings(1950, 'drivers');
  assert.deepEqual(
    feed.rows.map((r) => r.position),
    [1, null],
  );
});

test('calendar distinguishes sprint schedules and dates without a start time', async () => {
  const weekend = {
    ...race,
    Sprint: { date: '2025-01-01', time: '09:00:00Z' },
    Qualifying: { date: '2025-01-01', time: '13:00:00Z' },
  };
  const { api } = setup(() =>
    Response.json({ MRData: { total: '1', limit: '100', offset: '0', RaceTable: { Races: [weekend] } } }),
  );
  const { rows } = await api.calendar(2025);
  assert.equal(rows[0].sprintStart, Date.parse('2025-01-01T09:00:00Z'));
  assert.equal(rows[0].qualifyingStart, Date.parse('2025-01-01T13:00:00Z'));
  assert.equal(rows[0].startsAt, null);
});
