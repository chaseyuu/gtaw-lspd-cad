// Language support: English is the default and shows the whole interface under dictionary names; the Language row in settings switches back.
// Usage: NODE_PATH=$(npm root -g) node tests/i18n.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const txt=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim()),s);
const aft=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>getComputedStyle(e,'::after').content.replace(/"/g,'')),s);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(()=>localStorage.removeItem('c1.lang'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.lang())==='en','English is the default with nothing stored');
ok((await txt(p,'#c1-shell .c1-fk')).join()==='Home,Calls,Units,Broadcasts,DMV,Available,Unavailable,Responding,Code 6','strip: '+(await txt(p,'#c1-shell .c1-fk')).join());
ok(await p.evaluate(()=>document.querySelector('#c1-shell .c1-cmd input').placeholder)==='Enter Commands','command bar placeholder');
ok(/^Call Sign: 2A3/.test((await txt(p,'#c1-shell .c1-who'))[0]),'header: '+(await txt(p,'#c1-shell .c1-who'))[0]);
ok((await p.evaluate(()=>document.querySelector('#c1-shell .c1-login').lastChild.textContent))==='Logged In','login state');
ok((await txt(p,'#c1-shell .c1-badge'))[0]==='Status: Available','badge: '+(await txt(p,'#c1-shell .c1-badge'))[0]);
ok((await txt(p,'#c1-shell .c1-abb')).join()==='Code 6A,Code 6C,Code 7,TAC,Responding to Backup,Save','action bar: '+(await txt(p,'#c1-shell .c1-abb')).join());
ok((await txt(p,'#c1-shell .c1-cmd .c1-menu button')).join()==='Leave Call Sign,Clear Call Sign','command menu');
ok((await txt(p,'#c1-pg label')).join()==='Call Sign,Unit Type,Status,Location,Phone Number','My Unit labels: '+(await txt(p,'#c1-pg label')).join());
ok((await txt(p,'#c1-pg .c1-tab'))[0]==='My Unit','My Unit title');
await p.click('#c1-shell .c1-fk:nth-child(2)');await p.waitForTimeout(350);
ok((await txt(p,'#c1-pg .c1-tab')).join()==='Active Calls,Completed Calls','calls tabs');
ok((await txt(p,'#c1-pg .c1-seg button')).join()==='All,911,Incidents','filter');
ok((await txt(p,'#c1-pg .c1-bar .pri'))[0]==='Create Incident','create incident button');
ok((await txt(p,'#c1-pg .c1-thead div')).join('|')==='Call #|Time|Caller|Status|Location|Units|','calls header: '+(await txt(p,'#c1-pg .c1-thead div')).join('|'));
await p.click('#c1-pg .c1-r:nth-child(1)');await p.waitForTimeout(350);
const dl=await p.evaluate(()=>{const c=document.querySelector('[data-c1d="incident"]'),g=(s,pe)=>getComputedStyle(c.querySelector(s),pe||null).content.replace(/"/g,'');
  return {title:g('h3','::after'),foot:[...c.querySelectorAll('.modal-actions .btn')].map(x=>({l:getComputedStyle(x,'::after').content.replace(/"/g,''),x:x.getBoundingClientRect().left})).sort((a,b)=>a.x-b.x).map(x=>x.l).join(' | '),
    secs:[...c.querySelectorAll('[data-c1="m-sh"]')].map(x=>getComputedStyle(x,'::after').content.replace(/"/g,'')).join(),add:g('#mo-add','::after'),
    log:g('[data-c1log]','::before'),labels:[...c.querySelectorAll('.detail-label')].map(x=>getComputedStyle(x,'::after').content!=='none'?getComputedStyle(x,'::after').content.replace(/"/g,''):x.textContent).join()}});
ok(dl.title==='Call #25107','incident dialog title: '+dl.title);
ok(dl.foot==='Share | Respond to Call | Mark on Map | Close Call','dialog footer: '+dl.foot);
ok(dl.secs==='Call Log,Comments'&&dl.add==='Add'&&dl.log==='Call opened.','sections: '+dl.secs+' / '+dl.add+' / '+dl.log);
ok(/Priority/.test(dl.labels)&&/Caller/.test(dl.labels)&&/Units/.test(dl.labels),'detail labels: '+dl.labels);
await p.click('#mo-x');await p.waitForTimeout(200);
await p.click('#c1-shell .c1-fk:nth-child(3)');await p.waitForTimeout(350);
ok((await txt(p,'#c1-pg .c1-thead div')).join('|')==='Unit|Status|Type|Location||','units header: '+(await txt(p,'#c1-pg .c1-thead div')).join('|'));
const rows=await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-r')].map(r=>[...r.children].slice(0,3).map(c=>c.textContent.replace(/\s+/g,' ').trim().replace(/^(\S+).*$/,(m)=>m)).join(' / ')));
const all=rows.join(' ; ');
ok(/Unavailable|Available/.test(all)&&/Code 6 Adam/.test(all)&&/TAC/.test(all)&&/Responding to Backup/.test(all)&&!/Müsait|Destek/.test(all),'unit statuses in English: '+all.slice(0,200));
ok(await p.evaluate(()=>[...document.querySelectorAll('#c1-pg .c1-r .c1-btn.c1-ic')].every(b=>/Add to unit|Show on map/.test(b.title))),'unit row button tooltips');
ok(await p.evaluate(()=>document.querySelector('#c1-pg .c1-bar input').placeholder)==='Search by name or unit...','units search placeholder');
await p.click('#c1-shell .c1-fk:nth-child(4)');await p.waitForTimeout(350);
ok((await txt(p,'#c1-pg label')).join()==='Broadcast Message'&&(await txt(p,'#c1-pg .c1-btn.pri'))[0]==='Send Broadcast to All Units'&&(await txt(p,'#c1-pg .c1-sub'))[0]==='Recent Broadcasts','broadcasts page');
await p.click('#c1-shell .c1-fk:nth-child(5)');await p.waitForTimeout(350);
ok((await txt(p,'#c1-pg .c1-tab'))[0]==='Stolen Vehicles'&&(await txt(p,'#c1-pg .c1-thead div')).join('|')==='Reported|Plate|Model','DMV page: '+(await txt(p,'#c1-pg .c1-thead div')).join('|'));
await p.click('#c1-shell .c1-mail');await p.waitForTimeout(350);
ok((await txt(p,'#c1-pg .c1-tab'))[0]==='Messages'&&(await txt(p,'#c1-pg .c1-seg button')).join()==='View Message,Send Message','messages page');
// settings dialog: Language row, English labels
ok((await txt(p,'#c1-pg .c1-acts button')).join()==='Reply,Reply All','message reply buttons: '+(await txt(p,'#c1-pg .c1-acts button')).join());
await p.click('#c1-shell .c1-tg');await p.waitForTimeout(300);
const st=await p.evaluate(()=>{const d=document.querySelector('.settings-dialog'),row=d.querySelector('[data-c1set="lang"]');
  return {row:!!row,val:row&&row.querySelector('select').value,opts:row&&[...row.querySelectorAll('option')].map(o=>o.textContent).join(),lab:row&&row.firstChild.textContent,
   title:getComputedStyle(d.querySelector('.dialog-header span'),'::after').content.replace(/"/g,''),size:getComputedStyle(d.querySelectorAll('.dialog-label')[0],'::after').content.replace(/"/g,''),
   theme:getComputedStyle(d.querySelectorAll('.dialog-label')[1],'::after').content.replace(/"/g,'')}});
ok(st.row&&st.val==='en'&&st.opts==='Türkçe,English'&&st.lab==='Language','settings: Language row ('+st.opts+')');
ok(st.title==='Settings'&&st.size==='Size'&&st.theme==='Theme','settings labels in English: '+st.title+'/'+st.size+'/'+st.theme);
const setRows=await p.evaluate(()=>[...document.querySelectorAll('.settings-dialog [data-c1set]')].map(r=>r.firstChild.textContent+'='+[...r.querySelectorAll('option')].map(o=>o.textContent).join('/')));
ok(setRows.join(';')==='Language=Türkçe/English;Watch Tag=On/Off;Watch=Auto (by time)/2 (Day)/3 (Graveyard)/4 (Mid-Day)/5 (Specialized)/6 (Specialized)/7 (Specialized)','settings: watch rows ('+rows.join(';')+')');
await p.focus('[data-c1set="watch"] select');await p.keyboard.press('ArrowDown');await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.pref('watch')+'|'+localStorage.getItem('c1.watch'))==='2|2','picking a watch stores it');
ok((await txt(p,'#c1-shell .c1-who'))[0]==='Call Sign: 2A3-W3','an existing suffix on the call sign is kept');
await p.focus('[data-c1set="watch"] select');await p.keyboard.press('ArrowUp');await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.pref('watch'))==='auto','back to Auto');
// back to Turkish (real keyboard event: only a trusted event changes the language)
await p.evaluate(()=>{const s=document.querySelector('[data-c1set="lang"] select');s.value='tr';s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(200);
ok(await p.evaluate(()=>__c1.lang())==='en','untrusted change event does not switch the language');
await p.focus('[data-c1set="lang"] select');await p.keyboard.press('ArrowUp');await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.lang()+'|'+localStorage.getItem('c1.lang'))==='tr|tr','selecting Türkçe switches and stores it');
ok((await txt(p,'#c1-shell .c1-fk')).join()==='Ana Sayfa,Çağrılar,Birimler,Bildiriler,DMV,Müsait,Müsait Değil,Yöneliyor,Kod 6','strip back in Turkish');
const st2=await p.evaluate(()=>{const d=document.querySelector('.settings-dialog');return {lab:d.querySelector('[data-c1set="lang"]').firstChild.textContent,left:d.querySelectorAll('[data-c1e]').length,
  dl:[...d.querySelectorAll('[data-c1l]')].length}});
ok(st2.lab==='Dil'&&st2.left===0&&st2.dl===0,'settings back in Turkish, no English leftovers ('+JSON.stringify(st2)+')');
ok((await txt(p,'#c1-shell .c1-who'))[0].indexOf('Çağrı Arayüzü: 2A3')===0&&(await txt(p,'#c1-shell .c1-badge'))[0]==='Durum: Müsait','header and badge in Turkish');
// and to English again (rebuild on screen, no errors)
await p.focus('[data-c1set="lang"] select');await p.keyboard.press('ArrowDown');await p.waitForTimeout(300);
ok((await txt(p,'#c1-shell .c1-fk'))[1]==='Calls'&&(await txt(p,'#c1-pg .c1-tab'))[0]==='Messages','back to English, current page rebuilt');
// lang=tr in the settings file wins over the stored choice
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.lang())==='tr','lang=tr from the settings file overrides the stored choice');
await p.evaluate(()=>localStorage.setItem('c1.lang','en'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"auto"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.waitForTimeout(300);
ok(await p.evaluate(()=>__c1.lang())==='en','lang=auto uses the stored choice');
ok(errs.length===0,'no page errors '+errs.join(';'));
await p.screenshot({path:path.join(__dirname,'i18n-en.png')});
await b.close();process.exit(fail?1:0)})();
