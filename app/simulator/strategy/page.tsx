import { EngineerPage } from '../../_engineer/ui';
import { StrategyLab } from './strategy-lab';
export const metadata={title:'Race Strategy Simulator | F1 Guide'};
export default async function Page({searchParams}:{searchParams:Promise<{circuit?:string}>}){
 const {circuit}=await searchParams;
 return <EngineerPage title="Race Strategy Simulator" workspace><StrategyLab circuit={circuit}/></EngineerPage>;
}
