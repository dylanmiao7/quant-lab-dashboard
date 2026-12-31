'use strict';
// Model the same entry cap and transaction costs as the private daily replay.
// Only normalized historical results enter this module.
const replay=(()=>{
 const sizes=[25,50,75,100],costs=[0,2,5,10,20];
 const positive=v=>Number.isFinite(v)&&v>0;
 const valid=x=>Number.isInteger(x)&&x>=1&&x<=252;
 function profile(p){
  if(typeof p.id!=='string'||!/^[a-z][a-z0-9-]{1,23}$/.test(p.id)||['index','spy','constructor','prototype'].includes(p.id)||
    !/^[A-Z]{1,6}$/.test(p.symbol)||!valid(p.window)||!valid(p.interval)||
    ![p.en,p.zh].every(x=>Array.isArray(x)&&x.length===2&&x.every(v=>typeof v==='string'&&v.length>0&&v.length<=500)))
   throw Error('Invalid research catalog');
  return p;
 }
 function validate(p,seed){
  profile(p);
  const dims=(xs,n)=>Array.isArray(xs)&&xs.length<=12&&xs.includes(n)&&xs.every((x,i)=>valid(x)&&(!i||x>xs[i-1]));
  if(!dims(p.windows,p.window)||!dims(p.intervals,p.interval)||p.start!==seed.dates[0]||p.end!==seed.dates.at(-1)||p.sessions!==seed.dates.length)throw Error('Research period');
  for(const w of p.windows)for(const h of p.intervals){
   const phases=p.grid[w+'/'+h];
   if(!Array.isArray(phases)||phases.length!==h)throw Error('Phase count');
   let end=0;
   for(const [start,closed,...marks] of phases[0]){
    if(!Number.isInteger(start)||start<end||![0,1].includes(closed)||marks.length<1+closed||!marks.every(positive))throw Error('Trade path');
    end=start+marks.length;
    if(end>p.sessions||(!closed&&end!==p.sessions))throw Error('Trade dates');
   }
   for(const offsets of phases.slice(1)){
    if(!Array.isArray(offsets)||!offsets.every((x,i)=>positive(x)||(i===offsets.length-1&&positive(-x))))throw Error('Offset path');
   }
  }
  return p;
 }
 function stats(values,trades,dates){
  const total=values.at(-1)-1;
  const years=(Date.parse(dates.at(-1))-Date.parse(dates[0]))/86400000/365.2425;
  let peak=1,dd=0,prev=1,sum=0,sq=0;
  for(const v of values){
   if(!positive(v))throw Error('Invalid NAV');
   const r=v/prev-1;sum+=r;sq+=r*r;prev=v;
   peak=Math.max(v,peak);dd=Math.min(dd,v/peak-1);
  }
  const n=values.length,sd=Math.sqrt(Math.max(0,(sq-sum*sum/n)/(n-1)));
  return {values,trades,total,dd,annual:(1+total)**(1/years)-1,sharpe:sd?sum/n*Math.sqrt(252)/sd:0};
 }
 function create(data,seed){
  const p=validate(data,seed);
  const choices=[p.windows,p.intervals,sizes,costs],base=[p.window,p.interval,100,5];
  const cache=new Map(),benchmarks=new Map();
  function get(params){
   if(params.length!==4||!choices.every((opts,i)=>opts.includes(params[i])))throw Error('Parameters outside grid');
   const [w,h,size,bps]=params,key=params.join('/');
   if(cache.has(key))return cache.get(key);
   const paths=p.grid[w+'/'+h],fee=bps/10000,weight=size/100;
   const factor=(ratio,closed)=>ratio*(closed?1-fee:1)/(1+fee);
   const values=[];let cash=1,trades=0;
   for(const [start,closed,...marks] of paths[0]){
    while(values.length<start)values.push(cash);
    const stake=Math.min(cash,1)*weight;
    cash-=stake;trades+=1+closed;
    marks.forEach((v,i)=>values.push(cash+stake*factor(v,closed&&i===marks.length-1)));
    cash=values.at(-1);
   }
   while(values.length<p.sessions)values.push(cash);
   const summary=stats(values,trades,seed.dates);
   summary.phases=[summary.total,...paths.slice(1).map(legs=>{
    let nav=1;
    for(const leg of legs)nav+=Math.min(nav,1)*weight*(factor(Math.abs(leg),leg>0)-1);
    return nav-1;
   })];
   if(cache.size>=100)cache.delete(cache.keys().next().value);
   cache.set(key,summary);
   return summary;
  }
  function benchmark(bps){
   if(!costs.includes(bps))throw Error('Invalid benchmark costs');
   // Frozen SPY buy & hold has a single purchase on day one, originally at 5 bp.
   if(!benchmarks.has(bps))benchmarks.set(bps,stats(seed.benchmark.nav.map(v=>v*1.0005/(1+bps/10000)),1,seed.dates));
   return benchmarks.get(bps);
  }
  return {p,choices,base,get,benchmark,dates:seed.dates,cap:20000,windows:p.windows,intervals:p.intervals,costs};
 }
 return {profile,create};
})();
if(typeof module!=='undefined')module.exports=replay;
