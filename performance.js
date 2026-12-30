'use strict';
// Accept only dates and normalized numbers. Names, links and rules stay local.
const performanceData=(()=>{
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const positive=x=>Number.isFinite(x)&&x>0;
 function merge(seed,feed){
  const first=seed.dates.length,last=first+feed.dates.length;
  if(feed.anchor!==seed.dates.at(-1)||!Array.isArray(feed.dates)||
     !feed.dates.every((d,i)=>validDay(d)&&d>(feed.dates[i-1]||feed.anchor)))throw Error('Dates');
  const extend=s=>{
   const {nav,trades}=feed.series[s.id];
   if(!Array.isArray(nav)||nav.length!==feed.dates.length||!nav.every(positive)||
      !Array.isArray(trades)||!trades.every((t,i)=>Number.isInteger(t)&&Math.abs(t)<=last&&
       Math.abs(t)>(i?Math.abs(trades[i-1]):first)))throw Error('NAV');
   return {...s,nav:s.nav.concat(nav),trades:s.trades.concat(trades)};
  };
  return {dates:seed.dates.concat(feed.dates),strategies:seed.strategies.map(extend),benchmark:extend(seed.benchmark)};
 }
 function validatePaper(p){
  const stamp=t=>typeof t==='string'&&Number.isFinite(Date.parse(t));
  const order=o=>Array.isArray(o)&&stamp(o[0])&&['buy','sell'].includes(o[1]);
  if(!stamp(p.updated)||typeof p.holding!=='boolean'||(p.pending!==null&&!order(p.pending))||
     !Array.isArray(p.fills)||!p.fills.every(f=>order(f)&&positive(f[2]))||
     !Array.isArray(p.nav)||!p.nav.every(([d,v],i)=>validDay(d)&&positive(v)&&(!i||d>p.nav[i-1][0])))throw Error('Paper');
  return p;
 }
 function line(values,initial){
  let peak=initial;
  return {gain:values.map(v=>v/initial-1),draw:values.map(v=>{peak=Math.max(peak,v);return v/peak-1})};
 }
 function compare(dates,nav,records){
  if(!records.length)return null;
  const start=dates.indexOf(records[0][0]);
  if(start<0)return null;
  const days=dates.slice(start,start+records.length);
  if(days.some((d,i)=>records[i][0]!==d))return null;
  const paper=line(records.slice(0,days.length).map(r=>r[1]),1);
  const history=line(nav.slice(start,start+days.length),start?nav[start-1]:1);
  return {days,paper,history,gap:paper.gain.at(-1)-history.gain.at(-1)};
 }
 return {merge,validatePaper,line,compare};
})();
if(typeof module!=='undefined')module.exports=performanceData;
