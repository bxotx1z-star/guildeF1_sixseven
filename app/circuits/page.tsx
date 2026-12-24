import { dashboard } from '../_f1/dashboard';
import { EngineerPage } from '../_engineer/ui';
import { Heading,Info,Invalid,selection,type Query } from '../(data)/_dashboard/shared';
import { CircuitList } from './circuit-list';
export const metadata={title:'Circuit Explorer | F1 Guide'};
export default async function Page({searchParams}:{searchParams:Query}){
 const {year}=await selection(searchParams);
 const feed=year?await dashboard.calendar(year):null;
 return <EngineerPage title="Circuit Explorer">
  <Heading title="สนามแข่งตามฤดูกาล" path="/circuits" year={year} secondary/>
  {feed?<><Info feed={feed}/><CircuitList key={year} races={feed.rows} year={year}/></>:<Invalid/>}
 </EngineerPage>;
}
