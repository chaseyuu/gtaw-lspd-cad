// First-paint test: when the CAD (or a dialog) is added to the DOM, our view must be ready before the
// browser draws the first frame. A requestAnimationFrame callback runs right before painting.
// Usage: NODE_PATH=$(npm root -g) node tests/flash.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:660,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.waitForTimeout(400);
// 1) the CAD closes and reopens (React unmounts and remounts the root)
const r1=await p.evaluate(()=>new Promise(res=>{
  const ui=document.querySelector('.callout-interface'),par=ui.parentNode,root=document.querySelector('.pcad-root');par.removeChild(ui);
  const sh=ui.querySelector('#c1-shell');if(sh)sh.remove();ui.querySelectorAll('[data-c1]').forEach(e=>e.removeAttribute('data-c1'));
  requestAnimationFrame(()=>setTimeout(()=>{root.classList.remove('c1-on','c1-shell-on','c1-pg');par.appendChild(ui);
    requestAnimationFrame(()=>res({on:document.querySelector('.pcad-root').classList.contains('c1-on'),shell:!!document.querySelector('#c1-shell'),page:document.querySelector('.pcad-root').classList.contains('c1-pg')}));
  },0));
}));
ok(r1.on&&r1.shell&&r1.page,'CAD reopened: skin, frame and page ready before the first paint '+JSON.stringify(r1));
// 2) an incident dialog is added
await p.click('#c1-shell .c1-fk:nth-child(2)');await p.waitForTimeout(400);
const r2=await p.evaluate(()=>new Promise(res=>{
  const mo=document.getElementById('mo'),par=mo.parentNode;par.removeChild(mo);mo.querySelectorAll('[data-c1l],[data-c1d]').forEach(e=>{e.removeAttribute('data-c1l');e.removeAttribute('data-c1d')});mo.querySelector('.modal-content')&&mo.querySelector('.modal-content').removeAttribute('data-c1d');mo.style.display='flex';
  requestAnimationFrame(()=>setTimeout(()=>{par.appendChild(mo);
    requestAnimationFrame(()=>{const m=mo.querySelector('.modal-content');res({d:m&&m.getAttribute('data-c1d'),h3:(mo.querySelector('.modal-header h3')||{}).getAttribute&&mo.querySelector('.modal-header h3').getAttribute('data-c1l')})});
  },0));
}));
ok(r2.d==='incident'&&/^Çağrı/.test(r2.h3||''),'incident dialog styled and relabelled before the first paint '+JSON.stringify(r2));
// 3) tab switch: the new page must be drawn in the first frame
const r4=await p.evaluate(()=>new Promise(res=>{
  // the original tab button is pressed directly (as React does in the game)
  const t=[...document.querySelectorAll('[data-c1^="tab-"]')].find(x=>x.getAttribute('data-c1')==='tab-bolo');t.click();
  requestAnimationFrame(()=>res(document.querySelector('#c1-pg .c1-tab')&&document.querySelector('#c1-pg .c1-tab').textContent));
}));
ok(r4==='Bildiriler','tab switch: new page drawn in the same frame ('+r4+')');
// 4) does not loop under very frequent changes
const n0=await p.evaluate(()=>__c1.stats.applies);
await p.evaluate(()=>new Promise(res=>{let i=0;(function step(){const s=document.querySelector('.status-badge');s.classList.toggle('x');if(++i<60)setTimeout(step,5);else setTimeout(res,300)})()}));
const n1=await p.evaluate(()=>__c1.stats.applies);
ok(n1-n0<=70,'busy CAD: applies stay bounded ('+(n1-n0)+' for 60 changes)');
const idle0=await p.evaluate(()=>__c1.stats.applies);await p.waitForTimeout(500);const idle1=await p.evaluate(()=>__c1.stats.applies);
ok(idle1===idle0,'idle: no self-triggered applies ('+(idle1-idle0)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
await b.close();process.exit(fail?1:0)})();
