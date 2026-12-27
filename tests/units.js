// Units: supervisor status/type menus and the personnel tooltip. Usage: NODE_PATH=$(npm root -g) node tests/units.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:660,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.click('#c1-shell .c1-fk:nth-child(3)');await p.waitForTimeout(350);
const rows=()=>p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-r')].map(r=>[...r.children].map(c=>c.textContent)));
let r=await rows();
ok((await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-r .c1-uc>b')].map(b=>b.textContent))).join()==='2A20-W3,1L40-W3,2A3-W3,1A63-W3,1K9-W3','rows sorted Command, Supervisor, Patrol, Specialized');
ok(r[1][1]==='Kod 6 Adam'&&r[1][2]==='Supervisor'&&r[4][1]==='Desteğe Yöneliyor'&&r[4][2]==='Specialized','plain rows: statuses and types with dictionary name');
ok(await p.evaluate(()=>{const c=document.querySelectorAll('#c1-pg .c1-r .c1-uc')[3],b=c.querySelector('b').getBoundingClientRect(),n=c.querySelector('.c1-ns').getBoundingClientRect();return n.top>=b.bottom-1&&Math.abs(n.left-b.left)<2&&c.querySelector('.c1-ns').textContent==='P. Rossi, Y. Nunez, Y. Montanez'&&parseFloat(getComputedStyle(c.querySelector('.c1-pn')).fontSize)<parseFloat(getComputedStyle(c.querySelector('b')).fontSize)}),'two-line unit cell: callsign on top, smaller officer names below');
ok(await p.evaluate(()=>document.querySelectorAll('#c1-pg .c1-r:nth-child(1) .c1-dd').length)===2,'supervisor row: status + type dropdowns');
ok(await p.evaluate(()=>document.querySelectorAll('#c1-pg .c1-r:nth-child(2) .c1-dd').length)===0,'plain row: text only');
ok(r[2][1]==='Müsait'&&r[2][2]==='Patrol','plain row: status and type text');
ok((await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-thead>div')].map(d=>d.textContent).join('|')))==='Birim|Durum|Tür|Konum||','header has Tür column');
// status dropdown
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=0');await p.waitForTimeout(250);
const opts=await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-ddm button')].map(b=>b.textContent));
ok(opts.join('|')==='Müsait|Müsait Değil|Kod 6|Kod 6 Adam|TAC|Desteğe Yöneliyor','status menu shows dictionary name for the original options');
ok(await p.evaluate(()=>!!document.querySelector('#roster-tab .roster-status-dropdown .dropdown-menu-custom.show')),'original status menu opened');
const mb=await p.evaluate(()=>{const m=document.querySelector('#c1-pg .c1-ddm').getBoundingClientRect(),g=document.querySelector('#c1-pg').getBoundingClientRect(),d=document.querySelector('#c1-pg .c1-r:nth-child(1) .c1-dd').getBoundingClientRect();return {in:m.left>=g.left&&m.right<=g.right&&m.bottom<=g.bottom,below:Math.abs(m.top-d.bottom)<3,left:Math.abs(m.left-d.left)<3}});
ok(mb.in&&mb.below&&mb.left,'menu sits under its button, inside the page');
await p.click('#c1-pg .c1-ddm button:nth-child(3)');await p.waitForTimeout(350);
ok(await p.evaluate(()=>window.__rstatus)==='Code 6','choosing Kod 6 clicks the original item (Code 6)');
ok(!(await p.evaluate(()=>!!document.querySelector('#c1-pg .c1-ddm'))),'our menu closed');
ok((await rows())[0][1]==='Kod 6','row shows the new status as Kod 6');
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=0');await p.waitForTimeout(250);
await p.click('#c1-pg .c1-ddm button:nth-child(5)');await p.waitForTimeout(350);
ok(await p.evaluate(()=>window.__rstatus)==="TAC'ta"&&(await rows())[0][1]==='TAC',"TAC sends TAC'ta and shows TAC");
// type dropdown, then outside click closes both
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=1');await p.waitForTimeout(250);
ok((await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-ddm button')].map(b=>b.textContent).join('|')))==='Patrol|Command Staff|Supervisor|Specialized','type menu shows dictionary name for the original options');
await p.mouse.click(300,880);await p.waitForTimeout(150);
ok(!(await p.evaluate(()=>!!document.querySelector('#c1-pg .c1-ddm')))&&!(await p.evaluate(()=>!!document.querySelector('#roster-tab .roster-type-dropdown .dropdown-menu-custom.show'))),'outside click closes ours and the original');
ok(await p.evaluate(()=>window.__rtype)===undefined,'no type change without a choice');
ok((await rows())[0][2]==='Command Staff','supervisor row: type button shows Command Staff for Komuta Kademesi');
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=1');await p.waitForTimeout(250);
await p.click('#c1-pg .c1-ddm button:nth-child(3)');await p.waitForTimeout(350);
ok(await p.evaluate(()=>window.__rtype)==='Amir','choosing Supervisor sends the original value (Amir)');
ok((await rows())[0][2]==='Supervisor','row shows Supervisor after the change');
// untrusted click does nothing
await p.evaluate(()=>document.querySelector('#c1-pg .c1-r:nth-child(1) .c1-dd').click());await p.waitForTimeout(250);
ok(!(await p.evaluate(()=>!!document.querySelector('#roster-tab .roster-status-dropdown .dropdown-menu-custom.show'))),'untrusted click does not open the original');
// personnel tip
await p.hover('#c1-pg .c1-r:nth-child(1) .c1-pn >> nth=1');await p.waitForTimeout(250);
const tip=await p.evaluate(()=>{const t=document.querySelector('#c1-pg .c1-tip');return t&&t.textContent});
ok(tip==='Police Officer IIY. NunezAra','tip shows rank, name and call button');
ok(await p.evaluate(()=>document.querySelectorAll('#roster-tab .personnel-name-wrapper')[2].classList.contains('tip-active')),'original tip opened');
await p.hover('#c1-pg .c1-tip .c1-call');await p.waitForTimeout(300);
ok(await p.evaluate(()=>!!document.querySelector('#c1-pg .c1-tip')),'tip stays while moving onto it');
await p.screenshot({path:path.join(__dirname,'pg-units-tip.png')});
await p.click('#c1-pg .c1-tip .c1-call');await p.waitForTimeout(150);
ok(await p.evaluate(()=>window.__call)==='Y. Nunez','call presses the original button');
ok(!(await p.evaluate(()=>{const t=document.querySelector('#c1-pg .c1-tip');return !!t&&t.textContent.includes('Y. Nunez')}))&&!(await p.evaluate(()=>document.querySelectorAll('#roster-tab .personnel-name-wrapper')[2].classList.contains('tip-active'))),'tip and original tip closed after call');
await p.hover('#c1-pg .c1-r:nth-child(3) .c1-pn');await p.waitForTimeout(250);
ok((await p.evaluate(()=>document.querySelector('#c1-pg .c1-tip').textContent)).includes('J. Walker'),'tip on another unit');
await p.mouse.move(300,900);await p.waitForTimeout(400);
ok(!(await p.evaluate(()=>!!document.querySelector('#c1-pg .c1-tip')))&&!(await p.evaluate(()=>document.querySelector('#roster-tab .personnel-name-wrapper').classList.contains('tip-active'))),'leaving closes ours and the original tip');
await p.click('#c1-pg .c1-r:nth-child(1) .c1-dd >> nth=0');await p.waitForTimeout(250);
await p.screenshot({path:path.join(__dirname,'pg-units-dd.png')});
// rows are cached: one changed outside the page must be read again when it comes back
await p.evaluate(()=>{const r=__store['roster-tab'].querySelector('.roster-row'),par=r.parentNode,nx=r.nextSibling;r.remove();window.__put=()=>{r.querySelector('.roster-location').textContent='Paleto Bay';par.insertBefore(r,nx)}});
await p.waitForTimeout(100);await p.evaluate(()=>__put());await p.waitForTimeout(100);
ok((await p.innerText('#c1-pg')).includes('Paleto Bay'),'a row changed outside the page is read again');
ok(errs.length===0,'no page errors '+errs.join(';'));
await b.close();process.exit(fail?1:0)})();
