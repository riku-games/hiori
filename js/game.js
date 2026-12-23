// ===== ゲームの動き =====
// 時間帯の切りかえ、操作（キー・タッチ）、会話ウィンドウ、移動、紙の星、
// 毎フレームの更新（frame）など。絵を描く部分は js/draw.js、音は js/sound.js にある。

const cv=document.getElementById('cv'),cx=cv.getContext('2d');

// ===== 時間帯 =====
// 時間帯 0昼 1夕方 2夜
const PH=[{name:'昼',next:'夕方にする',msg:'朝になった'},{name:'夕方',next:'夜にする',msg:'日が傾いてきた'},{name:'夜',next:'朝にする',msg:'夜になった'}];
const TINT=[null,'#f2b48c','#4a5290'];
let phase=0;
let N=ND; // いまの時間帯にいる町の人（昼は ND、夕方・夜は NN）

// ===== 主人公・アイデ・紙の星などの状態 =====
const START={x:18,y:14.4,dir:0}; // はじめの位置：噴水のすぐ前で、噴水のほうを向く
const P={...START,step:0};
// 水路の子（アイデ）：夜の水車のそば
const AI={x:8.6,y:22.7,a:0,arm:0,face:2,temp:0};
const ST={st:0,x:0,y:0,vx:0,vy:0,t:0,trail:[]}; // st 0手元 1飛ぶ 2戻る 3当たった 4噴水に落ちる（js/opening.js。a はこのときの濃さ）
const GR={on:0,t:0,done:null,held:0,sx:0,sy:0};
let soundOn=1;

// ===== 画面上のボタン・時間の切りかえ・お知らせ =====
const tb=document.getElementById('tb'),hud=document.getElementById('hud'),fade=document.getElementById('fade'),bag=document.getElementById('bag'),snd=document.getElementById('snd'),memoBtn=document.getElementById('memo');
function setPhase(p){phase=p;N=p===0?ND:NN;tb.textContent=PH[p].next;placeNPCs()}
let switching=0;
function advance(){
  if(switching||dlgOpen||!started||revealT>=0||openWait())return;switching=1;
  const np=(phase+1)%3;fade.textContent=PH[np].msg;fade.style.opacity=1;
  setTimeout(()=>{setPhase(np);fade.style.opacity=0;setTimeout(()=>switching=0,500)},900);
}
tb.addEventListener('click',advance);
const toast=document.getElementById('toast');let toastT=0;
function showToast(t){toast.textContent=t;toast.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>toast.style.opacity=0,2600)}
// 操作の案内：hideToast を呼ぶまで消えないお知らせ
function showGuide(t){showToast(t);clearTimeout(toastT)}
function hideToast(){clearTimeout(toastT);toast.style.opacity=0}
snd.addEventListener('click',()=>{soundOn=!soundOn;snd.textContent=soundOn?'音 オン':'音 オフ'});
bag.addEventListener('click',()=>{if(!dlgOpen&&started)run(TOWEL_INFO)});
// メモ：紙の星が飛んでいく間と、水路の子が見つかって話しはじめるまでは開かない（S3 の会話が始まらなくなるのを防ぐ）
memoBtn.addEventListener('click',()=>{if(!dlgOpen&&started&&!switching&&ST.st!==1&&!AI.temp&&!openWait())run(memoSeq())});

// ===== 紙の星 =====
function throwStar(dx,dy){
  if(ST.st!==0||dlgOpen||!started||switching)return;
  const l=Math.hypot(dx,dy);if(l<0.01)return;
  if(openThrow(dx))return; // 始まりの場面（js/opening.js）：噴水へ落ちる・まだ投げられない
  ST.st=1;ST.x=P.x;ST.y=P.y-0.45;ST.vx=dx/l*11;ST.vy=dy/l*11;ST.t=0;ST.trail=[];
  P.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
}
const DIRV=[[0,-1],[1,0],[0,1],[-1,0]];
let revealT=-1,sparks=[];
const canReveal=()=>phase===2&&F.boy&&F.deshi&&!F.s3&&!AI.temp&&revealT<0;
function burst(x,y,n,c){for(let i=0;i<n;i++){const a=Math.random()*7,v=1+Math.random()*2.5;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}}
function reveal(){AI.temp=1;ST.st=3;ST.t=0;revealT=0;burst(AI.x,AI.y-0.5,24);sfx('reveal')}

// ===== 操作（キーボード・タッチ） =====
const key={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();key[k]=1;if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!(e.repeat&&PK.on))action()}if(k==='t')advance();if(k==='f'){const v=DIRV[P.dir];throwStar(v[0],v[1])}});
addEventListener('keyup',e=>{key[e.key.toLowerCase()]=0});
const joy={on:0,id:null,ox:0,oy:0,dx:0,dy:0};
const fl={on:0,id:null,x:0,y:0,t:0};
cv.addEventListener('pointerdown',e=>{
  if(dlgOpen)return;
  if(e.clientX<innerWidth*0.55){if(!joy.on&&!openWait()){joy.on=1;joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.dx=joy.dy=0;cv.setPointerCapture(e.pointerId)}}
  else if(!fl.on){fl.on=1;fl.id=e.pointerId;fl.x=e.clientX;fl.y=e.clientY;fl.t=performance.now();cv.setPointerCapture(e.pointerId)}
});
function flEnd(e){
  if(!fl.on||e.pointerId!==fl.id)return;fl.on=0;
  const dx=e.clientX-fl.x,dy=e.clientY-fl.y;
  if(Math.hypot(dx,dy)>28&&performance.now()-fl.t<600)throwStar(dx,dy);
}
cv.addEventListener('pointerup',flEnd);cv.addEventListener('pointercancel',e=>{if(e.pointerId===fl.id)fl.on=0});
cv.addEventListener('pointermove',e=>{
  if(!joy.on||e.pointerId!==joy.id)return;
  let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy,l=Math.hypot(dx,dy),R=48;
  if(l>R){dx*=R/l;dy*=R/l}
  joy.dx=dx/R;joy.dy=dy/R;
});
const jEnd=e=>{if(e.pointerId===joy.id){joy.on=0;joy.dx=joy.dy=0}};
cv.addEventListener('pointerup',jEnd);cv.addEventListener('pointercancel',jEnd);

// ===== 会話ウィンドウ =====
// run(セリフの配列, 終わったときにすること) で会話を始める
const dlg=document.getElementById('dlg'),dn=document.getElementById('dn'),dt=document.getElementById('dt'),act=document.getElementById('act');
let dlgOpen=0,Q=[],qi=0,qEnd=null,fxRun=0,dlgClosedAt=0;
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function run(seq,end){Q=seq;qi=0;qEnd=end||null;dlgOpen=1;act.style.display='none';joy.on=0;joy.dx=joy.dy=0;step()}
function step(){
  if(qi>=Q.length){closeDlg();const e=qEnd;qEnd=null;if(e)e();return}
  const s=Q[qi];
  if(s[0]==='@'){dlg.style.display='none';fxRun=1;FX[s.slice(1)](()=>{fxRun=0;qi++;step()});return}
  showLine(s);
}
function closeDlg(){dlgOpen=0;dlgClosedAt=performance.now();dlg.style.display='none';act.style.display=''}
// セリフを1行、ウィンドウに出す
function showLine(s){
  const p=s.split('|');let name,ex='',txt;
  if(p.length===3)[name,ex,txt]=p;else[name,txt]=p;
  if(name==='NERIO')name=nerioName();
  dn.style.display=name?'':'none';dn.innerHTML=esc(name)+(ex?'<small>'+esc(ex)+'</small>':'');
  dt.className=name?'':'nar';dt.innerHTML=esc(txt).replace(/／/g,'<br>');dlg.style.display='block';
}
function nextDlg(){if(peekTap()||fxRun||asking)return;qi++;step()}
dlg.addEventListener('pointerdown',e=>{e.stopPropagation();nextDlg()});
act.addEventListener('click',()=>action());

// ----- 選ぶ画面 -----
// showChoices(見せておくセリフ, [{id,label,note}…], やめるボタンの文字, 選んだときにすること(id))
// 会話中の扱い（dlgOpen=1）のままなので、歩く・紙の星・時間・持ち物は動かない。asking の間は会話も先に進まない
const choiceBox=document.getElementById('dc');
let asking=0,choiceAt=0,choicePress=null;
function showChoices(line,list,quit,pick){
  dlgOpen=1;asking=1;act.style.display='none';joy.on=0;joy.dx=joy.dy=0;
  choiceAt=performance.now();choicePress=null;
  const add=(c,cls,fn)=>{
    const b=document.createElement('button');b.className=cls;b.innerHTML=esc(c.label)+(c.note?'<small>'+esc(c.note)+'</small>':'');
    // 会話を進めるタップの続きで選ばれないように、出てから0.35秒たったあとにこのボタンを押しはじめたときだけ選ぶ
    b.addEventListener('pointerdown',()=>{choicePress=performance.now()-choiceAt>350?b:null});
    b.addEventListener('click',()=>{if(!asking||choicePress!==b)return;asking=0;dlg.classList.remove('ask');choiceBox.replaceChildren();fn()});
    choiceBox.append(b);
  };
  choiceBox.replaceChildren();
  list.forEach(c=>add(c,'clue',()=>pick(c.id)));
  add({label:quit},'quit',closeDlg);
  dlg.classList.add('ask');showLine(line);
}

// 会話中（dlgOpen=1）と演出中（fxRun=1）の扱いにして、歩く・紙の星・時間・会話・メモが動かないようにする。
// 終わったら fxRun=0 にして、run() で会話を始めるか closeDlg() で町に戻す
function lockTown(){dlgOpen=1;fxRun=1;act.style.display='none';joy.on=0;joy.dx=joy.dy=0}

// ----- 町からバトルを始める -----
// opt は js/battle.js の Battle.story に渡すもの。バトルの間は町を止め、終わったら元に戻してから opt.onEnd を呼ぶ
function storyBattle(opt){
  lockTown();
  Battle.story({...opt,onEnd:r=>{fxRun=0;closeDlg();if(opt.onEnd)opt.onEnd(r)}});
}

// ===== 話す・調べる =====
let near=null;
const aideHere=()=>phase===2&&F.s6;
function findNear(){
  let best=null,bd=1.6;
  for(const n of N){const d=Math.hypot(n.x-P.x,n.y-P.y);if(d<bd){bd=d;best={t:'n',o:n,x:n.x,y:n.y}}}
  if(aideHere()){const d=Math.hypot(AI.x-P.x,AI.y-P.y);if(d<bd){bd=d;best={t:'a',x:AI.x,y:AI.y}}}
  for(const o of O){if(!o.id)continue;if(o.id!=='post'&&!(phase===0?INFO_D:INFO_N)[o.id])continue;
    const cx2=Math.max(o.x,Math.min(P.x,o.x+o.w)),cy2=Math.max(o.y,Math.min(P.y,o.y+o.h));
    const d=Math.hypot(cx2-P.x,cy2-P.y);if(d<bd-0.4){bd=d+0.4;best={t:'o',o,x:o.x+o.w/2,y:o.y}}}
  return best;
}
const faceTo=(n,x,y)=>{n.face=Math.abs(n.x-x)>Math.abs(n.y-y)?(n.x>x?3:1):(n.y>y?0:2)};
// 町の人 n と話す
function talkTo(n){faceTo(n,P.x,P.y);const [s,e]=talkSeq(n.id);run(s,e)}
function action(){
  if(!started||switching)return;
  if(dlgOpen){nextDlg();return}
  if(!near||performance.now()-dlgClosedAt<700||revealT>=0)return;
  if(near.t==='n'){if(F.op===2){faceTo(near.o,P.x,P.y);openReturn(near.o)}else talkTo(near.o)} // 星が戻る前なら、先に A2
  else if(near.t==='a'){faceTo(AI,P.x,P.y);const [s,e]=aideSeq();run(s,e)}
  else{const r=objSeq(near.o);if(r)run(r[0],r[1])}
}

// ===== 当たり判定 =====
// 足もと4隅のうち、地形（solid・マップの外）に埋まっている数
function solidHits(x,y){
  let c=0;
  for(const [px,py] of [[x-0.28,y-0.2],[x+0.28,y-0.2],[x-0.28,y+0.12],[x+0.28,y+0.12]]){
    const tx=Math.floor(px),ty=Math.floor(py);if(tx<0||ty<0||tx>=W||ty>=H||solid[ty*W+tx])c++}
  return c;
}
// 今の位置(P)とくらべる：すでに重なっているときは、抜け出す・離れる移動を通す
function blocked(x,y){
  const h=solidHits(x,y),h0=solidHits(P.x,P.y);
  if(h&&(!h0||h>h0))return true; // 地形：今埋まっていなければ当たり、埋まっていればもっと深く入るときだけ当たり
  const hit=(ox,oy)=>{const d=Math.hypot(ox-x,oy-y);return d<0.62&&d<Math.hypot(ox-P.x,oy-P.y)};
  for(const n of N)if(hit(n.x,n.y))return true; // 町の人：0.62未満で、今より近づくときだけ当たり
  if(aideHere()&&hit(AI.x,AI.y))return true;
  return false;
}

// ===== 画面の大きさ =====
// 横画面前提：縦に約10マス見える大きさ
let dpr=1,vw=0,vh=0,S=1;
function resize(){dpr=Math.min(devicePixelRatio||1,2);vw=cv.clientWidth||innerWidth;vh=cv.clientHeight||innerHeight;cv.width=vw*dpr;cv.height=vh*dpr;
  S=Math.max(1,Math.min(vw/1.6,vh)/(10*T))}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,300));resize();

// ===== 毎フレームの更新 =====
let time=0,wheelA=0;
let moving=0,last=0,started=0,area='';
function frame(ts){
  const dt=Math.min(0.05,(ts-last)/1000||0);last=ts;time+=dt;
  if(cv.clientWidth!==vw||cv.clientHeight!==vh)resize();
  if(phase===0)wheelA+=dt*0.8;
  // 移動
  let mx=0,my=0;
  if(!dlgOpen&&started&&!switching&&!openWait()){
    if(key.arrowleft||key.a)mx-=1;if(key.arrowright||key.d)mx+=1;if(key.arrowup||key.w)my-=1;if(key.arrowdown||key.s)my+=1;
    if(joy.on){mx+=joy.dx;my+=joy.dy}
  }
  let l=Math.hypot(mx,my);moving=l>0.15;
  if(moving){if(l>1){mx/=l;my/=l}const sp=4.2*dt,ox=P.x,oy=P.y;
    const nx=P.x+mx*sp;if(!blocked(nx,P.y))P.x=nx;
    const ny=P.y+my*sp;if(!blocked(P.x,ny))P.y=ny;
    P.dir=Math.abs(mx)>Math.abs(my)?(mx>0?1:3):(my>0?2:0);P.step+=dt;OP.walk+=Math.hypot(P.x-ox,P.y-oy)}
  // 紙の星
  if(ST.st===1||ST.st===2){ST.t+=dt;ST.trail.push([ST.x,ST.y]);if(ST.trail.length>8)ST.trail.shift();
    if(ST.st===1){ST.x+=ST.vx*dt;ST.y+=ST.vy*dt;ST.vx*=0.985;ST.vy*=0.985;
      if(canReveal()&&Math.hypot(ST.x-AI.x,ST.y-(AI.y-0.4))<1.1)reveal();
      else if(chaseHit(ST.x,ST.y))chaseFound(); // 追いかけの場面（js/chase.js）
      else if(ST.t>0.42)ST.st=2}
    else{const dx=P.x-ST.x,dy=P.y-0.45-ST.y,l=Math.hypot(dx,dy),v=13*dt;if(l<v+0.1){ST.st=0;ST.trail=[]}else{ST.x+=dx/l*v;ST.y+=dy/l*v}}}
  if(ST.st===3){ST.t+=dt;ST.y-=dt*0.3;if(ST.t>1.1){ST.st=2;ST.t=0}}
  // 段階3：見つけた瞬間。袖が一度長く伸びる
  if(revealT>=0){revealT+=dt;AI.a=Math.min(1,revealT/0.9);
    const pa=AI.arm;AI.arm=revealT<0.9?0:Math.max(0,Math.sin(Math.min(1,(revealT-0.9)/0.8)*Math.PI));
    if(pa===0&&AI.arm>0)sfx('stretch');
    faceTo(AI,P.x,P.y);
    if(revealT>1.8&&ST.st===0){revealT=-1;AI.arm=0;showToast('隠れていたカタリを見つけた');setTimeout(()=>{if(!dlgOpen)run(S3)},700)}}
  else{const tg=(phase===2&&(F.s6||AI.temp))?1:0;AI.a+=(tg-AI.a)*Math.min(1,dt*(tg?6:2.5));if(phase!==2&&!AI.temp)AI.a=0}
  // 段階7：袖が伸びてくる（段階3より短い）→ 握り返す
  if(GR.on){GR.t+=dt;AI.face=2;
    const tx=AI.x,ty=AI.y+0.95,k=Math.min(1,GR.t/0.5);
    if(!blocked(tx,ty)||k<1){P.x=GR.sx+(tx-GR.sx)*k;P.y=GR.sy+(ty-GR.sy)*k}P.dir=0;
    AI.arm=GR.t<0.7?GR.t/0.7*0.45:GR.t<1.9?0.45:Math.max(0,0.45-(GR.t-1.9)*0.7);
    if(!GR.held&&GR.t>0.8){GR.held=1;sfx('grip');burst(AI.x,AI.y+0.4,16,'255,225,170')}
    if(GR.t>2.7){GR.on=0;GR.held=0;AI.arm=0;const d=GR.done;GR.done=null;d&&d()}}
  chaseUpdate(dt); // 夜の追いかけの場面（js/chase.js）
  walkUpdate(dt); // 町の人が歩く演出（js/boy.js）
  openUpdate(); // 始まりの場面（js/opening.js）
  // 近くの人・物と、画面左上の場所の表示
  near=dlgOpen||openWait()?null:findNear();
  act.disabled=!near;act.textContent=near&&near.t==='o'?'調べる':'話す';
  const a=(P.y>20.5?'工房の通り':'広場')+'　'+PH[phase].name+(F.s7?'　仲間：アイデ':'');
  if(a!==area){area=a;hud.textContent='ヒオリの町　'+a}
  if(started)ambient(dt); // 町の環境音は、町を始めてから（バトル試作では鳴らさない）
  if(!memFull)render(dt); // 描画（js/draw.js）。記憶の映像が全部おおっている間は休む
  peekUpdate(dt); // カバンの大写し（js/peek.js）
  requestAnimationFrame(frame);
}
