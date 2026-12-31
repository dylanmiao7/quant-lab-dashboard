'use strict';
// Validate private-workflow projections before building public views.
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
  const seen=new Set();
  const labels=fields=>{
   if(!Array.isArray(fields)||fields.length!==5||fields.some(x=>typeof x!=='string'||!x||x.length>500))throw Error('Labels');
   return fields.map(x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'));
  };
  const profiles=feed.catalog?feed.catalog.filter(s=>s.paper===true).map(s=>{
   if(typeof s.id!=='string'||!/^[a-z][a-z0-9-]{1,23}$/.test(s.id)||['spy','constructor','prototype'].includes(s.id)||seen.has(s.id)||
      typeof s.symbol!=='string'||!/^[A-Z]{1,6}$/.test(s.symbol)||!['teal','violet','amber','blue','rose','olive','indigo','coral'].includes(s.color)||
      ![s.window,s.interval].every(n=>Number.isInteger(n)&&n>=1&&n<=252))throw Error('Profile');
   seen.add(s.id);
   const {nav,trades}=seed.strategies.find(x=>x.id===s.id)||s.base;
   if(!Array.isArray(nav)||nav.length!==first||!nav.every(positive)||!Array.isArray(trades)||
      !trades.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=first&&Math.abs(v)>(i?Math.abs(trades[i-1]):0)))throw Error('History');
   return {id:s.id,symbol:s.symbol,color:s.color,window:s.window,interval:s.interval,paper:true,en:labels(s.en),zh:labels(s.zh),nav,trades};
  }):seed.strategies;
  if(!profiles.length)throw Error('Empty catalog');
  return {dates:seed.dates.concat(feed.dates),strategies:profiles.map(extend),benchmark:extend(seed.benchmark)};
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
 // Each bucket starts at the prior close. Subtract compounded returns, never daily gaps.
 function calendar(days,a,b,start,end){
  const years=new Map();
  function span(first,last){
   const r=nav=>nav[last]/(first?nav[first-1]:1)-1;
   const strategy=r(a),spy=r(b);
   return {from:days[first],to:days[last],strategy,spy,gap:strategy-spy};
  }
  for(let i=start;i<=end;){
   const year=days[i].slice(0,4),month=Number(days[i].slice(5,7))-1;
   if(!years.has(year))years.set(year,{year,first:i,months:Array(12).fill(null)});
   const row=years.get(year),first=i;
   while(i<end&&days[i+1].slice(0,7)===days[first].slice(0,7))i++;
   row.months[month]=span(first,i);row.total=span(row.first,i);i++;
  }
  return Array.from(years.values()).reverse();
 }
 function episodes(draw){
  const rows=[];
  let event=null;
  draw.forEach((v,i)=>{
   if(!event&&v<0){event={start:i,depth:v,low:i,open:true};rows.push(event)}
   if(!event)return;
   event.end=i;
   if(v<event.depth){event.depth=v;event.low=i}
   if(v>=0){event.open=false;event=null}
  });
  return rows.sort((a,b)=>a.depth-b.depth);
 }
 function csv(series,days,mode){
  if(!['gain','draw','gap'].includes(mode)||!series.length||
     !series.every(s=>/^[a-z][a-z0-9-]*$/.test(s.id)&&s[mode].length===days.length&&s[mode].every(Number.isFinite))||
     !days.every(validDay))throw Error('Invalid export');
  const header=['Date',...series.map(s=>s.id+(mode==='gap'?'_excess_pp':mode==='gain'?'_return_pct':'_drawdown_pct'))];
  const rows=days.map((d,i)=>[d,...series.map(s=>(s[mode][i]*100).toFixed(6))]);
  return [header,...rows].map(row=>row.join(',')).join('\r\n');
 }
 return {calendar,episodes,merge,validatePaper,line,compare,csv};
})();
if(typeof module!=='undefined')module.exports=performanceData;
