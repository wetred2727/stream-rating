/* ai-view.js — спільний рендер звіту AI Quality Score (index.html та панель адмінки). Без залежностей. */
(function(){
if(window.AIView)return;
var CSS='.aiv{background:#15101f;color:#fff;border-radius:16px;padding:14px;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:left}'
+'.aiv *{box-sizing:border-box}.aiv h5{margin:14px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#b9b3cc}'
+'.aiv-top{display:flex;align-items:center;gap:14px}.aiv-big{font-size:46px;font-weight:900;line-height:1;min-width:70px;font-variant-numeric:tabular-nums}'
+'.aiv-t{font-weight:800;font-size:16px}.aiv-s{color:#b9b3cc;font-size:12.5px;margin-top:2px}'
+'.aiv-aud{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(24,224,255,.08);border:1px solid rgba(24,224,255,.25);font-size:13px}'
+'.aiv-sum{margin-top:10px;color:#e6e1f5}'
+'.aiv-c{margin:8px 0}.aiv-ch{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.aiv-cn{font-weight:700}'
+'.aiv-cv{font-weight:800;font-variant-numeric:tabular-nums}.aiv-bar{height:6px;border-radius:9px;background:rgba(255,255,255,.12);margin:4px 0;overflow:hidden}'
+'.aiv-bar i{display:block;height:100%;border-radius:9px}.aiv-tag{font-size:11px;color:#b9b3cc}.aiv-tag b{font-weight:600;padding:0 5px;margin-right:4px;border-radius:6px;background:rgba(255,255,255,.1)}'
+'.aiv details{margin-top:2px}.aiv summary{cursor:pointer;color:#18e0ff;font-size:12px}.aiv-ev{font-size:12.5px;color:#cfc9e2;margin:4px 0}'
+'.aiv-sub{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#cfc9e2;padding:1px 0}'
+'.aiv ul{margin:0;padding-left:18px}.aiv li{margin:3px 0}.aiv li small{color:#b9b3cc}'
+'.aiv-ok li::marker{color:#3ddc97}.aiv-bad li::marker{color:#ff5d7a}.aiv-rec li::marker{color:#ffd166}'
+'.aiv-lim{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(255,209,102,.08);border:1px solid rgba(255,209,102,.25);font-size:12.5px}'
+'.aiv-tb{width:100%;border-collapse:collapse;font-size:12px}.aiv-tb td{padding:2px 4px;border-bottom:1px solid rgba(255,255,255,.07)}.aiv-tb td:last-child{text-align:right;font-variant-numeric:tabular-nums}'
+'.aiv .aiv{padding:0;background:none;margin-top:8px}.aiv-ft{margin-top:12px;font-size:11px;color:#8d87a3}.aiv-st{padding:10px;color:#cfc9e2}.aiv-btn{font:inherit;color:#fff;background:#2b2140;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:7px 12px;margin-top:8px;cursor:pointer}';
function css(){if(document.getElementById('aiv-css'))return;var s=document.createElement('style');s.id='aiv-css';s.textContent=CSS;document.head.appendChild(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function col(v){return v>=75?'#3ddc97':v>=55?'#ffd166':'#ff5d7a'}
var SRC={measured:'авто-перевірка',ai:'думка AI',mixed:'авто + AI'},CONF={high:'висока',medium:'середня',low:'низька'};
var ORDER=['vocal','lyrics','melody','impression','arrangement','mixing','technical','mastering'];
function f(v,u){return v==null?'—':v+(u||'')}
function cat(c){
 var has=c.assessable&&c.score!=null,h='<div class="aiv-c"><div class="aiv-ch"><span class="aiv-cn">'+esc(c.name)+'</span><span class="aiv-cv" style="color:'+(has?col(c.score):'#8d87a3')+'">'+(has?c.score:'н/д')+'</span></div>';
 if(has)h+='<div class="aiv-bar"><i style="width:'+c.score+'%;background:'+col(c.score)+'"></i></div>';
 h+='<div class="aiv-tag"><b>'+esc(SRC[c.src]||c.src)+'</b>'+(has?'впевненість: '+esc(CONF[c.conf]||c.conf):'не оцінено')+(c.weight?' · вага '+c.weight+'%':'')+'</div>';
 if(c.evidence||(c.subs&&c.subs.length)){
  h+='<details><summary>Деталі</summary>';
  if(c.evidence)h+='<div class="aiv-ev">'+esc(c.evidence)+'</div>';
  (c.subs||[]).forEach(function(s){h+='<div class="aiv-sub"><span>'+esc(s.name)+(s.note?' — '+esc(s.note):'')+'</span><b>'+(s.score==null?'н/д':s.score)+'</b></div>'});
  h+='</details>'}
 return h+'</div>'}
function li(a,k){return a&&a.length?'<ul class="'+k+'">'+a.map(function(x){var t=typeof x==='string'?x:x.t;return '<li>'+esc(t)+(x.time?' <small>('+esc(x.time)+')</small>':'')+(x.src==='measured'?' <small>· авто-перевірка</small>':x.src==='ai'?' <small>· AI</small>':'')+'</li>'}).join('')+'</ul>':'<div class="aiv-tag">—</div>'}
function obj(o){
 var s=o.spectrum||{},st=o.stereo||{},cl=o.clip||{},nz=o.noise||{};
 var rows=[['Тривалість',f(o.dur,' с')],['Гучність (LUFS)',f(o.lufs)],['True Peak',f(o.tp,' dBTP')],['Діапазон гучності (LRA)',f(o.lra,' LU')],['PLR',f(o.plr,' dB')],['Піковий / RMS рівень',f(o.peakDb)+' / '+f(o.rmsDb)+' dBFS'],['Crest factor',f(o.crestDb,' dB')],
  ['Кліпінг (фрагментів/хв)',f(cl.perMin)+' ('+f(cl.runs)+')'],['Шумовий фон',nz.measurable?f(nz.floorDb,' dBFS'):'не виміряно'],
  ['Стерео: кореляція / баланс',st.dualMono?'моно':f(st.corr)+' / '+f(st.balanceDb,' dB')],['Ширина стерео (S/M)',st.dualMono?'—':f(st.sideDb,' dB')],
  ['Нахил спектра',f(s.tilt,' дБ/окт')],['Спектральний центроїд',f(s.centroidHz,' Гц')],['Ширина смуги',f(s.bandwidthHz,' Гц')]];
 return '<table class="aiv-tb">'+rows.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+esc(r[1])+'</td></tr>'}).join('')+'</table>'}
function full(r,o){
 css();o=o||{};if(!r)return '<div class="aiv"><div class="aiv-st">Звіт відсутній.</div></div>';
 var h='<div class="aiv"><div class="aiv-top"><div class="aiv-big" style="color:'+(r.score!=null?col(r.score):'#8d87a3')+'">'+(r.score==null?'—':r.score)+'</div><div><div class="aiv-t">AI Quality Score</div><div class="aiv-s">'+(r.score==null?'<b>Загальний бал не розраховано</b> — оцінено лише '+r.coverage+'% критеріїв'+(r.indicative!=null?'. Технічний індекс (лише виміри): <b>'+r.indicative+'</b>':''):esc(r.level||'')+(r.partial?' · <b>неповна оцінка</b> (охоплено '+r.coverage+'% критеріїв)':''))+'</div></div></div>';
 if(o.aud!=null)h+='<div class="aiv-aud">👥 Оцінка глядачів TikTok: <b>'+esc(o.aud)+'</b>'+(o.audN?' ('+o.audN+' оц.)':'')+' — окремий показник, у AI-бал не входить.</div>';
 if(r.summary)h+='<div class="aiv-sum">'+esc(r.summary)+'</div>';
 h+='<h5>Категорії</h5>'+ORDER.filter(function(k){return r.cats[k]}).map(function(k){return cat(r.cats[k])}).join('');
 h+='<h5>Сильні сторони</h5>'+li(r.strengths,'aiv-ok')+'<h5>Проблеми</h5>'+li(r.problems,'aiv-bad')+'<h5>Рекомендації</h5>'+li(r.recs,'aiv-rec');
 if(r.limits&&r.limits.length)h+='<div class="aiv-lim"><b>Не вдалося оцінити достовірно:</b><ul>'+r.limits.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>';
 h+='<h5>Об\'єктивні виміри</h5><details><summary>Показати</summary>'+obj(r.obj||{})+'</details>';
 h+='<div class="aiv-ft">'+esc(r.notes||'')+'<br>'+(r.ai&&r.ai.used?'AI-модель: '+esc(r.ai.model)+(r.ai.genre?' · жанр: '+esc(r.ai.genre):''):'AI-частина не виконувалась'+(r.ai&&r.ai.err?': '+esc(r.ai.err):''))+' · '+new Date(r.ts).toLocaleString('uk-UA')+'</div></div>';
 return h}

var EMO={lyrics:'📝',vocal:'🎤',melody:'🎼',arrangement:'🎹',mixing:'🎚️',technical:'🔧',mastering:'💿',impression:'✨'},
 SHORT={lyrics:'Текст',vocal:'Вокал',melody:'Мелодія',arrangement:'Аранжування',mixing:'Зведення',technical:'Чистота звуку',mastering:'Гучність і баланс',impression:'Враження'};
function ring(v,lab,sz){sz=sz||112;var R=44,C=2*Math.PI*R,d=v==null?0:C*v/100,c=v==null?'#8d87a3':col(v);
 return '<svg viewBox="0 0 110 110" width="'+sz+'" height="'+sz+'"><circle cx="55" cy="55" r="'+R+'" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="10"/><circle cx="55" cy="55" r="'+R+'" fill="none" stroke="'+c+'" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+d.toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 55 55)"/><text x="55" y="64" text-anchor="middle" font-size="30" font-weight="900" fill="'+c+'" font-family="system-ui,sans-serif">'+(lab!=null?lab:(v==null?'—':v))+'</text></svg>'}
function render(r,o){
 css();o=o||{};if(!r)return '<div class="aiv"><div class="aiv-st">Звіт відсутній.</div></div>';
 var sc=r.score!=null?r.score:r.indicative,full_=r.score!=null;
 var h='<div class="aiv"><div class="aiv-top">'+ring(sc,sc==null?'—':(sc/10).toFixed(1))+'<div><div class="aiv-t">'+(full_?'Оцінка системи':'Якість звучання')+'</div><div class="aiv-s">'+esc(full_?(r.level||''):'Оцінено звучання треку')+'</div></div></div>';
 h+='<div style="margin-top:10px">'+ORDER.filter(function(k){var c=r.cats[k];return c&&(k==='lyrics'||c.assessable&&c.score!=null)}).map(function(k){var c=r.cats[k];
  if(!c.assessable||c.score==null)return '<div class="aiv-c"><div class="aiv-ch"><span class="aiv-cn">'+EMO[k]+' '+SHORT[k]+'</span><span class="aiv-cv" style="color:#8d87a3">н/д</span></div>'+(c.evidence?'<div class="aiv-ev">'+esc(c.evidence)+'</div>':'')+'</div>';
  return '<div class="aiv-c"><div class="aiv-ch"><span class="aiv-cn">'+EMO[k]+' '+SHORT[k]+'</span><span class="aiv-cv" style="color:'+col(c.score)+'">'+(c.score/10).toFixed(1)+'</span></div><div class="aiv-bar"><i style="width:'+c.score+'%;background:'+col(c.score)+'"></i></div></div>'}).join('')+'</div>';
 if(r.summary&&full_)h+='<div class="aiv-sum">'+esc(r.summary)+'</div>';
 return h+'</div>'}

function mini(r,name){
 var sc=r&&r.score,rows=ORDER.filter(function(k){var c=r.cats[k];return c&&(k==='lyrics'||c.assessable&&c.score!=null)});
 var h='<div style="font-size:15px;font-weight:800;line-height:1.25;color:#fff;overflow-wrap:anywhere">'+esc(name||'')+'</div>';
 h+='<div style="display:flex;align-items:center;gap:8px;margin:6px 0;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.18)"><b style="font-size:34px;font-weight:900;line-height:1;color:'+(sc==null?'#8d87a3':col(sc))+'">'+(sc==null?'—':(sc/10).toFixed(1))+'</b><span style="font-size:12px;line-height:1.2;color:#d9d3ee;min-width:0">'+esc(r.level||'')+'</span></div>';
 h+=rows.map(function(k){var c=r.cats[k];if(!c.assessable||c.score==null)return '<div style="margin-top:7px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:#b9b3cc"><span>'+EMO[k]+' '+SHORT[k]+'</span><b>н/д</b></div>';return '<div style="margin-top:7px"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:6px;font-size:13px;font-weight:700;line-height:1.2;color:#fff"><span>'+EMO[k]+' '+SHORT[k]+'</span><b style="font-size:15px;color:'+col(c.score)+';font-variant-numeric:tabular-nums">'+(c.score/10).toFixed(1)+'</b></div><div style="height:5px;border-radius:9px;background:rgba(255,255,255,.16);overflow:hidden;margin-top:3px"><i style="display:block;height:100%;width:'+c.score+'%;background:'+col(c.score)+'"></i></div></div>'}).join('');
 return h}
function status(a){
 if(!a)return '';
 return a.s==='q'?'⏳ в черзі на аналіз':a.s==='r'?'🔍 аналізується…':a.s==='d'?'⭐ '+(a.sc==null?'—':(a.sc/10).toFixed(1)):a.s==='p'?'⭐ лише звук':a.s==='n'?'не аналізується':'⚠ помилка аналізу'}
window.AIView={render:render,mini:mini,status:status,esc:esc,css:css};
})();
