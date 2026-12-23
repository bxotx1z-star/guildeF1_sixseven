import { Index } from '../_dashboard/profiles';
import type { Query } from '../_dashboard/shared';

export const metadata = { title: 'นักขับ | F1 Guide' };

export default function Page({ searchParams }: { searchParams: Query }) {
  return <Index query={searchParams} series="drivers" />;
}
