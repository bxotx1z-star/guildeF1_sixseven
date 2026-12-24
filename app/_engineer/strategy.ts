export const compounds = ['Soft','Medium','Hard','Intermediate','Wet'] as const;
export type Compound = typeof compounds[number];
export type Stint = { end:number; tyre:Compound };
export type Scenario = { laps:number; base:number; pit:number; rain:number; wetness:'damp'|'wet'; temperature:number; traffic:number; caution:number; cautionType:'SC'|'VSC'; wear:number };
const tyre={
  Soft:[0,.105],Medium:[.44,.073],Hard:[.83,.046],Intermediate:[1.8,.095],Wet:[3,.08],
} satisfies Record<Compound,number[]>;

export function simulate(config:Scenario,stints:Stint[]){
  const {laps,base,pit,rain,wetness,temperature,traffic,caution,cautionType,wear}=config;
  if(!Number.isInteger(laps)||laps<2||laps>100||![base,pit,rain,temperature,traffic,caution,wear].every(Number.isFinite)
    ||base<45||base>180||pit<0||pit>80||wear<=0||temperature<5||temperature>65
    ||[rain,traffic,caution].some(lap=>!Number.isInteger(lap)||lap<0||lap>laps)
    ||!stints.length||stints.at(-1)?.end!==laps||stints.some((s,i)=>!compounds.includes(s.tyre)||!Number.isInteger(s.end)||s.end<=(stints[i-1]?.end??0))){
    throw new Error('ค่าการแข่งขันหรือรอบเข้าพิทไม่ถูกต้อง');
  }
  let total=0,pitLoss=0,age=0,index=0;
  const rows=Array.from({length:laps},(_,i)=>{
    const lap=i+1;
    const stop=lap>(stints[index]?.end??0);
    if(stop){index++;age=0;}
    const compound=stints[index].tyre;
    const [offset,slope]=tyre[compound];
    const condition=rain>0&&lap>=rain?wetness:'dry';
    const mismatch=condition==='dry'?(compound==='Wet'?7:compound==='Intermediate'?4:0)
      :condition==='wet'?(compound==='Wet'?0:compound==='Intermediate'?3:11)
      :(compound==='Intermediate'?0:compound==='Wet'?3:6);
    const underCaution=caution>0&&lap>=caution&&lap<caution+(cautionType==='SC'?3:2);
    const degradation=slope*age*wear*(1+Math.abs(temperature-32)*.023)+.0016*age**2;
    const byTraffic=traffic>0&&lap>=traffic&&lap<traffic+3?1.35:0;
    const loss=stop?pit*(underCaution?(cautionType==='SC'?.55:.72):1):0;
    const time=base+offset+degradation+mismatch+(condition==='dry'?0:5)+.041*(laps-lap)+byTraffic
      +(underCaution?base*(cautionType==='SC'?.42:.24):0)+loss;
    total+=time;pitLoss+=loss;age++;
    return {lap,time,total,age,compound,degradation,stop,loss,condition,underCaution};
  });
  const used=new Set(stints.map(s=>s.tyre));
  return {rows,total,pitLoss,needsSecondDry: !used.has('Wet')&&!used.has('Intermediate')&&used.size<2};
}

export function preset(laps:number, stops:number,first:Compound):Stint[]{
  const cycle:Compound[]=[first,first==='Hard'?'Medium':'Hard','Medium','Soft'];
  const stints=Math.min(laps,stops+1);
  return Array.from({length:stints},(_,i)=>({end:Math.round(laps*(i+1)/stints),tyre:cycle[i]}));
}
export function compare(config:Scenario,plans:Stint[][]){
  return plans.map(stints=>simulate(config,stints));
}
export function raceTime(seconds:number){
  const whole=Math.floor(seconds);
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')+'.'+Math.floor((seconds-whole)*10);
}
