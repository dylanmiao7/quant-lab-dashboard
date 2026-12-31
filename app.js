'use strict';
let {dates,strategies,benchmark}=window.LAB;
let zh=false;
try{zh=localStorage.getItem('ql-language')==='zh'}catch{}
const t=(en,cn)=>zh?cn:en;
function localized(s){
 if(s.id==='spy')return {...s,name:t('SPY Buy & Hold','SPY 买入持有')};
 const [name,about,caution,label,rule]=zh?s.zh:s.en;
 return {...s,name,about,caution,label,rule};
}
const $=sel=>document.querySelector(sel);
const view=$('#view'),dialog=$('#dialog');
const icons={
 lab:'M9 3h6M10 3v6L4 19q-1 2 1 2h14q2 0 1-2L14 9V3M8 13h8',
 wave:'M2 13h4l3-9 5 16 3-9 2 2h3',
 book:'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 2v14',
 chart:'M3 3v17h18M7 14l4-5 4 3 6-8',
 dial:'M4 17a9 9 0 1 1 16 0M12 14l5-6M8 20h8',
 matrix:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 bars:'M3 5h16v3H3zM3 11h11v3H3zM3 17h8v3H3z',
 buy:'M5 12h14M12 5v14',
 sell:'M5 12h14',

 chevron:'M6 9l6 6 6-6',
 info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 11v5m0-9v.2',
 trend:'M3 18l6-7 4 4 8-10M14 5h7v7',
 right:'M4 12h16m-6-6 6 6-6 6',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 expand:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c5.3 4.5 5.3 15.5 0 20-5.3-4.5-5.3-15.5 0-20Z',
 layers:'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
 refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 moon:'M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
 share:'M8 8H5v13h14V8h-3M12 15V2M8 6l4-4 4 4',
 calendar:'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2',
 check:'M5 12l4 4L19 6',back:'M21 12H3m7-7-7 7 7 7',close:'M6 6l12 12M18 6 6 18',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 teal:'M4 6v4m0 6v4m-2-10h4v6H2zM12 3v3m-2 0h4v7h-4zM12 13v4M20 4v5m-2 0h4v6h-4zM20 15v4',
 violet:'M2 7c4-7 7 7 12 0s7-1 8-1M2 13c4-7 7 7 12 0s7-1 8-1M2 19c4-7 7 7 12 0s7-1 8-1',
 amber:'M2 19h6v-5h6V9h6V4M2 12h3V8h6V4h3',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2'
};
function icon(name,size=18){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]||icons.teal}"/></svg>`
}
const valueText=(v,unit='%')=>Number.isFinite(v)?(v>=.00005?'+':'')+(Math.abs(v)<.00005?'0.00':(v*100).toFixed(2))+unit:'—';
const pct=(x,sign=true)=>sign?valueText(x):valueText(x).replace(/^\+/,'');
const chartValue=v=>mode==='gap'?valueText(v,' pp'):pct(v);
const tint=x=>x>0?'positive':x<0?'negative':'';
const css=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim();
const dot=s=>`<i class="dot" style="--series:var(--${s.color})"></i>`;

const param=s=>t(`${s.window}D ${s.label} · ${s.interval===1?'Daily':'Every '+s.interval+' sessions'}`,`${s.window} 日${s.label} · ${s.interval===1?'每日检查':'每 '+s.interval+' 个交易日检查'}`);
const options=()=>!zh?[['1m','1M'],['3m','3M'],['ytd','YTD'],['1y','1Y'],['3y','3Y'],['all','All']]:[['1m','1 个月'],['3m','3 个月'],['ytd','今年'],['1y','1 年'],['3y','3 年'],['all','全部']];
let custom=null,range='all', mode='gain',hidden=new Set(),plot=null;
const period=()=>{
 let start=0;
 if(range==='custom')return dates.findIndex(day=>day>=custom[0]);
 if(range==='ytd')return dates.findIndex(day=>day.slice(0,4)===dates.at(-1).slice(0,4));
 if(range!=='all'){
  const d=new Date(dates.at(-1)),day=d.getUTCDate();
  d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-parseInt(range)*(range.endsWith('m')?1:12));
  d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
  start=dates.findIndex(t=>t>d.toISOString().slice(0,10));
 }
 return start;
};
function analyze(s,start,end){
 const init=start?s.nav[start-1]:1, nav=s.nav.slice(start,end+1);
 let peak=init,last=init,sum=0,sq=0;
 const gain=[],draw=[];
 for(const n of nav){
  const r=n/last-1;sum+=r;sq+=r*r;peak=Math.max(peak,n);
  gain.push(n/init-1);draw.push(n/peak-1);last=n;
 }
 const n=nav.length,sd=n>1?Math.sqrt(Math.max(0,(sq-sum*sum/n)/(n-1))):0;
 const years=(Date.parse(dates[end])-Date.parse(dates[start]))/86400000/365.2425;
 return {...localized(s),init,start,end,gain,draw,total:gain.at(-1),dd:Math.min(0,...draw),annual:years>=.99?(last/init)**(1/years)-1:NaN,
 sharpe:sd?(sum/n*Math.sqrt(252)/sd).toFixed(2):'—',count:s.trades.filter(t=>Math.abs(t)>start&&Math.abs(t)<=end+1).length};
}
const fmt=d=>new Date(d+'T00:00:00Z').toLocaleDateString(zh?'zh-CN':'en-US',{year:'numeric',month:zh?'numeric':'short',day:'numeric',timeZone:'UTC'});
const spanLabel=(a,b)=>fmt(a)+' – '+fmt(b);
const hint=(id,label)=>`<button class="hint" data-action="explain" data-id="${id}" aria-label="${label}">${icon('info',14)}</button>`;
const metricsHelp=()=>({
 total:[t('Total return','累计收益'),t('Change in portfolio value over the selected dates. The backtest includes assumed slippage and reinvested dividends.','所选区间内策略净值的变化。回测计入假设滑点，按复权价格近似分红再投。')],
 annual:[t('Annualized return','年化收益'),t('The compound annual growth rate over the selected period. Hidden for periods shorter than a year.','所选区间的复合年增长率。不足一年的区间不显示年化收益。')],
 dd:[t('Max drawdown','最大回撤'),t('The steepest drop from a previous portfolio peak, measured at the close during this period.','所选区间内，收盘净值相对前期高点的最大跌幅。')],
 sharpe:[t('Sharpe ratio','夏普比率'),t('Average daily return divided by daily volatility and scaled by √252. The risk-free rate is assumed to be zero.','日均收益除以日收益标准差，再乘以 √252。假设无风险利率为零。')],
 gap:[t('Return vs. SPY','相对 SPY 收益'),t('Strategy return minus SPY buy-and-hold return, in percentage points. Both use the same dates.','同期策略收益率减去买入持有 SPY 的收益率，单位为百分点。')],
 count:[t('Trades','交易次数'),t('Backtested buys and sells in the chosen period. Each side counts once. Open positions are not liquidated at the end.','所选区间内的回测买卖次数，买入与卖出各计一次。期末不会强制平仓。')]
});
function fact(label,value,cls=''){
 return `<div><dt>${label}</dt><dd class="${cls}">${value}</dd></div>`;
}
function activity(s){
 const p=reports.get(s.id);
 const stale=paperError||(p&&Date.now()-Date.parse(p.updated)>96*3600000);
 const wait=p?.pending;
 const status=stale?t('Check update','数据可能滞后'):!p?(loading?t('Updating…','更新中…'):t('Unavailable','暂不可用')):wait?t('Pending','等待成交'):p.nav.length?t('Tracking','跟踪中'):t('Awaiting close','等待收盘');
 const last=wait||p?.fills.at(-1);
 const label=last?(last[1]==='buy'?t('Buy','买入'):t('Sell','卖出'))+' '+s.symbol:t('No orders','暂无订单');
 const value=p?.nav.at(-1)?.[1];
 return `<section class="panel pad activity">
 <div class="row"><h2>${icon('layers',19)}${t('Paper trading','模拟盘')}</h2>
 <a class="link" href="#/paper/${s.id}">${t('Trade history','交易记录')} ${icon('right',15)}</a></div>
 <div class="lastOrder"><div class="left"><span class="symbolIcon">${icon(last?.[1]==='sell'?'sell':'buy',18)}</span><div><b>${label}</b><p>${last?marketTime(last[0])+' ET':s.name}</p></div></div>
 <span class="status ${wait||stale?'waiting':''}">${status}</span></div>
 <dl class="positionStats">${fact(t('Position','持仓'),p?p.holding?s.symbol:t('Cash','空仓'):'—')}${fact(t('Fills','成交次数'),p?.fills.length??'—')}${fact(t('Paper return','模拟收益'),pct(value-1),tint(value-1))}</dl>
 </section>`;
}
function labHero(title,eyebrow,meta){
 return `<section class="hero labHero"><div class="kicker"><span></span>${eyebrow}</div>
 <div class="titleLine"><h1>${title}</h1></div><div class="labMeta">${meta}</div></section>`;
}
function countLabel(){
 const n=strategies.length;
 return t(n+' '+(n===1?'strategy':'strategies'),n+' 个策略');
}
let spotlight='',calendarMode='strategy',beforeZoom=null;
const sectionTitle=(symbol,title)=>`<h2 class="sectionTitle">${icon(symbol,18)}${title}</h2>`;
const dateButton=days=>`<button class="soft dateRange" data-action="dates">${icon('calendar',15)}<span class="periodLabel">${spanLabel(days[0],days.at(-1))}</span>${icon('chevron',14)}</button>`;
function labHome(days){
 return `<section class="pageTitle row">
 <div><h1>${t('Strategy overview','策略总览')}</h1>
 <div class="metadata"><a href="#/strategies">${countLabel()}</a><i></i>${t('Backtest through ','回测截至 ')}${fmt(dates.at(-1))}</div></div>
 <div class="left">${dateButton(days)}<button class="soft resetFeed" data-action="refresh" title="${t('Refresh data','刷新数据')}" aria-label="${t('Refresh data','刷新数据')}" ${loading?'disabled':''}>${icon('refresh',16)}</button></div></section>`;
}
function overviewRail(s,b,items){
 const p=reports.get(s.id),v=p?.nav.at(-1),stale=paperError||(p&&Date.now()-Date.parse(p.updated)>96*3600000);
 const status=stale?t('Check update','数据滞后'):!p?(loading?t('Updating…','更新中…'):t('Unavailable','暂无数据')):p.pending?t('Pending','等待成交'):p.holding?t('Long ','持有 ')+s.symbol:t('Cash','空仓');
 const help=metricsHelp();
 const stat=(k,v)=>fact(help[k][0]+hint(k,help[k][0]),v);
 const selector=items.length>1?`<select id="spotlight" aria-label="${t('Focus strategy','当前策略')}">${items.map(x=>`<option value="${x.id}" ${s.id===x.id?'selected':''}>${x.name}</option>`).join('')}</select>`:`<a href="#/s/${s.id}">${s.name}</a>`;
 return `<aside class="rail">
 <section class="spot">
  <div class="focusName">${icon('layers',18)}${selector}</div>
  <div class="focusLabel">${t('Backtest return','回测累计收益')}${hint('total',help.total[0])}</div>
  <strong>${pct(s.total)}</strong>
  <dl>${stat('annual',pct(s.annual))}${stat('dd',pct(s.dd))}${stat('sharpe',s.sharpe)}${stat('gap',valueText(s.total-b.total,' pp'))}</dl>
  <div class="quickLinks"><a class="spotLink" href="#/s/${s.id}">${t('Strategy details','策略详情')}${icon('right',14)}</a><a class="spotLink" href="#/research/${s.id}">${icon('lab',15)}${t('Research','研究台')}</a></div>
 </section>
 <section class="panel live">
  <div class="row">${sectionTitle('wave',t('Paper trading','模拟盘'))}<span class="status ${p?.pending||stale?'waiting':''}">${status}</span></div>
  <div class="row liveValue"><strong class="${tint(v?.[1]-1)}">${pct(v?.[1]-1)}</strong>
  <small>${v?t('As of ','截至 ')+fmt(v[0]):t('Awaiting close','等待收盘')}</small></div>
  <div class="row liveBottom"><span>${p?t(p.fills.length+' '+(p.fills.length===1?'fill':'fills'),p.fills.length+' 笔成交'):'Alpaca Paper'}</span><a class="link" href="#/paper/${s.id}">${t('Trade history','交易记录')}${icon('right',14)}</a></div>
 </section></aside>`;
}
document.addEventListener('change',e=>{
 if(e.target.id==='spotlight'){
  spotlight=e.target.value;hidden.delete(spotlight);render();$('#spotlight')?.focus({preventScroll:true});
 }
});
// Each preview uses the same cumulative returns and dates as its detail chart.
function previewCurve(s){
 const values=s.gain,n=values.length;
 const lo=Math.min(0,...values),hi=Math.max(0,...values);
 const y=v=>hi===lo?50:7+(hi-v)/(hi-lo)*86;
 const x=i=>n===1?250:500*i/(n-1);
 const pts=values.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(2)).join(' ');
 const zero=y(0),fill='fill-'+s.id;
 return `<div class="spark" aria-hidden="true">
 <svg viewBox="0 0 500 100" preserveAspectRatio="none">
  <defs><linearGradient id="${fill}" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
  </linearGradient></defs>
  <path d="M0 ${zero}H500" class="base" vector-effect="non-scaling-stroke"/>
  ${n>1?`<polygon points="0,100 ${pts} 500,100" fill="url(#${fill})"/>
  <polyline points="${pts}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" vector-effect="non-scaling-stroke"/>`:''}
 </svg>
 <span class="zero" style="top:${zero}%">0%</span>
 <i style="top:${y(s.total)}%;left:${n===1?50:100}%"></i>
 </div>`;
}
function library(){
 const title=t('Strategy library','策略库');
 document.title=title+' · Quant Lab';
 const span=backtestSpan();
 if(!span)return;
 const [start,last]=span;
 const cards=strategies.map(raw=>{
  const s=analyze(raw,start,last);
  const dateLabels=start===last?`<time>${fmt(dates[start])}</time>`:`<time>${fmt(dates[start])}</time><time>${fmt(dates[last])}</time>`;
  return `<article class="profile" style="--series:var(--${s.color})">
   <a class="panel cardLink" href="#/s/${s.id}" aria-labelledby="name-${s.id} open-${s.id}">
    <div class="cardCopy">
     <div class="cardTitle"><span class="badge">${icon(s.color,22)}</span><h2 id="name-${s.id}">${s.name}</h2></div>
     <p>${s.about}</p>
     <div class="cardFacts"><div>${t('Max drawdown','最大回撤')}<b>${pct(s.dd)}</b></div><div>${t('Sharpe','夏普比率')}<b>${s.sharpe}</b></div></div>
     <span class="cardAction" id="open-${s.id}">${t('Strategy details','策略详情')}${icon('right',16)}</span>
    </div>
    <div class="cardChart">
     <div class="row"><span>${t('Cumulative backtest return','回测累计收益')}</span><strong>${pct(s.total)}</strong></div>
     ${previewCurve(s)}
     <div class="cardDates">${dateLabels}</div>
    </div>
   </a>
  </article>`;
 }).join('');
 view.innerHTML=labHero(title,'Quant Lab',countLabel())+feedNotice()+`<div class="profiles">${cards}</div>`;
}
function feedNotice(){
 return backtestError?`<p class="note feedAlert">${t('Update unavailable. Showing the last available backtest.','更新失败，当前显示上次可用的回测。')}</p>`:'';
}
function overviewStats(s){
 const help=metricsHelp();
 const label=k=>help[k][0]+hint(k,help[k][0]);
 const metric=(k,v)=>fact(label(k),v);
 const stats=metric('total',pct(s.total))+metric('annual',pct(s.annual))+metric('dd',pct(s.dd))+metric('sharpe',s.sharpe)+metric('count',s.count);
 const more=`<div class="detailActions"><a class="heroLink" href="#/strategies">${icon('back',14)}${t('Strategy library','返回策略库')}</a><a class="soft" href="#/research/${s.id}">${icon('lab',16)}${t('Test parameters','参数研究')}</a></div>`;
 return `<section class="hero"><div class="kicker"><span></span>${t('Historical backtest','历史回测')}<i></i>${s.symbol} · ETF</div>
 <div class="titleLine"><h1>${s.name}</h1>${more}</div>
 <p class="params">${s.symbol} · ${param(s)} · ${t('Long or cash','只做多或持有现金')}</p>
 <dl class="heroMetrics">${stats}</dl></section>`;
}
function comparisonCard(s,b){
 const dd=mode==='draw',a=dd?s.dd:s.total,c=dd?b.dd:b.total;
 const low=Math.min(0,a,c),high=Math.max(0,a,c),scale=high-low||1;
 const origin=100*(-low)/scale;
 const gap=a-c;
 const bar=(item,value)=>`<div class="barRow"><div class="row"><span class="line">${dot(item)}${item.name}</span><b>${pct(value)}</b></div><div class="track" style="--zero:${origin}%"><i style="margin-left:${100*(Math.min(0,value)-low)/scale}%;width:${Math.abs(value)/scale*100}%;background:var(--${item.color})"></i></div></div>`;
 return `<section class="panel pad comparisonCard">
 <div class="row"><h2>${icon('bars',19)}${dd?t('Max drawdown','最大回撤'):t('Return comparison','收益对比')}</h2>
 <span class="delta ${tint(gap)}">${points(gap)}${hint(dd?'dd':'gap',dd?t('Max drawdown','最大回撤'):t('Return gap','收益差'))}</span></div>
 ${bar(s,a)}${bar(b,c)}</section>`;
}
function microChart(series,first,last){
 const values=series.nav,low=Math.min(...values),span=Math.max(...values)-low||1;
 const points=values.map((v,i)=>(1000*i/(values.length-1)).toFixed(1)+','+(32-28*(v-low)/span).toFixed(1)).join(' ');
 const frac=i=>100*i/(dates.length-1);
 const grip=(key,label,i)=>`<button data-grip="${key}" role="slider" aria-label="${label}" aria-valuemin="${key==='start'?0:first}" aria-valuemax="${key==='start'?last:dates.length-1}" aria-valuenow="${i}" aria-valuetext="${fmt(dates[i])}"><i></i></button>`;
 return `<div class="brush" style="--left:${frac(first)}%;--right:${100-frac(last)}%">
 <svg aria-hidden="true" viewBox="0 0 1000 36" preserveAspectRatio="none"><polygon points="0,36 ${points} 1000,36" fill="currentColor" opacity=".12"/><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="1.25" vector-effect="non-scaling-stroke"/></svg>
 <div class="window" data-grip="move"></div>${grip('start',t('Start date','开始日期'),first)}${grip('end',t('End date','结束日期'),last)}
 </div>`;
}
function bindBrush(first,last){
 const el=$('.brush'),out=document.querySelectorAll('.periodLabel');
 const limit=dates.length-1;
 const commit=(left,right)=>{
  const all=left===0&&right===limit;
  beforeZoom=null;range=all?'all':'custom';
  custom=all?null:[dates[left],dates[right]];
  render();
 };
 const preview=(a,b)=>{
  el.style.setProperty('--left',100*a/limit+'%');el.style.setProperty('--right',100*(1-b/limit)+'%');
  out.forEach(node=>node.textContent=spanLabel(dates[a],dates[b]));
 };
 const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
 el.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  const rect=el.getBoundingClientRect(),toIndex=x=>Math.round((x-rect.left)/rect.width*limit);
  const at=toIndex(e.clientX);
  const grip=e.target.closest('[data-grip]')?.dataset.grip||(at<first?'start':'end');
  const onHandle=e.target.closest('[data-grip]');
  const delta=onHandle?at-(grip==='end'?last:first):0;
  let a=first,b=last;
  function change(x){
   const n=toIndex(x)-delta;
   if(grip==='start')a=bound(n,0,last);
   else if(grip==='end')b=bound(n,first,limit);
   else{a=bound(n,0,limit-(last-first));b=a+last-first}
   preview(a,b);
  }
  el.setPointerCapture(e.pointerId);
  el.classList.add('dragging');
  el.onpointermove=ev=>change(ev.clientX);
  function done(cancel){
   el.onpointermove=el.onpointerup=el.onpointercancel=null;
   el.classList.remove('dragging');
   if(cancel)preview(first,last);else if(a!==first||b!==last)commit(a,b);
  }
  el.onpointerup=ev=>{change(ev.clientX);done(false)};
  el.onpointercancel=()=>done(true);
  if(!onHandle)change(e.clientX);
 };
 el.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();
  const k=e.target.dataset.grip;
  const move=e.key==='Home'?-limit:e.key==='End'?limit:(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?20:1);
  if(k==='start')commit(bound(first+move,0,last),last);
  if(k==='end')commit(first,bound(last+move,first,limit));
  $('.brush [data-grip="'+k+'"]').focus({preventScroll:true});
 };
}
function switcher(act,items,selected){
 return items.map(([key,label])=>`<button data-action="${act}" data-id="${key}" aria-pressed="${key===selected}">${label}</button>`).join('');
}
function chartBox(series,days,item,last){
 const modes=[['gain',t('Returns','收益')],['draw',t('Drawdown','回撤')],['gap',t('Excess','超额收益')]];
 const label=modes.find(m=>m[0]===mode)[1];
 const gap=mode==='gap';
 return `<section class="plotbox panel" aria-label="${label}">
 <div class="chartHead">${sectionTitle('chart',t('Performance','回测表现'))}
 <div class="chartTools"><div class="segments">${switcher('mode',modes,mode)}</div>
 <button class="icon" data-action="export" aria-label="${t('Download CSV','下载 CSV')}" title="${t('Download CSV','下载 CSV')}">${icon('download',17)}</button>
 <button class="icon expand" data-action="expand" aria-label="${t('Expand chart','放大图表')}" title="${t('Expand chart','放大图表')}">${icon('expand',16)}</button></div></div>
 <div class="legendLine"><div class="legend overviewLegend">${series.filter(x=>!gap||x.id!=='spy').map(s=>`<button class="${s.paper?'primaryLine':'referenceLine'}" data-action="series" data-id="${s.id}" aria-pressed="${!hidden.has(s.id)}" style="--series:var(--${s.color})" title="${t('Show or hide','显示或隐藏')} ${s.name}"><i></i>${s.name} <b>${chartValue(mode==='draw'?s.dd:s[mode].at(-1))}</b></button>`).join('')}${gap?`<span class="caption">${t('vs. SPY Buy & Hold','相对 SPY 买入持有')}</span>`:''}</div>
 <div class="switch">${switcher('range',options(),range)}</div></div>
 ${beforeZoom?`<button class="link restore" data-action="restore">${icon('back',14)}${t('Previous range','返回上一区间')}</button>`:''}
 ${graphMarkup(label)}
 ${microChart(item,item.start,last)}
 <div class="chartFoot">${dateButton(days)}<small>${days.length}${t(' sessions',' 个交易日')}</small></div>
 ${mode==='draw'?`<p class="caption">${t('Legend values show maximum drawdown. End labels show the final drawdown.','图例显示最大回撤，曲线末端标注期末回撤。')}</p>`:''}
 </section>`;
}
function pickDates(){
 const [a,b]=[exportData.days[0],exportData.days.at(-1)];
 const input=(id,label,value)=>`<label>${label}<input id="${id}" type="date" min="${dates[0]}" max="${dates.at(-1)}" required value="${value}"></label>`;
 modal(t('Backtest period','回测区间'),`<form class="datesForm"><div>${input('fromDate',t('From','开始日期'),a)}${input('toDate',t('To','结束日期'),b)}</div>
 <p class="caption">${t('Only trading days in the selected period are included.','仅计算所选区间内的交易日。')}</p>
 <div class="row"><button type="button" data-action="resetDates">${t('All dates','全部日期')}</button>
 <button class="soft" type="submit">${t('Apply','应用')}</button></div></form>`);
 $('.datesForm').onsubmit=e=>{
  e.preventDefault();
  const start=$('#fromDate').value,end=$('#toDate').value;
  if(!dates.some(day=>day>=start&&day<=end)){
   $('.datesForm .caption').textContent=t('Choose a range with at least one trading day.','请选择至少包含一个交易日的区间。');return
  }
  beforeZoom=null;custom=[start,end];range='custom';dialog.close();render();
 };
}
function graphMarkup(label){
 return `<div class="chart"><canvas tabindex="0" aria-label="${label}${t(' chart. Use arrow keys to explore daily values.','折线图，方向键逐日查看')}"></canvas><div hidden class="tooltip" aria-live="polite"></div></div>`;
}
function mountPlot(series,days){
 const canvas=$('.chart canvas'),tip=$('.tooltip');
 const ctx=canvas.getContext('2d');
 let active=-1,raf=0,axis=0,edge=0;
 const N=days.length;
 const ordered=series.slice().reverse();
 const colors=new Map(ordered.map(s=>[s.id,css(s.color)]));
 const ref=s=>s.id==='spy'||s.id==='history';
 const values=series.flatMap(s=>s[mode]);
 const min=Math.min(...values,0)*100,max=Math.max(...values,0)*100;
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(draw)};
 function draw(){
  raf=0;
  const width=canvas.clientWidth,height=canvas.clientHeight,ratio=Math.min(3,window.devicePixelRatio||1);
  if(!width||!height)return;
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
  const short=width<530,useTags=width>590&&series.length<=3&&N>1;
  const x0=axis=mode==='gap'?52:short?39:48,x1=edge=width-(useTags?78:12);
  const y0=15,y1=height-34;
  const target=Math.max(4,Math.min(8,Math.round((y1-y0)/45)));
  const ideal=(max-min)/target||.25;
  const unit=10**Math.floor(Math.log10(ideal));
  const step=unit*[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>unit*n>=ideal*.95);
  let lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
  if(min-lo>.68*step)lo=min-step*.16;
  if(hi-max>.68*step)hi=max+step*.16;
  if(lo===hi){lo=-2*step;hi=2*step}
  const x=i=>N===1?(x0+x1)/2:x0+(x1-x0)*i/(N-1);
  const y=p=>y0+(y1-y0)*(hi-p)/(hi-lo);
  ctx.font=`500 ${short?10:11.5}px Inter,-apple-system,BlinkMacSystemFont,Arial`;
  ctx.textBaseline='middle';ctx.textAlign='right';
  ctx.fillStyle=css('muted');
  for(let j=Math.ceil(lo/step-1e-8);j<=Math.floor(hi/step+1e-8);j++){
   const tick=step*j,py=Math.round(y(tick))+.5,zero=Math.abs(tick)<1e-8;
   ctx.beginPath();ctx.moveTo(x0,py);ctx.lineTo(x1,py);
   ctx.strokeStyle=css(zero?'edge':'grid');ctx.lineWidth=1;ctx.setLineDash(zero?[]:[3,4]);ctx.stroke();
   ctx.fillText(Number(tick.toFixed(3))+(mode==='gap'?' pp':'%'),x0-10,py,x0-10);
  }
  const dateWidth=N<=130?85:114;
  const slots=Math.min(N,Math.max(short?3:2,Math.min(9,Math.floor((x1-x0)/dateWidth))));
  const timeFormat=new Intl.DateTimeFormat(zh?'zh-CN':'en-US',{timeZone:'UTC',...(short&&N>500?{year:'numeric'}:{month:'short',...(N<=130?{day:'numeric'}:{year:'numeric'})})});
  for(let j=0;j<slots;j++){
   const k=slots===1?0:Math.round(j*(N-1)/(slots-1));
   if(j>0&&j<slots-1){
    ctx.strokeStyle=css('grid');ctx.setLineDash([2,5]);ctx.beginPath();ctx.moveTo(x(k),y0);ctx.lineTo(x(k),y1);ctx.stroke();
   }
   ctx.textAlign=slots===1?'center':j===0?'left':j===slots-1?'right':'center';
   const maxLabel=slots>1?(x1-x0)/(slots-1)*.65:x1-x0;
   ctx.fillText(timeFormat.format(new Date(days[k])),x(k),height-10,maxLabel);
  }
  ctx.save();ctx.beginPath();ctx.rect(x0-2,y0-2,x1-x0+4,y1-y0+4);ctx.clip();
  for(const s of ordered){
   const secondary=ref(s),color=colors.get(s.id);
   ctx.lineJoin='round';ctx.lineCap='round';
   const path=new Path2D();
   s[mode].forEach((v,i)=>path[i?'lineTo':'moveTo'](x(i),y(v*100)));
   if(!secondary&&series.length<=3&&N>1){
    const area=new Path2D(path);
    const base=mode==='gap'?y(0):mode==='gain'?y1:y0;
    area.lineTo(x1,base);area.lineTo(x0,base);area.closePath();
    const g=ctx.createLinearGradient(0,mode==='gain'?Math.max(y0,y(Math.max(...s[mode])*100)-12):y1,0,base);
    g.addColorStop(0,color+'38');g.addColorStop(.72,color+'18');g.addColorStop(1,color+'02');
    ctx.fillStyle=g;ctx.fill(area);
   }
   ctx.setLineDash(secondary?[5,4]:[]);ctx.lineWidth=secondary?1.65:short?2:2.45;
   ctx.globalAlpha=secondary&&series.length>1 ? .83 : 1;
   ctx.strokeStyle=color;ctx.stroke(path);
  }
  ctx.restore();
  if(active>=0){
   ctx.setLineDash([3,3]);ctx.strokeStyle=css('gray');ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(x(active),y0);ctx.lineTo(x(active),y1);ctx.stroke();
  }
  ctx.setLineDash([]);
  const index=active<0?N-1:active;
  const labels=[];
  for(const s of ordered){
   const px=x(index),py=y(s[mode][index]*100),color=colors.get(s.id);
   ctx.beginPath();ctx.arc(px,py,8,0,Math.PI*2);ctx.fillStyle=color+'25';ctx.fill();
   ctx.beginPath();ctx.arc(px,py,ref(s)?3.5:4.5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
   ctx.lineWidth=1.6;ctx.strokeStyle=css('paper');ctx.stroke();
   if(active<0&&useTags)labels.push({s,py});
  }
  labels.sort((a,b)=>a.py-b.py);
  labels.forEach((d,i)=>{d.py=Math.max(d.py,i?labels[i-1].py+26:y0)});
  for(let j=labels.length-1;j>=0;j--){
   const d=labels[j];d.py=Math.min(d.py,labels[j+1]?labels[j+1].py-26:y1);
   const color=colors.get(d.s.id);
   ctx.fillStyle=ref(d.s)?css('soft'):color;
   ctx.beginPath();ctx.roundRect(x1+10,d.py-11,67,22,5);ctx.fill();
   ctx.fillStyle=ref(d.s)?css('sub'):css('paper');ctx.textAlign='center';ctx.font='600 11.5px Inter,-apple-system,BlinkMacSystemFont,Arial';
   ctx.fillText(chartValue(d.s[mode][index]),x1+43.5,d.py,62);
  }
  tip.hidden=active<0;
  if(active>=0){
   tip.innerHTML=`<strong>${fmt(days[active])}</strong>`+series.map(s=>`<div class="row"><span class="line">${dot(s)}${s.name}</span><b>${chartValue(s[mode][index])}</b></div>`).join('');
   tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x(index)+(x(index)>width/2?-tip.offsetWidth-14:14)))+'px';
   tip.style.top=(y(series[0][mode][index]*100)<height*.46?height-tip.offsetHeight-38:10)+'px';
  }
 }
 function hover(e){
  const offset=e.clientX-canvas.getBoundingClientRect().left;
  const i=Math.max(0,Math.min(N-1,Math.round((offset-axis)/Math.max(1,edge-axis)*(N-1))));
  if(i!==active){active=i;schedule()}
 }
 canvas.onpointermove=canvas.onpointerdown=hover;
 canvas.onpointerleave=e=>{if(e.pointerType!=='touch'){active=-1;schedule()}};
 canvas.onblur=()=>{active=-1;schedule()};
 canvas.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft','Escape','Home','End'].includes(e.key)){
   e.preventDefault();const delta=e.shiftKey?5:1;
   active=e.key==='Escape'?-1:e.key==='Home'?0:e.key==='End'||active<0?N-1:Math.max(0,Math.min(N-1,active+(e.key==='ArrowLeft'?-delta:delta)));
   schedule();
  }
 };
 const observer=new ResizeObserver(schedule);observer.observe(canvas);
 plot={disconnect(){observer.disconnect();cancelAnimationFrame(raf)}};
 draw();
}
function directory(items){
 return `<section class="panel pad heat">${sectionTitle('layers',t('Strategy comparison','策略对比'))}<div class="scroll"><table><thead><tr><th>${t('Strategy','策略')}</th>${['total','dd','annual','sharpe','count'].map(k=>`<th>${metricsHelp()[k][0]}</th>`).join('')}<th>${t('Paper return','模拟收益')}</th></tr></thead><tbody>${items.map(s=>`<tr><td><a class="link" href="#/s/${s.id}">${dot(s)}${s.name}</a></td><td>${pct(s.total)}</td><td>${pct(s.dd)}</td><td>${pct(s.annual)}</td><td>${s.sharpe}</td><td>${s.count}</td><td><a href="#/paper/${s.id}">${pct(reports.get(s.id)?.nav.at(-1)?.[1]-1)}</a></td></tr>`).join('')}</tbody></table></div></section>`;
}
function monthly(s,b){
 const data=performanceData.calendar(dates,s.nav,b.nav,s.start,s.end);
 const gap=calendarMode==='gap',unit=gap?' pp':'%';
 const names=Array.from({length:12},(_,i)=>zh?(i+1)+'月':'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]);
 const cell=(r,name,total=false)=>{
  if(!r)return '<span class="void"><small>'+name+'</small>—</span>';
  const v=r[calendarMode],period=spanLabel(r.from,r.to);
  const summary=period+' · '+s.name+' '+pct(r.strategy)+' · SPY '+pct(r.spy)+' · '+t('Gap ','差值 ')+valueText(r.gap,' pp');
  return `<button data-action="inspect" data-subject="${s.id}" data-id="${r.from}/${r.to}" data-mode="${gap?'gap':'gain'}" title="${summary}" aria-label="${summary}" class="${total?'subtotal ':''}${tint(v)}" style="--weight:${Math.min(40,6+Math.abs(v)*440)}%"><small>${name}</small>${valueText(v,unit).replace(/^\+/,'')}</button>`;
 };
 return `<section class="panel pad calendar">
 <div class="row">${sectionTitle('matrix',t('Monthly returns','月度收益'))}
 <div class="segments">${switcher('calendar',[['strategy',s.name],['spy',t('SPY Buy & Hold','SPY 买入持有')],['gap',t('Excess','超额收益')]],calendarMode)}</div></div>
 <div class="matrix monthsHead"><span>${t('Year','年份')}</span>${names.map(m=>'<span>'+m+'</span>').join('')}<span>${t('Total','合计')}</span></div>
 ${data.map(r=>`<div class="matrix"><b>${r.year}</b>${r.months.map((n,i)=>cell(n,names[i])).join('')}${cell(r.total,t('Total','合计'),true)}</div>`).join('')}
 <p class="caption">${t('Select a month or year total to zoom the chart. Edge periods may be partial.','点击月份或年度合计查看对应曲线。首尾区间可能不完整。')} ${gap?t('Excess is the return difference in percentage points.','超额收益按百分点（pp）计算。'):''}</p></section>`;
}
function riskTable(s){
 const rows=performanceData.episodes(s.draw);
 const h=[t('Peak','前高'),t('Trough','谷底'),t('Depth','回撤幅度'),t('Recovered','修复日期'),t('Sessions','交易日数')];
 const day=i=>dates[s.start+i];
 return `<section class="panel pad heat risk">${sectionTitle('dial',t('Deepest drawdowns','主要回撤'))}
 ${rows.length?`<div class="scroll"><table><thead><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.slice(0,5).map(r=>`<tr><td><button class="link" data-action="inspect" data-mode="draw" data-id="${day(r.start)}/${day(r.end)}">${r.start?day(r.start-1):t('Initial value','期初净值')}${icon('chart',15)}</button></td><td>${day(r.low)}</td><td class="negative">${pct(r.depth)}</td><td>${r.open?t('Not yet','未修复'):day(r.end)}</td><td>${r.end-r.start+1}</td></tr>`).join('')}</tbody></table></div>`:''}
 <p class="caption">${rows.length?t('Select a peak to inspect the decline. Sessions include the first loss through recovery or the last selected close.','点击前高查看对应回撤。从首次下跌算至收复前高或所选区间结束。'):t('No decline in the selected period.','所选区间内无回撤。')}</p></section>`;
}
function yearly(s,b){
 const result=performanceData.calendar(dates,s.nav,b.nav,s.start,s.end).map(r=>({y:r.year,a:r.total.strategy,b:r.total.spy}));
 return `<div class="details"><section class="panel pad"><div class="row"><h2>${t('Strategy','策略逻辑')}</h2><span class="tradeCount">${t('Trades','交易次数')} · ${s.count}</span></div><p>${s.about}</p>
 <h3>${t('Trading rules','何时买卖')}</h3><p>${s.rule} ${t('Evaluate at the close and trade at the next regular session.','按检查日收盘信号，在下一交易日常规时段执行。')}</p>
 <h3>${t('Key risk','主要风险')}</h3><p>${s.caution}</p></section>
 <section class="panel pad annual"><h2>${t('Annual returns','年度表现')}</h2><div class="scroll"><table><thead><tr><th>${t('Year','年份')}</th><th>${t('Strategy','策略收益')}</th><th>${t('SPY','SPY 基准')}</th><th>${t('Gap (pp)','差值 (pp)')}</th></tr></thead>
 <tbody>${result.map(r=>`<tr><td>${r.y}</td><td class="${tint(r.a)}">${pct(r.a)}</td><td>${pct(r.b)}</td><td class="${tint(r.a-r.b)}">${((r.a-r.b)*100).toFixed(2)}</td></tr>`).join('')}</tbody></table></div><p class="caption">${t('The selected range may include partial years.','按所选区间统计，首尾年份可能不完整。')}</p></section></div>
 ${monthly(s,b)}`;
}
function metrics(items){
 return `<dl class="metrics panel">${items.map(([label,value,c])=>fact(label,value,c||'')).join('')}</dl>`
}
const back=()=>'<a class="back" href="#/">'+icon('back',15)+t('Overview','策略总览')+'</a>';
let expanded=false,exportData;
function backtestSpan(){
 if(range==='custom'&&!dates.some(d=>d>=custom[0]&&d<=custom[1])){
  // Shared links can point to trading days available only in the daily feed.
  if(loading){view.innerHTML='<section class="hero">'+t('Loading returns…','正在加载收益数据…')+'</section>';return}
  range='all';
 }
 const start=period(),last=range==='custom'?dates.findLastIndex(day=>day<=custom[1]):dates.length-1;
 return [start,last];
}
function research(id){
 const span=backtestSpan();
 if(!span)return;
 const [start,last]=span;
 const items=strategies.map(s=>analyze(s,start,last)),b=analyze(benchmark,start,last);
 const detail=items.find(s=>s.id===id);
 if(id&&!detail){
  view.innerHTML=labHero(loading?t('Loading strategy…','正在读取策略…'):t('Strategy unavailable','策略暂不可用'),'Quant Lab',`<a class="heroLink" href="#/strategies">${t('Strategy library','策略库')}</a>`);
  return;
 }
 const series=detail?[detail,b]:[...items,b];
 for(const s of items)s.gap=s.gain.map((v,i)=>v-b.gain[i]);
 const compatible=series.filter(x=>mode!=='gap'||x.id!=='spy');
 const selected=compatible.filter(x=>!hidden.has(x.id));
 if(!selected.length){hidden.clear();selected.push(...compatible)}
 const days=dates.slice(start,last+1);
 exportData={series:selected,days};
 document.title=(detail?detail.name:t('Overview','总览'))+' · Quant Lab';
 if(detail)$('#paperNav').href='#/paper/'+detail.id;
 const summary=detail?`<div class="summaries">${comparisonCard(detail,b)}${activity(detail)}</div>`:'';
 const subject=detail||items.find(s=>s.id===spotlight&&!hidden.has(s.id))||items.find(s=>!hidden.has(s.id))||items[0];
 view.innerHTML=(detail?overviewStats(detail):labHome(days))+feedNotice()+
 `<div class="researchGrid">${chartBox(series,days,subject,last)}${detail?'':overviewRail(subject,b,items)}</div>`+
 (detail?yearly(detail,b)+riskTable(detail)+summary:monthly(subject,b)+(items.length>1?directory(items):''));
 bindBrush(start,last);
 mountPlot(selected,days);
}
function download(){
 if(!exportData)return;
 const {series,days}=exportData;
 const csv=performanceData.csv(series,days,mode);
 saveCSV(csv,`quant-lab-backtest-${mode}-${days[0]}-${days.at(-1)}.csv`);
}
function saveCSV(csv,name){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const marketTime=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
function modal(title,body){
 dialog.innerHTML=`<div class="row"><h2 id="dialog-title">${title}</h2><button class="icon" aria-label="${t('Close','关闭')}" data-action="close">${icon('close')}</button></div>${body}`;
 dialog.showModal();
}
function theme(next){
 document.documentElement.dataset.theme=next;
 $('.tools .icon').innerHTML=icon(next==='dark'?'sun':'moon',19);
 try{localStorage.setItem('ql-color',next)}catch{}
}
async function share(){
 const url=new URL(location.href);
 url.search='';if(['details','overview','strategies'].includes(document.body.dataset.view)){
  if(range==='custom'){url.searchParams.set('from',custom[0]);url.searchParams.set('to',custom[1])}
  else if(range!=='all')url.searchParams.set('range',range);

 }
 if(mode!=='gain')url.searchParams.set('mode',mode);
 if(spotlight&&document.body.dataset.view==='overview')url.searchParams.set('focus',spotlight);
 if(hidden.size)url.searchParams.set('hide',[...hidden].join(','));
 if(calendarMode!=='strategy')url.searchParams.set('calendar',calendarMode);
 try{
  if(document.body.dataset.view==='research'){url.search='';url.hash=location.hash}
  await navigator.clipboard.writeText(url.href);
  $('#toast').textContent=t('Link copied','页面链接已复制');$('#toast').className='show';
  setTimeout(()=>$('#toast').className='',1800);
 }catch{
  modal(t('Share this page','分享此页'),`<input readonly aria-label="${t('Page address','页面地址')}">`);dialog.querySelector('input').value=url.href;dialog.querySelector('input').select();
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');
 if(!btn)return;
 const {action,id}=btn.dataset;
 if(action==='language'){
  zh=!zh;
  try{localStorage.setItem('ql-language',zh?'zh':'en')}catch{}
  language();render();return
 }
 if(action==='refresh')return sync(true);

 if(action==='export')return download();
 if(action==='filter')tradeSide=id;
 if(action==='orders'&&tradeFile)return saveCSV(tradeFile.csv,tradeFile.name);
 if(action==='explain'){
  const [title,text]=metricsHelp()[id];modal(title,'<p>'+text+'</p>');return
 }
 if(action==='dates')return pickDates();
 if(action==='resetDates'){beforeZoom=null;range='all';custom=null;dialog.close()}
 if(action==='expand'){toggleExpand(!expanded);return}
 if(action==='close')return dialog.close();
 if(action==='share')return share();
 if(action==='theme')theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
 if(action==='series'){
  if(hidden.has(id))hidden.delete(id);
  else if(document.querySelectorAll('[data-action="series"][aria-pressed=true]').length>1)hidden.add(id);
 }
 if(action==='range'){beforeZoom=null;range=id}
 if(action==='calendar')calendarMode=id;
 if(action==='restore'&&beforeZoom){
  ({range,custom,mode,hidden,spotlight}=beforeZoom);beforeZoom=null;
  render();$('.chart canvas').focus({preventScroll:true});return;
 }
 if(action==='inspect'){
  beforeZoom={range,custom,mode,hidden:new Set(hidden),spotlight};
  if(btn.dataset.subject)spotlight=btn.dataset.subject;
  custom=id.split('/');range='custom';mode=btn.dataset.mode;
  hidden.clear();render();$('.plotbox').scrollIntoView({block:'center'});$('.chart canvas').focus({preventScroll:true});return;
 }
 if(action==='mode')mode=id;
 render();
});
function toggleExpand(value){
 expanded=value;
 const panel=$('.plotbox');
 if(panel){
  panel.classList.toggle('expanded',value);
  $('.expand').innerHTML=icon(value?'close':'expand',17);
  const text=value?t('Close chart','退出全屏'):t('Expand chart','放大图表');
  $('.expand').setAttribute('aria-label',text);$('.expand').title=text;
  document.body.classList.toggle('chartOnly',value);
  if(value&&!panel.contains(document.activeElement))panel.querySelector('.expand').focus({preventScroll:true});
 }
}
document.addEventListener('keydown',e=>{
 if(expanded&&!dialog.open&&e.key==='Escape'){toggleExpand(false);$('.expand').focus({preventScroll:true})}
});
dialog.addEventListener('click',e=>{
 const b=dialog.getBoundingClientRect();
 if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close();
});
window.addEventListener('hashchange',()=>{if(expanded)toggleExpand(false);hidden.clear();beforeZoom=null;tradeSide='all';mode='gain';render();window.scrollTo(0,0)});
const query=new URLSearchParams(location.search);
const q=query.get('range');
if(query.has('from')&&query.has('to')&&[query.get('from'),query.get('to')].every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))){
 custom=[query.get('from'),query.get('to')];range='custom';
}
if(query.get('mode')==='draw'||(query.get('mode')==='gap'&&!location.hash?.startsWith('#/paper')))mode=query.get('mode');
spotlight=query.get('focus')||'';
hidden=new Set((query.get('hide')||'').split(',').filter(x=>/^[a-z][a-z0-9-]{1,23}$/.test(x)));
if(['gap','spy'].includes(query.get('calendar')))calendarMode=query.get('calendar');
if(options().some(o=>o[0]===q))range=q;
function language(){
 document.documentElement.lang=zh?'zh-CN':'en';
 $('#language').innerHTML=icon('globe',16)+t('中文','EN');
 $('#language').lang=zh?'en':'zh-CN';
 $('.brand').setAttribute('aria-label',t('Quant Lab home','Quant Lab 首页'));
 $('#overviewNav').innerHTML=icon('grid',16)+t('Overview','总览');
 $('#strategiesNav').innerHTML=icon('layers',17)+t('Strategies','策略库');
 $('#workspaceLabel').textContent=t('Workspace','工作区');
 $('#researchNav').innerHTML=icon('lab',17)+t('Research','研究台');
 $('#paperNav').innerHTML=icon('wave',17)+t('Paper trading','模拟盘');
 $('#methodNav').innerHTML=icon('book',16)+t('Methodology','回测说明');
 $('.tools .icon').setAttribute('aria-label',t('Toggle theme','切换配色'));
 $('footer span:nth-child(2)').textContent=t('For research only. Past performance does not guarantee future returns.','历史回测仅供研究，过往表现不保证未来收益。');
 $('footer a').textContent=t('Data and methods','数据与计算方式');
 $('#share').setAttribute('aria-label',t('Copy link','复制当前页面链接'));
 $('#share').innerHTML=icon('share',15)+'<span>'+t('Share','分享')+'</span>';
}
let reports=new Map(),loading=false,paperError=false,backtestError=false,lastSync=0;
const comparison=(s,p)=>p?performanceData.compare(dates,s.nav,p.nav):null;
const points=v=>valueText(v,t(' pp',' 个百分点'));
let tradeSide='all',tradeFile=null;
function singleSession(series){
 const v=series.map(s=>s[mode][0]);
 const min=Math.min(0,...v),max=Math.max(0,...v),scale=max-min||1;
 return `<div class="singleSession">${series.map((s,i)=>`<div class="barRow">
 <div class="row"><span class="line">${dot(s)}${s.name}</span><b>${pct(v[i])}</b></div>
 <div class="track" style="--zero:${-100*min/scale}%"><i style="background:var(--${s.color});margin-left:${100*(Math.min(0,v[i])-min)/scale}%;width:${100*Math.abs(v[i])/scale}%"></i></div></div>`).join('')}</div>`;
}
function paper(id){
 const item=id?strategies.find(s=>s.id===id):strategies[0];
 const picker=strategies.length>1?`<div class="picker">${strategies.map(s=>`<a href="#/paper/${s.id}" class="${s===item?'active':''}">${dot(s)}${localized(s).name}</a>`).join('')}</div>`:'';
 if(!item){
  view.innerHTML=picker+`<section class="panel empty">${loading?t('Loading strategy…','正在读取策略…'):t('Strategy unavailable','策略暂不可用')}${back()}</section>`;
  return;
 }
 const strategy=localized(item),liveData=reports.get(item.id);
 document.title=strategy.name+t(' · Paper Trading',' · 模拟盘')+' · Quant Lab';
 const title=when=>`<section class="hero paperHero"><div class="kicker"><span></span>${t('Paper trading','模拟盘')}<i></i>Alpaca Paper</div><div class="titleLine"><h1>${strategy.name}</h1>
 <a class="heroLink" href="#/s/${item.id}">${t('Strategy details','策略详情')}${icon('right',14)}</a></div>
 <div class="date">${icon('clock',15)}${when} · ${t('Virtual funds','虚拟资金')}</div></section>`+picker;
 const refresh=`<button class="soft" data-action="refresh" ${loading?'disabled':''}>${icon('refresh',15)} ${loading?t('Updating…','同步中…'):t('Refresh','刷新')}</button>`;
 if(!liveData){
  view.innerHTML=title('Alpaca Paper')+`<section class="panel empty"><h2>${loading?t('Loading trade history…','正在读取交易记录…'):t('Paper data unavailable','模拟盘数据暂不可用')}</h2>${refresh}</section>`;
  return;
 }
 const p=liveData,days=p.nav.map(r=>r[0]),values=p.nav.map(r=>r[1]);
 const {gain,draw}=performanceData.line(values,1);
 const wait=p.pending,side=x=>x==='buy'?t('Buy','买入'):t('Sell','卖出');
 const pending=t('Pending','等待成交'),stale=paperError||Date.now()-Date.parse(p.updated)>96*3600000;
 const trades=p.fills.slice().reverse().map(([stamp,direction,price])=>[marketTime(stamp),direction,item.symbol,price.toFixed(4),'filled']);
 if(wait)trades.unshift([marketTime(wait[0]),wait[1],item.symbol,'','pending']);
 const filtered=trades.filter(row=>tradeSide==='all'||row[1]===tradeSide);
 tradeFile={name:'quant-lab-'+item.id+'-orders-'+tradeSide+'.csv',csv:['Time_ET,Side,Symbol,Price_USD,Status',...filtered.map(row=>row.join(','))].join('\r\n')};
 const rows=filtered.map(([stamp,direction,symbol,price,status])=>`<tr><td>${stamp}</td><td><span class="orderSide ${direction}">${icon(direction,14)}${side(direction)} ${symbol}</span></td><td>${price||'—'}</td><td>${status==='filled'?t('Filled','已成交'):`<span class="status waiting">${pending}</span>`}</td></tr>`);
 const tradeTools=`<div class="tradeTools"><div class="segments">${switcher('filter',[['all',t('All','全部')],['buy',side('buy')],['sell',side('sell')]],tradeSide)}</div>
 <button class="icon" data-action="orders" aria-label="${t('Download orders CSV','下载交易记录 CSV')}" title="${t('Download orders CSV','下载交易记录 CSV')}" ${filtered.length?'':'disabled'}>${icon('download',17)}</button>${refresh}</div>`;
 const c=comparison(item,p),span=c?c.days:days;
 const series=[{id:'paper',name:t('Paper','模拟盘'),color:item.color,...(c?c.paper:{gain,draw})}];
 if(c)series.push({id:'history',name:t('Backtest','同期回测'),color:'gray',...c.history});
 const legend=series.map(s=>`<span class="line">${dot(s)}${s.name} <b>${pct(mode==='gain'?s.gain.at(-1):Math.min(0,...s.draw))}</b></span>`).join('');
 const desc=t('Returns start with the first paper session and end at the latest shared close. The gap is paper return minus backtest return. Starting positions, dividends and fills can differ.','从模拟盘首个交易日算到双方最近的共同收盘日。收益差为模拟盘减去同期回测。起始仓位、分红和成交价都会影响差额。');
 const chart=days.length?`<section class="plotbox panel">
 <div class="row"><h2>${c?t('Same-period comparison','同期对比'):t('Paper performance','模拟盘表现')}</h2><span class="caption">${span.length===1?fmt(span[0]):spanLabel(span[0],span.at(-1))}</span></div>
 <div class="row compare"><div class="tabs">${switcher('mode',[['gain',t('Total return','累计收益')],['draw',t('Drawdown','回撤')]],mode)}</div>
 ${c?`<span>${t('Return gap','收益差')} <b class="${tint(c.gap)}">${points(c.gap)}</b></span>`:''}</div>
 ${span.length===1?singleSession(series):`<div class="legend">${legend}</div>${graphMarkup(t('Performance','收益对比'))}`}
 <p class="caption">${c?desc:t('Waiting for matching backtest dates.','等待回测交易日对齐。')} ${mode==='draw'?t('Drawdown labels show period lows.','图例展示区间最大回撤。'):''}</p></section>`:
 `<section class="panel empty pendingBox"><span class="badge" style="--series:var(--teal)">${icon('clock',24)}</span>
 <div class="pendingCopy"><h2>${wait&&!p.fills.length?t('First order pending','首笔订单等待成交'):t('Awaiting first close','等待首个收盘估值')}</h2>
 <p>${t('The first closing valuation will show paper and backtest returns side by side.','首个收盘估值更新后，这里将展示模拟盘与同期回测的收益曲线和差额。')}</p></div>
 <a class="paperLink" href="#/s/${item.id}">${t('Explore the backtest','查看历史回测')} ${icon('right',16)}</a></section>`;
 view.innerHTML=title(t('Updated ','更新于 ')+marketTime(p.updated)+t(' ET',' 美东'))+
 (stale?`<p class="note feedAlert">${t('Data may be stale','数据可能已过期')}</p>`:'')+
 metrics([[t('Paper return','累计收益'),pct(gain.at(-1)),tint(gain.at(-1))],[t('Max drawdown','最大回撤'),days.length?pct(Math.min(0,...draw)):'—'],[t('Position','持仓状态'),p.holding?t('Long ','持有 ')+item.symbol:t('Cash','空仓')],[t('Open orders','订单状态'),wait?pending:t('None','无挂单')],[t('Fills','成交次数'),p.fills.length]])+
 (days.length?`<p class="note valuation">${t('Valued at close','收盘估值截至')} ${days.at(-1)}${backtestError||!c||span.length<days.length?t(' · Backtest update pending',' · 等待回测更新'):''}</p>`:'')+chart+
 `<section class="panel pad heat trades"><div class="row"><h2>${t('Trade history','交易记录')}</h2>${tradeTools}</div>
 <div class="scroll"><table><thead><tr>${[t('Time (ET)','美东时间'),t('Side','方向'),t('Price ($)','均价 ($)'),t('Status','状态')].map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="4">${t('No matching orders.','没有符合条件的订单。')}</td></tr>`}</tbody></table></div>
 <div class="caption">${t('Prices are average fills in USD. Pending orders show submission time. Filled orders show execution time. Returns use Alpaca paper fills and regular-session closes, excluding dividends, taxes, fees and cash interest. Updates may be delayed. These results use virtual funds and are unaudited.','待成交记录采用提交时间，已成交记录采用成交时间。按 Alpaca 模拟成交均价和常规时段收盘价估值，未计分红、税费和现金利息。数据按交易日定时更新，可能延迟。虚拟资金结果未经审计，不能代表真实投资业绩。')}</div></section>`;
 if(span.length>1)mountPlot(series,span);
}
function updateSidebar(path){
 const label=t('Strategies','跟踪策略');
 $('#sideList').innerHTML=`<div class="sideLabel">${label}<small>${strategies.length}</small></div>`+strategies.map(raw=>{
  const s=localized(raw),vs=s.nav.slice(-64),lo=Math.min(...vs),hi=Math.max(...vs);
  const d=vs.map((v,i)=>(i?'L':'M')+(80*i/(vs.length-1)).toFixed(1)+' '+(2+18*(hi-v)/(hi-lo||1)).toFixed(1)).join('');
  return `<a class="ticker ${path[2]===s.id?'current':''}" href="#/s/${s.id}" style="--series:var(--${s.color})">
  <span>${s.name}</span><svg viewBox="0 0 80 22" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>
  <small>${t('64 sessions','64 个交易日')}</small><b>${pct(vs.at(-1)/s.nav.at(-65)-1)}</b></a>`;
 }).join('');
}
function render(){
 plot?.disconnect();plot=null;
 const path=location.hash.split('/'),isPaper=path[1]==='paper';
 const route=path[1]||'';
 const tab=({research:'research',s:'strategies',strategies:'strategies',methodology:'method',paper:'paper'})[route]||'overview';
 for(const a of document.querySelectorAll('nav a')){
  const selected=a.id===tab+'Nav';
  a.classList.toggle('active',selected);
  if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 $('#paperNav').href='#/paper';
 const active=document.activeElement;

 const action=active?.dataset?.action,key=active?.dataset?.id;
 document.body.dataset.view=route==='s'?'details':tab;
 updateSidebar(path);
 if(tab==='research'){ResearchDesk.open(view,path[2],zh);return}
 ResearchDesk.close();
 if(isPaper)paper(path[2]);
 else if(route==='strategies')library();
 else if(route==='methodology')method();
 else research(route==='s'?path[2]:undefined);
 if(expanded)toggleExpand(true);
 if(action&&!active.isConnected){
  const next=Array.from(view.querySelectorAll('[data-action]')).find(btn=>btn.dataset.action===action&&btn.dataset.id===key);
  next?.focus({preventScroll:true});
 }
}
async function loadFeed(file,version){
 const endpoint='https://raw.githubusercontent.com/dylanmiao7/quant-lab-dashboard/main/';
 const response=await fetch(endpoint+file+'.json?v='+version,{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Feed unavailable');
 return response.json();
}
async function sync(force=false){
 if(loading)return;
 const version=force?Date.now():Math.floor(Date.now()/300000);
 loading=true;render();
 await Promise.all([
  loadFeed('backtest',version).then(data=>{
   const next=performanceData.merge(window.LAB,data);
   if(next.dates.length<dates.length)throw Error('Out of date');
   ({dates,strategies,benchmark}=next);backtestError=false;
  }).catch(()=>{backtestError=true}),
  loadFeed('paper',version).then(data=>{
   const next=new Map();
   for(const [key,record] of Object.entries(data.byStrategy||{[window.LAB.strategies[0].id]:data})){
    if(reports.has(key)&&Date.parse(record.updated)<Date.parse(reports.get(key).updated))throw Error('Stale records');
    next.set(key,performanceData.validatePaper(record));
   }
   reports=next;paperError=false;
  }).catch(()=>{paperError=true})
 ]);
 lastSync=Date.now();loading=false;render();
}

function method(){
 const sections=zh?[
 ['数据来源',`回测覆盖 ${dates[0]} 至 ${dates.at(-1)}，共 ${dates.length.toLocaleString()} 个交易日。SPY 策略与基准在 ${window.LAB.dates.at(-1)} 及之前使用 Yahoo Finance 历史样本，后续更新和新增策略使用 Alpaca SIP 复权日线。模拟盘单独读取 Alpaca Paper 成交和未复权收盘价。`],
 ['交易规则','各策略的窗口、检查频率及交易规则详见策略详情。信号使用前一交易日收盘数据，按次日开盘价买入上浮 0.05%，卖出下调 0.05%。灰色虚线为买入持有 SPY。'],
 ['收益计算','每次开仓最多投入初始本金，超出部分保留现金。允许碎股，无杠杆。回测按复权价格近似股息再投，现金利息和税费按零计算。区间收益以区间前一交易日净值为起点，首日以本金为基准。回撤根据区间内收盘净值高点计算。夏普比率采用日收益、年化因子 √252 和零无风险利率。买卖各计一次成交。'],
 ['同期对比','每套策略独立记账，从各自启用后的首个交易日开始与同一策略的回测比较。回测沿用之前的仓位，模拟盘从现金开始。模拟盘收益不含分红。两条曲线分别计算，收益差以百分点表示。'],
 ['业绩说明','这里只展示历史回测和虚拟资金的模拟交易，未经审计，不构成投资建议或收益承诺。']
 ]:[
 ['Sources',`SPY daily bars cover ${dates[0]} to ${dates.at(-1)} across ${dates.length.toLocaleString('en-US')} sessions. Yahoo Finance provides the original SPY history through ${window.LAB.dates.at(-1)}. New strategies and updates use adjusted Alpaca SIP bars. Paper returns use Alpaca Paper fills and unadjusted closes.`],
 ['Trading rules','See each strategy for its signal and review frequency. Signals use the previous close. The backtest pays 0.05% above the next open on buys and receives 0.05% below it on sells. The dashed line tracks SPY buy and hold.'],
 ['Returns and risk','Entries use available cash up to the initial budget. The backtest allows fractional shares, uses no leverage and approximates reinvested dividends. Cash earns no interest. Fees and taxes are excluded. Returns use the prior close or the initial capital. Drawdown measures declines from the running peak. Sharpe uses daily returns, √252 and a zero risk-free rate. Each buy or sell counts once.'],
 ['Same-period comparison','Each paper strategy has its own ledger. Comparison starts at its first session and uses matching dates. The backtest carries its existing position forward. Paper trading starts in cash and excludes dividends. The gap is paper return minus backtest return in percentage points.'],
 ['Performance disclosure','Historical backtests and paper trades use hypothetical funds. Results are unaudited and do not constitute investment advice or a promise of returns.']
 ];
 const title=t('Methodology','回测说明');
 document.title=title+' · Quant Lab';
 const meta=`<span>${icon('calendar',16)}${spanLabel(dates[0],dates.at(-1))}</span><span>${dates.length.toLocaleString()}${t(' trading days',' 个交易日')}</span>`;
 const chapters=sections.map(([heading,body],i)=>`<section><span>0${i+1}</span><div><h2>${heading}</h2><p>${body}</p></div></section>`).join('');
 const definitions=Object.values(metricsHelp()).map(([term,text])=>fact(term,text)).join('');
 view.innerHTML=labHero(title,'Quant Lab',meta)+feedNotice()+`<div class="manual"><article class="panel pad">${chapters}
 <a class="link" href="#/strategies">${t('Strategy library','策略库')}${icon('right',16)}</a></article>
 <aside class="panel pad"><h2>${t('Metric guide','指标释义')}</h2><dl>${definitions}</dl></aside></div>`;
}
language();
try{theme(localStorage.getItem('ql-color')||'dark')}catch{theme('dark')}
sync();
function refreshIfDue(){
 if(!document.hidden&&Date.now()-lastSync>=295000)sync();
}
document.addEventListener('visibilitychange',refreshIfDue);
setInterval(refreshIfDue,300000);
