import { unstable_cache } from 'next/cache';
import { jolpica } from './jolpica';

type Overview = Awaited<ReturnType<typeof jolpica.load>>;

class UncacheableOverview extends Error {
  constructor(readonly overview: Overview) {
    super('The response does not contain a fresh classification');
  }
}

const sharedOverview = unstable_cache(async (season?: number) => {
  const overview = await jolpica.load(season);
  if (overview.status !== 'fresh') throw new UncacheableOverview(overview);
  return overview;
}, ['jolpica-home-v3'], { revalidate: 900 });

export async function loadOverview(season?: number): Promise<Overview> {
  if (process.env.VERCEL !== '1') return jolpica.load(season);
  try {
    const overview = await sharedOverview(season);
    const age = Date.now() - overview.fetchedAt;
    const historical = season !== undefined && season < Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Bangkok', year: 'numeric' }).format());
    if (age > (historical ? 30 : 3) * 86400000) return jolpica.load(season);
    return age > (historical ? 7 * 86400000 : 900000) ? { ...overview, status: 'stale' } : overview;
  } catch (error) {
    if (error instanceof UncacheableOverview) return error.overview;
    return jolpica.load(season);
  }
}
