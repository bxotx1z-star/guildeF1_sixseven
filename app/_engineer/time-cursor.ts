export function nearest<T extends {t:number}>(rows:T[],time:number,maxGap=.45):T|undefined {
 let low=0,high=rows.length;
 while(low<high){const middle=(low+high)>>>1;if(rows[middle].t<time)low=middle+1;else high=middle;}
 const a=rows[low-1],b=rows[low];
 const best=!a?b:!b?a:time-a.t<=b.t-time?a:b;
 return best&&Math.abs(best.t-time)<=maxGap?best:undefined;
}
