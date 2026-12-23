import { Profile } from '../../_dashboard/profiles';
import type { Query } from '../../_dashboard/shared';

type Params = Promise<{ driverId: string }>;
export async function generateMetadata({ params }: { params: Params }) {
  return { title: 'โปรไฟล์นักขับ · ' + (await params).driverId + ' | F1 Guide' };
}

export default async function Page({ searchParams, params }: { searchParams: Query; params: Params }) {
  return <Profile series="drivers" query={searchParams} id={(await params).driverId} />;
}
