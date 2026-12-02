process.on('uncaughtException',e=>console.log('ERR',e&&e.message||e));
process.on('unhandledRejection',e=>console.log('REJ',e&&e.message||e));
// SaaS: адмінка /admin, кімната = окремий ведучий (свій TikTok, бот, черга).
// ENV: ADMIN_KEY (пароль адміна), UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (постійне сховище), DATA_DIR (необов'язково)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,ADMIN=process.env.ADMIN_KEY||'';
const UU=process.env.UPSTASH_REDIS_REST_URL,UT=process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE=path.join(process.env.DATA_DIR||__dirname,'state.json');
const TR={а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ie',ж:'zh',з:'z',и:'y',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'iu',я:'ia',ы:'y',э:'e',ё:'e',ъ:''};
const slug=n=>[...String(n).toLowerCase()].map(c=>TR[c]!==undefined?TR[c]:c).join('').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,20);
const rand=n=>crypto.randomBytes(n).toString('hex').slice(0,n);
let DB={rooms:{}},dirty=false;
async function load(){
 if(UU){const j=await(await fetch(UU+'/get/sr',{headers:{authorization:'Bearer '+UT}})).json();if(j.error)throw new Error(j.error);if(j.result)DB=JSON.parse(j.result)}
 else{try{DB=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}}
 DB.rooms=DB.rooms||{}}
async function save(){dirty=false;const s=JSON.stringify(DB);try{
 if(UU)await fetch(UU,{method:'POST',headers:{authorization:'Bearer '+UT},body:JSON.stringify(['SET','sr',s])});else fs.writeFileSync(FILE,s);
}catch(e){dirty=true}}
setInterval(()=>{if(dirty)save()},3000);
process.on('SIGTERM',async()=>{await save();process.exit(0)});

const RT={},rt=id=>RT[id]||(RT[id]={st:'off',cl:new Set(),conn:null,tmr:null,gen:0,dlg:{},tgs:'off',tgu:'',chat:[]}),S_=id=>DB.rooms[id].S;
const view=id=>{const S=S_(id);return JSON.stringify({tt:S.tt,st:rt(id).st,tg:!!S.tg,tgs:rt(id).tgs,tgu:rt(id).tgu,cur:S.cur,p:S.p.map(x=>({id:x.id,a:!!x.fid,n:x.n,s:Object.values(x.v),h:x.h||0}))})};
function push(id){dirty=true;const d='data: '+view(id)+'\n\n';rt(id).cl.forEach(r=>r.write(d))}
function chatMsg(id,u,t){const R=rt(id),m={u:String(u||'').slice(0,30),t:String(t).slice(0,140)};R.chat.push(m);if(R.chat.length>30)R.chat.shift();const d='event: chat\ndata: '+JSON.stringify(m)+'\n\n';R.cl.forEach(r=>r.write(d))}
// перехід на інший трек: попередній автоматично стає «прослуханим»
function go(S,i){if(S.cur!==i){const c=S.p[S.cur];if(c&&!c.h)c.h=Date.now()}S.cur=i}
function addSong(id,n,x){const S=S_(id),o={id:rand(8),n:String(n).slice(0,80),v:{}};if(x){o.fid=x.fid;o.mime=x.mime||''}S.p.push(o);if(!x||S.cur<0)go(S,S.p.length-1);push(id)}
function vote(id,u,n){const S=S_(id),c=S.p[S.cur];if(c){c.v[u]=n;push(id)}}
const act={
 add:(id,x)=>addSong(id,x),
 sel:(id,x)=>{const S=S_(id);if(Number.isInteger(x)&&S.p[x]){go(S,x);push(id)}},
 next:id=>{const S=S_(id),c=S.p[S.cur],n=S.p.findIndex((p,i)=>!p.h&&i!==S.cur);if(c&&!c.h)c.h=Date.now();if(n>=0)S.cur=n;push(id)},
 mark:(id,x)=>{const S=S_(id),t=x&&S.p.find(p=>p.id===x.id);if(t){if(x.h){if(!t.h)t.h=Date.now()}else delete t.h;push(id)}},
 undo:id=>{const S=S_(id),c=S.p[S.cur];if(c){const k=Object.keys(c.v).pop();if(k)delete c.v[k];push(id)}},
 del:id=>{const S=S_(id);if(S.cur>=0){S.p.splice(S.cur,1);S.cur=S.p.findIndex(p=>!p.h);push(id)}},
 reset:id=>{const S=S_(id);S.p=[];S.cur=-1;push(id)},
 tt:(id,x)=>{S_(id).tt=String(x||'').replace('@','').trim();startTT(id);push(id)},
 tg:(id,x)=>{S_(id).tg=String(x||'').trim();startTG(id);push(id)}
};
function stop(id){const R=rt(id);clearTimeout(R.tmr);try{R.conn&&R.conn.disconnect()}catch(e){}R.conn=null;R.gen++;R.cl.forEach(r=>r.end());delete RT[id]}
const body=(q,f)=>{let b='';q.on('data',c=>{b+=c;if(b.length>1e6){b='';q.destroy()}});q.on('end',()=>{let j={};try{j=JSON.parse(b)||{}}catch(e){}f(j)})};
const page=(r,f,s)=>fs.readFile(path.join(__dirname,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});
 if(e||!s)return r.end(d);
 const sp=/^\/[a-z0-9-]*$/i.test(s)?s:'/';
 r.end(String(d).replace('</head>','<link rel="manifest" href="/manifest.webmanifest?s='+sp+'">\n</head>'))});
const ICONS=new Set(['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png']);
const send=(r,f,t,h)=>fs.readFile(path.join(__dirname,f),(e,d)=>{r.writeHead(e?404:200,Object.assign({'content-type':t},h||{}));r.end(d)});

function serve(){
 http.createServer((q,r)=>{
  const u=new URL(q.url,'http://x'),P=u.pathname.split('/'),no=c=>{r.writeHead(c);r.end()};
  const ok=w=>{if(!w)return false;const k=String(q.headers['x-key']||u.searchParams.get('key')||''),a=Buffer.from(k),b=Buffer.from(w);return a.length===b.length&&crypto.timingSafeEqual(a,b)};
  if(u.pathname==='/sw.js')return send(r,'sw.js','application/javascript; charset=utf-8',{'cache-control':'no-cache','service-worker-allowed':'/'});
  if(P[1]==='icons'&&ICONS.has(P[2]))return send(r,'icons/'+P[2],'image/png',{'cache-control':'public, max-age=86400'});
  if(u.pathname==='/manifest.webmanifest'){
   const s=u.searchParams.get('s')||'/',sp=/^\/[a-z0-9-]*$/i.test(s)?s:'/',adm=sp==='/admin';
   r.writeHead(200,{'content-type':'application/manifest+json; charset=utf-8','cache-control':'no-cache'});
   return r.end(JSON.stringify({id:sp,name:adm?'Адмінка':'Стрім-камера',short_name:adm?'Адмінка':'Рейтинг',description:'Оцінка пісень у прямому ефірі',lang:'uk',
    start_url:sp,scope:'/',display:'standalone',orientation:adm?'any':'portrait',background_color:'#000000',theme_color:'#000000',
    icons:[{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}))}
  if(P[1]==='admin'&&P[2]==='api'&&q.method==='POST'){
   if(!ok(ADMIN))return no(403);
   return body(q,j=>{
    if(j.a==='add'){const nm=String(j.x||'').trim().slice(0,40),b=slug(nm)||rand(6);let id=b;while(DB.rooms[id])id=b+'-'+rand(2);DB.rooms[id]={name:nm||id,key:rand(6),S:{p:[],cur:-1,tt:'',tg:''}};dirty=true}
    if(j.a==='del'&&DB.rooms[j.x]){stop(j.x);delete DB.rooms[j.x];dirty=true}
    if(j.a==='key'&&DB.rooms[j.x]){DB.rooms[j.x].key=rand(6);dirty=true}
    r.writeHead(200,{'content-type':'application/json'});
    r.end(JSON.stringify(Object.entries(DB.rooms).map(([id,o])=>({id,name:o.name,key:o.key,tt:o.S.tt,st:rt(id).st,n:o.S.p.length}))))})}
  if(P[1]==='admin')return page(r,'admin.html','/admin');
  if(P[1]==='r'){
   const id=P[2],o=DB.rooms[id];if(!o||!ok(o.key))return no(403);
   if(P[3]==='events'){
    const R=rt(id);r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache',connection:'keep-alive'});
    r.write('data: '+view(id)+'\n\n');r.write('event: chatinit\ndata: '+JSON.stringify(R.chat)+'\n\n');R.cl.add(r);q.on('close',()=>R.cl.delete(r));return}
   if(P[3]==='audio'){
    const x=o.S.p.find(p=>p.id===P[4]);if(!x||!x.fid||!o.S.tg)return no(404);
    return(async()=>{try{
     const j=await(await fetch(`https://api.telegram.org/bot${o.S.tg}/getFile?file_id=${x.fid}`)).json();if(!j.ok)throw 0;
     const f=await fetch(`https://api.telegram.org/file/bot${o.S.tg}/${j.result.file_path}`);
     const h={'content-type':x.mime||'audio/mpeg','cache-control':'private, max-age=3600'},L=f.headers.get('content-length');if(L)h['content-length']=L;
     r.writeHead(200,h);require('stream').Readable.fromWeb(f.body).pipe(r);
    }catch(e){try{no(502)}catch(e2){}}})()}
   if(P[3]==='api'&&q.method==='POST')return body(q,j=>{if(Object.hasOwn(act,j.a)&&DB.rooms[id])act[j.a](id,j.x);r.end('ok')});
   return no(404)}
  page(r,'index.html',u.pathname)
 }).listen(PORT,()=>{console.log('Сервер запущено, порт '+PORT);if(!ADMIN)console.log('ADMIN_KEY не задано: адмінка вимкнена');if(!UU)console.log('Upstash не підключено: дані зникнуть після перезапуску')});
 setInterval(()=>Object.values(RT).forEach(R=>R.cl.forEach(r=>r.write(': ping\n\n'))),25000);
}

// TikTok: чат ефіру, повідомлення "1".."10" = оцінка
function startTT(id){
 const R=rt(id),S=S_(id);clearTimeout(R.tmr);
 if(R.conn){try{R.conn.disconnect()}catch(e){}R.conn=null}
 if(!S.tt){R.st='off';return}
 try{
  const T=require('tiktok-live-connector'),C=T.WebcastPushConnection||T.TikTokLiveConnection;
  const c=R.conn=new C(S.tt,{processInitialData:false,enableExtendedGiftInfo:false,signApiKey:process.env.EULER_KEY||undefined});R.st='connecting';console.log('TikTok['+id+']: @'+S.tt);
  const again=()=>{if(R.conn!==c)return;R.st='wait';push(id);R.tmr=setTimeout(()=>startTT(id),15000)};
  c.on('chat',d=>{const t=String(d.comment||'').trim(),m=t.match(/^(10|[1-9])$/),u=d.uniqueId||(d.user&&d.user.uniqueId);if(m)vote(id,u,+m[1]);else if(t)chatMsg(id,d.nickname||(d.user&&d.user.nickname)||u,t)});
  c.on('disconnected',again);
  c.connect().then(()=>{if(R.conn===c){R.st='live';push(id)}}).catch(e=>{console.log('TikTok помилка:',e&&e.message||e);again()});
 }catch(e){console.log('TikTok збій:',e&&e.message||e);R.st='wait';R.tmr=setTimeout(()=>startTT(id),30000)}
}
// Telegram: бот питає назву, виконавця і трек; кожній кімнаті потрібен свій бот
async function tgSend(tok,chat,text){try{await fetch(`https://api.telegram.org/bot${tok}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chat,text})})}catch(e){}}
function startTG(id){
 const R=rt(id),my=++R.gen,tok=S_(id).tg;R.tgs=tok?'wait':'off';R.tgu='';if(!tok){push(id);return}let off=0;
 (async function loop(){
  try{const j=await(await fetch(`https://api.telegram.org/bot${tok}/getMe`)).json();if(my!==R.gen)return;
   if(!j.ok){R.tgs='bad';push(id);return}R.tgs='ok';R.tgu=j.result.username||'';push(id)}catch(e){}
  while(my===R.gen){
   try{
    const r=await(await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=25&offset=${off}`)).json();
    for(const u of r.result||[]){
     off=u.update_id+1;const m=u.message;if(!m||m.chat.type!=='private')continue;
     const cid=m.chat.id,t=(m.text||'').trim(),d=R.dlg[cid];
     if(!d||t==='/start'){R.dlg[cid]={step:'title'};await tgSend(tok,cid,'Назва треку');continue}
     if(d.step==='title'){if(!t)continue;d.title=t.slice(0,60);d.step='artist';await tgSend(tok,cid,'Виконавець');continue}
     if(d.step==='artist'){if(!t)continue;d.artist=t.slice(0,60);d.step='audio';await tgSend(tok,cid,'Сам трек (надішліть аудіофайлом)');continue}
     const a=m.audio||(m.document&&/^audio\//.test(m.document.mime_type||'')?m.document:null)||m.voice;
     if(!a){await tgSend(tok,cid,'Потрібен аудіофайл. Надішліть трек ще раз.');continue}
     addSong(id,d.artist+' – '+d.title,{fid:a.file_id,mime:a.mime_type});delete R.dlg[cid];
     await tgSend(tok,cid,'Прийнято ✅ Ваш трек у черзі. Щоб надіслати ще один, натисніть /start');
    }
   }catch(e){await new Promise(r=>setTimeout(r,5000))}
  }
 })();
}
(async()=>{
 for(;;){try{await load();break}catch(e){console.log('Сховище недоступне, повтор…');await new Promise(r=>setTimeout(r,3000))}}
 serve();Object.keys(DB.rooms).forEach(id=>{startTT(id);startTG(id)});
})();
