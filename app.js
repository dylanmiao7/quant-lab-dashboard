'use strict';
let {dates,strategies,benchmark}=window.LAB;
let zh=false;
try{zh=localStorage.getItem('ql-language')==='zh'}catch{}
const t=(en,cn)=>zh?cn:en;
const enProfiles={
 'spy-20d':['SPY Daily Trend','The strategy checks the trend after each market close.','Frequent moves across the moving average can lead to repeated trades and higher costs.'],
 'spy-5d':['SPY Weekly Trend','The strategy checks every five trading days to reduce turnover.','The position stays unchanged between checks. Fast reversals can delay an exit or a new entry.'],
 'spy-10d':['SPY Biweekly Trend','The strategy checks every ten trading days, allowing trends more time to develop.','Results can vary with the starting date. A single schedule can overstate how consistent the strategy is.'],
 spy:['SPY Buy & Hold']
};
function localized(s){
 const [name,about,caution]=enProfiles[s.id]||[];
 return zh||!name?s:{...s,name,about,caution};
}
const $=sel=>document.querySelector(sel);
const view=$('#view'),dialog=$('#dialog');
const icons={
 moon:'M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
 share:'M8 8H5v13h14V8h-3M12 15V2M8 6l4-4 4 4',
 calendar:'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2',
 check:'M5 12l4 4L19 6',arrow:'M5 19 19 5M6 5h13v13',back:'M21 12H3m7-7-7 7 7 7',close:'M6 6l12 12M18 6 6 18',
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
const pct=(x,sign=true)=>Number.isFinite(x)?(x>0&&sign?'+':'')+(x*100).toFixed(2)+'%':'—';
const tint=x=>x>0?'positive':x<0?'negative':'';
const css=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim();
const dot=s=>`<i class="dot" style="--series:var(--${s.color})"></i>`;
const badge=s=>`<span class="badge" style="--series:var(--${s.color})">${icon(s.color,24)}</span>`;
const param=s=>!zh?`${s.window}D SMA · ${s.interval===1?"Daily":"Every "+s.interval+" sessions"}`:`${s.window} 日均线 · ${s.interval===1?'每日检查':'每 '+s.interval+' 日检查'}`;
const options=()=>!zh?[['1m','1M'],['3m','3M'],['1y','1Y'],['3y','3Y'],['all','All']]:[['1m','1 个月'],['3m','3 个月'],['1y','1 年'],['3y','3 年'],['all','全部']];
let range='all', mode='gain',layout='grid',hidden=new Set(),plot=null;
const period=()=>{
 let start=0;
 if(range!=='all'){
  const d=new Date(dates.at(-1)),day=d.getUTCDate();
  d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-parseInt(range)*(range.endsWith('m')?1:12));
  d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
  start=dates.findIndex(t=>t>d.toISOString().slice(0,10));
 }
 return start;
};
function analyze(s,start){
 const init=start?s.nav[start-1]:1, nav=s.nav.slice(start);
 let peak=init,last=init,sum=0,sq=0;
 const gain=[],draw=[];
 for(const n of nav){
  const r=n/last-1;sum+=r;sq+=r*r;peak=Math.max(peak,n);
  gain.push(n/init-1);draw.push(n/peak-1);last=n;
 }
 const n=nav.length,sd=Math.sqrt(Math.max(0,(sq-sum*sum/n)/(n-1)));
 const years=(Date.parse(dates.at(-1))-Date.parse(dates[start]))/86400000/365.2425;
 return {...localized(s),init,start,gain,draw,total:gain.at(-1),dd:Math.min(0,...draw),annual:years>=.99?(last/init)**(1/years)-1:NaN,
 sharpe:sd?(sum/n*Math.sqrt(252)/sd).toFixed(2):'—',count:s.trades.filter(t=>Math.abs(t)>start).length};
}
function spark(s){
 const a=s.gain,lo=Math.min(...a),span=Math.max(...a)-lo||1;
 const path=a.map((v,i)=>`${i?'L':'M'}${(160*i/(a.length-1)).toFixed(1)} ${(54-(v-lo)/span*49).toFixed(1)}`).join('');
 return `<svg class="spark" viewBox="0 0 160 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fill-${s.id}" x2="0%" y2="100%"><stop stop-color="var(--series)" stop-opacity=".23"/><stop offset="1" stop-color="var(--series)" stop-opacity="0"/></linearGradient></defs><path fill="url(#fill-${s.id})" d="${path} L160 64H0Z"/><path d="${path}" fill="none" stroke="var(--series)" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function stat(label,value,cls=''){return `<div><dt>${label}</dt><dd class="${cls}">${value}</dd></div>`}
function card(s){
 return `<a class="card panel" style="--series:var(--${s.color})" href="#/s/${s.id}">
 <div class="cardtop"><div class="left">${badge(s)}<div><h3>${s.name}</h3><p>${param(s)}</p></div></div><span class="go">${icon('arrow',19)}</span></div>
 <div class="performance"><div><small>${t('Total return','累计收益')}</small><div class="big">${pct(s.total)}</div></div>${spark(s)}</div>
 <dl class="numbers">${stat(t('Annualized','年化收益'),pct(s.annual))}${stat(t('Max drawdown','最大回撤'),pct(s.dd))}${stat(t('Sharpe','夏普比率'),s.sharpe)}</dl></a>`
}
function table(items){
 return `<div class="scroll panel"><table><thead><tr>${[t('Strategy','策略'),t('Frequency','检查间隔'),t('Total return','累计收益'),t('Annualized','年化收益'),t('Max drawdown','最大回撤'),t('Sharpe','夏普比率'),t('Trades','成交次数'),''].map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${items.map(s=>`<tr data-link="#/s/${s.id}"><td><a class="line" href="#/s/${s.id}">${dot(s)}${s.name}</a></td><td>${s.interval} ${t('sessions','日')}</td><td class="${tint(s.total)}">${pct(s.total)}</td><td>${pct(s.annual)}</td><td>${pct(s.dd)}</td><td>${s.sharpe}</td><td>${s.count}</td><td>${icon('arrow',16)}</td></tr>`).join('')}</tbody></table></div>`;
}
function switcher(act,items,selected){
 return items.map(([key,label])=>`<button data-action="${act}" data-id="${key}" aria-pressed="${key===selected}">${label}</button>`).join('');
}
function chartBox(series){
 return `<section class="plotbox panel">
 <div class="row"><div class="tabs">${switcher('mode',[['gain',t('Total return','累计收益')],['draw',t('Drawdown','回撤')]],mode)}</div>
 <div class="switch">${switcher('range',options(),range)}</div></div>
 <div class="legend">${series.map(s=>`<button data-action="series" data-id="${s.id}" aria-pressed="${!hidden.has(s.id)}" style="--series:var(--${s.color})" title="${t('Toggle','点击显隐')} · ${mode==='gain'?t('Period return','区间累计收益'):t('Max drawdown','区间最大回撤')}"><i>${icon('check',13)}</i>${s.name} <b>${pct(mode==='gain'?s.total:s.dd)}</b></button>`).join('')}</div>
 ${graphMarkup(mode==='gain'?t('Total return','累计收益'):t('Drawdown','回撤幅度'))}</section>`
}
function graphMarkup(label){
 return `<div class="chart"><canvas tabindex="0" aria-label="${label}${t(' chart. Use arrow keys to explore daily values.','折线图，方向键逐日查看')}"></canvas><div hidden class="tooltip"></div></div>`;
}
function mountPlot(series,days){
 const canvas=$('canvas'),tip=$('.tooltip');
 let active=-1;
 function draw(){
  const width=canvas.clientWidth,height=canvas.clientHeight,ratio=window.devicePixelRatio||1;
  if(width<40)return;
  canvas.width=width*ratio;canvas.height=height*ratio;
  const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
  const short=width<570,x0=short?43:54,x1=width-(short?9:20),y0=16,y1=height-32,N=days.length;
  const vals=series.flatMap(s=>s[mode]);
  let lo=Math.min(...vals,0)*100,hi=Math.max(...vals,0)*100;
  let step=[.05,.1,.2,.5,1,2,2.5,5,10,15,20,25,30,40,50,100,200,500,1000].find(t=>t>=(hi-lo)/6)||1000;
  lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
  if(hi===lo){lo=-2*step;hi=2*step}
  if(hi-lo>6*step+1e-6)step*=2;
  const x=i=>N===1?(x0+x1)/2:x0+(x1-x0)*i/(N-1),y=p=>y0+(y1-y0)*(hi-p)/(hi-lo);
  ctx.font=`${short?10:12}px -apple-system,BlinkMacSystemFont,Arial`;
  ctx.textBaseline='middle';ctx.textAlign='right';
  for(let tick=lo;tick<=hi+.0001;tick+=step){
   const py=Math.round(y(tick))+.5;
   ctx.beginPath();ctx.moveTo(x0,py);ctx.lineTo(x1,py);
   ctx.strokeStyle=css(Math.abs(tick)<.001?'edge':'grid');ctx.setLineDash(Math.abs(tick)<.001?[]:[4,4]);ctx.stroke();
   ctx.fillStyle=css('muted');ctx.fillText(Number(tick.toFixed(2))+'%',x0-10,py);
  }
  const slots=Math.min(N,short?4:Math.min(9,Math.floor(width/105)));
  for(let j=0;j<slots;j++){
   const k=slots===1?0:Math.round(j*(N-1)/(slots-1)),d=days[k];
   ctx.textAlign=slots===1?'center':j===0?'left':j===slots-1?'right':'center';
   ctx.fillText(N<140?d.slice(5).replace('-','/'):d.slice(0,7).replace('-','.'),x(k),height-10);
  }
  const ordered=series.slice().reverse();
  for(const s of ordered){
   const ref=s.id==='spy';ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';
   ctx.setLineDash(ref?[5,5]:[]);ctx.lineWidth=ref?1.55:2;
   ctx.strokeStyle=css(s.color);s[mode].forEach((v,i)=>ctx[i?'lineTo':'moveTo'](x(i),y(v*100)));ctx.stroke();
   ctx.setLineDash([]);
   if(series.length===1&&N>1){
    ctx.lineTo(x(N-1),y1);ctx.lineTo(x0,y1);ctx.closePath();
    const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,css(s.color)+'32');g.addColorStop(1,css(s.color)+'00');
    ctx.fillStyle=g;ctx.fill();
   }
  }
  if(active>=0){
   ctx.setLineDash([3,3]);ctx.strokeStyle=css('gray');ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(x(active),y0);ctx.lineTo(x(active),y1);ctx.stroke();ctx.setLineDash([]);
  }
  const index=active<0?N-1:active;
  for(const s of ordered){
   ctx.beginPath();ctx.arc(x(index),y(s[mode][index]*100),3.8,0,Math.PI*2);
   ctx.fillStyle=css(s.color);ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=css('paper');ctx.stroke();
  }
  tip.hidden=active<0;
  if(!tip.hidden){
   tip.innerHTML=`<strong>${days[active]}</strong>`+series.slice().sort((a,b)=>b[mode][index]-a[mode][index]).map(s=>`<div class="row"><span class="line">${dot(s)}${s.name}</span><b>${pct(s[mode][index])}</b></div>`).join('');
   tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x(index)+(x(index)>width/2?-tip.offsetWidth-14:14)))+'px';
   tip.style.top='12px';
  }
 }
 const hover=e=>{
  const r=canvas.getBoundingClientRect(),small=r.width<570,axis=small?43:54;
  active=Math.max(0,Math.min(days.length-1,Math.round((e.clientX-r.left-axis)/(r.width-axis-(small?9:20))*(days.length-1))));
  draw();
 };
 canvas.onpointermove=hover;canvas.onpointerdown=hover;
 canvas.onpointerleave=canvas.onblur=()=>{active=-1;draw()};
 canvas.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft','Escape'].includes(e.key)){
   e.preventDefault();
   active=e.key==='Escape'?-1:active<0?days.length-1:Math.max(0,Math.min(days.length-1,active+(e.key==='ArrowLeft'?-1:1)));
   draw();
  }
 };
 plot=new ResizeObserver(draw);plot.observe(canvas);draw();
}

function yearly(s,b){
 const rows=new Map();
 for(let i=s.start;i<dates.length;i++){
  const y=dates[i].slice(0,4),m=Number(dates[i].slice(5,7))-1;
  if(!rows.has(y))rows.set(y,{months:Array(12).fill(null),first:i});
  const obj=rows.get(y);obj.last=i;
  const r=s.nav[i]/(s.nav[i-1]||1);
  obj.months[m]=((obj.months[m]??0)+1)*r-1;
 }
 const result=[...rows].reverse().map(([y,{months,first,last}])=>{
  const change=t=>t.nav[last]/(t.nav[first-1]||1)-1;
  return {y,months,a:change(s),b:change(b)};
 });
 const cell=n=>`<td class="${tint(n)}" style="--amount:${Math.min(25,3+Math.abs(n)*240)}%">${pct(n,false)}</td>`;
 return `<div class="details"><section class="panel pad"><h2>${t('Strategy','策略逻辑')}</h2><p>${s.about}</p>
 <h3>${t('Trading rules','何时买卖')}</h3><p>${t(`Hold SPY when the adjusted close is above its ${s.window}-day moving average. Otherwise hold cash. Check on scheduled dates and trade at the next open.`,`复权收盘价高于 ${s.window} 日均线时持有 SPY，否则持有现金。只在检查日判断，仓位变化时于下一交易日开盘执行。`)}</p>
 <h3>${t('Key risk','主要风险')}</h3><p>${s.caution}</p></section>
 <section class="panel pad"><h2>${t('Annual returns','年度表现')}</h2><div class="scroll"><table><thead><tr><th>${t('Year','年份')}</th><th>${t('Strategy','策略收益')}</th><th>${t('Buy & hold','买入持有')}</th><th>${t('Gap','收益差')}</th></tr></thead>
 <tbody>${result.map(r=>`<tr><td>${r.y}</td><td class="${tint(r.a)}">${pct(r.a)}</td><td>${pct(r.b)}</td><td class="${tint(r.a-r.b)}">${pct(r.a-r.b)}</td></tr>`).join('')}</tbody></table></div><p class="caption">${t('The selected range may include partial years.','按所选区间统计，首尾年份可能不完整。')}</p></section></div>
 <section class="panel pad heat"><h2>${t('Monthly returns','月度收益')}</h2><div class="scroll"><table><thead><tr><th>${t('Year','年份')}</th>${Array.from({length:12},(_,i)=>`<th>${zh?(i+1)+' 月':'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]}</th>`).join('')}<th>${t('Total','合计')}</th></tr></thead>
 <tbody>${result.map(r=>`<tr><td>${r.y}</td>${r.months.map(n=>n===null?'<td>—</td>':cell(n)).join('')}${cell(r.a)}</tr>`).join('')}</tbody></table></div>
 <div class="caption">${t('Shading reflects monthly gains and losses. Totals compound over the selected period. Blank months are outside it.','颜色深浅表示月度涨跌幅，合计采用复利计算。空白月份不在所选区间内。')}</div></section>`;
}
function metrics(items){
 return `<div class="metrics">${items.map(([label,value,c])=>`<dl class="panel">${stat(label,value,c||'')}</dl>`).join('')}</div>`
}
function intro(title,tag,when){
 return `<div class="row intro"><div class="eyebrow"><h1>${title}</h1><span class="tag">${tag}</span></div><div class="date">${icon('calendar',16)} ${when}</div></div>`;
}
const back=()=>'<a class="back" href="#/">'+icon('back',16)+t('All strategies','全部策略')+'</a>';
function research(id){
 const start=period(),items=strategies.map(s=>analyze(s,start)),b=analyze(benchmark,start);
 const s=items.find(s=>s.id===id),series=s?[s,b]:[...items,b];
 const selected=series.filter(x=>!hidden.has(x.id));
 if(!selected.length){hidden.clear();selected.push(...series)}
 const time=dates[start].replaceAll('-','.')+' — '+dates.at(-1).replaceAll('-','.');
 const title=s?s.name:t('Overview','策略总览');document.title=title+' · Quant Lab';
 const shortYear=Number.isFinite(items[0].annual);
 const top=s?back()+intro(title,t('Backtest','历史回测'),time)+metrics([[t('Total return','累计收益'),pct(s.total),tint(s.total)],[t('Annualized','年化收益'),pct(s.annual)],[t('Max drawdown','最大回撤'),pct(s.dd)],[t('Sharpe','夏普比率'),s.sharpe],[t('Trades','成交次数'),s.count]]):intro(title,t('Backtest','历史回测'),time);
 view.innerHTML=top+(backtestError?`<p class="note">${t('Update unavailable. Showing the last available backtest.','更新失败，当前显示上次可用的回测。')}</p>`:'')+chartBox(series)+
 (!s||s.id==='spy-20d'?summaryLink():'')+(!shortYear?`<p class="note" style="margin:9px 0">${t('Annualized returns require at least one year.','不足一年的区间不展示年化收益。')}</p>`:'')+(s?
 yearly(s,b):
 `<div class="section row"><div class="left"><h2>${t('Strategies','策略列表')}</h2><span class="count">${items.length}</span></div>
 <div class="switch views">${['grid','list'].map(k=>`<button data-action="layout" data-id="${k}" aria-pressed="${layout===k}" aria-label="${k==='grid'?t('Card view','卡片视图'):t('List view','列表视图')}">${icon(k,16)}</button>`).join('')}</div></div>`+
 (layout==='grid'?`<div class="cards">${items.map(card).join('')}</div>`:table(items)));
 mountPlot(selected,dates.slice(start));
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
 url.search='';if(range!=='all'&&!url.hash.startsWith('#/paper'))url.searchParams.set('range',range);
 try{
  await navigator.clipboard.writeText(url.href);
  $('#toast').textContent=t('Link copied','页面链接已复制');$('#toast').className='show';
  setTimeout(()=>$('#toast').className='',1800);
 }catch{
  modal(t('Share this page','分享此页'),`<input readonly aria-label="${t('Page address','页面地址')}">`);dialog.querySelector('input').value=url.href;dialog.querySelector('input').select();
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');
 if(!btn){const row=e.target.closest('[data-link]');if(row)location.hash=row.dataset.link;return}
 const {action,id}=btn.dataset;
 if(action==='language'){
  zh=!zh;
  try{localStorage.setItem('ql-language',zh?'zh':'en')}catch{}
  language();render();return
 }
 if(action==='refresh')return sync();
 if(action==='method')return method();
 if(action==='close')return dialog.close();
 if(action==='share')return share();
 if(action==='theme')theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
 if(action==='series')hidden.has(id)?hidden.delete(id):hidden.add(id);
 if(action==='range')range=id;
 if(action==='mode')mode=id;
 if(action==='layout')layout=id;
 render();
});
window.addEventListener('hashchange',()=>{hidden.clear();mode='gain';render();window.scrollTo(0,0)});
const q=new URLSearchParams(location.search).get('range');
if(options().some(o=>o[0]===q))range=q;
function language(){
 document.documentElement.lang=zh?'zh-CN':'en';
 $('#language').textContent=t('中文','EN');
 $('#language').lang=zh?'en':'zh-CN';
 $('.brand').setAttribute('aria-label',t('Quant Lab home','Quant Lab 首页'));
 $('#overviewNav').textContent=t('Overview','策略总览');
 $('#paperNav').textContent=t('Paper trading','模拟盘');
 $('nav button').textContent=t('Methodology','回测说明');
 $('.tools .icon').setAttribute('aria-label',t('Toggle theme','切换配色'));
 $('footer span:nth-child(2)').textContent=t('For research only. Past performance does not guarantee future returns.','历史回测仅供研究，过往表现不保证未来收益。');
 $('footer button').textContent=t('Data and methods','数据与计算方式');
 $('#share').setAttribute('aria-label',t('Copy link','复制当前页面链接'));
 $('#share').innerHTML=icon('share',16)+'<span>'+t('Share','分享')+'</span>';
}
let liveData=null,loading=false,paperError=false,backtestError=false,lastSync=0;
const daily=()=>strategies.find(x=>x.id==='spy-20d');
const comparison=()=>liveData?performanceData.compare(dates,daily().nav,liveData.nav):null;
const points=v=>(v>0?'+':'')+(v*100).toFixed(2)+t(' pp',' 个百分点');
function summaryLink(){
 const c=comparison();
 const status=paperError?t('Paper feed unavailable','模拟盘数据暂不可用'):!liveData?(loading?t('Updating…','同步中…'):t('Data unavailable','数据暂不可用')):
 liveData.pending?t('Order pending','等待成交'):t('Awaiting first close','等待首个收盘估值');
 return `<a class="panel summary" href="#/paper"><span class="line"><i class="dot" style="--series:var(--teal)"></i>${t('SPY Daily · Paper trading','SPY 日线 · 模拟盘')}</span>
 <span class="brief">${c&&!paperError?`${c.days[0]} — ${c.days.at(-1)} · ${t('Paper','模拟盘')} <b>${pct(c.paper.gain.at(-1))}</b> · ${t('Backtest','同期回测')} <b>${pct(c.history.gain.at(-1))}</b> · ${t('Gap','收益差')} <b>${points(c.gap)}</b>`:status}</span>
 <span class="line">${t('Trade history','交易记录')} ${icon('arrow',16)}</span></a>`;
}
function paper(){
 document.title=t('SPY Paper Trading','SPY 模拟盘')+' · Quant Lab';
 const title=when=>intro(localized(daily()).name,t('Paper trading','模拟盘'),when);
 const refresh=`<button class="soft" data-action="refresh" ${loading?'disabled':''}>${loading?t('Updating…','同步中…'):t('Refresh','刷新')}</button>`;
 if(!liveData){
  view.innerHTML=title('Alpaca Paper')+`<section class="panel empty"><h2>${loading?t('Loading trade history…','正在读取交易记录…'):t('Paper data unavailable','模拟盘数据暂不可用')}</h2>${refresh}</section>`;
  return;
 }
 const p=liveData,days=p.nav.map(r=>r[0]),values=p.nav.map(r=>r[1]);
 const {gain,draw}=performanceData.line(values,1);
 const wait=p.pending,side=x=>x==='buy'?t('Buy','买入'):t('Sell','卖出');
 const pending=t('Pending','等待成交'),stale=paperError||Date.now()-Date.parse(p.updated)>96*3600000;
 const rows=p.fills.slice().reverse().map(f=>`<tr><td>${marketTime(f[0])}</td><td>${side(f[1])} SPY</td><td>${Number(f[2]).toFixed(4)}</td><td>${t('Filled','已成交')}</td></tr>`);
 if(wait)rows.unshift(`<tr><td>${marketTime(wait[0])}</td><td>${side(wait[1])} SPY</td><td>—</td><td>${pending}</td></tr>`);
 const c=comparison(),span=c?c.days:days;
 const series=[{id:'paper',name:t('Paper','模拟盘'),color:'teal',...(c?c.paper:{gain,draw})}];
 if(c)series.push({id:'history',name:t('Backtest','同期回测'),color:'violet',...c.history});
 const legend=series.map(s=>`<span class="line">${dot(s)}${s.name} <b>${pct(mode==='gain'?s.gain.at(-1):Math.min(0,...s.draw))}</b></span>`).join('');
 const desc=t('Returns start with the first paper session and end at the latest shared close. The gap is paper return minus backtest return. Starting positions, dividends and fills can differ.','从模拟盘首个交易日算到双方最近的共同收盘日。收益差为模拟盘减去同期回测。起始仓位、分红和成交价都会影响差额。');
 const chart=days.length?`<section class="plotbox panel">
 <div class="row"><h2>${c?t('Same-period comparison','同期对比'):t('Paper performance','模拟盘表现')}</h2><span class="caption">${span[0]} — ${span.at(-1)}</span></div>
 <div class="row compare"><div class="tabs">${switcher('mode',[['gain',t('Total return','累计收益')],['draw',t('Drawdown','回撤')]],mode)}</div>
 ${c?`<span>${t('Return gap','收益差')} <b class="${tint(c.gap)}">${points(c.gap)}</b></span>`:''}</div>
 <div class="legend">${legend}</div>${graphMarkup(t('Performance','收益对比'))}
 <p class="caption">${c?desc:t('Waiting for matching backtest dates.','等待回测交易日对齐。')} ${mode==='draw'?t('Drawdown labels show period lows.','图例展示区间最大回撤。'):''}</p></section>`:
 `<section class="panel empty"><span class="badge" style="--series:var(--teal)">${icon('clock',24)}</span>
 <h2>${wait?t('First order pending','首笔订单等待成交'):t('Awaiting first close','等待首个收盘估值')}</h2>
 <p>${t('The first closing valuation will show paper and backtest returns side by side.','首个收盘估值更新后，这里将展示模拟盘与同期回测的收益曲线和差额。')}</p>
 <a class="paperLink" href="#/s/spy-20d">${t('Explore the backtest','查看历史回测')} ${icon('arrow',16)}</a></section>`;
 view.innerHTML=title(t('Updated ','更新于 ')+marketTime(p.updated)+t(' ET',' 美东'))+
 `<div class="row strip"><span>${stale?t('Data may be stale · ','数据可能已过期 · '):''}Alpaca Paper · ${param(daily())} · ${t('Virtual funds','虚拟资金')}</span>${refresh}</div>`+
 metrics([[t('Paper return','累计收益'),pct(gain.at(-1)),tint(gain.at(-1))],[t('Max drawdown','最大回撤'),days.length?pct(Math.min(0,...draw)):'—'],[t('Position','持仓状态'),p.holding?t('Long SPY','持有 SPY'):t('Cash','空仓')],[t('Open orders','订单状态'),wait?pending:t('None','无挂单')],[t('Fills','成交次数'),p.fills.length]])+
 (days.length?`<p class="note valuation">${t('Valued at close','收盘估值截至')} ${days.at(-1)}${backtestError||!c||span.length<days.length?t(' · Backtest update pending',' · 等待回测更新'):''}</p>`:'')+chart+
 `<section class="panel pad heat"><div class="row"><h2>${t('Trade history','交易记录')}</h2><a class="line" href="#/s/spy-20d">${t('Strategy details','策略详情')} ${icon('arrow',16)}</a></div>
 <div class="scroll"><table><thead><tr>${[t('Time (ET)','时间（美东）'),t('Side','交易方向'),t('Avg. fill (USD)','成交均价（美元）'),t('Status','状态')].map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>
 <div class="caption">${t('Pending orders show submission time. Filled orders show execution time. Returns use Alpaca paper fills and regular-session closes, excluding dividends, taxes, fees and cash interest. Updates may be delayed. These results use virtual funds and are unaudited.','待成交记录采用提交时间，已成交记录采用成交时间。按 Alpaca 模拟成交均价和常规时段收盘价估值，未计分红、税费和现金利息。数据按交易日定时更新，可能延迟。虚拟资金结果未经审计，不能代表真实投资业绩。')}</div></section>`;
 if(days.length)mountPlot(series,span);
}
function render(){
 plot?.disconnect();plot=null;
 const path=location.hash.split('/'),isPaper=path[1]==='paper';
 $('#paperNav').classList.toggle('active',isPaper);$('#overviewNav').classList.toggle('active',!isPaper);
 if(isPaper)paper();else research(path[2]);
}
async function loadFeed(file){
 const endpoint='https://raw.githubusercontent.com/dylanmiao7/quant-lab-dashboard/main/';
 const response=await fetch(endpoint+file+'.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Feed unavailable');
 return response.json();
}
async function sync(){
 if(loading)return;
 loading=true;render();
 await Promise.all([
  loadFeed('backtest').then(data=>{
   const next=performanceData.merge(window.LAB,data);
   if(next.dates.length<dates.length)throw Error('Out of date');
   ({dates,strategies,benchmark}=next);backtestError=false;
  }).catch(()=>{backtestError=true}),
  loadFeed('paper').then(data=>{
   if(liveData&&Date.parse(data.updated)<Date.parse(liveData.updated))throw Error('Out of date');
   liveData=performanceData.validatePaper(data);paperError=false;
  }).catch(()=>{paperError=true})
 ]);
 lastSync=Date.now();loading=false;render();
}

function method(){
 const sections=zh?[
 ['数据来源',`SPY 日线从 ${dates[0]} 到 ${dates.at(-1)}，共 ${dates.length.toLocaleString()} 个交易日。至 ${window.LAB.dates.at(-1)} 使用 Yahoo Finance 历史样本，之后按交易日加入 Alpaca SIP 复权日线。模拟盘单独读取 Alpaca Paper 成交和未复权收盘价。`],
 ['交易规则','三组策略均采用 20 日简单移动平均线，从回测首个交易日起每 1、5 或 10 个交易日检查一次。信号使用前一交易日收盘数据，按次日开盘价买入上浮 0.05%，卖出下调 0.05%。灰色虚线为买入持有 SPY。'],
 ['收益计算','每次开仓最多投入初始本金，超出部分保留现金。允许碎股，无杠杆。回测按复权价格近似股息再投，现金利息和税费按零计算。区间收益以区间前一交易日净值为起点，首日以本金为基准。回撤根据区间内收盘净值高点计算。夏普比率采用日收益、年化因子 √252 和零无风险利率。买卖各计一次成交。'],
 ['同期对比','仅日线策略在模拟盘运行。从 2026-12-30 起，用共同交易日比较模拟盘和日线回测。回测沿用之前的仓位，模拟盘从现金开始。模拟盘收益不含分红。两条曲线分别计算，收益差以百分点表示。'],
 ['业绩说明','这里只展示历史回测和虚拟资金的模拟交易，未经审计，不构成投资建议或收益承诺。']
 ]:[
 ['Sources',`SPY daily bars cover ${dates[0]} to ${dates.at(-1)} across ${dates.length.toLocaleString('en-US')} sessions. Yahoo Finance provides the history through ${window.LAB.dates.at(-1)}. Adjusted Alpaca SIP bars extend it after each close. Paper returns use Alpaca Paper fills and unadjusted closes.`],
 ['Trading rules','Each strategy checks the 20-day simple moving average every 1, 5 or 10 trading sessions, starting on the first backtest date. Signals use the previous close. The backtest pays 0.05% above the next open on buys and receives 0.05% below it on sells. The dashed line tracks SPY buy and hold.'],
 ['Returns and risk','Entries use available cash up to the initial budget. The backtest allows fractional shares, uses no leverage and approximates reinvested dividends. Cash earns no interest. Fees and taxes are excluded. Returns use the prior close or the initial capital. Drawdown measures declines from the running peak. Sharpe uses daily returns, √252 and a zero risk-free rate. Each buy or sell counts once.'],
 ['Same-period comparison','Only the daily strategy runs on Alpaca Paper. Both series cover matching sessions from 2026-12-30. The backtest carries its existing position forward. Paper trading starts in cash and excludes dividends. The gap is paper return minus backtest return in percentage points.'],
 ['Performance disclosure','Historical backtests and paper trades use hypothetical funds. Results are unaudited and do not constitute investment advice or a promise of returns.']
 ];
 modal(t('Data and methods','数据与计算方式'),sections.map(([heading,body])=>`<h3>${heading}</h3><p>${body}</p>`).join(''));
}
language();
try{theme(localStorage.getItem('ql-color')||'light')}catch{theme('light')}
sync();
function refreshIfDue(){
 if(!document.hidden&&Date.now()-lastSync>300000)sync();
}
document.addEventListener('visibilitychange',refreshIfDue);
setInterval(refreshIfDue,300000);
