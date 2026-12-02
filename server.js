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
const view=()=>JSON.stringify({tt:S.tt,st,tg:!!S.tg,cur:S.cur,p:S.p.map(x=>({n:x.n,s:Object.values(x.v).concat(x.m)}))});
function push(){try{fs.writeFileSync(F,JSON.stringify(S))}catch(e){}const d='data: '+view()+'\n\n';clients.forEach(r=>r.write(d))}
function addSong(n){S.p.push({n:String(n).slice(0,40),v:{},m:[]});S.cur=S.p.length-1;push()}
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
// Telegram: аудио или текст боту = новый исполнитель/песня
let gen=0;
function startTG(){
 const my=++gen,tok=S.tg;if(!tok)return;let off=0;
 (async function loop(){
  while(my===gen){
   try{
    const r=await(await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=25&offset=${off}`)).json();
    for(const u of r.result||[]){
     off=u.update_id+1;const m=u.message||u.channel_post;if(!m)continue;
     if(process.env.TG_CHAT&&String(m.chat.id)!==process.env.TG_CHAT)continue;
     const a=m.audio;
     const n=a?([a.performer,a.title].filter(Boolean).join(' – ')||a.file_name):(m.text&&m.text[0]!=='/'?m.text:null);
     if(n)addSong(n);
    }
   }catch(e){await new Promise(r=>setTimeout(r,5000))}
  }
 })();
}
startTT();startTG();
