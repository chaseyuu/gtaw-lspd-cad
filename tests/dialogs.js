// Original dialogs restyled to our dialog design. Usage: NODE_PATH=$(npm root -g) node tests/dialogs.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=p=>fs.readFileSync(path.join(__dirname,'..','build','web',p),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'mock-cad.html'));
await p.evaluate(([js,css])=>{(0,eval)('var __C1_OPTS={mode:"shell",lang:"tr"};'+js);return __c1.install(css)},[W('c1.js'),W('c1.css')]);
await p.click('#c1-shell .c1-fk:nth-child(2)');await p.waitForTimeout(350);
await p.click('#c1-pg .c1-r:nth-child(1)');await p.waitForTimeout(350);
const m=await p.evaluate(()=>{const c=document.querySelector('[data-c1d="incident"]');if(!c)return null;const r=c.getBoundingClientRect();
  const bs=[...c.querySelectorAll('.modal-actions .btn')].map(x=>({l:getComputedStyle(x,'::after').content,h:x.getBoundingClientRect().height,x:x.getBoundingClientRect().left}));
  return {w:r.width,h:r.height,title:getComputedStyle(c.querySelector('h3'),'::after').content,hh:c.querySelector('.modal-header').getBoundingClientRect().height,bs,
    secs:[...c.querySelectorAll('[data-c1="m-sh"]')].map(x=>getComputedStyle(x,'::after').content),add:getComputedStyle(c.querySelector('#mo-add'),'::after').content,
    wide:c.querySelectorAll('[data-c1w]').length}});
ok(!!m,'incident dialog tagged');
ok(m.w===540&&m.h<700,'incident dialog is 540px wide, not 900x700 ('+m.w+'x'+m.h+')');
ok(m.title==='"Çağrı #25107"'&&m.hh<=27,'title bar: "Çağrı #25107" (from Çağrı No), 26px');
ok(m.bs.every(x=>x.h<=26),'footer buttons are dialog size ('+m.bs.map(x=>x.h).join(',')+')');
const order=m.bs.slice().sort((a,c)=>a.x-c.x).map(x=>x.l.replace(/"/g,'')).join(' | ');
ok(order==='Paylaş | Çağrıya Müdahale Et | Haritada İşaretle | Çağrıyı Kapat','footer order and labels: '+order);
ok(m.secs.join()==='"Çağrı Kaydı","Yorumlar"'&&m.add==='"Ekle"','sections Çağrı Kaydı / Yorumlar, Ekle button');
// night mode: no light panel is left in the incident window
await p.evaluate(()=>__c1.setPref('night','1'));await p.waitForTimeout(300);
{const light=await p.evaluate(()=>{const lum=c=>{const v=c.match(/[\d.]+/g);return v&&(v.length<4||+v[3]>.5)?(.299*v[0]+.587*v[1]+.114*v[2])/255:0};
  return [...document.querySelectorAll('[data-c1d="incident"] *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>6&&r.height>6&&lum(getComputedStyle(e).backgroundColor)>.6}).map(e=>e.className||e.tagName)});
ok(light.length===0,'night mode: incident window has no light panels ('+light.slice(0,4).join(',')+')');}
await p.evaluate(()=>__c1.setPref('night','0'));await p.waitForTimeout(300);
ok(m.wide===1,'Birimler spans both columns');
const x=await p.evaluate(()=>{const c=document.querySelector('[data-c1d="incident"]'),g=(s,pe)=>getComputedStyle(c.querySelector(s),pe||null);
  return {loc:g('[data-c1="m-loc"]','::before').content,cnt:g('.comment-count').display,log:g('[data-c1log]','::before').content,t:g('[data-c1log]','::after').content,
   icons:[...c.querySelectorAll('button i')].every(i=>getComputedStyle(i).display==='none'),share:g('[data-c1="m-share"]','::before').backgroundImage.slice(0,20),
   bl:g('.detail-item:nth-child(5) .detail-label','::after').content}});
ok(x.loc==='"Çağrı Konumu: "','location header like the design');
ok(x.cnt==='none','"(0)" comment count hidden');
ok(x.log==='"Çağrı açıldı."'&&x.t==='"11/ARA 11:04 PM"','log: Çağrı açıldı. + time');
ok(x.icons&&x.share.startsWith('url("data:image/svg'),'broken font icons hidden, share drawn with our SVG');
ok(x.bl==='"Birimler"','Müdahale Eden Birimler → Birimler');
await p.hover('#mo-resp');
ok(await p.evaluate(()=>{const s=getComputedStyle(document.getElementById('mo-resp'));return s.color==='rgb(255, 255, 255)'&&/rgb\(\d+, \d+, 2\d\d\)/.test(s.backgroundImage)}),'primary button stays blue on hover (no glare)');
await p.screenshot({path:path.join(__dirname,'dlg-incident.png')});
for(const id of ['mo-resp','mo-map','mo-add','mo-end']){await p.click('#'+id);}
ok(await p.evaluate(()=>[__mo_resp,__mo_map,__mo_add,__mo_end].join())==='1,1,1,1','footer buttons still reach the originals');
await p.click('#mo-x');await p.waitForTimeout(200);
// new incident
await p.click('#c1-pg .c1-btn.pri');await p.waitForTimeout(300);
const c=await p.evaluate(()=>{const c=document.querySelector('[data-c1d="create"]');const r=c.getBoundingClientRect();
  return {w:r.width,t:getComputedStyle(c.querySelector('h3'),'::after').content,ok:getComputedStyle(c.querySelector('#cm-ok'),'::after').content,
    pad:getComputedStyle(c.querySelector('.modal-body')).paddingTop,bh:Math.max(...[...c.querySelectorAll('.modal-actions .btn')].map(x=>x.getBoundingClientRect().height))}});
ok(c.w===380&&c.t==='"Yeni Vaka Oluştur"'&&c.ok==='"Vaka Oluştur"','create dialog: 380px, Yeni Vaka Oluştur / Vaka Oluştur');
ok(c.pad==='12px'&&c.bh<=26,'create dialog: compact body and buttons');
await p.screenshot({path:path.join(__dirname,'dlg-create.png')});
await p.click('#cm-ok');ok(await p.evaluate(()=>window.__cm_ok)===1,'Vaka Oluştur presses the original');
// The original theme list hangs below the settings window (position:absolute) and holds 11 entries,
// so the window must not clip it: every entry, down to Windows XP, has to be reachable.
await p.addStyleTag({content:'.settings-theme-menu{display:none;position:absolute;top:100%;left:0;right:0;z-index:99999}.settings-theme-menu.show{display:block}.settings-theme-item{padding:6px 8px;font-size:11px}'});
await p.evaluate(()=>{const dd=document.querySelector('.settings-theme-dropdown'),m=document.createElement('div');m.className='settings-theme-menu show';
  ['default','dark','modern-dark','modern-dark','modern-dark','modern-dark-lssd','modern-dark-lssd','modern-dark-lssd','lspd','win98','winxp'].forEach(v=>{const i=document.createElement('div');i.className='settings-theme-item';i.dataset.themeValue=v;i.textContent=v;m.appendChild(i)});
  dd.appendChild(m);document.getElementById('sd').style.display='block'});
await p.waitForTimeout(300);
const hidden=await p.evaluate(()=>[...document.querySelectorAll('.settings-theme-item')].filter(i=>{const q=i.getBoundingClientRect();return document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)!==i}).map(i=>i.dataset.themeValue));
ok(hidden.length===0,'theme list is not clipped by the settings window'+(hidden.length?' (hidden: '+hidden.join(',')+')':''));
// theme names follow the language, also after another theme is picked in the same element
const TH=['Varsayılan','Koyu','Modern Koyu','Modern Koyu (LSPD)','Modern Koyu (LSSD)','LSPD','LSSD','Windows 98','Windows XP'];
await p.evaluate(T=>{const it=[...document.querySelectorAll('.settings-theme-item')];it.forEach((e,i)=>{if(T[i])e.textContent=T[i];else e.remove()});document.querySelector('.settings-theme-toggle>span').textContent=T[0];__c1.setLang('en')},TH);
const shown=()=>p.evaluate(()=>['.settings-theme-toggle>span','.settings-theme-item'].map(s=>[...document.querySelectorAll(s)].map(e=>e.hasAttribute('data-c1l')&&getComputedStyle(e).fontSize==='0px'?getComputedStyle(e,'::after').content.slice(1,-1):e.textContent).join('|')));
await p.waitForTimeout(100);let th=await shown();
ok(th[0]==='Default'&&th[1]==='Default|Dark|Modern Dark|Modern Dark (LSPD)|Modern Dark (LSSD)|LSPD|LSSD|Windows 98|Windows XP','English: theme names translated ('+th.join(' / ')+')');
await p.screenshot({path:path.join(__dirname,'dlg-theme.png')});
const dbl=await p.evaluate(()=>[...document.querySelectorAll('[data-c1l]')].filter(e=>e.getClientRects().length&&e.textContent.trim()&&getComputedStyle(e).fontSize!=='0px').map(e=>e.textContent));
ok(dbl.length===0,'no label shows its original text next to the translation'+(dbl.length?' ('+dbl.join(', ')+')':''));
await p.evaluate(()=>{document.querySelector('.settings-theme-toggle>span').firstChild.nodeValue='Koyu'});await p.waitForTimeout(100);th=await shown();ok(th[0]==='Dark','picking another theme updates the name ('+th[0]+')');
await p.evaluate(()=>{document.querySelector('.settings-theme-toggle>span').firstChild.nodeValue='LSPD'});await p.waitForTimeout(100);th=await shown();ok(th[0]==='LSPD','a theme without a translation shows its own name');
await p.evaluate(()=>__c1.setLang('tr'));await p.waitForTimeout(100);th=await shown();ok(th[1].startsWith('Varsayılan|Koyu|'),'Turkish: original names back');
await p.evaluate(()=>__c1.uninstall('off'));
ok(await p.evaluate(()=>!document.querySelector('[data-c1l],[data-c1d],[data-c1w],[data-c1]')),'uninstall clears dialog tags');
ok(errs.length===0,'no page errors '+errs.join('|'));
await b.close();process.exit(fail?1:0)})()
