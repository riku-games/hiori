// ===== 夜の町でアイデを追いかける場面 =====
// S3（水車での出会い）と S4（おばあさんの手ぬぐい）の間。足跡をたどって、屋台の裏 → 噴水 → 右の橋と進む。
// 進み具合はフラグ F.c（0・1・2 が追いかけの途中、3 で済み）。セリフは js/story-lines.js の C1・C2・C3。
// 動くのは夜だけ。昼や夕方にしたり、途中で閉じたりしても、次の夜に F.c の続きから始まる。

const AI_HOME={x:AI.x,y:AI.y}; // アイデの元の場所（夜の水車のそば）。終わったら必ずここに戻す

// ----- 場所ごとの中身（F.c の番号順。座標はマス単位） -----
// path 足跡の道筋　hit 紙の星を当てる所と当たりの広さ　spots アイデが出る所（主人公と重なるときは次の候補）
// z 重なりの順番（噴水の中に立つとき、噴水より手前に描くため）　flee 逃げる先　lines 当たったあとの会話
const CHASE=[
  {path:[[8.4,22.5],[9.6,22.2],[9.9,19.4],[8.3,18.4],[8.2,15.6],[9.7,15.2]],
   hit:{x:10.5,y:15.1,r:1.2},spots:[[10.5,15.4],[11.8,15.4],[9.2,15.4]],flee:[17,14.9],lines:C1},
  {path:[[11.2,15.2],[14,15.3],[16.5,14.8],[18,14.5]],
   hit:{x:18.75,y:12.95,r:1.1},spots:[[18.75,13.3]],z:14.01,flee:[23,18.8],lines:C2},
  // 橋では紙の星を使わない。near に近づくと C3 が始まる
  {path:[[18.9,14.6],[21.2,16.2],[22.6,18.6],[25.2,19.3],[25.5,20]],near:{x:25.5,y:20,r:2.3}},
];
const CAT={on:0,x:0,y:0,a:0,rot:0,dir:-1,hang:0,run:0}; // 子ねこ（絵は仮）
const CH={leg:-1,prints:[],told:0,anim:null,camOn:0,camK:0,camX:0,camY:0,sleeve:0,tipX:0,tipY:0};

const chaseOn=()=>phase===2&&!!F.s2&&!!F.s3&&F.c<3;
const chaseIdle=()=>chaseOn()&&started&&!dlgOpen&&!switching&&!CH.anim&&revealT<0;
const smooth=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
const mix=(a,b,k)=>a+(b-a)*k;
// 演出を sec 秒動かす。fn(0〜1) が毎フレーム呼ばれ、終わったら done()
function chasePlay(sec,fn,done){CH.anim={t:0,sec,fn,done}}
function chaseLook(x,y){CH.camOn=1;CH.camX=x;CH.camY=y}

// ===== 進み方 =====
// 紙の星が、隠れている所に当たったか
function chaseHit(x,y){
  if(!chaseIdle())return false;
  const h=CHASE[F.c].hit;return !!h&&Math.hypot(x-h.x,y-h.y)<h.r;
}
// 見つけた：町を止めて、アイデが現れてから会話を始める
function chaseFound(){
  const c=F.c,k=CHASE[c],[x,y]=k.spots.find(s=>Math.hypot(s[0]-P.x,s[1]-P.y)>0.95)||k.spots[0];
  lockTown();ST.st=3;ST.t=0;
  AI.x=x;AI.y=y;AI.z=k.z||0;AI.a=0;AI.temp=1;faceTo(AI,P.x,P.y);
  burst(x,y-0.5,24);sfx('reveal');chaseLook((P.x+x)/2,y+1.2);
  chasePlay(1.1,null,()=>{fxRun=0;run(k.lines,()=>chaseNext(c+1))});
}
function chaseNext(c){
  F.c=c;chaseEnd();
  if(c===3){F.ub=1;toastAfter(300,'昼の町で、また話を聞いてみよう',()=>!F.s4)}
}
// アイデ・子ねこ・カメラを元に戻す
function chaseEnd(){
  AI.x=AI_HOME.x;AI.y=AI_HOME.y;AI.z=0;AI.a=0;AI.temp=0;AI.arm=0;AI.face=2;
  CAT.on=0;CH.sleeve=0;CH.anim=null;CH.camOn=0;
}

// ----- 足跡：道筋の上に、左右交互に並べる -----
function chasePrints(path){
  const out=[];let side=1,rest=0;
  for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i],l=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/l,uy=(by-ay)/l;
    for(;rest<l;rest+=0.5){out.push({x:ax+ux*rest-uy*0.13*side,y:ay+uy*rest+ux*0.13*side,rot:Math.atan2(uy,ux)+Math.PI/2,on:0,a:0});side=-side}
    rest-=l;
  }
  return out;
}

// 毎フレーム（js/game.js の frame から呼ばれる）
function chaseUpdate(dt){
  const an=CH.anim;
  if(an){an.t+=dt;const k=Math.min(1,an.t/an.sec);if(an.fn)an.fn(k);if(k>=1){CH.anim=null;an.done()}}
  CH.camK+=((CH.camOn?1:0)-CH.camK)*Math.min(1,dt*4);
  if(!chaseOn()){CH.told=0;CH.leg=-1;return}
  if(CH.leg!==F.c){CH.leg=F.c;CH.prints=chasePrints(CHASE[F.c].path);CH.prints.forEach((p,i)=>p.on=i<7?1:0)}
  // 近づいた足跡の少し先まで見えるようにする
  CH.prints.forEach((p,i)=>{if(Math.hypot(p.x-P.x,p.y-P.y)<2)for(let j=Math.max(0,i-6);j<=i+6&&j<CH.prints.length;j++)CH.prints[j].on=1});
  for(const p of CH.prints)if(p.on)p.a=Math.min(1,p.a+dt*1.6);
  if(!chaseIdle())return;
  if(!CH.told){CH.told=1;showToast('濡れた足跡が続いている')}
  const n=CHASE[F.c].near;
  if(n&&ST.st===0&&Math.hypot(P.x-n.x,P.y-n.y)<n.r){chaseLook(25,21.1);run(C3,()=>chaseNext(3))}
}
// カメラの中心。会話の間は、会話ウィンドウに隠れないようにアイデのほうへ寄せる
function chaseCam(){return{x:mix(P.x,CH.camX,CH.camK),y:mix(P.y,CH.camY,CH.camK)}}

// ===== 演出（台本の「@名前」） =====
Object.assign(FX,{
  // 水しぶきを上げて、次の場所のほうへ走って消える
  flee:done=>{
    const [tx,ty]=CHASE[F.c].flee,x=AI.x,y=AI.y;let n=0;
    AI.z=0;faceTo(AI,tx,ty);burst(x,y-0.2,26,'170,210,255');sfx('splash');
    chasePlay(1,k=>{
      AI.x=mix(x,tx,k*k);AI.y=mix(y,ty,k*k);AI.a=Math.min(1,(1-k)/0.4);
      if(k*9>n){n++;burst(AI.x,AI.y,4,'170,210,255')}
    },()=>{AI.a=0;AI.temp=0;setTimeout(done,400)});
  },
  mew:done=>{sfx('mew');setTimeout(done,700)},
  // 子ねこが橋のふちまで来て、足をすべらせる。主人公が橋の上にいたら、ぶつからないように少し右へよける
  cat_slip:done=>{
    const px=P.x,move=P.y>19.7&&P.y<22.3&&P.x<26.2;
    Object.assign(CAT,{on:1,x:26,y:20.8,a:0,rot:0,dir:-1,hang:0,run:1});let fell=0;
    chasePlay(2,k=>{
      if(move)P.x=mix(px,26.4,smooth(k*3));
      CAT.a=Math.min(1,k*5);CAT.x=mix(26,25.2,smooth(k/0.5));CAT.run=k<0.5?1:0;
      const s=smooth((k-0.6)/0.25);CAT.x-=0.25*s;CAT.y=20.8+0.3*s;CAT.rot=-1*s;
      if(s>0&&!fell){fell=1;CAT.hang=1;sfx('mew')}
    },done);
  },
  // アイデが水路に現れて、袖をゆっくり伸ばし、子ねこを橋の上に戻す
  cat_save:done=>{
    AI.x=23.4;AI.y=21.5;AI.z=0;AI.a=0;AI.temp=1;AI.face=1;let s=0;const x=CAT.x,y=CAT.y;
    chasePlay(4,k=>{
      if(k>0.15&&!s){s=1;sfx('sleeve')}
      CH.sleeve=smooth((k-0.15)/0.4);
      const u=smooth((k-0.58)/0.37);if(u>0)CAT.hang=0;
      CAT.x=mix(x,25.7,u);CAT.y=mix(y,20.8,u)-Math.sin(u*Math.PI)*0.5;CAT.rot=-1+u;
      CH.tipX=CAT.x;CH.tipY=CAT.y;
    },done);
  },
  // 子ねこがおどろいて、主人公と反対のほうへ走って逃げる。袖はしずかに戻る
  cat_run:done=>{
    const x=CAT.x,y=CAT.y,to=P.y<20.8?24.6:17.8;sfx('mew');CAT.dir=1;
    chasePlay(1.8,k=>{
      const u=Math.max(0,(k-0.2)/0.6);CAT.run=u>0?1:0;
      CAT.y=u?mix(y,to,Math.min(1,u)):y-Math.sin(k/0.2*Math.PI)*0.3;CAT.x=mix(x,26,Math.min(1,u*3));CAT.a=1-smooth((u-0.7)/0.3);
      CH.sleeve=1-smooth((k-0.15)/0.7);CH.tipX=x;CH.tipY=y; // 袖の先は追いかけず、その場から戻る
    },()=>{CAT.on=0;CH.sleeve=0;done()});
  },
  // アイデが水路に消える
  sink:done=>{
    const y=AI.y;burst(AI.x,AI.y,16,'170,210,255');sfx('splash');
    chasePlay(1,k=>{AI.y=y+0.35*k;AI.a=1-k},()=>{AI.a=0;AI.temp=0;done()});
  },
});

// ===== 描画（js/draw.js の render から呼ばれる） =====
// 濡れた足跡（小さな子どもの草履の跡。前が少し広い細長い形）。夜の暗さをかけたあとに描くので、暗くならずに形が見える。人の後ろになる足跡は、体の上に出ないように描かない
function drawPrints(){
  if(!chaseOn())return;
  const who=[P,...N];if(AI.a>0.1)who.push(AI);if(CAT.on)who.push(CAT);
  for(const p of CH.prints){
    if(p.a<0.01||who.some(n=>Math.abs(n.x-p.x)<0.42&&p.y<n.y+0.05&&p.y>n.y-1.45))continue;
    const a=(0.72+0.18*Math.sin(time*2-p.x-p.y))*p.a;
    cx.save();cx.translate(p.x*T,p.y*T);cx.rotate(p.rot);
    cx.fillStyle=`rgba(90,160,220,${0.35*a})`;cx.beginPath();cx.ellipse(0,0,6,9,0,0,7);cx.fill();
    // 上（マイナス）がつま先
    cx.fillStyle=`rgba(178,220,250,${a})`;cx.beginPath();cx.moveTo(0,-6.8);
    cx.bezierCurveTo(4.2,-6.8,3.6,-1.5,2.5,1.5);cx.bezierCurveTo(2.5,6.8,1.6,6.8,0,6.8);
    cx.bezierCurveTo(-1.6,6.8,-2.5,6.8,-2.5,1.5);cx.bezierCurveTo(-3.6,-1.5,-4.2,-6.8,0,-6.8);cx.fill();
    cx.restore();
  }
}
// 建物や人と重なるもの。奥から順に描く一覧 L に足す
function chaseLayers(L){
  if(chaseOn()&&!AI.temp&&!dlgOpen){
    if(F.c===0)L.push({y:15.6,f:drawDrips});
    if(F.c===1)L.push({y:14.005,f:drawBackRipple});
  }
  if(CAT.on)L.push({y:CAT.y+0.05,f:drawCat});
  if(CH.sleeve>0)L.push({y:22,f:drawSleeve});
}
// 屋台のかげに、ぽたぽた落ちる水のしずく
function drawDrips(){
  const x=10.5*T,y=15.4*T;
  cx.fillStyle='rgba(120,180,225,.55)';cx.beginPath();cx.ellipse(x,y,17,5.5,0,0,7);cx.fill();
  for(let i=0;i<3;i++){
    const t=(time*0.8+i*0.37)%1,dx=x+(i-1)*9;
    if(t<0.55){const u=t/0.55,dy=y-30+30*u*u;cx.fillStyle='#d6eeff';cx.beginPath();cx.moveTo(dx,dy-6);cx.quadraticCurveTo(dx+4,dy+1,dx,dy+2.5);cx.quadraticCurveTo(dx-4,dy+1,dx,dy-6);cx.fill();GLOW.push([dx,dy,11,'170,215,255',0.6])}
    else{const u=(t-0.55)/0.45;cx.strokeStyle=`rgba(225,243,255,${1-u})`;cx.lineWidth=1.6;cx.beginPath();cx.ellipse(dx,y,2+u*9,1+u*3.4,0,0,7);cx.stroke()}
  }
  GLOW.push([x,y-4,28,'140,195,255',0.32]);
}
// 噴水の波紋の一部だけが、縮みながら逆に回っている
function drawBackRipple(){
  const x=18.75*T,y=12.95*T;
  for(let i=0;i<3;i++){
    const r=1-(time*0.45+i/3)%1,a=-time*2.2+i*2.1;
    cx.strokeStyle=`rgba(236,248,255,${0.95*Math.min(1,(1-r)*4)*Math.min(1,r*4)})`;cx.lineWidth=2.2;
    for(const o of[0,Math.PI]){cx.beginPath();cx.ellipse(x,y,3+r*17,1.5+r*8,0,a+o,a+o+2);cx.stroke()}
  }
  GLOW.push([x,y,26,'160,215,255',0.45+0.1*Math.sin(time*3)]);
}
function drawCat(){
  const x=CAT.x*T,y=CAT.y*T,hop=CAT.run?Math.abs(Math.sin(time*14))*2.5:0,w=CAT.hang?Math.sin(time*9)*0.12:0;
  cx.save();cx.globalAlpha=CAT.a;
  cx.translate(x,y-hop);cx.scale(-CAT.dir*1.3,1.3);cx.rotate(-(CAT.rot+w)*CAT.dir);
  cx.strokeStyle='#c98f52';cx.lineWidth=3;cx.lineCap='round';cx.beginPath();cx.moveTo(-7,-6);cx.quadraticCurveTo(-14,-9,-11,-16+Math.sin(time*5)*2);cx.stroke();
  cx.fillStyle='#ffd9a0';cx.beginPath();cx.ellipse(0,-6,8.5,5.5,0,0,7);cx.fill();
  cx.fillRect(-6,-3,3,4);cx.fillRect(3,-3,3,4);
  cx.beginPath();cx.arc(8,-11,6,0,7);cx.fill();
  cx.beginPath();cx.moveTo(3,-14);cx.lineTo(4,-20);cx.lineTo(8,-16);cx.lineTo(12,-20);cx.lineTo(13,-13);cx.fill();
  cx.fillStyle='#fff6e6';cx.beginPath();cx.ellipse(10,-9,3,2.2,0,0,7);cx.fill();
  cx.fillStyle='#3a2a1c';cx.fillRect(6,-13,2,2.6);cx.fillRect(10.5,-13,2,2.6);
  cx.restore();
  GLOW.push([x,y-10,34,'255,235,205',0.32*CAT.a]);
}
// 子ねこをすくう長い袖。肩から子ねこの下まで、やわらかくたわむ
function drawSleeve(){
  const x0=AI.x*T+8,y0=AI.y*T-17,k=CH.sleeve,x1=mix(x0,CH.tipX*T-1,k),y1=mix(y0,CH.tipY*T-1,k),mx=(x0+x1)/2,my=Math.max(y0,y1)+7*k;
  const c=cx.createLinearGradient(x0,y0,x1+0.1,y1);c.addColorStop(0,'#e8eef6');c.addColorStop(1,'#4f7fd0');
  cx.save();cx.globalAlpha=0.9*AI.a;cx.strokeStyle=c;cx.lineCap='round';cx.lineWidth=8;
  cx.beginPath();cx.moveTo(x0,y0);cx.quadraticCurveTo(mx,my,x1,y1);cx.stroke();cx.restore();
  LAMP.push([x1,y1,24,0.55*k*AI.a]); // 袖の先。根元は体の光で見える（重ねすぎると白く飛ぶ）
}
