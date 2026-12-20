/* admin-ai.js — панель «AI-аналіз» в адмінці. Підключається сервером автоматично (admin.html правити не потрібно). */
(function(){
if(window.__aiAdmin)return;window.__aiAdmin=1;
function ready(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f):f()}
function load(src,cb){if(window.AIView)return cb();var s=document.createElement('script');s.src=src;s.onload=cb;document.head.appendChild(s)}
var KEY='',tm=null,open=false;
try{KEY=new URLSearchParams(location.search).get('key')||sessionStorage.getItem('aikey')||''}catch(e){}
function ask(){var k=prompt('ADMIN_KEY для AI-панелі:');if(k){KEY=k;try{sessionStorage.setItem('aikey',k)}catch(e){}}return !!k}
function api(a,x){
 if(!KEY&&!ask())return Promise.reject(new Error('no key'));
 return fetch('/admin/api',{method:'POST',headers:{'content-type':'application/json','x-key':KEY},body:JSON.stringify(Object.assign({a:a},x||{}))}).then(function(r){
  if(r.status===403){KEY='';try{sessionStorage.removeItem('aikey')}catch(e){}throw new Error('Невірний ключ')}
  if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})}
var E=function(s){return window.AIView.esc(s)};
function mk(){
 var b=document.createElement('button');b.textContent='🤖 AI';b.title='AI-аналіз треків';
 b.style.cssText='position:fixed;left:12px;bottom:12px;z-index:2147483000;padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:#2b1d4d;color:#fff;font:600 14px system-ui;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4)';
 var p=document.createElement('div');
 p.style.cssText='display:none;position:fixed;inset:0;z-index:2147483001;background:rgba(5,2,14,.82);overflow:auto;padding:12px;font:14px system-ui;color:#fff';
 p.innerHTML='<div style="max-width:900px;margin:0 auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px"><b style="font-size:18px">🤖 AI-аналіз треків</b><span><button id="aiR" style="margin-right:6px">↻</button><button id="aiX">✕</button></span></div><div id="aiH"></div><div id="aiB"></div></div>';
 document.body.appendChild(b);document.body.appendChild(p);
 [].forEach.call(p.querySelectorAll('button'),function(x){x.style.cssText='padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:#2b2140;color:#fff;cursor:pointer;font:inherit'});
 var H=p.querySelector('#aiH'),B=p.querySelector('#aiB');
 var BADGE={q:['#ffd166','в черзі'],r:['#18e0ff','аналізується'],d:['#3ddc97','готово'],p:['#ffa94d','лише виміри'],e:['#ff5d7a','помилка'],n:['#8d87a3','пропущено']};
 function flag(ok,t){return '<span style="margin-right:12px;color:'+(ok?'#3ddc97':'#ff5d7a')+'">'+(ok?'✔':'✘')+' '+t+'</span>'}
 function refresh(){
  api('ai').then(function(d){
   var c=d.cfg;
   H.innerHTML='<div style="margin-bottom:10px;line-height:1.8">'+flag(c.enabled,'AI увімкнено')+flag(c.gemini,'GEMINI_API_KEY')+flag(c.ffmpeg,'ffmpeg')+flag(c.redis,'Upstash Redis (звіти зберігаються)')+'<br><small style="color:#b9b3cc">Модель: '+E(c.model)+' (запасна: '+E(c.fallback)+') · пауза між треками '+c.minGapMs/1000+' с · спроб: '+c.tries+' · довжина аналізу ≤ '+c.maxSec+' с · у черзі: '+d.queue+(d.running?' · зараз: '+E(d.running):'')+'</small></div>'
    +(!c.gemini?'<div style="padding:8px 10px;border-radius:10px;background:rgba(255,93,122,.12);margin-bottom:10px">Без GEMINI_API_KEY рахуються лише технічні виміри: вокал, мелодія, аранжування й враження не оцінюються.</div>':'');
   if(!d.items.length){B.innerHTML='<div style="color:#b9b3cc">Поки немає треків із завантаженим аудіо.</div>';return}
   B.innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px">'+d.items.map(function(it,i){
    var a=it.ai,bd=a?BADGE[a.s]||['#8d87a3',a.s]:['#8d87a3','не запускався'];
    return '<tr style="border-bottom:1px solid rgba(255,255,255,.1)"><td style="padding:6px 4px"><b>'+E(it.n)+'</b><br><small style="color:#b9b3cc">'+E(it.room)+'</small></td>'
     +'<td style="padding:6px 4px"><span style="color:'+bd[0]+'">● '+bd[1]+'</span>'+(a&&a.n?' <small style="color:#b9b3cc">спроба '+a.n+'</small>':'')+(a&&a.m?'<br><small style="color:#b9b3cc">'+E(a.m)+'</small>':'')+'</td>'
     +'<td style="padding:6px 4px;font-weight:800;font-size:16px">'+(a&&a.sc!=null?a.sc:'')+'</td>'
     +'<td style="padding:6px 4px;white-space:nowrap">'+(a&&(a.s==='d'||a.s==='p')?'<button data-v="'+i+'">Звіт</button> ':'')+'<button data-r="'+i+'">'+(a?'↻ Повторити':'▶ Аналізувати')+'</button></td></tr>'}).join('')+'</table>';
   [].forEach.call(B.querySelectorAll('button'),function(x){x.style.cssText='padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:#2b2140;color:#fff;cursor:pointer;font:inherit;font-size:12.5px'});
   [].forEach.call(B.querySelectorAll('[data-v]'),function(x){x.onclick=function(){var it=d.items[+x.dataset.v];
    api('aireport',{room:it.rm,x:it.tid}).then(function(r){clearInterval(tm);B.innerHTML='<button id="aiBack" style="padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:#2b2140;color:#fff;cursor:pointer;margin-bottom:8px">← Назад</button><div style="margin-bottom:6px"><b>'+E(it.n)+'</b> · '+E(it.room)+'</div>'+window.AIView.render(r);
     B.querySelector('#aiBack').onclick=function(){start()}}).catch(function(e){alert(e.message)})}});
   [].forEach.call(B.querySelectorAll('[data-r]'),function(x){x.onclick=function(){var it=d.items[+x.dataset.r];
    if(it.ai&&it.ai.s!=='e'&&it.ai.s!=='n'&&!confirm('Повторний аналіз витратить запит до Gemini. Продовжити?'))return;
    api('airetry',{room:it.rm,x:it.tid}).then(refresh)}});
  }).catch(function(e){H.innerHTML='<div style="color:#ff5d7a">'+E(e.message)+'</div>'})}
 function start(){refresh();clearInterval(tm);tm=setInterval(function(){if(open)refresh()},5000)}
 b.onclick=function(){open=true;p.style.display='block';start()};
 p.querySelector('#aiX').onclick=function(){open=false;p.style.display='none';clearInterval(tm)};
 p.querySelector('#aiR').onclick=refresh}
ready(function(){load('/ai-view.js',mk)});
})();
