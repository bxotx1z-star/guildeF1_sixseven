const hour = 3600000;
const day = 24 * hour;
export type Race = { season: number; round: number; name: string; date: string; startsAt: string | null; circuitId: string; sprint?: boolean; sprintStart?: number; qualifyingStart?: number; venue?: { name: string; city: string; country: string; lat: number; lon: number } };
export type Result = { id: string; givenName: string; familyName: string; team: { id: string; name: string } | null; number: number | null; status: string | null; positionText: string | null; points: number | null };
type Classification = { race: Race; results: Result[] };
type Overview = { calendar?: Race[] } & ((Classification & { status: 'fresh' | 'stale'; season: number; fetchedAt: number }) | { status: 'empty' | 'error'; season: number | undefined });

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Jolpica object');
  return value as Record<string, unknown>;
}

export function string(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Invalid Jolpica field');
  return value.trim();
}

export function integer(value: unknown) {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error('Invalid Jolpica integer');
  return Number(value);
}

function sessionStart(value: unknown) {
  if (!value || typeof value !== 'object') return undefined;
  const session = object(value);
  const instant = Date.parse(String(session.date) + 'T' + String(session.time));
  return Number.isFinite(instant) ? instant : undefined;
}

export function raceOf(row: Record<string, unknown>): Race {
  const date = string(row.date);
  const midnight = Date.parse(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== date) throw new Error('Invalid race date');
  const start = typeof row.time === 'string' && /^\d{2}:\d{2}:\d{2}Z$/.test(row.time) ? Date.parse(date + 'T' + row.time) : NaN;
  const circuit = object(row.Circuit);
  const place = circuit.Location && typeof circuit.Location === 'object' ? object(circuit.Location) : {};
  const lat = Number(place.lat || NaN);
  const lon = Number(place.long || NaN);
  const venue = Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? {
    lat, lon, name: String(circuit.circuitName ?? ''), city: String(place.locality ?? ''), country: String(place.country ?? ''),
  } : undefined;
  return { venue, sprint: !!row.Sprint, sprintStart: sessionStart(row.Sprint), qualifyingStart: sessionStart(row.Qualifying),
    season: integer(row.season), round: integer(row.round), name: string(row.raceName), date, startsAt: Number.isFinite(start) ? new Date(start).toISOString() : null, circuitId: string(circuit.circuitId) };
}

function resultOf(value: unknown): Result {
  const row = object(value);
  const driver = object(row.Driver);
  const team = row.Constructor == null ? null : object(row.Constructor);
  return {
    id: string(driver.driverId), givenName: string(driver.givenName), familyName: string(driver.familyName),
    team: team && { id: string(team.constructorId), name: string(team.name) },
    number: typeof row.number === 'string' && /^\d+$/.test(row.number) ? integer(row.number) : null,
    status: typeof row.status === 'string' ? row.status : null,
    positionText: typeof row.positionText === 'string' && row.positionText.trim() ? row.positionText : null,
    points: typeof row.points === 'string' && row.points.trim() && Number.isFinite(Number(row.points)) ? Number(row.points) : null,
  };
}

export function createCache<T>(now: () => number) {
  type Entry = { value: T; fetchedAt: number; expires: number; staleUntil: number; stale: boolean };
  const entries = new Map<string, Entry>();
  const pending = new Map<string, Promise<Entry>>();
  return async (key: string, load: () => Promise<T>, ttl: (value: T) => number, staleAge: number) => {
    const previous = entries.get(key);
    if (previous && previous.expires > now()) return previous;
    const active = pending.get(key);
    if (active) return active;
    const refresh = (async () => {
      try {
        const value = await load();
        const empty = Array.isArray(value) && !value.length && Array.isArray(previous?.value) && previous.value.length > 0;
        if ((value == null || empty) && previous?.value != null && previous.staleUntil > now()) {
          throw new Error('Classification temporarily unavailable');
        }
        const fetchedAt = now();
        const entry = { value, fetchedAt, expires: fetchedAt + ttl(value), staleUntil: fetchedAt + staleAge, stale: false };
        entries.delete(key);
        entries.set(key, entry);
        if (entries.size > 128) entries.delete(entries.keys().next().value);
        return entry;
      } catch (error) {
        if (!previous || previous.value == null || previous.staleUntil <= now()) throw error;
        const stale = { ...previous, stale: true, expires: Math.min(previous.staleUntil, now() + 30000) };
        entries.set(key, stale);
        return stale;
      }
    })().finally(() => pending.delete(key));
    pending.set(key, refresh);
    return refresh;
  };
}

export function createJolpicaOverview({ now = Date.now, sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms)), fetch: request = globalThis.fetch } = {}) {
  const calendarCache = createCache<Race[]>(now);
  const resultCache = createCache<Classification | null>(now);
  let nextRequest = 0;
  let blockedUntil = 0;
  let deniedUntil = 0;
  let cooldown = 60000;
  const sent: number[] = [];

  async function get(path: string, offset: number, deadline: number, attempts = 2): Promise<unknown> {
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (attempt) await sleep(250 * 2 ** (attempt - 1) + Math.floor(Math.random() * 100));
      const time = now();
      if (deniedUntil > time) throw new Error('Jolpica HTTP 403');
      const start = Math.max(time, nextRequest);
      if (blockedUntil > time) throw new Error('Jolpica cooldown');
      if (start >= deadline) throw new Error('Jolpica unavailable');
      nextRequest = start + 500;
      if (start > time) await sleep(start - time);
      if (deniedUntil > now()) throw new Error('Jolpica HTTP 403');
      if (blockedUntil > now()) throw new Error('Jolpica cooldown');
      if (now() >= deadline) throw new Error('Jolpica unavailable');
      while (sent.length && sent[0] <= now() - hour) sent.shift();
      if (sent.length >= 350) throw new Error('Jolpica hourly budget');
      sent.push(now());
      let response: Response;
      try {
        response = await request('https://api.jolpi.ca/ergast/f1/' + path + '?limit=100&offset=' + offset, {
          headers: { 'User-Agent': 'F1Guide/0.1.0', Accept: 'application/json' },
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(Math.min(2500, deadline - now())),
        });
      } catch (error) {
        if (attempt + 1 === attempts || (error instanceof Error && !['TypeError', 'TimeoutError', 'AbortError'].includes(error.name))) throw error;
        continue;
      }
      const retryAfter = response.headers.get('Retry-After');
      if (response.status === 429 || (response.status === 503 && retryAfter)) {
        const delay = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) * 1000 : Date.parse(retryAfter ?? '') - now();
        blockedUntil = Math.max(blockedUntil, now() + (Number.isFinite(delay) && delay > 0 ? delay : cooldown));
        cooldown = Math.min(cooldown * 2, 15 * 60000);
        throw new Error('Jolpica cooldown');
      }
      if (response.status === 403) {
        deniedUntil = now() + 5 * 60000;
        throw new Error('Jolpica HTTP 403');
      }
      if ([408, 500, 502, 503, 504].includes(response.status) && attempt + 1 < attempts) continue;
      if (response.status === 404 && path.endsWith('/results.json')) return null;
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Jolpica HTTP ' + response.status);
      cooldown = 60000;
      return response.json();
    }
    throw new Error('Jolpica unavailable');
  }

  async function pages(path: string, results: boolean) {
    const deadline = now() + 6000;
    const rows: Record<string, unknown>[] = [];
    let offset = 0;
    let expectedTotal: number | undefined;
    for (let page = 0; page < 2; page++) {
      const payload = await get(path, offset, deadline);
      if (payload == null && page === 0) return [];
      const meta = object(object(payload).MRData);
      const total = integer(meta.total);
      const limit = integer(meta.limit);
      const races = object(meta.RaceTable).Races;
      if (!Array.isArray(races) || integer(meta.offset) !== offset || limit < 1 || (expectedTotal !== undefined && total !== expectedTotal)) throw new Error('Invalid Jolpica pagination');
      expectedTotal = total;
      const parsed = races.map(object);
      const count = results ? parsed.reduce((sum, row) => {
        if (!Array.isArray(row.Results)) throw new Error('Invalid classification');
        return sum + row.Results.length;
      }, 0) : parsed.length;
      if (count !== Math.min(limit, total - offset)) throw new Error('Incomplete Jolpica page');
      rows.push(...parsed);
      offset += count;
      if (offset === total) return rows;
    }
    throw new Error('Jolpica page limit');
  }

  async function classification(season: number, round: number | 'last') {
    const rows = await pages(season + '/' + round + '/results.json', true);
    if (!rows.length) return null;
    const race = raceOf(rows[0]);
    if (race.season !== season || (round !== 'last' && race.round !== round)) throw new Error('Unexpected classification');
    const unique = new Map<string, Result>();
    for (const row of rows) {
      const pageRace = raceOf(row);
      if (pageRace.round !== race.round || pageRace.season !== race.season || pageRace.circuitId !== race.circuitId) throw new Error('Mixed classifications');
      for (const item of row.Results as unknown[]) {
        const result = resultOf(item);
        unique.set(JSON.stringify(result), result);
      }
    }
    return unique.size ? { race, results: [...unique.values()] } : null;
  }

  function loadCalendar(requested?: number) {
    const key = String(requested ?? 'current');
    const historical = requested !== undefined && requested < Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Bangkok', year: 'numeric' }).format(now()));
    return calendarCache(key, async () => {
      const races = (await pages(key + '/races.json', false)).map(raceOf);
      if (races.some(race => race.season !== (requested ?? races[0]?.season))) throw new Error('Mixed calendar seasons');
      return races.sort((a, b) => a.round - b.round);
    }, races => {
      if (!races.length) return 5 * 60000;
      if (historical) return 7 * day;
      return races.some(race => race.startsAt && Date.parse(race.startsAt) - now() <= 48 * hour && now() - Date.parse(race.startsAt) <= day) ? hour : 6 * hour;
    }, historical ? 30 * day : 3 * day);
  }

  return {
    get, loadCalendar,
    async load(requested?: number): Promise<Overview> {
      let season = requested;
      const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Bangkok' }).format(now()));
      let calendar: Awaited<ReturnType<typeof calendarCache>> | undefined;
      try {
        calendar = await loadCalendar(requested);
        season ??= calendar.value[0]?.season;
        if (!calendar.value.length) return { status: 'empty', season };
      } catch {
        // A cold calendar failure need not prevent a verified classification.
        season ??= year;
      }
      try {
        const races = calendar?.value;
        const current = season >= year;
        const entry = await resultCache(String(season), async () => {
          const latest = await classification(season, 'last');
          if (latest && (!races || races.some(race => race.round === latest.race.round && race.circuitId === latest.race.circuitId))) return latest;
          const previous = races?.filter(race => Date.parse(race.startsAt ?? race.date) <= now()).slice(-2).reverse() ?? [];
          for (const race of previous) {
            const result = await classification(season, race.round);
            if (result && result.race.circuitId === race.circuitId) return result;
          }
          return null;
        }, value => {
          if (!value) return 5 * 60000;
          if (!current) return 7 * day;
          return races?.some(race => race.startsAt && now() >= Date.parse(race.startsAt) && now() - Date.parse(race.startsAt) <= 48 * hour) ? 15 * 60000 : hour;
        }, current ? 3 * day : 30 * day);
        if (!entry.value) return { status: calendar ? 'empty' : 'error', calendar: races, season };
        return { ...entry.value, calendar: races, season, status: entry.stale || !calendar || calendar.stale ? 'stale' : 'fresh', fetchedAt: entry.fetchedAt };
      } catch {
        return { status: 'error', calendar: calendar?.value, season };
      }
    },
  };
}

export const jolpica = createJolpicaOverview();
