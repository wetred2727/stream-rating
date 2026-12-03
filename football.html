<!doctype html>
<html lang="uk"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Лайк-футбол</title>
<style>
html,body{margin:0;height:100%;background:#17692f;overflow:hidden}
body{display:flex;align-items:center;justify-content:center}
canvas{width:100%;height:100%;touch-action:none}
</style></head><body>
<canvas id="c" width="360" height="640"></canvas>
<script>
// Лайк-футбол. Запуск: /football?room=ID&key=KEY (без параметров — демо)
// Игра рисуется только в «безопасной зоне» (между верхней панелью и чатом TikTok).
// Налаштування: &top=0.15&bot=0.62 (частки висоти екрана).
// &fun=180 — приблизна пауза між приколами в секундах
const LIKES=100, DUEL_MILESTONES=[100,300,700,1500,3000,5000,10000,20000], ROUND=+new URLSearchParams(location.search).get('round')||900, QMAX=15;
const Q=new URLSearchParams(location.search), room=Q.get('room'), key=Q.get('key'), FUN=Math.max(10,+Q.get('fun')||180);
const TOP=+Q.get('top')||0.15, BOT=+Q.get('bot')||0.62;
const cv=document.getElementById('c'), x=cv.getContext('2d'), H=640, GW=360, GH=330;
let W=360,K=1,lw=0,lh=0,SC=1,DX=0,CW=104,CR0=256,SITX=310,CX0=100,CX1=260,CWID=160,TLw=0;const QD=+Q.get('q')||3;
function fit(){if(!innerHeight||!innerWidth)return;lw=innerWidth;lh=innerHeight;const d=Math.max(Math.min(2,QD),Math.min(window.devicePixelRatio||1,QD));K=innerHeight*d/H;W=Math.max(300,Math.round(H*innerWidth/innerHeight));cv.width=Math.round(W*K);cv.height=Math.round(H*K);
  SC=Math.min((BOT-TOP)*H/GH,W/GW);DX=(W/SC-GW)/2;CW=Math.min(104,83+DX);CR0=GW+DX-4-CW;SITX=CR0+CW/2;CX0=-DX+4+CW+5;CX1=CR0-5;CWID=CX1-CX0}fit();addEventListener('resize',fit);
// [заголовок, головне, колір, рядки пояснення]
const RULES=[
['ЯК ЗАБИТИ ГОЛ','ТАПАЙ ❤','#ff5a74','100 лайків','= 1 удар по','воротах'],
['КУДИ БИТИ','1 · 2 · 3','#ffd23f','Пиши в чат:','1 ліво · 2 центр','3 право'],
['СИЛА УДАРУ','ТАПАЙ ❤','#ff9f1c','Поки твій удар,','тапай ще — легше','забити'],
['ПОДАРУНОК','УДАР','#5fe3ff','Удар одразу,','без 100 лайків','+ твої ❤ сильніші'],
['100+ МОНЕТ','СУПЕРГОЛ','#ff9f1c','Воротар не','зловить: одразу','3 очки'],
['500+ МОНЕТ','ЧЕРВОНА','#ff4d5e','Воротаря','вилучають: 5','голів підряд'],
['СЕРІЯ','+2 ГОЛИ','#8dff3a','5 голів поспіль','від тебе —','бонус +2'],
['РАУНД','15 ХВ','#5fe3ff','Найбільше голів','за раунд — чемпіон!','Потім новий раунд']];
const FONT='"Arial Black",Impact,system-ui,sans-serif';
const GL=98, GR=262, GY=100, GT=36, HDR=0, S0={x:180,y:254}, COL=['#e63946','#457b9d','#f4a261','#2a9d8f','#9b5de5','#ef476f'];
let fanM='calm',fanU=0,fanK=1,fanT0=0,cf=[],flash=0,fl=[],aim={},rg=0,kj=0,shout=null,score={},charge={},boost={},queue=[],pq=[],parts=[],shot=null,run=0,kx=180,kt=180,msg=null,left=ROUND,endAt=0,redUntil=0,status='off',ball={x:S0.x,y:S0.y,r:1};
let fin=null,rEnd=0,lastFin=-1,gapT=0,BS={},bloodFX=[];const FIN_D=14000;
// Два режими: класичний та «БИТВА АВАТАРІВ». Усі панелі/рейтинг/жарти спільні.
let gameMode='duel', duelFighters=[], duelT0=0, duelKickPower=0, duelWinner=null, duelResolved=false, duelGift={};
const AV={};let idleT=0,nextSay=0,redInfo=null,redBy='',holes=[],seats=[],seated={},runner=null,nextRun=0,crit=null,nextCrit=0,messes=[],puddles=[],wet=null;
const PH=[
['Ой!','Пощастило тобі!','Випадково!','Я розминався!','Це ще не рахунок!','Зарахуємо?'],
['Та ну!','Ай!','Як?!','Не бачив!','Сонце в очі!','М\'яч слизький!','Це не гол!','Я відволікся!','Хто це вдарив?!'],
['ЗНОВУ?!','Та що ж це!','Це не за правилами!','Суддю на мило!','Ви мене дістали!','Скільки можна?!','Я так не граю!'],
['ГРРР!','ЦЕ ЗМОВА!','ВСІХ ЗНИЩУ!','НЕ ПРОЙДЕТЕ!','ПЕРЕРВА! ПЕРЕРВА!','Я ВАС ЗАПАМ\'ЯТАЮ!','Я ЗЛИЙ!!!','ХТО ЦЕ РОБИТЬ?!']],
HAPPY=['Так!','Не сьогодні!','Ловлю!','Моє!','Ха-ха!','Не пройдеш!','Легко!','Наступний!','Руки є!','Я стіна!','Давайте ще!','Це мій м\'яч!'],
SUPER=['Це незаконно!','Так не можна!','Хтось заплатив!','ВАР! Де ВАР?!','Це підкуп!'],
HAT=['Хет-трик?! Ні!','Він мене розбирає!','Заберіть його!'],
IDLE=[['Ну... хто-небудь?','Я тут стою...','Нудьгую...','Лайкайте вже!','Тук-тук, є хтось?','Може, пограємо?','Ловити нікого...'],
['Скільки чекати?!','Мені холодно!','Я дарма тут стою?','Бийте вже!','Ви живі взагалі?','Лайки закінчились?','Я засинаю...','Хтось? Будь-хто?!'],
['ГРРР! БИЙТЕ!','Я ЗЛИЙ! ДАВАЙ ❤!','ЦЕ ОБРАЗА!','Я піду додому!','ЧОГО ЧЕКАЄТЕ?!','Де ваші пальці?!','ТАПАЙТЕ ❤ !!!']],
PREP=['Ну давай, бий!','Не бійся!','Цілься вже!','Чого мнешся?','Ти довго?','Я готовий!','Пиши 1, 2 або 3!'];
const pick=a=>a[Math.random()*a.length|0],say=(l,now)=>({t:pick(PH[l]),t0:now});
function av(u,url){if(Array.isArray(url))url=url.find(v=>!/\.heic/i.test(v))||url[0];if(!url)return;const o=AV[u]||(AV[u]={});if(o.url===url||o.busy)return;o.url=url;o.busy=1;const i=new Image();i.referrerPolicy='no-referrer';i.onload=()=>{o.img=i;o.busy=0};i.onerror=()=>{o.busy=0};i.src=url}
function drawAv(u,n,cx,cy,r){
  x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.clip();const a=AV[u];
  if(isBot(u)){x.fillStyle='#2b3645';x.fillRect(cx-r,cy-r,r*2,r*2);x.save();x.translate(cx,cy-r*.25);x.scale(r/5.4,r/5.4);drawFan(BOTF[u]||9100,0,0,'calm',0,1,0);x.restore()}
  else if(a&&a.img)x.drawImage(a.img,cx-r,cy-r,r*2,r*2);
  else{x.fillStyle=COL[(n.charCodeAt(0)||0)%COL.length];x.fillRect(cx-r,cy-r,r*2,r*2);x.fillStyle='#fff';x.textAlign='center';x.font=(r*1.1)+'px '+FONT;x.fillText((n[0]||'?').toUpperCase(),cx,cy+r*0.38)}
  x.restore();x.strokeStyle='#08140c';x.lineWidth=3.6;x.beginPath();x.arc(cx,cy,r+.6,0,7);x.stroke();x.strokeStyle='#fff';x.lineWidth=1.8;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();
}
// нік, що завжди вміщується: спершу менший шрифт, потім «…»
function nick(n,mw,sz,mn){let t=String(n);ff(t,mw,sz,mn);if(x.measureText(t).width>mw){const a=[...t];while(a.length>1&&x.measureText(a.join('')+'…').width>mw)a.pop();t=a.join('')+'…'}return t}
const BOTS_ON=Q.get('bots')!=='0',BOTS=[['__bot1','max_goal07'],['__bot2','olenka.ua'],['__bot3','dima_k'],['__bot4','sonya_r'],['__bot5','vlad__88']],isBot=u=>String(u).startsWith('__bot'),
// боти — звичайні гравці: той самий нік і вигляд на трибуні, в черзі, у карточці удару і в рейтингу
BOTF={__bot1:9101,__bot2:9102,__bot3:9103,__bot4:9104,__bot5:9105};
let lastReal=-1e9,nextBot=0,howUntil=0,nextHow=0,howOn=false;
// боти грають лише поки живі глядачі мовчать 12 с; але мають місце на трибуні й у рейтингу як усі
function bots(now){
  if(!BOTS_ON||endAt||pq.length||queue.some(q=>!isBot(q.u)))return;
  if(shot&&shot.phase==='prep'&&isBot(shot.u)&&!aim[shot.u]&&now-shot.t0>1800)aim[shot.u]=1+(Math.random()*3|0);
  if(now<nextBot||now-lastReal<12000||shot||queue.length||now<gapT)return;nextBot=now+700+Math.random()*1800;
  // кожен бот живе сам: то лайкає, то «відволікся» на кілька секунд; одночасно не більше 3 активних
  BOTS.forEach(b=>{const o=BS[b[0]]||(BS[b[0]]={on:0,t:now+Math.random()*15000});if(now>o.t){if(o.on){o.on=0;o.t=now+10000+Math.random()*30000}else if(BOTS.filter(c=>BS[c[0]]&&BS[c[0]].on).length<3){o.on=1;o.t=now+6000+Math.random()*18000}else o.t=now+3000}});
  const aw=BOTS.filter(b=>BS[b[0]]&&BS[b[0]].on);if(!aw.length)return;
  const [u,n]=pick(aw);if(queue.length<3&&!queue.some(q=>q.u===u)&&!(shot&&shot.u===u))like(u,n,1+(Math.random()*6|0),'');
}
function real(u){if(isBot(u))return;lastReal=performance.now()}
const dropBots=u=>{if(!isBot(u))queue=queue.filter(q=>!isBot(q.u))};
const bank={};let lastU=null,lastGift=false;
// один гравець — одне місце в черзі; ще максимум 2 удари чекають «у запасі»
function addShot(u,n){dropBots(u);if(queue.some(q=>q.u===u)||(shot&&shot.u===u))bank[u]=Math.min(2,(bank[u]||0)+1);else if(queue.length<QMAX)queue.push({u,n,pts:1})}
function refill(u){if(bank[u]&&queue.length<QMAX&&!queue.some(q=>q.u===u)){bank[u]--;queue.push({u,n:score[u].n,pts:1})}}
// повторні подарунки одного гравця зливаються в один удар із більшою кількістю голів
function addGift(g){dropBots(g.u);const e=pq.find(p=>p.u===g.u&&!p.red);if(!e)return pq.push(g);e.pts+=g.pts;e.sure=1;e.rip=Math.max(e.rip||0,g.rip||0);e.tag='СУПЕРГОЛ'}
// удари за подарунки й за лайки чергуються; той самий гравець не б'є двічі поспіль, якщо є інші
function nextShot(){let s_;
  if(pq.length&&(pq[0].red||!lastGift||!queue.length)){lastGift=true;s_=pq.shift()}
  else{lastGift=false;const i=queue.findIndex(q=>q.u!==lastU);s_=queue.splice(Math.max(0,i),1)[0]}
  lastU=s_.u;return s_}
let hud=1,lastLike=null,bubUsed=false,FN=[],FW=[],FH=[],fnLast=0,fnI=0;
function addDrop(u,n,k){const q=FN.find(p=>p.u===u&&performance.now()-p.t0<1200)||FW.find(p=>p.u===u);if(q)q.k+=k;else if(FW.length<24)FW.push({u,n,k});for(let i=0;i<Math.min(12,k+5)&&FH.length<180;i++)FH.push({vx:-Math.random()*2.6+.5,vy:-3.4-Math.random()*3.4,x:0,y:0,s:4+Math.random()*5,c:['#ff2d55','#ff6b84','#ff4fa3','#ffd23f'][Math.random()*4|0],l:0})}
// фонтан лайків у правому нижньому куті: сердечка бризкають дугою,
// аватари вилітають по черзі з однаковою швидкістю, тому один одного не перекривають
function heart(hx,hy,s,c){x.fillStyle=c;x.beginPath();x.moveTo(hx,hy+s*.8);x.bezierCurveTo(hx-s*1.5,hy-s*.2,hx-s*.7,hy-s*1.2,hx,hy-s*.35);x.bezierCurveTo(hx+s*.7,hy-s*1.2,hx+s*1.5,hy-s*.2,hx,hy+s*.8);x.fill()}
function fountain(now){
  const y1=TOP*H+368*SC,y0=H+20,sx=W-62,V=.08,GAP=66,LX=[-4,-82,-43,-120];
  FH=FH.filter(h=>(h.x+=h.vx,h.y+=h.vy,h.vy+=.1,++h.l<130&&h.y<30));
  FH.forEach(h=>{x.globalAlpha=Math.max(0,Math.min(1,(130-h.l)/40,(y0+h.y-y1)/30));heart(sx+h.x,y0-18+h.y,h.s,h.c)});
  FN=FN.filter(p=>y0-(now-p.t0)*V>y1);
  if(FW.length&&now-fnLast>=GAP/V){FN.push(Object.assign(FW.shift(),{l:LX[fnI++%4],t0:now}));fnLast=now}
  FN.forEach(p=>{const d=(now-p.t0)*V,y=y0-d,e=Math.min(1,d/90),cx=sx+(p.l+22)*(1-(1-e)*(1-e));
    x.globalAlpha=Math.max(0,Math.min(1,(y-y1)/35));drawAv(p.u,p.n,cx,y,16);
    x.textAlign='center';x.lineJoin='round';x.lineWidth=3;x.strokeStyle='#08140c';
    x.font='12px '+FONT;const c='❤ +'+p.k;x.strokeText(c,cx,y-21);x.fillStyle='#fff';x.fillText(c,cx,y-21);
    const t=nick(p.n,70,10,8);x.strokeText(t,cx,y+28);x.fillText(t,cx,y+28)});
  x.globalAlpha=1;
}
function reg(u,n,a){av(u,a);const p=score[u]=score[u]||{n,g:0,c:0};p.n=n}
const mult=(u,now)=>boost[u]&&boost[u].t>now?boost[u].m:1;
function duelLevel(v){let z=0;while(z<DUEL_MILESTONES.length&&v>=DUEL_MILESTONES[z])z++;return z}
function duelFighter(u,n,seed=0){
  let f=duelFighters.find(v=>v.u===u);if(f){f.n=n||f.n;return f;}
  const p=score[u]||{g:0,c:0};const a=Math.random()*Math.PI*2;
  f={u,n,power:1+(p.g||0)*.04+(p.c||0)*.06+seed,force:0,hits:0,win:false,
    px:180+Math.cos(a)*(78+Math.random()*18),py:254+Math.sin(a)*(43+Math.random()*10),vx:0,vy:0,dash:0,flash:0};
  duelFighters.push(f);return f;
}
function duelPush(u,n,amount,kind){
  if(gameMode!=='duel'||!shot||shot.phase!=='battle')return;
  const f=duelFighter(u,n,0),v=Math.max(0,amount);f.force+=v;f.power+=v;f.hits++;f.lastKind=kind;f.lastPush=performance.now();
  if(kind==='gift'){f.dash=Math.max(f.dash,v>=8?2.8:v>=4?1.9:1.15);f.flash=performance.now();f.knock=v>=8?62:v>=4?42:25;
    duelFighters.forEach(o=>{if(o===f)return;let dx=o.px-f.px,dy=o.py-f.py,d=Math.hypot(dx,dy)||1;if(d<105){let k=(f.knock||25)*(1-d/105)/d;o.vx+=dx*k;o.vy+=dy*k;}});
    shot.giftStyle=v>=8?'mega':v>=4?'power':'flash';shot.giftUser=u;
  }
}
function duelBegin(now,keep=true){
  if(!keep)duelFighters=[];
  if(shot)return;
  Object.keys(score).forEach(u=>duelFighter(u,score[u].n,0));
  BOTS.forEach(([u,n],i)=>{
    if(!score[u])score[u]={n,g:0,c:0,likes:120+i*95};
    else if(score[u].likes==null)score[u].likes=120+i*95;
    const f=duelFighter(u,n,.05);
    f.likes=score[u].likes||0;f.level=duelLevel(f.likes);f.weapon=Math.max(f.weapon||0,f.level);
  });
  duelT0=now;duelResolved=false;duelWinner=null;
  shot={u:'',n:'',pts:1,t0:now,phase:'battle',tp:now+30000,dur:900};
  duelFighters.forEach((f,i)=>{
    const a=(i/Math.max(1,duelFighters.length))*Math.PI*2;
    f.px=180+Math.cos(a)*(105+(i%3)*8);
    f.py=190+Math.sin(a)*(105+(i%2)*8);
    f.vx=0;f.vy=0;f.win=false;f.dash=0;
  });
  ball={x:180+(Math.random()-.5)*150,y:175+Math.random()*110,r:1};
  banner('УСІ ЗА М’ЯЧ!','#ffd23f',900,'Лайки — ривок · подарунки — розкидати натовп');
}
function duelTick(now){
  Object.keys(score).forEach(u=>{if(!duelFighters.some(f=>f.u===u))duelFighter(u,score[u].n,0)});
  if(!duelFighters.length)return;
  Object.keys(duelGift).forEach(u=>{if(duelGift[u].until<=now)delete duelGift[u]});
  const phase=shot?shot.phase:'idle',scramble=phase==='battle';
  const tx=ball&&Number.isFinite(ball.x)?ball.x:S0.x,ty=ball&&Number.isFinite(ball.y)?ball.y:S0.y;
  duelFighters.forEach((f,i)=>{
    if(isBot(f.u)&&now>=(f.nextAiLike||0)){
      const gain=12+(Math.random()*34|0),p=score[f.u]||(score[f.u]={n:f.n,g:0,c:0,likes:0});
      p.likes=(p.likes||0)+gain;f.nextAiLike=now+2600+Math.random()*3600;
    }
    f.likes=(score[f.u]&&score[f.u].likes)||f.likes||0;f.level=duelLevel(f.likes);f.weapon=Math.max(f.weapon||0,f.level);
    const coinWeapon=f.coinWeaponUntil>now?(f.coinWeapon||0):0;
    f.weapon=Math.max(f.level,coinWeapon);
    f.attack=Math.max(0,(f.attack||0)-.07);f.stun=Math.max(0,(f.stun||0)-.04);
    let target=null,best=1e9;
    for(const o of duelFighters){if(o===f)continue;const d=Math.hypot(o.px-f.px,o.py-f.py);if(d<best){best=d;target=o}}
    // Fight first: actively hunt the nearest rival even while the ball is travelling.
    const fightTarget=target&&best<155;
    const ax=fightTarget?target.px:tx,ay=fightTarget?target.py:ty,dx=ax-f.px,dy=ay-f.py,d=Math.hypot(dx,dy)||1;
    const rage=Math.min(1.9,.7+Math.sqrt(f.force)*.07+f.level*.08),speed=f.stun>0?.25:rage;
    f.vx+=(dx/d)*(.22+speed*.075);f.vy+=(dy/d)*(.19+speed*.068);
    const side=Math.sin(now/105+f.u.length*2.1+i)*.055;f.vx+=(-dy/d)*side;f.vy+=(dx/d)*side;
    if(fightTarget&&best<48&&now>(f.attackAt||0)){
      f.attackAt=now+(f.weapon>=5?390:520)+Math.random()*260;f.attack=1;f.lastHit=now;f.swingSide=(f.swingSide||1)*-1;target.stun=Math.max(target.stun||0,.22);
      const power=3.8+f.level*.8+(f.giftTier||0)*2.5,ang=Math.atan2(target.py-f.py,target.px-f.px);
      target.vx+=Math.cos(ang)*power;target.vy+=Math.sin(ang)*power;
      f.vx-=Math.cos(ang)*.7;f.vy-=Math.sin(ang)*.7;f.hits++;
      fl.push({x:target.px,y:target.py-12,t0:now,kind:f.weapon>=5?'zap':'hit'});
      bloodFX.push({x:target.px,y:target.py-12,t0:now,life:950,seed:Math.random()*1000,power:f.weapon>=4?1.5:1});
      if(f.weapon>=5)for(let z=0;z<5;z++)parts.push({x:target.px,y:target.py-12,vx:(Math.random()-.5)*5,vy:-Math.random()*4,l:24,c:'#ffd23f',line:1});
    }
    if(f.dash>0){speed;f.vx+=dx/d*f.dash*.15;f.vy+=dy/d*f.dash*.15;f.dash=Math.max(0,f.dash-.055)}
    f.vx*=.91;f.vy*=.91;f.px+=f.vx;f.py+=f.vy;
    f.px=Math.max(24,Math.min(336,f.px));f.py=Math.max(48,Math.min(322,f.py));
  });
  // Hard body checks: collisions create visible shoves, not gentle orbiting.
  for(let i=0;i<duelFighters.length;i++)for(let j=i+1;j<duelFighters.length;j++){
    const a=duelFighters[i],b=duelFighters[j],dx=b.px-a.px,dy=b.py-a.py,d=Math.hypot(dx,dy)||.01;
    if(d<25){const overlap=25-d,k=overlap*.18/d;a.vx-=dx*k;a.vy-=dy*k;b.vx+=dx*k;b.vy+=dy*k;if(overlap>4){a.bump=now;b.bump=now}}
  }
  if(shot&&shot.phase==='battle'){
    const bx=Number.isFinite(ball.x)?ball.x:S0.x,by=Number.isFinite(ball.y)?ball.y:S0.y;
    const touch=duelFighters.filter(f=>Math.hypot(f.px-bx,f.py-by)<22).sort((a,b)=>Math.hypot(a.px-bx,a.py-by)-Math.hypot(b.px-bx,b.py-by))[0];
    if(touch){shot.u=touch.u;shot.n=touch.n;shot.duelWinner=touch.u;duelWinner=touch.u;duelResolved=true;touch.win=true;shot.pw=Math.min(40,touch.force*1.2+touch.level*2);
      const gift=duelGift[touch.u]&&duelGift[touch.u].until>now?duelGift[touch.u]:null;
      if(gift){const tier=gift.tier;shot.rip=[0,1,2,3][tier];shot.pts=tier>=2?2:1;shot.pw=Math.min(40,(shot.pw||0)+[5,13,25,40][tier]);shot.sv=[.38,.24,.10,0][tier];shot.giftShot=tier;delete duelGift[touch.u];}
      shot.fromX=touch.px;shot.fromY=touch.py;
      banner(gift?['КРАСИВИЙ УДАР!','ПОТУЖНИЙ УДАР!','СУПЕРУДАР!','УЛЬТРАУДАР!'][gift.tier]:'ДО М’ЯЧА ДОБІГ: '+nick(touch.n,130,12,9)+'!','#ffd23f',900,'ПЕРШИМ ДОБІГ — ВІН Б’Є!');launch(now);
    }
  }
}
function like(u,n,k,a){
  if(endAt)return;real(u);reg(u,n,a);duelPush(u,n,Math.min(3.2,Math.max(.12,k*.12)),'like');if(!seated[u])addSeat(u,n);
  if(shot&&shot.phase==='prep'&&shot.u===u)shot.pw=Math.min(40,(shot.pw||0)+k);
  lastLike={u,n,t:performance.now()};addDrop(u,n,k);
  if(gameMode==='duel'){const sp=score[u];sp.likes=(sp.likes||0)+k;const f=duelFighter(u,n,0),lv=duelLevel(sp.likes);if(lv>f.level){f.level=lv;f.weapon=Math.max(f.weapon,lv);f.flash=performance.now();banner(n+' · РІВЕНЬ '+lv+'!','#ffd23f',950,'ВІДКРИТО НОВУ ЗБРОЮ');}}
  charge[u]=(charge[u]||0)+k*mult(u,performance.now());
  while(charge[u]>=LIKES){charge[u]-=LIKES;addShot(u,n)}
}
// Подарунки = посилення лайків відправника + миттєвий удар.
// 1-9💎: x2 на 30с | 10-99💎: x3 на 45с | 100-499💎: x5 на 60с + супергол (точно, 3 гола)
// 500+ монет: кожен такий подарунок = червона картка воротарю + 5 голів відправнику (без пауз між вилученнями)
function gift(u,n,a,d){
  if(endAt)return;real(u);reg(u,n,a);sfx('gift');const now=performance.now();
  const set=(m,s)=>boost[u]={m,t:now+s*1000};
  if(gameMode==='duel'){
    const tier=d>=50?3:d>=20?2:d>=5?1:0;
    const push=[2.5,5,9,16][tier];
    set([2,3,5,8][tier],[30,45,60,90][tier]);
    duelGift[u]={tier,until:now+90000};
    const f=duelFighter(u,n,0);if(shot&&shot.phase==='battle')duelPush(u,n,push,'gift');else{f.force+=push;f.power+=push;}f.dash=Math.max(f.dash||0,[1.2,1.8,2.6,3.8][tier]);f.knock=[28,48,78,125][tier];
    f.giftTier=Math.max(f.giftTier||0,tier);f.coinWeapon=Math.max(f.coinWeapon||0,3+tier);f.coinWeaponUntil=now+90000;f.flash=now;f.lastKind='gift';
    banner(['РИВОК ДО М’ЯЧА!','СИЛЬНИЙ ТАРАН!','СУПЕРТАРАН!','УЛЬТРА-РОЗНОС!'][tier]+' · УДАР БУДЕ ОСОБЛИВИМ','#ffd23f',1200,n);
  }
  else if(d>=500){set(5,90);for(let i=1;i<=5;i++)pq.push({u,n,pts:1,sure:1,red:1,auto:1,k:i,first:i===1,tag:'',rip:3})}
  else if(d>=100){set(5,60);addGift({u,n,pts:3,sure:1,rip:2,tag:'СУПЕРГОЛ'})}
  else if(d>=10){set(3,45);addGift({u,n,pts:1,sure:0,sv:0.1,rip:1,tag:'БУСТ x3'})}
  else{set(2,30);addGift({u,n,pts:1,sure:0,sv:0.15,rip:1,tag:'БУСТ x2'})}
}
function fan(m,d,k){const n=performance.now();fanM=m;fanU=n+d;fanK=k||1;fanT0=n;if(m==='cheer')for(let i=0,N=Math.round(20*fanK*(GW+2*DX)/CWID);i<N;i++)cf.push({x:-DX+4+Math.random()*(GW+2*DX-8),y:Math.random()*10,vy:.3+Math.random()*.5,ph:Math.random()*6,c:COL[i%6],l:80+Math.random()*50})}
function banner(t,col,hold,sub){
  if(gameMode==='duel')return;
  msg={t,col,t0:performance.now(),hold,sub}
}
function start(s,now){
  if(s.red&&s.first)sfx('whistle');
  shot={...s,t0:now,phase:gameMode==='duel'?'battle':'prep',tp:now+(gameMode==='duel'?4200:(s.auto?(s.first?3600:700):8000)),dur:900};kt=180;idleT=0;
  if(gameMode==='duel'){
    duelT0=now;duelKickPower=s.pts||1;duelWinner=null;duelResolved=false;duelFighters=[];
    // Усі зареєстровані глядачі беруть участь одночасно — одна спільна бійка.
    duelFighter(s.u,s.n,1.15);
    const candidates=[...queue.map(q=>q.u),...Object.keys(score).filter(u=>u!==s.u)];
    for(const u of candidates){if(score[u])duelFighter(u,score[u].n,.05)}
    banner('ЗАГАЛЬНА БІЙКА ЗА М’ЯЧ!','#ffd23f',1800,'Лайки та подарунки підсилюють кожного учасника');
  }
  if(s.red){redUntil=now+9000;redBy=s.n;if(s.first){flash=now;redInfo={n:s.n,t0:now};fan('shock',1700)}}
  if(s.tag)banner(s.tag,'#ffd23f');
}
// удар: гравець міг написати в чат 1/2/3 (ліво/центр/право) — прицільний удар, воротар відбиває рідше
function launch(now){
  sfx('kick');
  const z=aim[shot.u];delete aim[shot.u];
  const tx=[0,GL+20,180,GR-20][z||(1+Math.random()*3|0)]+(Math.random()-.5)*14,red=!!shot.red,
  base=(shot.sure||red)?0:(shot.sv!=null?shot.sv:0.45+0.2*Math.min(1,run/6)),
  sv=base*(z?0.6:1)*(1-0.6*Math.min(1,(shot.pw||0)/40)),save=Math.random()<sv;
  Object.assign(shot,{tx,sav
