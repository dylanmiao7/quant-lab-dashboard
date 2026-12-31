'use strict';
// The browser sees only read-only study snapshots. It has no broker integration.
const ResearchDesk=(()=>{
 const origin='https://raw.githubusercontent.com/dylanmiao7/quant-lab-dashboard/main/research/';
 const seed=window.LAB;
 const original=seed.strategies[0];
 const cache=new Map();
 const sessions=new Map();
 let version=0,desk=null,catalog=null,catalogAt=0;
 async function read(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Research unavailable');
  return r.json();
 }
 const clean=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function close(){
  version++;desk?.disconnect();desk=null;
 }
 async function open(view,requested,zh){
  const id=requested||original.id;
  const t=(en,cn)=>zh?cn:en;
  const title=t('Research','研究台');
  document.title=title+' · Quant Lab';
  const theme=document.documentElement.dataset.theme;
  const state=location.hash.split('/').slice(3).join('/');
  if(desk?.matches(id,zh,theme,state))return;
  close();
  const ticket=version;
  view.innerHTML=`<div class="deskLoading" role="status"><h1>${title}</h1>${t('Loading backtests…','正在加载回测…')}</div>`;
  const stamp=Math.floor(Date.now()/300000);
  try{
   if(!catalog||stamp!==catalogAt){
    const data=await read(origin+'index.json?v='+stamp).catch(()=>null);
    if(version!==ticket)return;
    if(data&&Array.isArray(data)){
     const profiles=data.map(replay.profile);
     if(new Set([original.id,...profiles.map(x=>x.id)]).size!==profiles.length+1)throw Error('Invalid catalog');
     catalog=profiles;catalogAt=stamp;
    }
   }
   const profiles=[original,...(catalog||[])];
   if(!profiles.some(p=>p.id===id))throw Error('Study not found');
   if(!cache.has(id)){
    const url=id===original.id?'spy-research.json?v=desk2':origin+id+'.json?v='+stamp;
    const model=replay.create(await read(url),seed);
    if(model.p.id!==id)throw Error('ID mismatch');
    cache.set(id,model);
   }
   if(version!==ticket)return;
   const model=cache.get(id);
   view.innerHTML='<div id="workbench"></div>';
   const host=view.firstElementChild;
   const root=host.attachShadow({mode:'open'});
   root.innerHTML=`<link rel="stylesheet" href="research.css?v=desk2">
   <section class="title"><div><div class="eyebrow" id="eyebrow"></div><h1>${title}</h1><p id="subtitle"></p></div>
   <div class="choose"><label for="strategy">${t('Strategy','策略')}</label><select id="strategy"></select></div></section>
   <div id="controls"></div>
   <div class="desk"><section class="box curve" id="curve"></section><section class="box heat" id="heat"></section>
   <section class="box risk" id="risk"></section><section class="box friction" id="friction"></section><section class="box timing" id="timing"></section></div>
   <aside id="comparison"></aside>
   <details><summary id="how"></summary><div id="notes"></div></details>
   <p class="footnote">${catalog?'':t('Additional studies could not be loaded. ','其他研究暂时无法加载。')}${t('Historical simulation only. Parameter changes never modify paper trading.','仅供历史研究，参数调整不会改变模拟盘。')}</p>`;
   const select=root.getElementById('strategy');
   for(const p of profiles)select.add(new Option((zh?p.zh:p.en)[0],p.id,false,p.id===id));
   select.onchange=()=>{location.hash='/research/'+select.value};
   desk=mount(root,model,zh,theme,state);
  }catch(err){
   if(ticket!==version)return;
   view.innerHTML=`<section class="panel empty"><h2>${t('Study unavailable','暂时无法加载研究样本')}</h2><p>${t('Check the strategy or try again.','请检查策略名称或稍后重试。')}</p><button class="soft">${t('Retry','重试')}</button><a class="link" href="#/research">${t('Research home','研究台首页')}</a></section>`;
   view.querySelector('button').onclick=()=>{catalogAt=0;open(view,requested,zh)};
  }
 }
 function mount(root,model,zh,theme,state){
 const $=id=>root.getElementById(id);
 const dark=theme==='dark',base=model.base,choices=model.choices,id=model.p.id;
 const [name,rule]=(zh?model.p.zh:model.p.en).map(clean);
 const [raw,tab,field]=state.split('/');
 const saved=sessions.get(id);
 const values=raw.split('-').map(Number);
 let config=values.length===4&&choices.every((c,i)=>c.includes(values[i]))?values:saved?.config.slice()||base.slice();
 let metric=['total','annual','dd','sharpe'].includes(field)?field:saved?.metric||'annual';
 let mode=['return','draw'].includes(tab)?tab:saved?.mode||'return',active=-1;
 const t=(en,cn)=>zh?cn:en;
 const colors=key=>getComputedStyle(root.host).getPropertyValue('--'+key).trim();
 function remember(){
  sessions.set(id,{config:config.slice(),mode,metric});
  state=config.join('-')+'/'+mode+'/'+metric;
  history.replaceState(null,'','#/research/'+id+'/'+state);
 }
const money=x=>'$'+Math.round(x).toLocaleString('en-US');
const pct=(x,n=2)=>((Math.abs(x)<.5*10**(-n-2)?0:x)*100).toFixed(n)+'%';
const pp=x=>(x>0?'+':'')+(100*x).toFixed(2)+' pp';
const get=(changes={})=>model.get(Object.assign([...config],changes));
const terms=()=>({annual:t('CAGR','年化收益'),dd:t('Max drawdown','最大回撤'),sharpe:t('Sharpe','夏普比率'),total:t('Total return','累计收益')});
const heading=(n,label)=>'<h2><span class="index">0'+n+'</span>'+label+'</h2>';
const stat=(value,extra)=>'<div class="stat"><strong>'+value+'</strong><span>'+extra+'</span></div>';
const key=(name,color,ref=false)=>'<span class="key '+(ref?'ref':'')+'" style="--series:'+color+'">'+name+'</span>';
const median=arr=>{const a=arr.slice().sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2};
const draws=values=>{let peak=1;return values.map(v=>{peak=Math.max(peak,v);return v/peak-1})};
const fmt=(x,metric)=>metric==='sharpe'?x.toFixed(2):pct(x,1);
function controls(){
 const labels=zh?[rule+'天数','检查间隔','投入比例','滑点 (bp)']:[rule+' window','Check every','Allocation','Slippage (bp)'];
 $('controls').innerHTML='<div class="selectors">'+choices.map((xs,i)=>`<div class="control" role="group" aria-label="${labels[i]}"><span class="label">${labels[i]}</span><div class="options">${xs.map(x=>`<button data-action="set" data-key="${i}/${x}" aria-pressed="${config[i]===x}">${x}${[t('D','日'),t('D','日'),'%',''][i]}</button>`).join('')}</div></div>`).join('')+`<button class="reset" data-action="reset">↺ ${t('Reset','重置')}</button></div>`;
}
function curve(a,b){
 const gain=mode==='return';
 $('curve').innerHTML=`<div class="top">${heading(1,t('Backtest','策略回测'))}<div class="options">
 <button data-action="view" data-key="return" aria-pressed="${gain}">${t('Return','收益')}</button>
 <button data-action="view" data-key="draw" aria-pressed="${!gain}">${t('Drawdown','回撤')}</button></div></div>
 ${stat(pct(gain?a.total:a.dd),gain?t('vs. SPY ','相对 SPY ')+pp(a.total-b.total):t('SPY low ','SPY 最大回撤 ')+pct(b.dd))}
 <div class="legend">${key(name+'  '+pct(gain?a.total:a.dd),colors('teal'))}${key(t('SPY Buy & Hold  ','SPY 买入持有  ')+pct(gain?b.total:b.dd),colors('gray'),true)}</div>
 <div class="canvas"><canvas id="plot" aria-label="${t('Use arrow keys to inspect daily closes','用左右方向键查看每日收盘')}" tabindex="0"></canvas><div id="tip" hidden></div></div>`;
 const convert=o=>gain?o.values.map(x=>x-1):draws(o.values);
 const ys=[convert(a),convert(b)],days=model.dates,n=days.length;
 const floor=Math.min(0,...ys.flat()),ceil=Math.max(0,...ys.flat());
 const step=[.01,.02,.025,.05,.1,.15,.2,.25,.3,.4,.5,1].find(v=>(ceil-floor)/v<=5.1)||Math.ceil((ceil-floor)/5);
 const lo=Math.floor(floor/step)*step,hi=Math.ceil(ceil/step)*step,span=hi-lo||1;
 const canvas=$('plot'),tip=$('tip'),ctx=canvas.getContext('2d');
 function draw(){
  const r=devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r);
  const x=i=>44+(w-55)*i/(n-1),y=v=>9+(h-37)*(hi-v)/span;
  ctx.font='11px -apple-system, sans-serif';ctx.textBaseline='middle';
  for(let i=0;i<=Math.round(span/step);i++){
   const v=lo+step*i;
   ctx.fillStyle=colors('muted');ctx.textAlign='right';ctx.fillText(pct(v,step===.025?1:0),36,y(v));
   ctx.fillStyle=colors('grid');ctx.fillRect(44,y(v),w-55,1);
  }
  ctx.fillStyle=colors('edge');ctx.fillRect(44,y(0),w-55,1);
  const marks=days.map((d,i)=>i===0||d.slice(0,4)!==days[i-1].slice(0,4)?i:-1).filter(i=>i>=0);
  ctx.fillStyle=colors('muted');
  for(const i of marks){ctx.textAlign=i===0?'left':'center';ctx.fillText(days[i].slice(0,4),x(i),h-8)}
  ctx.lineJoin='round';
  const palette=[colors('teal'),colors('gray')];
  for(const k of [1,0]){
   const path=new Path2D();ys[k].forEach((v,i)=>path[i?'lineTo':'moveTo'](x(i),y(v)));
   ctx.lineWidth=k?1.35:2;ctx.setLineDash(k?[4,4]:[]);ctx.strokeStyle=palette[k];ctx.stroke(path);
   if(!k){
    path.lineTo(x(n-1),y(0));path.lineTo(x(0),y(0));path.closePath();
    const fill=ctx.createLinearGradient(0,gain?y(hi):y(lo),0,y(0));fill.addColorStop(0,colors('teal')+'47');fill.addColorStop(1,colors('teal')+'03');ctx.fillStyle=fill;ctx.fill(path)
   }
  }
  const pos=active<0?n-1:active;
  if(active>=0){ctx.fillStyle='#7086ac';ctx.fillRect(x(pos),8,1,h-35)}
  ys.forEach((line,i)=>{ctx.beginPath();ctx.arc(x(pos),y(line[pos]),3.6,0,2*Math.PI);ctx.fillStyle=palette[i];ctx.fill()});
  tip.hidden=active<0;
  if(active>=0){
   tip.innerHTML=days[pos]+[name,'SPY'].map((l,i)=>`<div>${l}<b>${pct(ys[i][pos])}</b></div>`).join('');
   tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(pos)+(pos>n/2?-tip.offsetWidth-10:10)))+'px';
  }
 }
 canvas.onpointermove=canvas.onpointerdown=e=>{active=Math.max(0,Math.min(n-1,Math.round((e.clientX-canvas.getBoundingClientRect().left-44)/(canvas.clientWidth-55)*(n-1))));draw()};
 canvas.onpointerleave=canvas.onblur=()=>{active=-1;draw()};
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Escape'].includes(e.key))return;e.preventDefault();active=e.key==='Escape'?-1:active===-1?n-1:Math.max(0,Math.min(n-1,active+(e.key==='ArrowLeft'?-1:1)));draw()};
 observer?.disconnect();observer=new ResizeObserver(draw);observer.observe(canvas);draw();
}
let observer;
function heat(){
 const {windows,intervals}=model;
 const points=windows.flatMap(w=>intervals.map(h=>get({0:w,1:h})[metric]));
 const max=Math.max(...points),min=Math.min(...points);
 const shade=v=>{
  const z=(v-min)/(max-min||1);
  return 'color-mix(in srgb,'+(v<0&&metric!=='dd'?'var(--rose)':'var(--ice)')+' '+(dark?9+z*45:7+z*40)+'%,var(--panel))';
 };
 $('heat').innerHTML=`<div class="top">${heading(2,t('Parameter map','参数热力图'))}<select id="metric" aria-label="${t('Map metric','热力图指标')}">${Object.entries(terms()).map(([k,v])=>`<option value="${k}" ${metric===k?'selected':''}>${v}</option>`).join('')}</select></div>
 <div class="heatgrid" style="--columns:${intervals.length}"><span>${rule}</span>${intervals.map(h=>'<span>'+h+t('D','日')+'</span>').join('')}
 ${windows.map(w=>'<span>'+w+'</span>'+intervals.map(h=>{
  const v=get({0:w,1:h})[metric],label=t(rule+' '+w+' · every '+h+' sessions',w+' 日'+rule+' · 每 '+h+' 日检查')+' · '+terms()[metric]+' '+fmt(v,metric);
  return `<button data-action="cell" data-key="${w}/${h}" aria-label="${label}" title="${label}" aria-pressed="${config[0]===w&&config[1]===h}" style="--shade:${shade(v)}">${fmt(v,metric)}</button>`;
 }).join('')).join('')}</div>
 <p>${t('Rows show lookback days. Columns are review intervals. Select a cell to replay it.','行是回看天数，列是检查间隔。点击色块切换参数。')}</p>`;
}
function risk(a){
 const d=draws(a.values),bottom=Math.min(...d),low=d.indexOf(bottom),start=d.lastIndexOf(0,low),end=d.findIndex((v,i)=>i>low&&v===0);
 if(!bottom){$('risk').innerHTML=heading(3,t('Drawdown','回撤轨迹'))+stat(pct(0),t('No drawdown','区间内无回撤'));return}
 const pts=d.map((v,i)=>(400*i/(d.length-1)).toFixed(2)+','+(v/(bottom||1)*96).toFixed(1)).join(' ');
 $('risk').innerHTML=`${heading(3,t('Drawdown','回撤轨迹'))}${stat(pct(bottom),t('Trough ','谷底 ')+model.dates[low])}
 <svg class="mini" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><polygon fill="#fa93ab27" points="0,0 ${pts} 400,0"/><polyline fill="none" stroke="var(--tone)" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${pts}"/></svg>
 <p>${t('Peak ','前高 ')+(model.dates[start]||t('at inception','期初'))} · ${end<0?t('Still below peak','截至期末尚未恢复'):t('Recovered ','恢复于 ')+model.dates[end]}</p>`;
}
function friction(a){
 const vals=model.costs.map(c=>get({3:c}).total);
 const lo=Math.min(0,...vals),hi=Math.max(0,...vals),delta=hi-lo||1;
 $('friction').innerHTML=`${heading(4,t('Slippage impact','滑点影响'))}${stat(pp(vals.at(-1)-vals[0]),t('0 → 20 bp per side','单边 0 → 20 bp'))}
 <div class="bars">${vals.map((v,i)=>`<button class="barRow ${config[3]===model.costs[i]?'active':''}" data-action="set" data-key="3/${model.costs[i]}"><span>${model.costs[i]} bp</span><div class="track"><i style="margin-left:${100*(Math.min(0,v)-lo)/delta}%;width:${100*Math.abs(v)/delta}%"></i></div><b>${pct(v)}</b></button>`).join('')}</div>
 <p>${t(a.trades+' fills · cumulative return by cost assumption',a.trades+' 次成交 · 各滑点假设下的累计收益')}</p>`;
}
function timing(a){
 const sets=model.intervals.map(h=>get({1:h}).phases);
 const lo=Math.min(...sets.flat()),hi=Math.max(...sets.flat());
 const y=v=>7+86*(hi-v)/(hi-lo||1);
 $('timing').innerHTML=`${heading(5,t('Start-day sensitivity','起点敏感性'))}
 ${stat(pct(median(a.phases)),t('Median return · '+a.phases.length+(a.phases.length===1?' start':' starts'),'收益中位数 · '+a.phases.length+' 个起点'))}
 <div class="phase" style="--columns:${model.intervals.length}">${sets.map((ph,i)=>{
  const h=model.intervals[i],text=t('Range ','范围 ')+pct(Math.min(...ph))+' – '+pct(Math.max(...ph));
  return `<button data-action="set" data-key="1/${h}" class="${config[1]===h?'active':''}" title="${text}" aria-label="${h}D · ${text}"><div class="range">${ph.map((v,k)=>`<i style="top:${y(v)}%;margin-left:${(k%5-2)*4}px"></i>`).join('')}<b style="top:${y(median(ph))}%"></b></div>${h}D<br>${pct(median(ph))}</button>`;
 }).join('')}</div>
 <p>${a.phases.length===1?t('Daily checks have one start. Select another interval to compare offsets.','每日检查只有一个起点，点击其他间隔可比较起点差异。'):t('Each dot shifts the first check. Range ','每点代表一个检查起点。所选范围 ')+pct(Math.min(...a.phases))+' – '+pct(Math.max(...a.phases))}</p>`;
}
function comparison(a,b){
 const ref=model.get(base),same=base.join('/')===config.join('/');
 const rows=[[t('Selected','当前参数'),a],[t('Baseline · '+base[0]+'D / '+base[1]+'D','基线 · '+base[0]+' 日 / '+base[1]+' 日'),ref],[t('SPY Buy & Hold','SPY 买入持有'),b]];
 $('comparison').innerHTML=`<div class="summary">${heading(6,t('Same-period comparison','同期对比'))}<small>USD</small></div>
 <div class="table"><table><thead><tr>${[t('Model','模型'),terms().total,terms().annual,terms().dd,terms().sharpe,t('Fills','成交'),t('Ending value','期末净值')].map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(([name,s],i)=>i===1&&same?'':`<tr class="${i?'':'selected'}"><td>${same&&i===0?rows[1][0]:name}</td><td>${pct(s.total)}</td><td>${pct(s.annual)}</td><td>${pct(s.dd)}</td><td>${s.sharpe.toFixed(2)}</td><td>${s.trades}</td><td>${money(model.cap*(1+s.total))}</td></tr>`).join('')}</tbody></table></div>`;
}
function render(){
 active=-1;
 $('eyebrow').textContent=t('Fixed sample  /  Backtest','固定样本  /  历史回测');
 const count=choices.reduce((n,list)=>n*list.length,1);
 $('subtitle').textContent=model.dates[0]+' – '+model.dates.at(-1)+'   ·   '+money(model.cap)+'   ·   '+count+t(' parameter sets',' 组参数');
 $('how').textContent=t('Assumptions and limitations','计算方法与局限');
 const source=id===original.id?'Yahoo Finance':'Alpaca SIP';
 $('notes').textContent=source+t(' adjusted daily data. The selected window uses prior closes. Orders fill at the next open. Entry size is the allocation times the lesser of cash and initial capital. No rebalancing. Slippage applies to each side (1 bp = 0.01%). The comparison uses the full SPY budget with the selected slippage and the fixed strategy baseline at 100% allocation and 5 bp. For the start-day test the first check is delayed by 0 to interval minus one sessions. Sharpe assumes 252 sessions and zero cash yield. Taxes and commissions excluded. In-sample results can overfit.',' 复权日线。所选窗口只使用此前的收盘数据，按下一交易日开盘价成交。每次按可用现金与初始本金中的较小值乘投入比例建仓，期间不再平衡。滑点按单边计算，1 bp 等于 0.01%。同期 SPY 按所选滑点全额买入，策略基线固定为 100% 投入、单边 5 bp。首次检查从期初依次延迟到间隔减 1 个交易日。夏普采用 252 个交易日和零无风险利率，不含税费与佣金。样本内比较存在过拟合风险。');
 const a=get(),b=model.benchmark(config[3]);
 controls();curve(a,b);heat();risk(a);friction(a);timing(a);comparison(a,b)
}
root.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;

 const {action,key}=button.dataset;
 const [i,x]=(key||'').split('/').map(Number);
 if(action==='reset'){config=base.slice();metric='annual';mode='return'}
 if(action==='set')config[i]=x;
 if(action==='cell'){config[0]=i;config[1]=x}
 if(action==='view')mode=key;
 const parent=button.closest('[id]').id;remember();
 render();
 const next=Array.from($(parent).querySelectorAll('button')).find(b=>b.dataset.action===action&&b.dataset.key===key);
 next?.focus({preventScroll:true});
});
root.addEventListener('change',e=>{if(e.target.id==='metric'){metric=e.target.value;remember();heat();$('metric').focus({preventScroll:true})}});
if(!state&&saved)remember();
render();
return {disconnect:()=>observer?.disconnect(),matches:(next,cn,color,query)=>id===next&&cn===zh&&color===theme&&query===state};
}
return {open,close};
})();
