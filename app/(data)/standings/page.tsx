import { dashboard } from '../../_f1/dashboard';
import { Heading, Invalid, selection, type Query } from '../_dashboard/shared';
import { Tabs } from '../_dashboard/controls';
import { Rankings } from '../_dashboard/ranking';

export const metadata = { title: 'ตารางคะแนนชิงแชมป์โลก | F1 Guide' };

export default async function Standings({ searchParams }: { searchParams: Query }) {
  const { year } = await selection(searchParams);
  const heading = <Heading title="คะแนนชิงแชมป์โลก" path="/standings" year={year} />;
  if (!year)
    return (
      <>
        {heading}
        <Invalid />
      </>
    );
  const [drivers, teams] = await Promise.all([
    dashboard.standings(year, 'drivers'),
    dashboard.standings(year, 'teams'),
  ]);
  return (
    <>
      {heading}
      <Tabs
        title="ประเภทแชมป์"
        labels={['นักขับ', 'ทีมผู้สร้าง']}
        panels={[
          <Rankings data={drivers} series="drivers" year={year} />,
          <Rankings data={teams} series="teams" year={year} />,
        ]}
      />
      <p>ตามผู้นำ = คะแนนผู้นำลบคะแนนของแต่ละอันดับ · สีเส้นอ้างอิงธีมทีมในเว็บไซต์</p>
    </>
  );
}
