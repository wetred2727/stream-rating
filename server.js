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

const AC=new Map();
async function abuf(tok,fid){if(AC.has(fid)){const b=AC.get(fid);AC.delete(fid);AC.set(fid,b);return b}
 const j=await(await fetch(`https://api.telegram.org/bot${tok}/getFile?file_id=${fid}`)).json();if(!j.ok)throw 0;
 const f=await fetch(`https://api.telegram.org/file/bot${tok}/${j.result.file_path}`);if(!f.ok)throw 0;
 const b=Buffer.from(await f.arrayBuffer());AC.set(fid,b);while(AC.size>3)AC.delete(AC.keys().next().value);return b}
const RT={},rt=id=>RT[id]||(RT[id]={st:'off',cl:new Set(),conn:null,tmr:null,gen:0,dlg:{},tgs:'off',tgu:'',chat:[]}),S_=id=>DB.rooms[id].S;
const view=id=>{const S=S_(id),NW=Date.now(),LM_=(S.nolim||S.all)?0:TG_LIM;return JSON.stringify({tt:S.tt,st:rt(id).st,lv:hasVideo(id),tg:!!S.tg,tgs:rt(id).tgs,tgu:rt(id).tgu,cur:S.cur,p:S.p.map(x=>({id:x.id,a:!!(x.fid||x.e),v:x.v?1:0,e:x.e||'',sr:x.src?1:0,u:x.by?1:0,k:(x.by&&LM_&&S.lim&&!(S.free||[]).includes(x.by)&&NW-(S.lim[x.by]||0)<LM_)?1:0,n:x.n,s:Object.values(x.v),h:x.h||0,ai:x.ai?{s:x.ai.s,sc:x.ai.sc,m:x.ai.m||''}:0})),vip:S.vip||[],sb:tgSubs(id).length,all:S.all?1:0,free:(S.free||[]).length,fb:S.mode==='fb'?1:0,vc:S.vc||''})};
function push(id){dirty=true;try{notif(id)}catch(e){console.log('notif',e&&e.message||e)}const d='data: '+view(id)+'\n\n';rt(id).cl.forEach(r=>r.write(d))}
function chatMsg(id,u,t){const R=rt(id),m={u:String(u||'').slice(0,30),t:String(t).slice(0,140)};R.chat.push(m);if(R.chat.length>30)R.chat.shift();const d='event: chat\ndata: '+JSON.stringify(m)+'\n\n';R.cl.forEach(r=>r.write(d))}
// перехід на інший трек: попередній автоматично стає «прослуханим»
function go(S,i){if(S.cur!==i){const c=S.p[S.cur];if(c&&!c.h)c.h=Date.now()}S.cur=i}
function addSong(id,n,x){const S=S_(id),o={id:rand(8),n:String(n).slice(0,80),v:{}};if(x){if(x.fid){o.fid=x.fid;o.mime=x.mime||'';if(x.v)o.v=1}if(x.e)o.e=x.e;if(x.src)o.src=String(x.src).slice(0,300);if(x.by){o.by=x.by;o.cid=x.cid}}S.p.push(o);if(!x||S.cur<0)go(S,S.p.length-1);push(id);if((o.fid||o.src)&&o.by&&!(o.src&&/youtu\.?be/i.test(o.src)&&!process.env.YTDLP_PROXY))AI.enqueue(id,o.id)}
// AI Quality Score (analyzer.js). ENV: GEMINI_API_KEY, GEMINI_MODEL, AI_ENABLED=0 (вимкнути). Стан у треку: x.ai={s,sc,n,t,m}; повний звіт — у Redis.
const VC=require('./vocal');
const AI=require('./analyzer')({
 find:(rm,tid)=>{const o=DB.rooms[rm],x=o&&o.S.p.find(p=>p.id===tid);return x&&(x.fid||x.src)?{fid:x.fid||'',src:x.src||'',tok:o.S.tg,ai:x.ai||null}:null},
 set:(rm,tid,a)=>{const o=DB.rooms[rm],x=o&&o.S.p.find(p=>p.id===tid);if(x){x.ai=a;push(rm)}},
 pending:()=>Object.entries(DB.rooms).flatMap(([rm,o])=>o.S.p.filter(x=>(x.fid||x.src)&&x.ai&&(x.ai.s==='q'||x.ai.s==='r')).map(x=>({rm,tid:x.id})))
});
const uid=d=>{const u=d.user||{};return String(d.uniqueId||u.uniqueId||u.displayId||u.idStr||u.id||'')};
const avUrl=d=>{try{const u=d.user||{},p=u.profilePicture||{},c=[d.profilePictureUrl,u.profilePictureUrl,Array.isArray(p.url)?p.url[0]:p.url,Array.isArray(p.urls)?p.urls[0]:p.urls,u.avatarThumb&&(u.avatarThumb.urlList||[])[0],u.avatarMedium&&(u.avatarMedium.urlList||[])[0],u.avatarLarger&&(u.avatarLarger.urlList||[])[0]];return String(c.find(x=>typeof x==='string'&&/^https:\/\//.test(x))||'')}catch(e){return ''}};
function vote(id,u,n,nm,av){const S=S_(id),c=S.p[S.cur];if(S.mode==='fb')return;if(c&&!c.cl){const had=c.v[u]===10;c.v[u]=n;push(id);if(n===10&&!had&&nm){const d='event: ten\ndata: '+JSON.stringify({u:String(nm).slice(0,24),a:av||''})+'\n\n';rt(id).cl.forEach(r=>r.write(d))}}}
function ev(id,name,o){const d='event: '+name+'\ndata: '+JSON.stringify(o)+'\n\n';rt(id).cl.forEach(r=>r.write(d))}
function likeEv(id,u,n,k,a){ev(id,'like',{u:String(u||'').slice(0,30),n:String(n||u||'').slice(0,30),k:Math.max(1,Math.floor(+k||1)),a:a||''})}
function giftEv(id,u,n,a,dm){ev(id,'gift',{u:String(u||'').slice(0,30),n:String(n||u||'').slice(0,30),a:a||'',d:+dm||1})}
const act={
 add:(id,x)=>addSong(id,x),
 sel:(id,x)=>{const S=S_(id);if(Number.isInteger(x)&&S.p[x]){go(S,x);push(id)}},
 next:id=>{const S=S_(id),c=S.p[S.cur],n=S.p.findIndex((p,i)=>!p.h&&i!==S.cur);if(c&&!c.h)c.h=Date.now();if(n>=0)S.cur=n;push(id)},
 mark:(id,x)=>{const S=S_(id),t=x&&S.p.find(p=>p.id===x.id);if(t){if(x.h){if(!t.h)t.h=Date.now()}else delete t.h;push(id)}},
 undo:id=>{const S=S_(id),c=S.p[S.cur];if(c){const k=Object.keys(c.v).pop();if(k)delete c.v[k];push(id)}},
 del:id=>{const S=S_(id);if(S.cur>=0){if(S.p[S.cur])AI.forget(id,S.p[S.cur].id);S.p.splice(S.cur,1);S.cur=S.p.findIndex(p=>!p.h);push(id)}},
 reset:id=>{const S=S_(id);S.p.forEach(x=>AI.forget(id,x.id));S.p=[];S.cur=-1;S.all=false;S.free=[];S.lim={};push(id)},
 tt:(id,x)=>{S_(id).tt=String(x||'').replace('@','').trim();startTT(id);push(id)},
 tg:(id,x)=>{S_(id).tg=String(x||'').trim();startTG(id);push(id)},
 say:(id,x)=>{say(id,x)},
 vclose:(id,x)=>{const c=S_(id).p.find(p=>p.id===x);if(c){c.cl=1;push(id)}},
 vopen:(id,x)=>{const c=S_(id).p.find(p=>p.id===x);if(c&&c.cl){delete c.cl;push(id)}},
 air:(id,x)=>{AI.enqueue(id,String(x||''),{force:1})},
 unlim:(id,x)=>{const S=S_(id),t=S.p.find(p=>p.id===x);if(t&&t.by){const f=S.free=S.free||[];if(!f.includes(t.by))f.push(t.by);if(S.lim)delete S.lim[t.by];push(id);if(S.tg&&t.cid)tgSend(S.tg,t.cid,'🔓 Ведучий зняв ліміт на весь ефір — надсилайте скільки хочете. Просто надішліть наступний трек (аудіо чи посилання) або натисніть «'+BTN+'».',KB)}},
 all:id=>{const S=S_(id);S.all=!S.all;push(id)},
 ann:id=>annLive(id,true),
 vip:(id,x)=>{const n=String(x||'').replace('@','').trim().toLowerCase().slice(0,40);if(!n)return;const S=S_(id),v=S.vip=S.vip||[],i=v.indexOf(n);if(i<0)v.push(n);else v.splice(i,1);push(id)},
 mode:(id,x)=>{S_(id).mode=x==='fb'?'fb':'';push(id)},
 vc:(id,x)=>{S_(id).vc=x==='light'||x==='medium'?x:'';push(id)},
 like:(id,x)=>likeEv(id,'test','Test',+x||1),
 gift:(id,x)=>giftEv(id,'test','Test','',+x||1)
};
function stop(id){const R=rt(id);clearTimeout(R.tmr);Object.values(R.out||{}).forEach(o=>{clearTimeout(o.tm);try{o.c.disconnect()}catch(e){}});try{R.conn&&R.conn.disconnect()}catch(e){}R.conn=null;R.gen++;R.cl.forEach(r=>r.end());delete RT[id]}
const body=(q,f)=>{let b='';q.on('data',c=>{b+=c;if(b.length>1e6){b='';q.destroy()}});q.on('end',()=>{let j={};try{j=JSON.parse(b)||{}}catch(e){}f(j)})};
const page=(r,f,s)=>fs.readFile(path.join(__dirname,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});
 if(e||!s)return r.end(d);
 const sp=/^\/[a-z0-9-]*$/i.test(s)?s:'/';
 r.end(String(d).replace('</head>','<link rel="manifest" href="/manifest.webmanifest?s='+sp+'">'+(sp==='/admin'?'<script defer src="/admin-ai.js"></script>':'')+'\n</head>'))});
const ICONS={'icon-192.png':Buffer.from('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','base64'),'icon-512.png':Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAMAAADDpiTIAAABgFBMVEX//////v/S3/4hz/8pwv8uuv8ys/82rf84qP87pP8+oP9jc/5Zcv9YdP9VeP9Xdv9Pgv9Rf/9TfP9Bm/9Dl/9Fk/9HkP9Jjf9Liv9Mh/9OhP98TvxxSv9wTP91Rf9zR/95Pv53QP92Qv+EO/OBO/eAO/h/PPp/O/l+O/p9PPx9O/t8O/x7O/16O/5gZv9faP9eav9cbf9dbP9jYf9iY/9hZP9lXv9kX/9pV/9rVP9oWv9mXP9sUv9tUP9qU/9uTv/0LnrrL4PmL4niMI7dMJLaMZbXMZnUMZzSMp/PMqLNMqXKMqfJM6nGM6vEM67BM7HANLK+NLS8NLa7NLi5NLm4NLu2Nb21Nb6zNcCxNcKvNcStNsasNsirNsmmOdClN8+kN9GiN9KgOdehN9SfN9aeN9ecOtucONmbONqZONydN9iXOuCXON6WOOCpNsuoNsynNs6cLtKTOeOSOeSROeWQOeeNOemLOuuJOu2IOu+GOvGFOvKEOvOFOfKDOvWQNuTbpWuGAAAYn0lEQVR42u3diXsbt5nHcQxlJ3XUbZM2aZtSsiUrkixZ7LY5fMfes2327LFH22yVxG5oy7S7kWVddiX96wUwmINDYETOgDMv+P7w5HmSKPaTPPl8MRySA0D8Xb3x96XjHyzjH0fGPxXHP+fHz3PjF+n4ZTY+y49/Sca/mvFvyfj3ZPxHbvynGb+S49fJ+I0Zv9Xjv+Lx32r8jxn/K8fvzPh9Mv5gxufJ+D85/ijHn5Px/3J8E48v9PhSj6/0eJSMP8nxtRxP5XisxhM5dsx4loznyXhhxp4cL+XYT8ZBOg7jcWTGsRqvzBAh+f/c5v9LT/6/Kvr/Ziz/3xX9/1D0/+NY/l8V/b+2+e+c6/9yMv/XAvOf8/x/XS8AzP/Q53+9AOAfvn+dAOA/A/5/EfBn7V89APjPhH/lAOA/G/5VA4D/jPhXDAD+M+J/eirgz3n+VwsA/rPjXyUA+M+Qf4UA4D9L/pMHAP+Z8p84APjPlv8HAv6s/ScMAP6z5j9ZAPCfOf+JAoD/7PlPEgD8Z9B/ggDgP4v+qwL+rP3HDgD+s+k/bgDwn1H/MQOA/6z6jxcA/GfVf31dwJ/z/B8rAPjPsP8YAcB/lv3PDwD+M+1/TcCftf95AcB/xv3PCQD+s+5fHgD8Z95/U8CftX9ZAPBn4F8SAPw5+LsDgD8L/+sC/qz9XQHAn4m/IwD4c/G3BwB/Nv5bAv6s/W0BwJ+RvyUA+HPyHw0A/qz8RwKAPyv/Xk/An/P8LwYAf27+wwHAn53/UADw5+efDwD+DP1zAcCfo38WAPw5+i8tCfhznv9pAPDnOf+TAODP1T8OAP5s/XUA8Ofrvyzgz9pfBgB/zv7LAv6s/c8JAP6z7l8eAPxn3r80APjPvv9VAX/W/iUBwJ+DvzsA+LPwdwYAfx7+rgDgz8TfEQD8ufjbA4A/G39rAPDn439ZwJ+1vyUA+HPyHw0A/qz8RwKAPy//YgDwZ+ZfCAD+3PyvCPiz9h8KAP78/PMBwJ+hfy4A+HP0zwKAP0v/NAD48/RPAoA/U38TAPy5+i8I+LP21wHAn6+/CgD+jP1lAPDn7L8g4M/a3xoA/Pn4Lwr4s/a3BAB/Tv6jAcCflf9IAPDn5V8MAP7M/B8I+LP2Hw4A/uz8hwKAPz//fADwZ+ifCwD+HP2zAODP0j8NAP48/ZMA4M/U3wQAf67+nwr4s/bXAcCfr78KAP6M/WUA8Ofs/6mAP2v/ewL+rP1HA4A/K/+RAODPy78YAPyZ+RcCgD8z//v3Bfw5z//7twX8WfvnA4A/Q/9cAPDn6J8FAH+W/mkA8OfpnwQAf6b+twT8WfvHAcCfrb8OAP58/VUA8GfsLwOAP2f/WwL+rP1HA4A/K/+RAODPy/+OgD9r/0IA8OfmPxwA/Nn5DwUAf37++QDgz9A/FwD8OfpnAcCfpX8aAPx9+GcFhOJ/V8Dfn//ZWeJ/NDzo+psA4O/B/2C/Uxjdk0Pq/nEA8Pfy+r8XieHRiQOg7K8DgL8X/7ODqDA6J+T9VQDwr+OvCziT42DQj0T+GhAJHQBt/xsC/lX9dQCK/mx/0Jev+MUXgDgA4v43BPyr+b+I7V/m7CNLANT9hwOA/5j+2n5P2UfGXg3hCICy/1AA8D/Pf2DwX5xjnwZA3j8fAPxL/AcDia/sBwV74RwmANL+N28K+J/nL+0Hz7V9f1z7XAC0538uAPiP+g+q2mcBUPdPA4B/wX9H2T+vaD8SAFn/JAD45/37fVlAHftiAHT9PxLwz/v3pb3E331Wz74QAGH/OAD4S/6+wn+2u/usX99+OADK/joA9v7K/snO7u6OL/s0APL+KgC2/pq/33/8dFfbb6cf59e2zwdA218GwNb/4eOHD5X9E//2uQCI+38sWPo/fBjbP+0/nIp9FgB1/+EAGPhr+6+l/e7DKdoPBUDafyiAWfeX9I/+pO23p2yfD4C2fz6AmfZ/+KhJ+1wAxP1zAcys/yP5R8P2WQDE/T/5RMy0vypA2W83bJ8GsEJ8/mcBzJq/JP+yPfuhAEj7JwHMkr+y/1LSf9WefT4A2v4mgBnxV/ZffCHtv1T0LdrnAiDu/xMxM/7S/htp/wUF+ySA0xXq/iqAXwTvv739jbL/JmcftWpfCICw/1AAwc5/cvbDAVD2/4mYhflPzn4oANL+uQAC9d/dJmifBLC+Qt3/b0Xo8393m6B9LgDi/mkA4b7+b1PETwOg7p8EEO77P3UFoBvAKXV/E0DA7/9JB3DtlLp/HEDIn//QDoC8/09F6J//kglg5EbUBEDbXwUQtP82hQDs70LiAIj7ywDC/v6n5QCyd6BRVNwkRgawSd7/pyLw73/bC2DYvtt9dfJ6ZJOoOADK/kMBhPj9fysB5OzVdpDd4xM9ju0BUPb/8EMR+PMfTQdQsD98pen1AqCTlZEArn9AfP7nAwjz+Z8GAyja63n/6jhb/2kNgLh/FkCoz381EkDR/khf8bMdoJT/ijUA6v5pAKE+/zn1AAr2+8r+2GwAOrT/izWAVer+SQDBPv87zQCK9ocnJyX7v9sC2Fqj7v8zEfjz31MKYMReqWcHQNj2/1w5tQZA3D8OIOTn/70HMGzfH6jTH8Y5/8MWQG+Nur8K4LOQ1/94DWDE3hwBMtb5L84ASPsXAwhu/ZevAIr2agf4yc7/cQVA2/9n4rPA1//VD8Bmf1bl/CdrAMT9hwMIcf1nrQCK9mfGvtr5b7YAqPsPBRDk+t+qAVjt0xNgKp3/5wiAtH8+gCDX/1cJwGqvTwCpd/6jPQDa/rkAAt3/YbIA7PbqCJDa5386AiDu/20R+v4fYwdgtU8OgPFy/qstAOr+aQDB7v8yTgBF++fxqR8Dz+f/WgLYoO6fBBDs/k/nBVCw7yt7c/6H7/OfV+0B0PY3AQS8/5c7gKL9s8R+Sud/r3ZtARD3jwMIef83awDZY7qpfXz+x1TPf7cFQN1fBxD0/o+jAQzb7+zumsNfxjr/tbq/OwDK/iqAsPf/tF8BOp3t2H5npz/YGf/83xrz/4N1RwCk/WUAge//Wgwgioz9zhN9/MdE5z/X8HcGQNv/2yL0/X9HAhD9XXP8x8Tnf9fxdwVA3P9vROD7f1sC2N7pVzv/vZb/6qo1AOr+aQCh7v9uCeDhbr8N/9VrlgCWqPsnAQS7/789gDbmvzsAyv4mgHDP/7DeA/Rb8HcHQNo/DiDg819KA2jSf33NEQBt/++KwM//KQugUf/1tU1rAMT9VQBBn/9UEkCz/tfsAVD3lwEEfv6XLYA2/MsCIOz/XRH4+X/OAJr2LwmAsn8aQKjnP7oCaNz/2tp1RwCk/b8jAj//0xFA8/6b1gCWqfubAAI+/9USwLM2/F0BEPePAwj4/O/HZQE06e8IgLq/DiDk89/LrgCN+m9ubDkDIOyvAgjZXwbwcCSAs50W/K+7A6DsLwMI2v/pY2cADfvbA7hK3f87InD/vi2AQQv+zgBo+2cBhOnvDKBx/+sbPWsAxP3TAAL1lwH0bQE0779lD4C6//dE2P6OK0AL/uUBkPU3AQTrf04ADfqXBkDXPw4gXP8n9peAFvy3tmwBXKburwMI2L80gGb93QFQ9lcBhOxfFkDD898ZAGl/GUDQ/iUBNOzvDIC2//dE2P47zgCa9pfDGgBx/yyAMP2dATTvv2QNgLp/GkCg/q4AWpj/JQEQ9k8CCNV/Z8caQAv+1gCWyfubAML1twbQir8zANL+74jA/XeeuQNo1t8VAG1/HUDI/iUBNOzvCIC4vwogaH93AE372wOg7i8DCNt/58wRQOP+S0uWAMj7vyMCn/+uAJr3X152B0DXfyiAAP1dAbTh7w6AsH8+gBD9HQG04u8MgLJ/LoAg/Z8NbAG04+8KgLR/FkCY/s4AWvC3BbBA3P/tt0XY/q4A2vC3BHB1gfj8TwMI1d8RQBv+V60BEJ//SQDB+pcE0LR/SQCE/eMAwvV/bg2gFX93AJT9dQAB+zsDaN7fGQBpfxVAyP6uAFrwv3rVEsAidX8ZQND+jgDa8L9sCeDKInX/t0XY/uUBNDr/7QFQ9/+xCNu/NIBG/UsCoOyfBBCqvz2ANvzdAZD2NwEE618SQNP+rgBo+8cBhOv//IUrgMb9HQEQ99cBhOzvCqB5f3sA1P1VAEH7OwJowd8aAHX/998XgfvbA2jD//LlkgCozn8ZQOD+5wTQoP8VSwAL1Oe/CSBg//IAmvQvCYCwvwrg1yH7WwNoxf/KFUsAn1L3zwcQpH9ZAA37uwIg7f++CHv+v9hzB9C0vyMA2v5ZAIH6WwIYtORvD4C4fxpAqP7OAJr3twZA3f9HInB/VwAt+NsCuEfd3wQQrr8jgBb8FywBPLhH3T8OIFz/ly8tARy14u8KgLa/DiBkf2sArfgvLFgDIO6vAgjavySApv2tAVD3lwGE7W8JoHs0Vf/LuTG8/4MrAMr+PxKB+zuvAFPx7yUjTmHY3xbAber+WQBh+u+7rgD+/HsKX6N35ZjvxEP99ZWry1dT/YVFRwC0/X8owvbf37cH4Hf/t16v25Xo0fC/KJI/mpcVxA0sOgIg7p8EEKy/PQBv+/8q/CWJHyXo2TA/0RFcUes/rAFQ9zcBhOtfGkD9/Z+1fkYvhi8B5ieRakAmYAuAun8cQMD+1gD8+C/pK7+RFo5h/lnU6dpvAqn7qwB+G7K/LYATH/6KX135S/BzEegEHowEcJ+8fxpAqP7uAOqd/yITiPnFWCNOoPASYQIg7f9DEfb8dwdQw99M//H5zb945Aed+7eo+5sAgvU/2D8bWAOo6b8xKb8Y/fVxAMT94wDC9T84sAdQy39LTf9J+W2XBBkAdf8fiMD9Dw5sAdTxVwcAWi7o9QIg668CCNvfGUBVf3n352H6DwdA118GELi/LYDa/kJ4DYCw/w9E6P6OAKq//vvy1wHcoe6fBBCu/5E1AAL+aQCk/U0A4fofHHUtAVT9/Gep1/XmnwRA2z8OIGD/0gAq+EeR5wCI++sAQvY/LAlg8vO/lzr+/OMAqPu/JwL3Lwmgwvc//m4ACgGQ9ZcBhO3vDqDS+e/RdAKg6/+eCNzfGkDV7/+9XgByARD2jwMI2N8VQBX/rs/5nwuAsr8OIGR/RwCVnv/yewFIAyDtrwII2t8eQCX/whNdvgKg7S8DCNv/8MQSQJXnv71+BpQGcJe6/3si8Pl/5Ahg8uf/fb8CxAFQ908DCNXfEUCF9R/TC4CyfxJAsP7WAF5V8fd9C6ADuEHd3wQQrr81gJUq67/8fgqUBUDb/11Bf/1v7gnQodu/o9IAJl3/6/0e0ARA3F8HQNd/b+8sG+oJ0LOD4v4vjgAmXv89pQCo+6sAiPq/0Ph7g36/kxvdwf7h0cnR0TkBTL7+f4oBUPaXAZD01/qDfsfy9axalt3dPzpxB3C6UmH/h6kEcJe8/7uCov8LOfP7yZrsqDCSVdn7xyfHR0fH7gAm2/9jGjeB83dvUvfXAZDb//msn63Jtq7HjUwDJyfuACbd/2UKbwPn75L3VwFQ2//9Rb8jzluVmy7KPnEFMPn+T76/C4oiGQB1fxkAsfMfNP9YV2P9azpdewAT+1+dwpeBmp+2/7uC1vkvZ/1JVmXqTjrF/+/davu/+b4LVPeAH5H3/74g5T+YeFHuyK+WAaxW2v9v2fNdoL4HJO+fBtC+/0BO/6jCqrzIFcCE+39e9vxIaNS5GYB/EgAFfz39PUy87nql/V8vL3c9PxMsXwHI+5sAiPhHXhZlxwFUOP/d5/sA+XLyccxP2z8OgIJ/39PbcBnAtYrnvy/7XRd2NwR/FcDvZ8nfXAGq7f/t7xKQXQCI++cDmAn/+ApQ/fzvKPL2FiAI/+8LEvN/EHlclG0CqLL///K8r9ehTiD+WQAtvv/fe+Hz7kt0Nz+ofP6DnxcB6R+/AaDvnwbQ6uc/Pt+AmwAqn//h4b9FXs7mQ/FPAqB0/rePAGqc/1q7AO3/cSD+JoB2P//1vCa3u1nDf6F2AWH5xwG0+/2f7zW5cQBVz3+qW0Bg/jqAdv0Hvr+D6V5fq3f+32L1zyTl7+sE5f+WaP35D+9fw6sA6p3/dqVT8W2p+nb646D8ZQDt+u/tRZH/AOr5Ly5e6Vb5YipSl/+7wdz/a/+3RNvP//W9P4kXB1DdX5//s9iJKjyZ0Anl87/UPwugred//S/J7G6t1fXXR0BN9HBKzH/zZmj+aQCtrf+YTgB1/R8sPlhYmO+I8RqIDH8Y3/8N+ScBtOXv+z2ACaC2vxqfPngwr9cmjPOAsuK/GaC/CaC1+e/9FiANoLa/LEAmYM4MjJxLFNSfO/K1X/LfDNA/DqC99Z9TCaC35sVfFXDvQdqAe43S/A3NH6S/CuDz9vz3vN8DmgA8+csC7t379MH9O/OuVYrz82oLiI+CeP7T5p8PoIX131MKYMObvwrg9u3b9+W4dWd+Pr9OeX5ezvxbt+7eoL/+r8T/LfF5q+v/pxeAN//4/O9bt+7nhv6bW2b3j6D9swDa2f9jagF49jfnP94Z3v2b/P4v5/pfuiTa3f/F/weBUdTd2piSP/nzXyae/2kAbe3/c9b3/jFAtLa1Af9x/U0Are3/5fNx0ORxvB78x/ePA2hx/zf/3wabAOA/lr8OoM39/6bwOIAOAP7j+asAWt3/UX0Z4PkWQAUA/zH9ZQAt7/951vF8TAv8J/G/JFr23z/zuyg7Uq8A8B/bXwfQ8v6/Ha9H9fU2evAf318F0K6/z0tApC8A8J/AXwbQ/v7fPo9rhv9k/pcEhfO/PT0VFEWdjd4W/CfxjwNo+/xnP5cA/QKwBP+J/L8lMv4Wz//1tCgb/hP75wNo8/wPL4uyO7j+T+z/LfFnEue/HnpYlC39t+A/oX8WQMvnfx7WXpTd6fXgP7F/GkDb5z/qAqLq93/wr+afBND6+V+HR8fVNwqVv62L638lfxMAhfPfjk+6UaWLgJr+8v4f/lX84wAo+OvjfypcBPSyvDW8/6vorwMg4n98fHKs1uBEk/J3e/Cv6q8CIOMvx8mhTiAanz/qbCVfAMN/cn8ZACX/V8cn8nUgGuvMmCjml3d/+P6nuv+bgpS/GiYB+5Fhw8tyO1159cfzH3X8dQCk/HUCx3EDllXZ2brcTqd7XfLj+Y9a/ioAav6vX8sETlbSVdliZEm2WpOt9Lc28PxfTX8ZAD3/169XVvTxv10ZQeGBMbUkW175pf71DTz/X9//TUHR/y9yyAZOT1fX109XuroDfXK0HGubPY2P9X9e/JMAyPnH53+vqPO/Vq9d29TrvXsSfHNzc21tYwrrv5n6mwCI+pvz/+JDwNbisbm5uXkd/r784wBo+6+urtbY/x/+pf46APjz9VcBwJ+xvwwA/pz93xTwZ+1vAoA/V/84APiz9dcBwJ+vvwoA/oz9ZQDw5+z/hoA/a38TAPy5+scBwJ+tvw4A/nz9VQDwZ+wvA4A/Z/83BPxZ+ycBwJ+pvwkA/lz94wDgz9ZfBfAI/nz98wHAn6H/GwLzn7V/FgD8WfqnAcCfp38SAPyZ+psA4M/V/6KAP2t/HQD8+fqrAODP2F8GAH/O/hcF/Fn76wDgz9dfBQB/xv4yAPhz9r8o4M/aPw4A/mz9VQBP4c/X3wQAf67+FwXmP2t/HQD8+fqrAODP2F8GAH/O/hcF/Fn7xwHAn62/DgD+fP1VAPBn7C8DgD9n/4sC/pz9L1wQ8Oc8/3UA8GfsLwOAP2f/CwL+rP2zAODP0j8NAP48/ZMA4M/U3wQAf67+cQDwZ+uvAngGf77++QDgz9D/gsD8Z+2fBQB/lv5pAPDn6Z8EAH+m/iYA+HP1jwOAP1t/HQD8+fqrAODP2F8GAH/O/hcE/Fn7ZwHAn6V/GgD8efonAcCfqb8JAP5c/eMA4M/WXwcAf77+KgD4M/aXAcCfsf/cnIA/5/mfBQB/nv5JAPBn6m8CgD9X/zgA+LP11wHAn6+/CgD+jP1lAPDn7D8n4M/aXwcAf77+KgD4M/aXAcCfs/+cgD9r/zgA+LP1VwHsw5+vfz4A+DP0nxOY/6z9swDgz9I/DQD+PP2TAODP1N8EAH+u/nEA8GfrrwOAP19/FQD8GfvLAODP2X9OwJ+1fy4A+HP0zwKAP0v/NAD48/RPAoA/U38TAPy5+scBwJ+tvw4A/nz9VQDwZ+wvA4A/Z/85AX/W/kkA8GfqbwKAP1f/OAD4s/XXAcCfr78KAP6M/WUA8OfsPyfgz9o/DQD+PP2TAODP1N8EAH+u/nEA8GfrrwOAP19/FQD8GfvLAODP2X9OwJ+1fxwA/Nn66wDgz9dfBQB/xv4yAPhz9p8T8GftnwYAf57+SQDwZ+pvAoA/V/84APiz9dcBVPLvhe3/zpD/j9n6qwAS/9Oi/7rNv+dl/t8/z//mkP8no/4f0p3/lzz7T5FfBYD5z3j+z839FUjXb64ah7+tAAAAAElFTkSuQmCC','base64'),'apple-touch-icon.png':Buffer.from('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','base64')};ICONS['icon-maskable-512.png']=ICONS['icon-512.png'];
const send=(r,f,t,h)=>fs.readFile(path.join(__dirname,f),(e,d)=>{r.writeHead(e?404:200,Object.assign({'content-type':t},h||{}));r.end(d)});

function serve(){
 http.createServer((q,r)=>{
  const u=new URL(q.url,'http://x'),P=u.pathname.split('/'),no=c=>{r.writeHead(c);r.end()};
  const ok=w=>{if(!w)return false;const k=String(q.headers['x-key']||u.searchParams.get('key')||''),a=Buffer.from(k),b=Buffer.from(w);return a.length===b.length&&crypto.timingSafeEqual(a,b)};
  if(u.pathname==='/ai-view.js'||u.pathname==='/admin-ai.js')return send(r,u.pathname.slice(1),'application/javascript; charset=utf-8',{'cache-control':'no-cache'});
  if(u.pathname==='/sw.js')return send(r,'sw.js','application/javascript; charset=utf-8',{'cache-control':'no-cache','service-worker-allowed':'/'});
  if(P[1]==='icons'&&Object.hasOwn(ICONS,P[2])){r.writeHead(200,{'content-type':'image/png','cache-control':'public, max-age=86400'});return r.end(ICONS[P[2]])}
  if(u.pathname==='/manifest.webmanifest'){
   const s=u.searchParams.get('s')||'/',sp=/^\/[a-z0-9-]*$/i.test(s)?s:'/',adm=sp==='/admin';
   r.writeHead(200,{'content-type':'application/manifest+json; charset=utf-8','cache-control':'no-cache'});
   return r.end(JSON.stringify({id:sp,name:adm?'Адмінка':'Стрім-камера',short_name:adm?'Адмінка':'Рейтинг',description:'Оцінка пісень у прямому ефірі',lang:'uk',
    start_url:sp,scope:'/',display:adm?'standalone':'fullscreen',display_override:adm?['standalone']:['fullscreen','standalone'],orientation:adm?'any':'portrait',background_color:'#000000',theme_color:'#000000',
    icons:[{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}))}
  if(P[1]==='admin'&&P[2]==='api'&&q.method==='POST'){
   if(!ok(ADMIN))return no(403);
   return body(q,j=>{
    if(j.a==='ai'){const it=Object.entries(DB.rooms).flatMap(([rm,o])=>o.S.p.filter(x=>x.fid||x.src).map(x=>({rm,room:o.name,tid:x.id,n:x.n,ai:x.ai||null})));r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(AI.overview(it)))}
    if(j.a==='aireport')return AI.report(String(j.room||''),String(j.x||'')).then(v=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(v||null))}).catch(()=>{r.writeHead(500);r.end()});
    if(j.a==='airetry'){const qd=AI.enqueue(String(j.room||''),String(j.x||''),{force:1});r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({ok:qd}))}
    if(j.a==='add'){const nm=String(j.x||'').trim().slice(0,40),b=slug(nm)||rand(6);let id=b;while(DB.rooms[id])id=b+'-'+rand(2);DB.rooms[id]={name:nm||id,key:rand(6),S:{p:[],cur:-1,tt:'',tg:''}};dirty=true}
    if(j.a==='del'&&DB.rooms[j.x]){DB.rooms[j.x].S.p.forEach(x=>AI.forget(j.x,x.id));stop(j.x);delete DB.rooms[j.x];dirty=true}
    if(j.a==='lim'&&DB.rooms[j.x]){const S=DB.rooms[j.x].S;S.nolim=!S.nolim;dirty=true}
    if(j.a==='unlim'&&DB.rooms[j.x]){DB.rooms[j.x].S.lim={};dirty=true}
    if(j.a==='key'&&DB.rooms[j.x]){DB.rooms[j.x].key=rand(6);dirty=true}
    r.writeHead(200,{'content-type':'application/json'});
    r.end(JSON.stringify(Object.entries(DB.rooms).map(([id,o])=>({id,name:o.name,key:o.key,tt:o.S.tt,nl:!!o.S.nolim,st:rt(id).st,n:o.S.p.length}))))})}
  if(u.pathname==='/vocal')return page(r,'vocal.html');
  if(u.pathname==='/vocal/api'&&q.method==='POST'){
   if(!ok(ADMIN))return no(403);
   const pr=VC.mode(u.searchParams.get('preset'))||'light',ch=[];let n=0,big=false;
   q.on('data',c=>{if(big)return;n+=c.length;if(n>40e6){big=true;r.writeHead(413);r.end();q.destroy();return}ch.push(c)});
   q.on('end',()=>{if(big)return;VC.clean(Buffer.concat(ch),pr).then(o=>{r.writeHead(200,{'content-type':'audio/mpeg','cache-control':'no-store'});r.end(o)}).catch(e=>{console.log('VC page',String(e&&e.message||e).slice(0,120));no(500)})});
   return}
  if(P[1]==='watch')return page(r,'watch.html');
  if(P[1]==='football')return page(r,'football.html');
  if(P[1]==='admin')return page(r,'admin.html','/admin');
  if(P[1]==='r'){
   const id=P[2],o=DB.rooms[id];if(!o||!ok(o.key)){console.log('403 /r/'+id+'/'+(P[3]||'')+(o?' (невірний ключ)':' (кімнати немає)'));return no(403)}
   if(P[3]==='events'){
    console.log('SSE['+id+'] відкрито');const R=rt(id);r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache',connection:'keep-alive'});
    r.write('data: '+view(id)+'\n\n');r.write('event: chatinit\ndata: '+JSON.stringify(R.chat)+'\n\n');R.cl.add(r);q.on('close',()=>R.cl.delete(r));return}
   if(P[3]==='live')return live(id,q,r);
   if(P[3]==='ai'&&q.method==='GET'){const x=o.S.p.find(p=>p.id===P[4]);if(!x)return no(404);
    return AI.report(id,x.id).then(v=>{r.writeHead(v?200:404,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});r.end(JSON.stringify(v||null))}).catch(()=>no(500))}
   if(P[3]==='audio'){
    const x=o.S.p.find(p=>p.id===P[4]);if(!x||!x.fid||!o.S.tg)return no(404);
    return(async()=>{try{
     let b=await abuf(o.S.tg,x.fid),mime=x.mime;const cm=VC.mode(u.searchParams.has('clean')?u.searchParams.get('clean'):(o.S.vc||process.env.VOCAL_CLEAN));if(cm&&!x.v){try{const c=await VC.get(x.fid,b,cm);if(c){b=c;mime='audio/mpeg'}}catch(e){console.log('VC помилка',String(e&&e.message||e).slice(0,120))}}const T=b.length,m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range||''),h={'content-type':mime||'audio/mpeg','cache-control':'private, max-age=3600','accept-ranges':'bytes'};
     if(m&&(m[1]||m[2])){let a,e;if(m[1]===''){a=Math.max(0,T-+m[2]);e=T-1}else{a=+m[1];e=m[2]===''?T-1:Math.min(+m[2],T-1)}
      if(a>=T||a>e){r.writeHead(416,{'content-range':'bytes */'+T});return r.end()}
      h['content-range']=`bytes ${a}-${e}/${T}`;h['content-length']=e-a+1;r.writeHead(206,h);return r.end(b.subarray(a,e+1))}
     h['content-length']=T;r.writeHead(200,h);r.end(b);
    }catch(e){try{no(502)}catch(e2){}}})()}
   if(P[3]==='api'&&q.method==='POST')return body(q,j=>{console.log('API['+id+'] '+j.a+(j.a==='tt'?' '+j.x:''));if(Object.hasOwn(act,j.a)&&DB.rooms[id])act[j.a](id,j.x);r.end('ok')});
   return no(404)}
  page(r,'index.html',u.pathname)
 }).listen(PORT,()=>{console.log('Сервер запущено, порт '+PORT);if(!ADMIN)console.log('ADMIN_KEY не задано: адмінка вимкнена');if(!UU)console.log('Upstash не підключено: дані зникнуть після перезапуску')});
 setInterval(()=>Object.values(RT).forEach(R=>R.cl.forEach(r=>r.write(': ping\n\n'))),25000);
}

// Надсилання в чат TikTok (потрібні TT_SESSION і TT_IDC у Environment на Render)
const SESS=process.env.TT_SESSION||'',IDC=process.env.TT_IDC||'';
// новий формат сесії для свіжих версій tiktok-live-connector
const AUTH=SESS&&IDC?{session:{cookie:{type:'cookie',value:{sessionId:SESS,ttTargetIdc:IDC}}}}:{};
function sayRes(id,ok,m){const d='event: sayres\ndata: '+JSON.stringify({ok:ok,m:m})+'\n\n';rt(id).cl.forEach(r=>r.write(d))}
async function outConn(R,tg){
 R.out=R.out||{};let o=R.out[tg];
 if(!o){
  if(Object.keys(R.out).length>=3)throw new Error('забагато чужих ефірів одночасно');
  const T=require('tiktok-live-connector'),C=T.WebcastPushConnection||T.TikTokLiveConnection;
  const c=new C(tg,{signApiKey:process.env.EULER_KEY||undefined,sessionId:SESS,ttTargetIdc:IDC||undefined,...AUTH});
  await c.connect();o=R.out[tg]={c:c};c.on('disconnected',()=>{if(R.out&&R.out[tg]&&R.out[tg].c===c){clearTimeout(R.out[tg].tm);delete R.out[tg]}})}
 clearTimeout(o.tm);o.tm=setTimeout(()=>{try{o.c.disconnect()}catch(e){}if(R.out)delete R.out[tg]},120000);return o.c}
async function say(id,x){
 const R=rt(id),S=S_(id),text=String(x&&x.t||'').trim().slice(0,150),tg=String(x&&x.to||'').replace('@','').trim();
 if(!text)return;
 const TTK=process.env.TIKTOOL_KEY||'';
 if(!SESS||!IDC||!(TTK||process.env.EULER_KEY))return sayRes(id,0,'У Render (Environment) мають бути TT_SESSION, TT_IDC та TIKTOOL_KEY.');
 const now=Date.now();if(now-(R.sayT||0)<3000)return sayRes(id,0,'Занадто часто, зачекайте кілька секунд.');R.sayT=now;
 if(TTK)return sayTikTool(id,TTK,tg||S.tt,text);
 try{
  let c;
  if(!tg||tg.toLowerCase()===String(S.tt||'').toLowerCase()){c=R.conn;if(!c||(R.st!=='live'&&R.st!=='wait'))return sayRes(id,0,'Ваш ефір не підключено.')}
  else c=await outConn(R,tg);
  await c.sendMessage(text);sayRes(id,1,'Надіслано.')
 }catch(e){sayRes(id,0,'Помилка: '+String(e&&e.message||e).slice(0,140))}}

// Відео ефіру для /watch: шукаємо FLV-посилання в даних кімнати TikTok
const hasVideo=id=>{const R=rt(id);return !!R.flv&&(R.st==='live'||R.st==='wait')};
function findFlv(info){
 const d=info&&(info.data||info),su=d&&(d.stream_url||d.streamUrl);
 const q=su&&(su.flv_pull_url||su.flvPullUrl)||{};
 const direct=q.HD1||q.SD2||q.SD1||q.FULL_HD1||Object.values(q)[0]||(su&&(su.rtmp_pull_url||su.rtmpPullUrl));
 if(direct)return String(direct);
 // запасний варіант: інший формат відповіді
 let found='';const walk=(v,n)=>{if(found||n>12||!v)return;
  if(typeof v==='string'){if(/^https?:\/\/[^"\s]+\.flv(\?|$)/.test(v))found=v;else if(v[0]==='{'&&v.includes('.flv')){try{walk(JSON.parse(v),n+1)}catch(e){}}}
  else if(typeof v==='object')Object.values(v).forEach(x=>walk(x,n+1))};
 walk(info,0);return found}
async function loadVideo(id,c,info){
 let url=findFlv(info)||findFlv(c.roomInfo);
 if(!url&&typeof c.fetchRoomInfo==='function'){try{url=findFlv(await c.fetchRoomInfo())}catch(e){console.log('VIDEO помилка['+id+']',String(e&&e.message||e).slice(0,100))}}
 const R=rt(id);if(R.conn!==c)return;R.flv=url;console.log('VIDEO['+id+'] '+(url?'посилання знайдено':'посилання не знайдено'));push(id)}
async function live(id,q,r){
 const R=rt(id);if(!hasVideo(id)){r.writeHead(404);return r.end()}
 const ac=new AbortController();r.on('close',()=>ac.abort());
 const tm=setTimeout(()=>ac.abort(),15000);
 try{
  const f=await fetch(R.flv,{signal:ac.signal,headers:{'user-agent':'Mozilla/5.0',referer:'https://www.tiktok.com/'}});clearTimeout(tm);
  if(!f.ok||!f.body){console.log('VIDEO['+id+'] TikTok відповів '+f.status);if(R.conn)loadVideo(id,R.conn);r.writeHead(502);return r.end()}
  r.writeHead(200,{'content-type':'video/x-flv','cache-control':'no-store','x-accel-buffering':'no'});
  require('stream').pipeline(require('stream').Readable.fromWeb(f.body),r,()=>{});
 }catch(e){clearTimeout(tm);console.log('VIDEO помилка['+id+']',String(e&&e.message||e).slice(0,100));if(!r.headersSent&&!r.destroyed){r.writeHead(502);r.end()}}}

// Надсилання через TikTool (потрібен TIKTOOL_KEY)
async function sayTikTool(id,key,channel,text){
 if(!channel)return sayRes(id,0,'Ваш ефір не підключено.');
 try{
  const f=await fetch('https://api.tik.tools/chat-send',{method:'POST',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/json','x-api-key':key,'x-cookie-header':'sessionid='+SESS+'; tt-target-idc='+IDC},body:JSON.stringify({channel:channel,text:text})});
  const j=await f.json().catch(()=>({})),d=j.data||j,code=d.status_code!==undefined?d.status_code:j.status_code;
  console.log('TIKTOOL['+id+'] '+f.status+' '+JSON.stringify(j).slice(0,200));
  if(f.ok&&code===0)return sayRes(id,1,'Надіслано.');
  const why=f.status===401||f.status===403?'ключ не підходить або тариф не дозволяє надсилання':f.status===409?'ефір зараз не йде':String(j.error||j.message||d.status_msg||'код '+f.status).slice(0,120);
  sayRes(id,0,'TikTool: '+why)
 }catch(e){sayRes(id,0,'TikTool не відповідає: '+String(e&&e.message||e).slice(0,100))}}

// TikTok: чат ефіру, повідомлення "1".."10" = оцінка
function startTT(id){
 const R=rt(id),S=S_(id);clearTimeout(R.tmr);R.flv='';
 if(R.conn){try{R.conn.disconnect()}catch(e){}R.conn=null}
 if(!S.tt){R.st='off';return}
 try{
  const T=require('tiktok-live-connector'),C=T.WebcastPushConnection||T.TikTokLiveConnection;
  const c=R.conn=new C(S.tt,{signApiKey:process.env.EULER_KEY||undefined,sessionId:SESS||undefined,ttTargetIdc:IDC||undefined,...AUTH});R.st='connecting';console.log('TikTok['+id+']: @'+S.tt);
  let ended=false;const again=st=>{if(R.conn!==c)return;clearInterval(R.tmr);R.conn=null;R.flv='';R.st=typeof st==='string'?st:(ended?'ended':'off');push(id)};
  let ready=false;const LV=new Set(['roomUser','member','chat','like','gift','social','follow','share','emote','questionNew']);const EV=T.WebcastEvent||{},seen={},oe=c.emit;c.emit=function(n,a){const k=n==='decodedData'?n+':'+a:n;if(typeof n==='string'&&n!=='rawData'&&!seen[k]){seen[k]=1;console.log('EVT['+id+'] '+k)}if(ready&&R.conn===c&&R.st==='wait'&&LV.has(n)){R.st='live';push(id)}return oe.apply(this,arguments)};
  c.on(EV.CHAT||'chat',d=>{console.log('CHAT['+id+'] keys='+Object.keys(d).join(',')+' comment='+JSON.stringify(d.comment)+' content='+JSON.stringify(d.content)+' user='+(uid(d)));const t=String(d.comment||d.content||'').trim(),m=t.match(/^(10|[1-9])$/),u=uid(d);if(u&&t)ev(id,'say',{u:String(u).slice(0,30),n:String(d.nickname||(d.user&&d.user.nickname)||u).slice(0,30),a:avUrl(d),t:t.slice(0,60)});if(m)vote(id,u,+m[1],d.nickname||(d.user&&d.user.nickname)||u,avUrl(d));else if(t)chatMsg(id,d.nickname||(d.user&&d.user.nickname)||u,t)});
  c.on(EV.LIKE||'like',d=>{console.log('LIKE['+id+'] likeCount='+d.likeCount+' count='+d.count+' total='+(d.totalLikeCount||d.total)+' ukeys='+(d.user?Object.keys(d.user).join(','):'-')+' uid='+uid(d));const u=uid(d);if(u)likeEv(id,u,d.nickname||(d.user&&d.user.nickname)||u,d.likeCount||d.count,avUrl(d))});
  c.on(EV.GIFT||'gift',d=>{console.log('GIFT['+id+'] keys='+Object.keys(d).join(',')+' repeatCount='+d.repeatCount+' repeatEnd='+d.repeatEnd+' details='+JSON.stringify(d.giftDetails||d.gift||null).slice(0,200)+' uid='+uid(d));const gt=(d.giftDetails&&d.giftDetails.giftType)!=null?d.giftDetails.giftType:d.giftType;if(gt===1&&!d.repeatEnd)return;const u=uid(d);if(!u)return;const one=d.diamondCount!=null?d.diamondCount:(d.giftDetails&&d.giftDetails.diamondCount)||1;giftEv(id,u,d.nickname||(d.user&&d.user.nickname)||u,avUrl(d),one*(d.repeatCount||1))});
  c.on('disconnected',again);
  c.on('connected',s=>console.log('TT connected['+id+'] room='+(s&&s.roomId)));
  c.on('error',e=>console.log('TT error['+id+']',e&&e.message||e));
  c.on(EV.STREAM_END||'streamEnd',()=>{ended=true;if(R.conn===c){R.st='ended';push(id)}});
  c.connect().then(state=>{const rs=c.roomInfo&&c.roomInfo.status;console.log('TT connect OK['+id+'] roomStatus='+rs);ready=true;if(R.conn===c){if(rs===4){ended=true;R.st='ended'}else R.st='wait';push(id);if(!ended)loadVideo(id,c,state&&state.roomInfo);const chk=()=>{if(R.conn!==c||ended||typeof c.fetchIsLive!=='function')return;Promise.resolve().then(()=>c.fetchIsLive()).then(l=>{console.log('TT isLive['+id+']='+l);if(l===false&&R.conn===c&&!ended){ended=true;R.st='ended';push(id);try{c.disconnect()}catch(e){}}}).catch(e=>console.log('TT isLive помилка['+id+']',String(e&&e.message||e).slice(0,100)))};chk();clearInterval(R.tmr);R.tmr=setInterval(chk,60000)}}).catch(e=>{const m=String(e&&(e.message||(e.exception&&e.exception.message))||e);console.log('TikTok помилка:',m);again(/isn.t online|UserOffline/i.test(m+' '+String(e&&e.exception&&e.exception.name||''))?'nolive':'off')});
 }catch(e){console.log('TikTok збій:',e&&e.message||e);R.st='off';push(id)}
}
// Telegram: бот питає назву, виконавця і трек; кожній кімнаті потрібен свій бот
function yt_(i){return 'https://www.youtube.com/embed/'+i+'?autoplay=1&playsinline=1&enablejsapi=1'}
function embed(u){let x,m;try{x=new URL(u)}catch(e){return ''}
 const H=x.hostname,h=H.replace(/^(www|m)\./,''),p=x.pathname,v=x.searchParams.get('v')||'';
 if(H==='music.apple.com')return 'https://embed.music.apple.com'+p+x.search;
 if(h==='youtu.be'&&(m=p.match(/^\/([\w-]{11})/)))return yt_(m[1]);
 if(h==='music.youtube.com'||h==='youtube.com'){if(/^[\w-]{11}$/.test(v))return yt_(v);if(m=p.match(/^\/(shorts|embed|live)\/([\w-]{11})/))return yt_(m[2])+(m[1]==='shorts'?'&shorts=1':'')}
 if(h.endsWith('tiktok.com')&&(m=p.match(/\/video\/(\d+)/)))return 'https://www.tiktok.com/player/v1/'+m[1]+'?autoplay=1&controls=1&rel=0&music_info=0&description=0';
 if(h==='soundcloud.com')return 'https://w.soundcloud.com/player/?auto_play=true&url='+encodeURIComponent(u);
 if(h==='vimeo.com'&&(m=p.match(/^\/(\d+)/)))return 'https://player.vimeo.com/video/'+m[1]+'?autoplay=1';
 if(h==='deezer.com'&&(m=p.match(/(track|album|playlist)\/(\d+)/)))return 'https://widget.deezer.com/widget/dark/'+m[1]+'/'+m[2];
 return ''}
async function embedA(u){let e=embed(u);if(e||!u)return e;
 try{if(/^https?:\/\/(vm|vt|www)\.tiktok\.com\/(t\/)?[\w-]+\/?$/i.test(u)){const r=await fetch(u,{redirect:'manual',headers:{'user-agent':'Mozilla/5.0'}});const l=r.headers.get('location');if(l)return embed(l)}}catch(e){}
 return ''}
async function ytShort(u){try{const x=new URL(u),h=x.hostname.replace(/^(www|m)\./,'');const id=h==='youtu.be'?x.pathname.slice(1,12):(x.searchParams.get('v')||'');if(!/^[\w-]{11}$/.test(id))return false;
 const r=await fetch('https://www.youtube.com/shorts/'+id,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'user-agent':'Mozilla/5.0'}});return r.status===200}catch(e){return false}}
const VIP=['viclick'];
const TG_LIM=(+process.env.TG_LIMIT_MIN||30)*60000;
function metaOf(u){return(async()=>{
 const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',un=x=>{try{return JSON.parse('"'+x+'"')}catch(e){return x}};
 try{
  if(/^https?:\/\/(vm|vt)\.tiktok\.com\//i.test(u)||/tiktok\.com\/t\//i.test(u)){const r0=await fetch(u,{redirect:'manual',headers:{'user-agent':UA}});const l=r0.headers.get('location');console.log('META redirect',r0.status,String(l).slice(0,120));if(l)u=l.split('?')[0]}
  const tk=/tiktok\.com/i.test(u),q=tk?'https://www.tiktok.com/oembed?url=':/youtu/i.test(u)?'https://www.youtube.com/oembed?format=json&url=':'';if(!q)return null;
  try{const r=await fetch(q+encodeURIComponent(u),{signal:AbortSignal.timeout(5000),headers:{'user-agent':UA}});const j=await r.json().catch(()=>null);console.log('META oembed',r.status,j?Object.keys(j).join(','):'no-json');
   if(j&&j.title)return{title:tk?'':String(j.title).trim().slice(0,60),artist:String(j.author_name||'').trim().slice(0,60),sh:+j.height>+j.width}}catch(e){console.log('META oembed помилка',String(e&&e.message||e).slice(0,80))}
  if(tk){const p=await fetch(u,{signal:AbortSignal.timeout(6000),headers:{'user-agent':UA,'accept-language':'en-US,en;q=0.9'}});const h=await p.text();
   const nn=(h.match(/"nickname":"((?:[^"\\]|\\.)*)"/)||[])[1],ds=(h.match(/"desc":"((?:[^"\\]|\\.)*)"/)||[])[1];console.log('META page',p.status,!!nn,!!ds);
   if(nn)return{title:'',artist:un(nn).trim().slice(0,60)}}
 }catch(e){console.log('META помилка',String(e&&e.message||e).slice(0,100))}
 return null})()}
const BTN='🎵 Надіслати трек',KB={keyboard:[[{text:BTN}]],resize_keyboard:true},hx=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
async function tgSend(tok,chat,text,kb){try{await fetch(`https://api.telegram.org/bot${tok}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chat,text,parse_mode:'HTML',disable_web_page_preview:true,reply_markup:kb||undefined})})}catch(e){}}
// ===== Сповіщення з бота: лише початок ефіру =====
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const liveUrl=S=>S.tt?'https://www.tiktok.com/@'+S.tt+'/live':'';
function tgSubs(id){const S=S_(id),sb=S.subs||{},set=new Set(Object.keys(sb).filter(k=>sb[k]));S.p.forEach(p=>{if(p.cid&&true)set.add(String(p.cid))});return [...set]}
async function tgBlast(id,text,kb){const S=S_(id);if(!S.tg)return;for(const c of tgSubs(id)){await tgSend(S.tg,c,text,kb);await sleep(70)}}
function annLive(id,force){const S=S_(id),n=Date.now();if(!S.tg)return;if(!force&&n-(S.ann||0)<4*36e5)return;S.ann=n;dirty=true;
 const u=liveUrl(S);tgBlast(id,'🔴 <b>Ефір почався!</b>\n\n🎤 Конкурс пісень уже йде. Надсилайте свій трек сюди, а оцінки дивіться в прямому ефірі'+(u?':\n'+u:'.')+'',KB)}
function notif(id){const S=S_(id),R=rt(id);if(!S||!S.tg)return;
 if(R.st==='live'&&R.pst!=='live')annLive(id,false);R.pst=R.st}
function startTG(id){
 const R=rt(id),my=++R.gen,tok=S_(id).tg;R.tgs=tok?'wait':'off';R.tgu='';if(!tok){push(id);return}let off=0;
 (async function loop(){
  try{const j=await(await fetch(`https://api.telegram.org/bot${tok}/getMe`)).json();if(my!==R.gen)return;
   if(!j.ok){R.tgs='bad';push(id);return}R.tgs='ok';R.tgu=j.result.username||'';push(id);fetch(`https://api.telegram.org/bot${tok}/setMyCommands`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({commands:[{command:'start',description:'🎵 Надіслати трек'},{command:'cancel',description:'❌ Скасувати'}]})}).catch(()=>{})}catch(e){}
  while(my===R.gen){
   try{
    const r=await(await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=25&offset=${off}`)).json();
    for(const u of r.result||[]){
     off=u.update_id+1;const m=u.message;if(!m||m.chat.type!=='private')continue;
     const cid=m.chat.id,t=(m.text||'').trim(),d=R.dlg[cid],fr=m.from&&m.from.id,LS=S_(id),L=LS.lim=LS.lim||{},UN=String(m.from&&m.from.username||'').toLowerCase(),LM=(LS.nolim||LS.all||(LS.free||[]).includes(fr)||(LS.vip||[]).includes(UN)||VIP.includes(UN))?0:TG_LIM,w=LM-(Date.now()-(L[fr]||0)),go_=t==='/start'||t===BTN;
     const SB=LS.subs=LS.subs||{};if(SB[cid]!==1){SB[cid]=1;dirty=true}
     if(t==='/cancel'){delete R.dlg[cid];await tgSend(tok,cid,'❌ Скасовано.\nЩоб почати знову, натисніть кнопку «'+BTN+'».',KB);continue}
     if(fr&&w>0&&(!d||go_)){delete R.dlg[cid];await tgSend(tok,cid,'⏳ <b>Трохи зачекайте</b>\n\nТреки можна надсилати раз на '+Math.round(TG_LIM/60000)+' хв.\nНаступну спробу можна зробити через <b>'+Math.ceil(w/60000)+' хв</b>.',KB);continue}
     let D=d;
     const a=m.audio||(m.document&&/^(audio|video)\//.test(m.document.mime_type||'')?m.document:null)||m.voice||m.video||m.video_note||null,url=(t.match(/https?:\/\/\S+/)||[])[0]||'';
     const nm=()=>(D.artist?D.artist+' – ':'')+D.title;
     const fin=async()=>{addSong(id,nm(),Object.assign({},D.x,{by:fr,cid:cid}));delete R.dlg[cid];if(fr){const n=Date.now();L[fr]=n;for(const k in L)if(n-L[k]>TG_LIM)delete L[k];push(id)}
      await tgSend(tok,cid,'🎉 <b>Прийнято!</b>\n\n🎵 '+hx(nm())+'\n📍 Місце в черзі: <b>'+(S_(id).p.filter(p=>!p.h).length)+'</b>\n\nДивіться ефір — оцінки глядачів з’являться на екрані 🔥\n'+(D.x&&/youtu\.?be/i.test(D.x.src||'')&&!process.env.YTDLP_PROXY?'\n⚠️ <b>Оцінку системи для посилань YouTube не рахуємо</b> — тільки оцінки глядачів. Щоб система теж оцінила трек, надішліть аудіофайл або посилання TikTok.\n\n':'')+(LM?'⏱ Наступний трек можна надіслати через '+Math.round(LM/60000)+' хв.':'♾ Ліміту немає — наступний трек можна надіслати одразу.'),KB)};
     const take=async()=>{
      if(a&&a.file_size>20e6){await tgSend(tok,cid,'📦 Файл більший за 20 МБ — Telegram не дає боту його забрати.\nНадішліть менший файл або посилання на YouTube/TikTok.');return 'big'}
      let x=null;
      if(a){const isV=!!m.video||!!m.video_note||/^video\//.test(a.mime_type||'');x={fid:a.file_id,mime:a.mime_type||(isV?'video/mp4':''),v:isV}}
      else{const em=url?await embedA(url):'';if(em)x={e:em,src:/^https?:\/\/\S+$/.test(url)&&/(youtu\.?be|tiktok\.com|soundcloud\.com|vimeo\.com)/i.test(url)?url:''}}
      if(!x)return false;D.x=x;
      if(!a){const mt=await metaOf(url);if(mt){if(mt.title)D.title=mt.title;if(mt.artist)D.artist=mt.artist}
       if(D.x.e&&/youtube\.com\/embed\//.test(D.x.e)&&!/shorts=1/.test(D.x.e)&&((mt&&mt.sh)||await ytShort(url)))D.x.e+='&shorts=1'}
      return true};
     const askTitle=()=>tgSend(tok,cid,'✅ <b>Отримав!</b>'+(D.artist?' Автор: <b>'+hx(D.artist)+'</b>.':' Лишилось два питання.')+'\n\n👉 <b>Крок 2 з 3</b>\n\n🎵 Напишіть <b>назву треку</b> (текстом)');
     if(!D||go_){D=R.dlg[cid]={step:'media'};
      if(!go_&&(a||url)){const r=await take();if(r===true){if(D.title)await fin();else{D.step='title';await askTitle()}continue}if(r==='big')continue}
      await tgSend(tok,cid,'🎶 <b>Хочете, щоб вашу пісню оцінили в прямому ефірі?</b>\n\n📎 <b>Просто надішліть її сюди</b> — аудіо, відео або посилання (YouTube, TikTok, SoundCloud…).\nДалі я лише спитаю назву й виконавця. Для посилань YouTube/TikTok часто не питаю й цього.\n'+(process.env.YTDLP_PROXY?'':'⚠️ Посилання YouTube оцінюють лише глядачі — оцінка системи рахується для файлів і посилань TikTok.\n')+'\n'+(LM?'⏱ Надсилати можна раз на '+Math.round(LM/60000)+' хв. ':'')+'Скасувати: /cancel',{remove_keyboard:true});
      await tgSend(tok,cid,'👉 <b>Крок 1 з 3</b>\n\n📎 Надішліть <b>аудіо</b>, <b>відео</b> (до 20 МБ) або <b>посилання</b> 👇');continue}
     if(D.step==='media'){const r=await take();if(r==='big')continue;if(!r){await tgSend(tok,cid,'🤔 Не бачу файлу чи посилання.\nНадішліть <b>аудіо</b>, <b>відео</b> або посилання (YouTube, TikTok, SoundCloud…).\nСкасувати: /cancel');continue}
      if(D.title)await fin();else{D.step='title';await askTitle()}continue}
     if(D.step==='title'){if(!t)continue;D.title=t.slice(0,60);if(D.artist){await fin();continue}D.step='artist';await tgSend(tok,cid,'✅ Назва: <b>'+hx(D.title)+'</b>\n\n👉 <b>Крок 3 з 3</b>\n\n🎤 Напишіть <b>виконавця</b> (текстом)');continue}
     if(D.step==='artist'){if(!t)continue;D.artist=t.slice(0,60);await fin();continue}
    }
   }catch(e){await new Promise(r=>setTimeout(r,5000))}
  }
 })();
}
(async()=>{
 for(;;){try{await load();break}catch(e){console.log('Сховище недоступне, повтор…');await new Promise(r=>setTimeout(r,3000))}}
 serve();Object.keys(DB.rooms).forEach(id=>{startTG(id);startTT(id)});AI.resume();
})();
