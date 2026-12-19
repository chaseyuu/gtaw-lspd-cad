// Shell mode against the stand-in CAD. Usage: NODE_PATH=$(npm root -g) node tests/shell.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:660,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
const bg0=await p.evaluate(()=>getComputedStyle(document.querySelector('.callout-interface')).display);
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.waitForTimeout(400);
ok(await p.evaluate(()=>!!document.getElementById('c1-shell')),'shell mounted');
ok(await p.evaluate(()=>document.querySelectorAll('#c1-shell .c1-fk').length)===9,'9 strip buttons');
ok((await p.evaluate(()=>document.querySelector('#c1-shell .c1-who').textContent))==='Çağrı Arayüzü: 2A3-W3','who text (existing suffix kept)');
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-login').dataset.on)==='1','login on');
// watch suffix on our own call sign
{const who=async(cs,watch,wtag)=>p.evaluate(([cs,watch,wtag])=>{localStorage.setItem('c1.watch',watch);localStorage.setItem('c1.wtag',wtag);
  __c1.setPref('watch',watch);__c1.setPref('wtag',wtag);document.querySelector('.header-title').textContent='Çağrı Arayüzü: '+cs;__c1.__applyForTest(true);
  return document.querySelector('#c1-shell .c1-who').textContent.replace('Çağrı Arayüzü: ','')},[cs,watch,wtag]);
const clock=(await who('2A3','auto','1')).slice(-3);ok(clock==='-W2'||clock==='-W3','2A3 follows the clock ('+clock+')');
ok(await who('2G5','auto','1')==='2G5-W5'&&await who('14GL2','auto','1')==='14GL2-W5','G and GL are watch 5');
ok(await who('3FB1','auto','1')==='3FB1-W6'&&await who('28FBL7','auto','1')==='28FBL7-W6','FB and FBL are watch 6');
ok(await who('1K9','auto','1')==='1K9'&&await who('AIR1','auto','1')==='AIR1'&&await who('29A1','auto','1')==='29A1'&&await who('0A1','auto','1')==='0A1','no suffix for K, AIR or divisions outside 1-28');
ok((await who('5S2','auto','1')).startsWith('5S2-W')&&(await who('7SL1','auto','1')).startsWith('7SL1-W'),'S and SL get a suffix');
ok(await who('12XL4','4','1')==='12XL4-W4'&&await who('2G5','7','1')==='2G5-W7','a watch picked in settings wins');
ok(await who('1K9','4','1')==='1K9','a picked watch still skips K units');
ok(await who('2A3','4','0')==='2A3','suffix off');
ok(await who('2A3-W3','2','1')==='2A3-W3','an existing suffix is kept');
await who('2A3-W3','auto','1');}
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-fk.on span')?.textContent)==='Müsait','status Müsait marked on');
await p.screenshot({path:path.join(__dirname,'shell-home.png')});
const txt0=sel=>p.evaluate(s=>document.querySelector(s).textContent.trim(),sel);
// day / night switch in the info row
{const night=()=>p.evaluate(()=>document.querySelector('.c1-on').classList.contains('c1-night'));
ok(!(await night())&&(await txt0('#c1-shell .c1-theme'))==='Gündüz','day mode by default, button says Gündüz');
await p.click('#c1-shell .c1-theme');await p.waitForTimeout(300);
ok((await night())&&(await txt0('#c1-shell .c1-theme'))==='Gece'&&await p.evaluate(()=>localStorage.getItem('c1.night'))==='1','click switches to night, button says Gece, choice kept');
await p.click('#c1-shell .c1-theme');await p.waitForTimeout(300);
ok(!(await night())&&(await txt0('#c1-shell .c1-theme'))==='Gündüz'&&await p.evaluate(()=>localStorage.getItem('c1.night'))==='0','click again switches back to day');}

// open Calls through our strip -> original tab button is pressed
await p.click('#c1-shell .c1-fk:nth-child(2)');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('.pcad-root').classList.contains('c1-pg')),'incidents view active');
ok(await p.evaluate(()=>document.querySelectorAll('#c1-pg .c1-r').length)===3,'3 rows rendered from original table');
ok(await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-r')].map(r=>r.dataset.p).join())==='2,1,3','priorities 2,1,3 mapped');
ok(await p.evaluate(()=>document.querySelector('#c1-pg .c1-r>div:nth-child(2)').textContent)==='7:41 PM','time only, AM/PM');
ok(await p.evaluate(()=>document.querySelector('#c1-pg .c1-r>div:nth-child(4)').textContent)==='Hawick Avenue...','status cut at 14 + ...');
await p.screenshot({path:path.join(__dirname,'shell-inc.png')});
await p.click('#c1-pg .c1-r:nth-child(1) .c1-btn');
ok(await p.evaluate(()=>[window.__respHit||0,window.__rowHit||0].join())==='1,0','R presses the original respond button only');
await p.click('#c1-pg .c1-r:nth-child(2)');
ok(await p.evaluate(()=>window.__rowHit)===1,'row click reaches the original row');
const mo=await p.evaluate(()=>{const o=document.getElementById('mo'),c=o.querySelector('.modal-content'),r=c.getBoundingClientRect(),cs=getComputedStyle(o);return {vis:getComputedStyle(c).visibility,w:r.width,bg:cs.backgroundColor,box:getComputedStyle(c).backgroundColor}});
ok(mo.vis==='visible'&&mo.w>100,'original modal stays visible while our page is active');
ok(/^rgba\(0, 0, 0, 0\.\d+\)$/.test(mo.bg),'modal overlay keeps a dark see-through backdrop ('+mo.bg+')');
ok(await p.evaluate(()=>{const r=document.querySelector('#c1-pg .c1-r');return r.scrollWidth<=r.clientWidth+1&&r.getBoundingClientRect().height<40}),'rows stay on one line');
// game UI changes outside the CAD must not wake us up
await p.waitForTimeout(500);const a0=await p.evaluate(()=>__c1.stats.applies);
await p.evaluate(()=>{const d=document.createElement('div');document.body.appendChild(d);for(let i=0;i<50;i++){d.className='spd'+i;d.textContent=i}});
await p.waitForTimeout(400);
{const a=await p.evaluate(()=>__c1.stats.applies);ok(a-a0<=1,'game UI changes outside the CAD are ignored ('+a0+'->'+a+')');}
const a1=await p.evaluate(()=>__c1.stats.applies);
await p.evaluate(()=>{const d=document.body.lastChild;for(let i=0;i<50;i++){d.className='spd'+i;d.textContent=String(i)}});
await p.waitForTimeout(400);
ok(await p.evaluate(()=>__c1.stats.applies)===a1,'class/text churn outside the CAD costs nothing');
// no render loop: shell DOM must be stable
const n0=await p.evaluate(()=>document.getElementById('c1-pg').children.length);await p.waitForTimeout(600);
ok(await p.evaluate(()=>document.getElementById('c1-pg').children.length)===n0,'stable (no render loop)');
await p.evaluate(()=>__c1.uninstall('off'));
ok(await p.evaluate(()=>!document.getElementById('c1-shell')&&!document.querySelector('.c1-shell-on')&&!document.querySelector('[data-c1]')),'uninstall removes shell');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.callout-interface')).display)===bg0,'original layout back');
ok(errs.length===0,'no page errors '+errs.join('|'));
await b.close();process.exit(fail?1:0)})()
