// Every text the player can see, checked for the wrong language. Usage: NODE_PATH=$(npm root -g) node tests/strings.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
// Text of the game's interface that has an English counterpart; what players wrote is not in it.
const TR=/varsayılan|koyu\b|müsait|yolda|gidiyor|çağrı|olay|birim|konum|öncelik|orta\b|yüksek|düşük|^yok$|yorum|girin|arayan|saat|durum|açıklama|iptal|paylaş|harita|ayarlar|boyut|tema|\/(OCA|ŞUB|NİS|HAZ|TEM|AĞU|EYL|EKİ|KAS|ARA)\b|seçin|gönder|kaydet|mesaj|yanıtla|plaka|kapatan/i;
const USER=/Hawick|salak|Sokakta|Siyah Sultan|Önümdeki/;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:1000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
// what the recordings of the game showed and the stand-in lacks
await p.evaluate(()=>{const inc=__store['incidents-tab'];inc.querySelector('.create-incident-modal textarea,.create-incident-modal-content textarea').placeholder='Olay açıklamasını girin...';
  inc.querySelector('.create-incident-modal-content input[type="text"],.create-incident-modal input').placeholder='Olay konumunu girin...';
  const m=inc.querySelector('.incident-modal-content');const f=m.querySelector('.modal-actions'),b=document.createElement('button');b.className='btn btn-secondary';b.id='as';b.textContent='Birim Ata';f.insertBefore(b,f.lastElementChild);
  const u=[...m.querySelectorAll('.detail-item')].find(x=>/Birimler/.test(x.textContent));u.querySelector('.detail-value').textContent='Yok';
  const l=m.querySelector('.incident-log-section .log-time').cloneNode(true);l.id='lc';l.textContent='------ OLAY KAPATILDI: 11/ARA 23:40 ------';m.querySelector('.incident-log-section .log-time').parentNode.appendChild(l);
  document.querySelector('.status-badge').textContent='Durum: 911 Çağrısına Gidiyor: #25384';
  __store['roster-tab'].querySelector('.roster-status').textContent='911 Çağrısına Gidiyor: #25384'});
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"en"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
const texts=()=>p.evaluate(()=>{const o=[];const hidden=e=>e.closest('.header-left,.nav-bar,.bottom-tabs,[data-c1x]');document.querySelectorAll('.pcad-root *').forEach(e=>{if(!e.getClientRects().length||hidden(e)&&!e.closest('#c1-shell,.modal-overlay')||/^(STYLE|SCRIPT)$/.test(e.tagName))return;const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').trim();
  if(own&&getComputedStyle(e).fontSize!=='0px')o.push(own);['::before','::after'].forEach(s=>{const c=getComputedStyle(e,s);if(!/^(none|normal|"")$/.test(c.content))o.push(c.content.slice(1,-1))});['title','placeholder','aria-label'].forEach(a=>{if(e.getAttribute(a))o.push(e.getAttribute(a))});if(e.tagName==='SELECT')[...e.options].forEach(x=>o.push(x.textContent))});return o});
const all=[];const take=async w=>{const bad=[...new Set((await texts()).filter(x=>{all.push(x);return TR.test(x)&&!USER.test(x)}))];ok(bad.length===0,'English, '+w+(bad.length?': '+bad.join(' | '):''))};
const names=['home','calls','units','broadcasts','DMV'];
for(let i=0;i<5;i++){await p.locator('#c1-shell .c1-strip .c1-fk').nth(i).click();await p.waitForTimeout(200);await take(names[i])}
await p.click('#c1-shell .c1-mail');await p.waitForTimeout(200);await take('messages');
await p.locator('#c1-pg .c1-seg button').nth(1).click();await p.waitForTimeout(200);await take('send message');
await p.locator('#c1-shell .c1-strip .c1-fk').nth(1).click();await p.waitForTimeout(200);
await p.evaluate(()=>{document.querySelectorAll('.modal-overlay').forEach(m=>m.style.display='flex');document.getElementById('sd').style.display='block';__c1.__applyForTest(true)});await p.waitForTimeout(100);await take('dialogs and settings');
const has=x=>all.includes(x);
ok(has('Status: Responding to Call: #25384')&&has('Responding to Call: #25384'),'a unit on its way to a call');
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-badge').dataset.s)==='go','... with the responding colour');
ok(has('Assign Unit')&&has('Medium')&&has('Call closed.')&&has('None'),'Assign Unit, priority, closed call, no units');
ok(all.some(x=>/^11\/DEC \d+:\d+ [AP]M/.test(x))&&has('Describe the incident...'),'months and placeholders');
await p.evaluate(()=>{document.querySelectorAll('.modal-overlay').forEach(m=>m.style.display='none');document.getElementById('sd').style.display='none'});
await p.locator('#c1-pg .c1-tab').nth(1).click();await p.evaluate(()=>{const t=[...document.querySelectorAll('#incidents-tab .incident-tab-btn')];t[0].classList.remove('active');t[1].classList.add('active')});await p.waitForTimeout(150);
ok((await p.innerText('#c1-pg .c1-thead')).includes('Closed By'),'completed calls: the last column is who closed them');
await p.evaluate(()=>__c1.setLang('tr'));await p.waitForTimeout(150);
const tr=await p.evaluate(()=>{const m=document.querySelector('.incident-modal-content');const s=e=>e.getAttribute('data-c1l')||e.textContent;return{b:document.querySelector('#c1-shell .c1-badge').textContent,v:[...m.querySelectorAll('.detail-value')].map(s).join('|'),ph:document.querySelector('.create-incident-modal-content textarea').placeholder}});
ok(tr.b==='Durum: 911 Çağrısına Gidiyor: #25384'&&/Orta/.test(tr.v)&&/11\/ARA/.test(tr.v)&&/Yok/.test(tr.v)&&/^Olay/.test(tr.ph),'Turkish: the game\'s own words back ('+tr.v+')');
await p.evaluate(()=>{__c1.setLang('en');__c1.uninstall('off')});
ok(await p.evaluate(()=>document.querySelector('.create-incident-modal-content textarea').placeholder==='Olay açıklamasını girin...'&&!document.querySelector('[data-c1o-placeholder],[data-c1o-title]')),'uninstall gives the placeholders back');
ok(errs.length===0,'no page errors '+errs.join('; '));await b.close();process.exit(fail?1:0)})();
