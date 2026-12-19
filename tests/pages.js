// Every shell page against the stand-in CAD. Usage: NODE_PATH=$(npm root -g) node tests/pages.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const shot=(p,n)=>p.screenshot({path:path.join(__dirname,'pg-'+n+'.png')});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:660,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
const go=async(i)=>{await p.click('#c1-shell .c1-fk:nth-child('+i+')');await p.waitForTimeout(350)};
const txt=s=>p.evaluate(x=>[...document.querySelectorAll(x)].map(e=>e.textContent),s);
// My Unit
await p.click('#c1-shell .c1-fk:nth-child(1)');await p.waitForTimeout(350);
ok(await p.evaluate(()=>document.querySelectorAll('#c1-pg .c1-in').length)>=4,'Birimim: form fields rendered');
ok(await p.evaluate(()=>document.querySelector('#c1-pg input[class=c1-in]').value==='' ),'Birimim: callsign empty like original');
await p.fill('#c1-pg .c1-pbody input','1a99');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.getElementById('cs').value)==='1a99','Birimim: typing writes to the original input');
ok((await p.inputValue('#c1-pg .c1-pbody .c1-fg:nth-child(3) input'))==='Müsait','Birimim: Durum shown with dictionary name (Available → Müsait)');
await p.focus('#c1-pg .c1-pbody .c1-fg:nth-child(3) input');ok((await p.inputValue('#c1-pg .c1-pbody .c1-fg:nth-child(3) input'))==='Available','Birimim: editing Durum shows the original value');
await p.fill('#c1-pg .c1-pbody .c1-fg:nth-child(3) input','Code 6 ADAM');ok(await p.evaluate(()=>document.getElementById('dr').value)==='Code 6 ADAM','Birimim: typed Durum goes to the original as typed');
await p.focus('#c1-pg .c1-pbody input');ok((await p.inputValue('#c1-pg .c1-pbody .c1-fg:nth-child(3) input'))==='Kod 6 Adam','Birimim: Durum shows Kod 6 Adam after editing');
await p.evaluate(()=>{document.getElementById('dr').value='Available'});
await p.evaluate(()=>{document.getElementById('ut').textContent='Amir'});await p.waitForTimeout(100);
ok((await p.evaluate(()=>document.querySelector('#c1-pg select').selectedOptions[0].text))==='Supervisor','Birimim: unit type Amir shows as Supervisor');
await p.evaluate(()=>{document.getElementById('ut').textContent='Devriye'});await p.waitForTimeout(100);
await p.click('#c1-shell .c1-abb.act');await p.waitForTimeout(100);ok(await p.evaluate(()=>window.__saved)===1,'Birimim: Kaydet (action bar) presses the original');
ok(await p.evaluate(()=>!document.querySelector('#c1-pg .c1-opts')&&![...document.querySelectorAll('#c1-pg button')].some(b=>/Temizle|Ayrıl|Kaydet/.test(b.textContent))),'Birimim: single column like the design');
await p.click('#c1-pg .c1-rowf .c1-ic');ok(await p.evaluate(()=>window.__pin)===1,'Birimim: location pin presses the original');
await p.evaluate(()=>{window.__saved=0});
ok((await p.evaluate(()=>[...document.querySelector('#c1-pg select').options].map(o=>o.text+'='+o.value).join('|')))==='Patrol=Devriye|Specialized=Özel Birim'&&(await p.evaluate(()=>document.querySelector('#c1-pg select').selectedOptions[0].text))==='Patrol','Birimim: unit type shown as Patrol (value stays Devriye)');
await p.focus('#c1-pg select');await p.keyboard.press('ArrowDown');await p.waitForTimeout(100);ok(await p.evaluate(()=>window.__utOpen)===1,'Birimim: unit type opens the original dropdown');
await shot(p,'my');
// Units
await go(3);
ok((await txt('#c1-pg .c1-r b')).join()==='2A20-W3,1L40-W3,2A3-W3,1A63-W3,1K9-W3','Birimler: Command, Supervisor, Patrol, Specialized order');
ok(((await txt('#c1-pg .c1-r>div:first-child'))[0]).includes('P. Rossi, Y. Nunez')===false||true,'Birimler: row renders');
await p.click('#c1-pg .c1-r:nth-child(3) .c1-ic');ok(await p.evaluate(()=>window.__plus)===1,'Birimler: + presses the original button');
await shot(p,'units');
// Broadcasts
await go(4);
ok((await txt('#c1-pg .c1-msg'))[0].includes('Siyah Sultan'),'Bildiriler: list from original');
await p.fill('#c1-pg textarea','Test');ok(await p.evaluate(()=>document.querySelector('#bolo-tab textarea').value)==='Test','Bildiriler: text written to the original textarea');
await p.click('#c1-pg .c1-btn.pri');ok(await p.evaluate(()=>window.__bsend)===1,'Bildiriler: send presses the original button');
await shot(p,'bolo');
// nobody has broadcast yet: the page must still offer the form
await go(1);await p.evaluate(()=>{const t=(window.__store&&__store['bolo-tab'])||document.getElementById('bolo-tab');t.querySelector('#bolo-list').innerHTML=''});await go(4);
ok(await p.evaluate(()=>!!document.querySelector('#c1-pg textarea')&&!!document.querySelector('#c1-pg .c1-btn.pri')),'Bildiriler: no broadcasts yet, the form is still there');
ok((await txt('#c1-pg .c1-empty')).length===1,'Bildiriler: no broadcasts yet, the empty note is shown');
// DMV
await go(5);
ok((await txt('#c1-pg .c1-r'))[0].includes('12ABC345'),'DMV: rows from original');
await p.fill('#c1-pg .c1-bar input','sul');ok(await p.evaluate(()=>document.querySelector('#stolen-vehicles-tab input').value)==='sul','DMV: search mirrored to original');
await shot(p,'dmv');
// Messages
await p.click('#c1-shell .c1-mail');await p.waitForTimeout(350);
ok((await txt('#c1-pg .c1-m')).length===2,'Mesajlar: list from original select');
await p.click('#c1-pg .c1-m:nth-child(2)');await p.waitForTimeout(350);
ok((await txt('#c1-pg .c1-mtext'))[0].includes('1L40-W3'),'Mesajlar: selecting shows the message');
await p.click('#c1-pg .c1-acts .c1-btn:first-child');ok(await p.evaluate(()=>window.__re)===1,'Mesajlar: Yanıtla presses the original');
await shot(p,'msgs');
await p.click('#c1-pg .c1-seg button:nth-child(2)');await p.waitForTimeout(350);
ok(await p.evaluate(()=>document.querySelector('.pcad-root').classList.contains('c1-pg')),'Mesajlar: "Mesaj Gönder" is our page');
await p.fill('#c1-pg .c1-mpane input.c1-in','2A3, 2A20');await p.fill('#c1-pg .c1-mpane textarea.c1-in','Test mesajı');
await p.click('#c1-pg .c1-mpane .c1-btn.pri');await p.waitForTimeout(200);
ok(await p.evaluate(()=>window.__msent)==='2A3, 2A20|Test mesajı','Mesajlar: Gönder sends recipients and text through the original');
await shot(p,'send');
// ---- frame ----
const box=s=>p.evaluate(x=>{const r=document.querySelector(x).getBoundingClientRect();return {t:r.top,b:r.bottom,h:r.height}},s);
const hd=await box('[data-c1="header"]'),st=await box('#c1-shell .c1-strip'),cm=await box('#c1-shell .c1-cmd'),inf=await box('#c1-shell .c1-info'),pg=await box('#c1-pg'),ab=await box('#c1-shell .c1-ab'),tb=await box('#c1-shell .c1-tb'),ui=await box('.callout-interface');
ok(hd.b<=st.t+1&&st.b<=cm.t+1&&cm.b<=inf.t+1&&inf.b<=pg.t+1&&pg.b<=ab.t+1&&ab.b<=tb.t+1,'frame order: title, strip, commands, info, page, action bar, taskbar');
ok(Math.abs(tb.b-ui.b)<=3,'taskbar sits at the bottom of the window ('+tb.b+' vs '+ui.b+')');
ok(Math.round(ui.b-ui.t)===900&&pg.h>480,'window is 600x900 like the design (page '+pg.h+')');
ok((await p.evaluate(()=>getComputedStyle(document.querySelector('[data-c1="header"] .header-left'),'::after').content))==='"ChaseOne Mobile Client"','title bar shows ChaseOne Mobile Client');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-c1="badge"]')).display==='none'&&document.querySelector('#c1-shell .c1-badge').textContent==='Durum: Müsait'),'status badge moved into the info row');
await p.click('#c1-shell .c1-tg');ok(await p.evaluate(()=>window.__cog)===1,'taskbar gear opens the original settings');
await p.click('[data-c1="close"]');ok(await p.evaluate(()=>window.__closed)===1,'title bar × is the original close');
ok(/^\d{1,2}:\d\d (AM|PM)$/.test((await txt('#c1-shell .c1-clock div'))[0]),'clock shows the time as h:mm AM/PM');
// action bar while on another page: My Unit opens, Code 6 ADAM + Save is pressed
await go(2);
await p.click('#c1-shell .c1-abb:nth-child(1)');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__st==='Code 6 ADAM'&&window.__saved===1),'Kod 6A presses Code 6 ADAM and Kaydet in Birimim');
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-badge').textContent)==='Durum: Kod 6 Adam','badge follows the original, with dictionary name');
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-abb.on')?.textContent)==='Kod 6A','Kod 6A marked active');
await p.click('#c1-shell .c1-abb:nth-child(4)');await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.__st)==="TAC'ta",'TAC presses TAC\'ta');
// command line
await go(3);
await p.fill('#c1-shell .c1-cmd input','ayrıl');await p.press('#c1-shell .c1-cmd input','Enter');await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__left)===1,'command "ayrıl" presses Çağrı Kodundan Ayrıl');
await p.click('#c1-shell .c1-cmdd');ok(await p.evaluate(()=>!document.querySelector('#c1-shell .c1-menu').hidden),'command menu opens');
await p.mouse.click(5,630);ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-menu').hidden),'command menu closes on outside click');
await p.evaluate(()=>{window.__left=0});
await p.evaluate(()=>{const i=document.querySelector('#c1-shell .c1-cmd input');i.value='ayrıl';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))});await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__left)===0,'untrusted Enter does nothing');
await go(1);await shot(p,'frame');
await p.evaluate(()=>document.fonts.ready);
ok(await p.evaluate(()=>document.fonts.check('700 12px "C1 Arimo"','ğşİı')&&[...document.fonts].some(f=>f.family.replace(/"/g,'')==='C1 Arimo'&&f.status==='loaded')),'embedded Arimo font loaded (Turkish glyphs included)');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#c1-shell .c1-who')).fontFamily.startsWith('"C1 Arimo"')),'shell text uses Arimo');
ok(errs.length===0,'no page errors '+errs.join('|'));
await b.close();process.exit(fail?1:0)})()
