process.on('uncaughtException',e=>console.log('ERR',e&&e.message||e));
process.on('unhandledRejection',e=>console.log('REJ',e&&e.message||e));
// Рейтинг для стрима: оценки из чата TikTok + песни из Telegram
// Ник TikTok и токен Telegram вводятся в приложении. ENV (необязательно): TIKTOK_USER, TG_TOKEN (чтобы не вводить после сна), KEY (пароль), TG_CHAT
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000,KEY=process.env.KEY||'';
const F=path.join(__dirname,'state.json');
let S={p:[],cur:-1,tt:'',tg:''};let st='off';
try{S=JSON.parse(fs.readFileSync(F))}catch(e){}
// Render сбрасывает файлы при сне, поэтому ник и токен можно задать в переменных окружения
if(!S.tt)S.tt=(process.env.TIKTOK_USER||'').replace('@','').trim();
if(!S.tg)S.tg=process.env.TG_TOKEN||'';
const clients=new Set();
const view=()=>JSON.stringify({tt:S.tt,st,tg:!!S.tg,cur:S.cur,p:S.p.map(x=>({id:x.id,a:!!x.fid,n:x.n,s:Object.values(x.v).concat(x.m)}))});
function push(){try{fs.writeFileSync(F,JSON.stringify(S))}catch(e){}const d='data: '+view()+'\n\n';clients.forEach(r=>r.write(d))}
function addSong(n,x){const o={id:Math.random().toString(36).slice(2,10),n:String(n).slice(0,80),v:{},m:[]};if(x){o.fid=x.fid;o.mime=x.mime||''}S.p.push(o);if(!x||S.cur<0)S.cur=S.p.length-1;push()}
function vote(u,n){const c=S.p[S.cur];if(c){c.v[u]=n;push()}}
const act={
 add:x=>addSong(x),
 sel:x=>{if(S.p[x]){S.cur=x;push()}},
 score:x=>{const c=S.p[S.cur];if(c&&x>=1&&x<=10){c.m.push(x);push()}},
 undo:()=>{const c=S.p[S.cur];if(c){if(c.m.length)c.m.pop();else{const k=Object.keys(c.v).pop();if(k)delete c.v[k]}push()}},
 del:()=>{if(S.cur>=0){S.p.splice(S.cur,1);S.cur=S.p.length?0:-1;push()}},
 reset:()=>{S.p=[];S.cur=-1;push()},
 tt:x=>{S.tt=String(x||'').replace('@','').trim();startTT();push()},
 tg:x=>{S.tg=String(x||'').trim();startTG();push()}
};
http.createServer((q,r)=>{
 if(q.url.startsWith('/events')){
  r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache',connection:'keep-alive'});
  r.write('data: '+view()+'\n\n');clients.add(r);q.on('close',()=>clients.delete(r));return}
 if(q.url.startsWith('/audio/')){
  const id=q.url.slice(7).split('?')[0],x=S.p.find(p=>p.id===id);
  if(!x||!x.fid||!S.tg){r.writeHead(404);return r.end()}
  (async()=>{try{
   const j=await(await fetch(`https://api.telegram.org/bot${S.tg}/getFile?file_id=${x.fid}`)).json();if(!j.ok)throw 0;
   const f=await fetch(`https://api.telegram.org/file/bot${S.tg}/${j.result.file_path}`);
   const h={'content-type':x.mime||'audio/mpeg','cache-control':'private, max-age=3600'};const L=f.headers.get('content-length');if(L)h['content-length']=L;
   r.writeHead(200,h);require('stream').Readable.fromWeb(f.body).pipe(r);
  }catch(e){try{r.writeHead(502);r.end()}catch(e2){}}})();return}
 if(q.method==='POST'&&q.url==='/api'){
  if(KEY&&q.headers['x-key']!==KEY){r.writeHead(403);return r.end()}
  let b='';q.on('data',c=>b+=c);
  q.on('end',()=>{try{const j=JSON.parse(b);act[j.a]&&act[j.a](j.x)}catch(e){}r.end('ok')});return}
 fs.readFile(path.join(__dirname,'index.html'),(e,d)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(d)});
}).listen(PORT,()=>console.log('Сервер запущен, порт '+PORT));
setInterval(()=>clients.forEach(r=>r.write(': ping\n\n')),25000);

// TikTok: читаем чат эфира, сообщение "1".."10" = оценка
let conn=null,tmr=null;
function startTT(){
 clearTimeout(tmr);
 if(conn){try{conn.disconnect()}catch(e){}conn=null}
 if(!S.tt){st='off';return}
 try{
  const T=require('tiktok-live-connector');const C=T.WebcastPushConnection||T.TikTokLiveConnection;
  const c=conn=new C(S.tt);st='connecting';console.log('TikTok: подключаюсь к @'+S.tt);
  const again=()=>{if(conn!==c)return;st='wait';push();tmr=setTimeout(startTT,15000)};
  c.on('chat',d=>{const m=String(d.comment||'').trim().match(/^(10|[1-9])$/);if(m)vote(d.uniqueId,+m[1])});
  c.on('disconnected',again);
  c.connect().then(()=>{if(conn===c){st='live';push();console.log('TikTok: подключено')}}).catch(e=>{console.log('TikTok ошибка:',e&&e.message||e);again()});
 }catch(e){console.log('TikTok сбой:',e&&e.message||e);st='wait';tmr=setTimeout(startTT,30000)}
}
// Telegram: бот спрашивает название, исполнителя и файл песни, песня попадает в очередь
let gen=0;const dlg={};
async function tgSend(tok,chat,text){try{await fetch(`https://api.telegram.org/bot${tok}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chat,text})})}catch(e){}}
function startTG(){
 const my=++gen,tok=S.tg;if(!tok)return;let off=0;
 (async function loop(){
  while(my===gen){
   try{
    const r=await(await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=25&offset=${off}`)).json();
    for(const u of r.result||[]){
     off=u.update_id+1;const m=u.message;if(!m||m.chat.type!=='private')continue;
     const id=m.chat.id,t=(m.text||'').trim(),d=dlg[id];
     if(!d||t==='/start'){dlg[id]={step:'title'};await tgSend(tok,id,'Введите название песни');continue}
     if(d.step==='title'){if(!t)continue;d.title=t.slice(0,60);d.step='artist';await tgSend(tok,id,'Введите исполнителя');continue}
     if(d.step==='artist'){if(!t)continue;d.artist=t.slice(0,60);d.step='audio';await tgSend(tok,id,'Теперь отправьте саму песню (аудиофайлом)');continue}
     const a=m.audio||(m.document&&/^audio\//.test(m.document.mime_type||'')?m.document:null)||m.voice;
     if(!a){await tgSend(tok,id,'Нужен аудиофайл. Отправьте песню ещё раз.');continue}
     addSong(d.artist+' – '+d.title,{fid:a.file_id,mime:a.mime_type});delete dlg[id];
     await tgSend(tok,id,'Принято ✅ Ваша песня в очереди. Чтобы отправить ещё одну, нажмите /start');
    }
   }catch(e){await new Promise(r=>setTimeout(r,5000))}
  }
 })();
}
startTT();startTG();
