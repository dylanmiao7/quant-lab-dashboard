'use strict';
const {dates,strategies,benchmark}=window.LAB;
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
const param=s=>`${s.window} 日均线 · ${s.interval===1?'每日检查':'每 '+s.interval+' 日检查'}`;
const options=[['1m','1 个月'],['3m','3 个月'],['1y','1 年'],['3y','3 年'],['all','全部']];
let range='all', mode='gain',layout='grid',hidden=new Set(),plot=null,renderId=0;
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
 return {...s,init,start,gain,draw,total:gain.at(-1),dd:Math.min(0,...draw),annual:years>=.99?(last/init)**(1/years)-1:NaN,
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
 <div class="performance"><div><small>累计收益</small><div class="big">${pct(s.total)}</div></div>${spark(s)}</div>
 <dl class="numbers">${stat('年化收益',pct(s.annual))}${stat('最大回撤',pct(s.dd))}${stat('夏普比率',s.sharpe)}</dl></a>`
}
function table(items){
 return `<div class="scroll panel"><table><thead><tr>${['策略','检查间隔','累计收益','年化收益','最大回撤','夏普比率','成交次数',''].map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${items.map(s=>`<tr data-link="#/s/${s.id}"><td><a class="line" href="#/s/${s.id}">${dot(s)}${s.name}</a></td><td>${s.interval} 日</td><td class="${tint(s.total)}">${pct(s.total)}</td><td>${pct(s.annual)}</td><td>${pct(s.dd)}</td><td>${s.sharpe}</td><td>${s.count}</td><td>${icon('arrow',16)}</td></tr>`).join('')}</tbody></table></div>`;
}
function switcher(act,items,selected){
 return items.map(([key,label])=>`<button data-action="${act}" data-id="${key}" aria-pressed="${key===selected}">${label}</button>`).join('');
}
function chartBox(series){
 return `<section class="plotbox panel">
 <div class="row"><div class="tabs">${switcher('mode',[['gain','累计收益'],['draw','回撤']],mode)}</div>
 <div class="switch">${switcher('range',options,range)}</div></div>
 <div class="legend">${series.map(s=>`<button data-action="series" data-id="${s.id}" aria-pressed="${!hidden.has(s.id)}" style="--series:var(--${s.color})" title="点击显隐 · ${mode==='gain'?'区间累计收益':'区间最大回撤'}"><i>${icon('check',13)}</i>${s.name} <b>${pct(mode==='gain'?s.total:s.dd)}</b></button>`).join('')}</div>
 ${graphMarkup(mode==='gain'?'累计收益':'回撤幅度')}</section>`
}
function graphMarkup(label){
 return `<div class="chart"><canvas tabindex="0" aria-label="${label}折线图，方向键逐日查看"></canvas><div hidden class="tooltip"></div></div>`;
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
 return `<div class="details"><section class="panel pad"><h2>策略逻辑</h2><p>${s.about}</p>
 <h3>何时买卖</h3><p>复权收盘价高于 ${s.window} 日均线时持有 SPY，否则持有现金。只在检查日判断，仓位变化时于下一交易日开盘执行。</p>
 <h3>主要风险</h3><p>${s.caution}</p></section>
 <section class="panel pad"><h2>年度表现</h2><div class="scroll"><table><thead><tr><th>年份</th><th>策略收益</th><th>买入持有</th><th>收益差</th></tr></thead>
 <tbody>${result.map(r=>`<tr><td>${r.y}</td><td class="${tint(r.a)}">${pct(r.a)}</td><td>${pct(r.b)}</td><td class="${tint(r.a-r.b)}">${pct(r.a-r.b)}</td></tr>`).join('')}</tbody></table></div><p class="caption">按所选区间统计，首尾年份可能不完整。</p></section></div>
 <section class="panel pad heat"><h2>月度收益</h2><div class="scroll"><table><thead><tr><th>年份</th>${Array.from({length:12},(_,i)=>`<th>${i+1} 月</th>`).join('')}<th>合计</th></tr></thead>
 <tbody>${result.map(r=>`<tr><td>${r.y}</td>${r.months.map(n=>n===null?'<td>—</td>':cell(n)).join('')}${cell(r.a)}</tr>`).join('')}</tbody></table></div>
 <div class="caption">颜色深浅表示月度涨跌幅，合计采用复利计算。空白月份不在所选区间内。</div></section>`;
}
function metrics(items){
 return `<div class="metrics">${items.map(([label,value,c])=>`<dl class="panel">${stat(label,value,c||'')}</dl>`).join('')}</div>`
}
function intro(title,tag,when){
 return `<div class="row intro"><div class="eyebrow"><h1>${title}</h1><span class="tag">${tag}</span></div><div class="date">${icon('calendar',16)} ${when}</div></div>`;
}
const back='<a class="back" href="#/">'+icon('back',16)+'全部策略</a>';
function research(id){
 const start=period(),items=strategies.map(s=>analyze(s,start)),b=analyze(benchmark,start);
 const s=items.find(s=>s.id===id),series=s?[s,b]:[...items,b];
 const selected=series.filter(x=>!hidden.has(x.id));
 if(!selected.length){hidden.clear();selected.push(...series)}
 const time=dates[start].replaceAll('-','.')+' — '+dates.at(-1).replaceAll('-','.');
 const title=s?s.name:'策略总览';document.title=title+' · Quant Lab';
 const shortYear=Number.isFinite(items[0].annual);
 const top=s?back+intro(title,'历史回测',time)+metrics([['累计收益',pct(s.total),tint(s.total)],['年化收益',pct(s.annual)],['最大回撤',pct(s.dd)],['夏普比率',s.sharpe],['成交次数',s.count]]):intro(title,'历史回测',time);
 view.innerHTML=top+chartBox(series)+(!shortYear?'<p class="note" style="margin:9px 0">不足一年的区间不展示年化收益。</p>':'')+(s?
 (s.id==='spy-20d'?'<a class="paperLink" href="#/paper">查看这套策略的模拟盘记录 '+icon('arrow',16)+'</a>':'')+yearly(s,b):
 `<div class="section row"><div class="left"><h2>策略列表</h2><span class="count">${items.length}</span></div>
 <div class="switch views">${['grid','list'].map(k=>`<button data-action="layout" data-id="${k}" aria-pressed="${layout===k}" aria-label="${k==='grid'?'卡片视图':'列表视图'}">${icon(k,16)}</button>`).join('')}</div></div>`+
 (layout==='grid'?`<div class="cards">${items.map(card).join('')}</div>`:table(items)));
 mountPlot(selected,dates.slice(start));
}
const marketTime=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const paperIntro=t=>intro('SPY 日线趋势','虚拟资金模拟盘',t);
const paperURL='https://raw.githubusercontent.com/dylanmiao7/quant-lab-dashboard/main/paper.json';
let liveData;
async function paper(version,force=false){
 document.title='SPY 模拟盘 · Quant Lab';
 view.innerHTML=paperIntro('正在读取最新记录')+'<section class="panel empty">正在同步模拟盘…</section>';
 let offline=false;
 try{
  if(force||!liveData||Date.now()-liveData.loaded>60000){
   const response=await fetch(paperURL,{cache:'no-store',signal:AbortSignal.timeout(7500)});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(!Array.isArray(data.nav)||!Array.isArray(data.fills)||!Number.isFinite(Date.parse(data.updated)))throw Error();
   liveData={...data,loaded:Date.now()};
  }
 }catch{offline=true}
 if(renderId!==version)return;
 if(!liveData){
  view.innerHTML=paperIntro('同步失败')+'<section class="panel empty"><h2>暂时无法读取模拟盘</h2><p>历史回测仍可正常浏览。</p><button class="soft" data-action="refresh">重新加载</button></section>';return
 }
 const p=liveData,days=p.nav.map(pair=>new Date(pair[0]).toISOString().slice(0,10)),a=p.nav.map(pair=>Number(pair[1]));
 const wait=p.pending,side=x=>x==='buy'?'买入':'卖出',stale=Date.now()-Date.parse(p.updated)>96*3600000;
 let peak=1;
 const gain=a.map(v=>v-1),draw=a.map(v=>{peak=Math.max(peak,v);return v/peak-1});
 const current=mode==='gain'?gain:draw;
 const rows=p.fills.slice().reverse().map(f=>`<tr><td>${marketTime(f[0])}</td><td>${side(f[1])} SPY</td><td>${Number(f[2]).toFixed(4)}</td><td>已成交</td></tr>`);
 if(wait)rows.unshift(`<tr><td>${marketTime(wait[0])}</td><td>${side(wait[1])} SPY</td><td>—</td><td>等待成交</td></tr>`);
 view.innerHTML=paperIntro('更新于 '+marketTime(p.updated)+' 美东')+
 `<div class="row strip"><span>${offline||stale?'快照可能已过期 · ':''}Alpaca Paper · 20 日均线 · 每日检查 · 仅模拟交易</span><button class="soft" data-action="refresh">刷新</button></div>`+
 metrics([['模拟累计收益',pct(gain.at(-1)),tint(gain.at(-1))],['最大回撤',a.length?pct(Math.min(0,...draw)):'—'],['持仓状态',p.holding?'持有 SPY':'空仓'],['订单状态',wait?'等待成交':'无挂单'],['成交次数',p.fills.length]])+
 (a.length?`<section class="plotbox panel"><div class="row"><div class="tabs">${switcher('mode',[['gain','累计收益'],['draw','回撤']],mode)}</div><span class="caption">收盘估值截至 ${days.at(-1)}</span></div>${graphMarkup('模拟盘曲线')}</section>`:
 `<section class="panel empty"><span class="badge" style="--series:var(--teal)">${icon('clock',24)}</span><h2>${p.fills.length?'等待首个收盘估值':wait?'首笔模拟订单等待成交':'暂无模拟成交'}</h2><p>首次成交并完成收盘估值后，这里会显示模拟收益曲线。</p><a class="paperLink" href="#/s/spy-20d">先看历史回测 ${icon('arrow',16)}</a></section>`)+
 `<section class="panel pad heat"><div class="row"><h2>模拟交易记录</h2><a class="line" href="#/s/spy-20d">策略详情 ${icon('arrow',16)}</a></div>
 <div class="scroll"><table><thead><tr><th>时间（美东）</th><th>交易方向</th><th>成交均价（美元）</th><th>状态</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
 <div class="caption">待成交记录采用提交时间，已成交记录采用成交时间。按本策略成交均价及常规时段收盘价估值，未计分红、税费和现金利息。数据按交易日定时更新，可能延迟。虚拟资金结果未经审计，不能代表真实投资业绩。</div></section>`;
 if(current.length)mountPlot([{id:'paper',name:'模拟盘',color:'teal',gain,draw}],days);
}
function render(force=false){
 plot?.disconnect();plot=null;renderId++;
 const path=location.hash.split('/'),isPaper=path[1]==='paper';
 $('#paperNav').classList.toggle('active',isPaper);$('#overviewNav').classList.toggle('active',!isPaper);
 if(isPaper)paper(renderId,force);else research(path[2]);
}
function modal(title,body){
 dialog.innerHTML=`<div class="row"><h2 id="dialog-title">${title}</h2><button class="icon" aria-label="关闭" data-action="close">${icon('close')}</button></div>${body}`;
 dialog.showModal();
}
function method(){
 modal('数据与计算方式',`<p>回测样本 · ${dates[0]} 至 ${dates.at(-1)}，共 ${dates.length.toLocaleString()} 个美股交易日。数据源为 Yahoo Finance 的 SPY 日线。</p>
 <h3>如何比较策略</h3><p>三组策略都使用 20 日简单移动平均线。以首个交易日为起点，按对应间隔检查。交易日间隔不等同于自然周。灰色虚线代表同期买入并持有 SPY。</p>
 <h3>交易假设</h3><p>以复权收盘价计算信号，次日开盘买入上浮 0.05%，卖出下调 0.05%。开仓最多投入初始本金，超出部分保留现金。允许碎股，无杠杆。股息按复权价格近似再投，现金利息和税费按零计算。</p>
 <h3>区间统计</h3><p>筛选时间段沿用原回测持仓，相对区间前一交易日净值计算收益。首日以初始本金为基准。最大回撤按区间内收盘净值高点计算。夏普比率使用日收益、年化因子 √252 和零无风险利率。买或卖各计一次成交。</p>
 <h3>业绩边界</h3><p>模拟盘区单独展示虚拟资金的模拟成交，仅日线趋势版本运行。回测与模拟盘记录互不拼接。所有内容仅供研究，不构成投资建议或收益承诺。</p>`)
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
  $('#toast').textContent='页面链接已复制';$('#toast').className='show';
  setTimeout(()=>$('#toast').className='',1800);
 }catch{
  modal('分享此页','<input readonly aria-label="页面地址">');dialog.querySelector('input').value=url.href;dialog.querySelector('input').select();
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');
 if(!btn){const row=e.target.closest('[data-link]');if(row)location.hash=row.dataset.link;return}
 const {action,id}=btn.dataset;
 if(action==='method')return method();
 if(action==='close')return dialog.close();
 if(action==='share')return share();
 if(action==='theme')theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
 if(action==='series')hidden.has(id)?hidden.delete(id):hidden.add(id);
 if(action==='range')range=id;
 if(action==='mode')mode=id;
 if(action==='layout')layout=id;
 render(action==='refresh');
});
window.addEventListener('hashchange',()=>{hidden.clear();mode='gain';render();window.scrollTo(0,0)});
const q=new URLSearchParams(location.search).get('range');
if(options.some(o=>o[0]===q))range=q;
$('#share').setAttribute('aria-label','复制当前页面链接');$('#share').innerHTML=icon('share',16)+'<span>分享</span>';
try{theme(localStorage.getItem('ql-color')||'light')}catch{theme('light')}
render();
