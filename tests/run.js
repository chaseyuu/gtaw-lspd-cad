// Runs the page side of the plugin against a stand-in CAD DOM. Usage: NODE_PATH=$(npm root -g) node tests/run.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:700,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
const bg0=await p.evaluate(()=>getComputedStyle(document.querySelector('.header-bar')).backgroundColor);
const js=W('c1.js'),css=W('c1.css');
const res=await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"skin"};'+js);return __c1.install(css)},[js,css]);
ok(res==='ok','install returns ok ('+res+')');
const ev=(await p.evaluate(()=>__c1.drain())).split('\n').map(x=>JSON.parse(x)).find(e=>e.k==='ready');
ok(ev.k==='ready'&&ev.d.ok&&ev.d.theme==='theme-winxp','ready event with theme: '+JSON.stringify(ev.d.theme));
ok(ev.d.roles.includes('nav-avail')&&ev.d.roles.includes('nav-stolen')&&ev.d.roles.includes('tab-units'),'roles tagged: '+ev.d.roles.length);
ok(await p.evaluate(()=>document.querySelector('.pcad-root').classList.contains('c1-on')),'c1-on set');
const bg1=await p.evaluate(()=>getComputedStyle(document.querySelector('.header-bar')).backgroundImage);
ok(/gradient/.test(bg1),'skin overrides the original theme');
await p.screenshot({path:path.join(__dirname,'skin.png')});
// bridge: synthetic events are refused, a real click is passed through
await p.evaluate(()=>{window.__hits=0;document.getElementById('b-unavail').addEventListener('click',()=>window.__hits++);
 window.__r=[];document.getElementById('cs').addEventListener('click',e=>__r.push(__c1.bridge.press('nav-unavail',e)))});
ok(await p.evaluate(()=>__c1.bridge.press('nav-unavail',new MouseEvent('click'))===false),'untrusted event refused');
ok(await p.evaluate(()=>__c1.bridge.press('nav-unavail',null)===false),'missing event refused');
await p.click('#cs');
ok((await p.evaluate(()=>[window.__hits,__r[0]])).join()==='1,true','trusted click reaches the original button');
// compat failure: drop a required element -> skin must not apply
await p.evaluate(()=>document.querySelector('.bottom-tabs').remove());
await p.waitForTimeout(400);
ok(!(await p.evaluate(()=>document.querySelector('.pcad-root').classList.contains('c1-on'))),'compat failure removes c1-on');
await p.evaluate(()=>{const d=document.createElement('div');d.className='bottom-tabs';document.querySelector('.callout-interface').appendChild(d)});
await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('.pcad-root').classList.contains('c1-on')),'recovers when the element returns');
// reinstall replaces, uninstall restores
const res2=await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"skin"};'+js);return __c1.install(css)},[js,css]);
ok(res2==='ok'&&(await p.evaluate(()=>document.querySelectorAll('#c1-style').length))===1,'reinstall keeps a single style tag');
await p.evaluate(()=>__c1.uninstall('off'));
const left=await p.evaluate(()=>[document.querySelectorAll('[data-c1]').length,!!document.getElementById('c1-style'),document.querySelector('.pcad-root').classList.contains('c1-on')]);
ok(left.join()==='0,false,false','uninstall leaves no trace');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.header-bar')).backgroundColor)===bg0,'original look restored');
ok(errs.length===0,'no page errors '+errs.join('|'));
await b.close();process.exit(fail?1:0)})()
