// The call box, next to the stand-in CAD. Usage: NODE_PATH=$(npm root -g) node tests/callhud.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const LONG='Evime hırsız girmiş, arka camı kırmış ve içeride hâlâ olabilir. Siyah kapüşonlu, orta boylu bir erkek; elinde levye vardı.';
const HUD='<div class="hud-wrapper" style="position:fixed;right:8px;top:200px;width:268px;z-index:99999">'+
 '<div class="hud-header"><div class="hud-header-inner"><span class="hud-call-id">#25384</span><div class="hud-description">'+LONG+'</div></div>'+
 '<button class="hud-minimize-btn" onclick="this.closest(\'.hud-wrapper\').classList.toggle(\'minimized\')">m</button><button class="hud-close-btn" onclick="window.hudClosed=true">x</button></div>'+
 '<div class="hud-body"><span class="hud-location">2309 Jamestown Street</span><span class="hu-callsign">2L91</span><span class="hu-callsign">2G30</span><div class="hud-log-list"></div></div></div>';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:980,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"auto"};'+js);window.css=css;return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.evaluate(h=>document.body.insertAdjacentHTML('beforeend',h),HUD);
await p.waitForTimeout(500);
const text=()=>p.innerText('.c1-hud');
ok((await text()).includes('Active Incident: #25384'),'title and number');
ok((await text()).includes('2L91, 2G30')&&(await text()).includes('2309 Jamestown Street'),'units and location');
ok((await text()).includes('None'),'no comments says so');
ok(!(await p.isVisible('.hud-header'))&&(await p.evaluate(()=>document.querySelector('.hud-description').getClientRects().length))===0,'original content not displayed');
ok(!(await p.evaluate(()=>document.querySelector('.c1-hud').classList.contains('c1-hud-night'))),'day by default');
await p.click('#c1-shell .c1-theme');
ok(await p.evaluate(()=>document.querySelector('.c1-hud').classList.contains('c1-hud-night')),'follows the night switch at once');
await p.evaluate(()=>__c1.setLang('tr'));
ok((await text()).includes('Aktif Çağrı: #25384')&&(await text()).includes('Bulunmuyor'),'follows the language');
const h=()=>p.evaluate(()=>document.querySelector('.c1-hud').offsetHeight);const h0=await h();
await p.click('.c1-hud-more');const h1=await h();
ok(h1>h0,'long line opens');
await p.evaluate(()=>document.querySelector('.hud-log-list').insertAdjacentHTML('beforeend','<div class="hl-entry"><span>21:51</span><span>2L91: (( Test ))</span></div>'));
await p.waitForTimeout(100);
ok((await text()).includes('21:51 2L91: (( Test ))')&&(await p.locator('.c1-hud-clip').count())===0,'new comment shown, open line stays open');
await p.click('.c1-hud-btn >> nth=0');
ok(!(await p.isVisible('.c1-hud-body')),'minimize presses the original button');
await p.click('.c1-hud-btn >> nth=1');
ok(await p.evaluate(()=>window.hudClosed===true),'close presses the original button');
await p.evaluate(()=>{window.hudClosed=false;document.querySelector('.c1-hud-x').click()});
ok(!(await p.evaluate(()=>window.hudClosed)),'a scripted click does nothing');
await p.evaluate(h=>{document.querySelector('.hud-wrapper').remove();document.body.insertAdjacentHTML('beforeend',h)},HUD);
await p.waitForTimeout(500);
ok(await p.locator('.c1-hud').count()===1,'a new call gets a box');
ok(await p.evaluate(async h=>{document.querySelector('.hud-wrapper').remove();const d=document.createElement('div');d.innerHTML=h;document.body.appendChild(d);
  return new Promise(r=>requestAnimationFrame(()=>r(!!document.querySelector('.c1-hud'))))},HUD),'the box is in place before the first paint');
await p.screenshot({path:path.join(__dirname,'callhud.png')});
await p.evaluate(()=>__c1.uninstall('off'));
ok(await p.locator('.c1-hud').count()===0&&await p.isVisible('.hud-header'),'uninstall gives the original back');
ok(errs.length===0,'no page errors '+errs.join('; '));
await b.close();process.exit(fail?1:0)})();
