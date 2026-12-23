import { Profile } from '../../_dashboard/profiles';
import type { Query } from '../../_dashboard/shared';

type Params = Promise<{ teamId: string }>;
export async function generateMetadata({ params }: { params: Params }) {
  return { title: 'โปรไฟล์ทีมผู้สร้าง · ' + (await params).teamId + ' | F1 Guide' };
}

export default async function Page({ searchParams, params }: { searchParams: Query; params: Params }) {
  return <Profile series="teams" query={searchParams} id={(await params).teamId} />;
}
