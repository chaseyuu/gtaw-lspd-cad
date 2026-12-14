// Load test: the game's UI page carries thousands of elements and the CAD updates often. The cost of every update is measured.
// Usage: NODE_PATH=$(npm root -g) node tests/perf.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:660,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(()=>{ // game UI: 4000 elements; Units: 40 units
  const ui=document.createElement('div');ui.id='game-ui';for(let i=0;i<400;i++){const d=document.createElement('div');d.innerHTML='<span>a</span><span>b</span><div><i>c</i><b>d</b><span>e</span></div><p>f</p><em>g</em>';ui.appendChild(d)}document.body.appendChild(ui);
  const list=__store['roster-tab'].querySelector('#roster-list'),tpl=list.querySelector('.roster-row');
  for(let i=0;i<35;i++){const r=tpl.cloneNode(true);r.querySelector('.roster-callsign > div').textContent='3A'+(10+i)+' (Devriye)';list.appendChild(r)}});
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.click('#c1-shell .c1-fk:nth-child(3)');await p.waitForTimeout(400);
const cs=await p.evaluate(()=>[...document.querySelectorAll('#c1-shell .c1-uc>b')].map(b=>b.textContent).filter(t=>/^3A10/.test(t)));
ok(cs[0]==='3A10 (Patrol)','callsign type in parentheses shows dictionary name ('+cs[0]+')');
// 1) the game UI changes every frame (like a speedometer): a change that does not touch the CAD must cause no work
const uiRun=await p.evaluate(()=>new Promise(res=>{const a0=__c1.stats.applies;let n=0;const s=document.querySelector('#game-ui span');
  (function step(){s.textContent=String(n);const x=document.createElement('i');document.getElementById('game-ui').appendChild(x);x.remove();if(++n<120)requestAnimationFrame(step);else setTimeout(()=>res(__c1.stats.applies-a0),200)})()}));
ok(uiRun===0,'game UI updates outside the CAD trigger no work ('+uiRun+' applies for 120 frames)');
// 2) a unit's status changes in the CAD: duration of a single update
const cost=await p.evaluate(()=>new Promise(res=>{const st=[...__store['roster-tab'].querySelectorAll('.roster-status')];let n=0,t=[];
  (function step(){const t0=performance.now();st[n%st.length].textContent=n%2?'Müsait':'Code 6';
    Promise.resolve().then(()=>{}); requestAnimationFrame(()=>{t.push(performance.now()-t0);if(++n<60)setTimeout(step,20);else res(t)})})()}));
cost.sort((a,b)=>a-b);const med=cost[cost.length>>1],p95=cost[Math.floor(cost.length*.95)];
console.log('INFO roster update → next frame: median '+med.toFixed(2)+' ms, p95 '+p95.toFixed(2)+' ms');
const ap=await p.evaluate(()=>{const t0=performance.now();for(let i=0;i<50;i++)__c1.__applyForTest(true);return (performance.now()-t0)/50});
console.log('INFO one full apply: '+ap.toFixed(3)+' ms');
ok(ap<2,'one apply under 2 ms with 40 units and a 4000-node game UI ('+ap.toFixed(3)+' ms)');
// 3) many CAD changes within one frame are batched into a single job
const burst=await p.evaluate(()=>new Promise(res=>{const a0=__c1.stats.applies;const st=[...__store['roster-tab'].querySelectorAll('.roster-status')];
  let k=0;(function step(){for(let i=0;i<10;i++){setTimeout(()=>{st[(k++)%st.length].textContent='X'+k},0)}requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>res(__c1.stats.applies-a0),50)))})()}));
ok(burst<=3,'10 CAD changes in one frame are handled together ('+burst+' applies)');
// 4) when one unit changes only its row is refreshed; other rows stay the same elements, an open menu stays open
const keyed=await p.evaluate(()=>new Promise(res=>{const rs=[...document.querySelectorAll('#c1-pg .c1-r')];
  const row=[...__store['roster-tab'].querySelectorAll('.roster-row')].find(r=>/^3A12/.test(r.querySelector('.roster-callsign > div').textContent));
  row.querySelector('.roster-location').firstChild.nodeValue='Vespucci'; // like React: text node only
  requestAnimationFrame(()=>{const now=[...document.querySelectorAll('#c1-pg .c1-r')];const changed=now.filter((r,i)=>r!==rs[i]);
    res({n:changed.length,txt:changed[0]&&changed[0].textContent})})}));
ok(keyed.n===1&&/Vespucci/.test(keyed.txt),'text-only change in one unit rebuilds just that row ('+keyed.n+' rows)');
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=0');await p.waitForTimeout(250);
await p.evaluate(()=>{const row=[...__store['roster-tab'].querySelectorAll('.roster-row')].find(r=>/^3A13/.test(r.querySelector('.roster-callsign > div').textContent));row.querySelector('.roster-location').textContent='Rockford'});
await p.waitForTimeout(100);
ok(await p.evaluate(()=>!!document.querySelector('#c1-pg .c1-ddm')),'open status menu survives a change in another unit');
await p.mouse.click(5,5);await p.waitForTimeout(100);
// 5) a title change does not make the list page re-read
const hdr=await p.evaluate(()=>new Promise(res=>{const qa=Element.prototype.querySelectorAll;let n=0;Element.prototype.querySelectorAll=function(s){if(/roster-row/.test(s))n++;return qa.call(this,s)};
  document.querySelector('.header-title').textContent='Birim: 2A80 (Amir)';
  requestAnimationFrame(()=>{Element.prototype.querySelectorAll=qa;res({n,who:document.querySelector('#c1-shell .c1-who').textContent})})}));
ok(hdr.n===0&&/\(Supervisor\)/.test(hdr.who),'header-only change updates the header without re-reading the unit list ('+hdr.n+' scans, '+hdr.who+')');
// 6) hidden original content takes no part in layout; dialogs stay visible
const hid=await p.evaluate(()=>{const t=document.getElementById('roster-tab');return {x:[...t.children].every(c=>c.hasAttribute('data-c1x')||c.classList.contains('modal-overlay')),d:getComputedStyle(t.firstElementChild).display}});
ok(hid.x&&hid.d==='none','original tab content is display:none while our page shows');
ok(errs.length===0,'no page errors '+errs.join(';'));
await b.close();process.exit(fail?1:0)})();
