// ===== 昼の少年とネリオの場面 =====
// B1（少年との最初の会話。ネリオが巻物を届けに来る）と、B2（よけた手。夜の追いかけのあと）。
// セリフと順番は js/story-lines.js の BOY1・B2、いつ始まるかは js/story-flags.js の talkSeq。
// 前半が「町の人を歩かせる」しくみ（ほかの場面でも使える）、後半が場面ごとの演出と絵。

// ===== 町の人を歩かせる =====
// walkTo(人, [x,y], 速さ(1秒に何マス), 着いたらすること, 途中で通る所の並び)
// 建物・水・ほかの人・主人公をよける道を自分で探す。同じ人にもう一度使うと、今いる所から新しい行き先へ向かう
let WALKS=[];
function walkTo(n,to,speed,done,via){
  const pts=[];let from=[n.x,n.y];
  for(const p of[...(via||[]),to]){pts.push(...walkRoute(n,from,p));from=p}
  WALKS=WALKS.filter(w=>w.n!==n);
  WALKS.push({n,pts,speed,done});
}
// from から to までの曲がり角の並びを返す。0.5マスおきの点を順に広げて道を探し、まっすぐ行ける所はつなげる
function walkRoute(n,from,to){
  const who=[P,...N].filter(o=>o!==n);
  const free=(x,y)=>!solidHits(x,y)&&who.every(o=>Math.hypot(o.x-x,o.y-y)>0.75);
  const clear=(a,b,ok,gap=0.03)=>{const c=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/gap);
    for(let i=1;i<c;i++)if(!ok(mix(a[0],b[0],i/c),mix(a[1],b[1],i/c)))return false;return true};
  const land=(x,y)=>!solidHits(x,y); // 人は気にせず、壁だけを見る（出発する所と着く所のすぐそばで使う）
  const gw=W*2,at=i=>[i%gw/2,Math.floor(i/gw)/2],prev=new Map(),list=[];
  // まず、今いる所のまわりの、まっすぐ行ける点から始める
  const sx=Math.round(from[0]*2),sy=Math.round(from[1]*2);
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const i=(sy+dy)*gw+sx+dx;if(free(...at(i))&&clear(from,at(i),land)){prev.set(i,-1);list.push(i)}
  }
  let best=-1,bd=Infinity;
  for(let k=0;k<list.length;k++){
    const i=list[k],[x,y]=at(i),d=Math.hypot(x-to[0],y-to[1]);
    if(d<bd&&(d>1||clear([x,y],to,land))){bd=d;best=i}
    if(bd<0.4)break;
    for(const [dx,dy] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const j=i+dy*gw+dx;
      if(!prev.has(j)&&free(x+dx/2,y+dy/2)&&(!dx||!dy||clear([x,y],[x+dx/2,y+dy/2],land,0.1))){prev.set(j,i);list.push(j)}
    }
  }
  const all=[to];for(let i=best;i!==-1;i=prev.get(i))all.unshift(at(i));
  all.unshift(from);
  const out=[];
  for(let i=0;i<all.length-1;){let j=all.length-1;while(j>i+1&&!clear(all[i],all[j],free))j--;out.push(all[j]);i=j}
  return out;
}
// 毎フレーム（js/game.js の frame から呼ばれる）
function walkUpdate(dt){
  for(const w of[...WALKS]){
    const n=w.n;let left=w.speed*dt;n.walk=1;
    while(w.pts.length&&left>0){
      const [x,y]=w.pts[0],d=Math.hypot(x-n.x,y-n.y);
      if(d>0.01)faceTo(n,x,y);
      if(d<=left){n.x=x;n.y=y;left-=d;w.pts.shift()}
      else{n.x+=(x-n.x)/d*left;n.y+=(y-n.y)/d*left;left=0}
    }
    if(!w.pts.length){n.walk=0;WALKS=WALKS.filter(o=>o!==w);if(w.done)w.done()}
  }
}
// 立つ所の候補から、主人公やほかの人と重ならない最初のものを選ぶ
function walkSpot(n,list){
  const who=[P,...N].filter(o=>o!==n);
  return list.find(([x,y])=>!solidHits(x,y)&&who.every(o=>Math.hypot(o.x-x,o.y-y)>0.75))||list[0];
}

// ===== 場面の中身（座標はマス単位） =====
const DAY_HOME=Object.fromEntries(ND.map(n=>[n.id,[n.x,n.y]])); // 昼の元の場所。場面が終わったら必ずここに戻す
const dayMan=id=>ND.find(n=>n.id===id);
const SCROLL={on:0,x:19.4,y:17.9}; // 花壇のふちに置いた巻物
const SCROLL_BY=[[20.3,18.75],[18.6,18.75],[18.4,17.7],[21.5,17.7]]; // 巻物を置く・取るときに立つ所の候補
const ARM={}; // 差し出した手。{人のid:{x,y,k}}　x,y：手を伸ばす先　k：伸び具合（0〜1）
const goHome=(id,speed,done)=>walkTo(dayMan(id),DAY_HOME[id],speed,()=>{dayMan(id).face=2;if(done)done()});

// 場面が終わったとき：全員を元の場所に戻し、持ち物・腕・カメラも元に戻す
function boyEnd(){
  WALKS=[];CH.camOn=0;SCROLL.on=0;
  for(const id in ARM)delete ARM[id];
  for(const id of['boy','nerio','lantern']){const n=dayMan(id);[n.x,n.y]=DAY_HOME[id];n.walk=0;n.hold=0;n.sway=0}
}

// ===== 演出（台本の「@名前」） =====
Object.assign(FX,{
  // --- B1 ---
  // ネリオが巻物を持って、工房から広場へ歩いてくる
  b1_come:done=>{
    const nr=dayMan('nerio'),by=dayMan('boy');nr.hold=1;chaseLook((P.x+by.x)/2,17.9);
    walkTo(nr,walkSpot(nr,SCROLL_BY),5,()=>{faceTo(nr,by.x,by.y);faceTo(by,nr.x,nr.y);done()});
  },
  // 花壇のふちに巻物を置く。少年はすぐに主人公のほうへ向き直る
  b1_put:done=>{dayMan('nerio').hold=0;SCROLL.on=1;sfx('rustle');faceTo(dayMan('boy'),P.x,P.y);setTimeout(done,500)},
  // ネリオが工房へ帰っていく
  b1_leave:done=>goHome('nerio',5,()=>setTimeout(done,300)),
  // 少年が巻物を取りに行く
  b1_fetch:done=>{
    const by=dayMan('boy');
    walkTo(by,walkSpot(by,SCROLL_BY),3.5,()=>{faceTo(by,SCROLL.x,SCROLL.y);SCROLL.on=0;by.hold=1;sfx('rustle');setTimeout(done,400)});
  },
  b1_back:done=>goHome('boy',3.5,done),
  // --- B2 ---
  // 提灯運びが近づいてくる。ネリオはその間に、画面の外の橋のたもとまで来ておく
  b2_lantern:done=>{
    chaseLook((P.x+dayMan('boy').x)/2,17.9);
    walkTo(dayMan('nerio'),[25.6,22.8],5);
    walkTo(dayMan('lantern'),[14.6,14.8],3.5,done);
  },
  // 提灯が大きくゆれはじめる。セリフを出したまま、さらに近づく
  b2_sway:done=>{const l=dayMan('lantern');l.sway=1;walkTo(l,[17.2,15],1.6);done()},
  // ネリオがかけ寄る。主人公からいちばん遠い、少年の横に立つ
  b2_run:done=>{
    const nr=dayMan('nerio'),by=dayMan('boy'),far=p=>Math.hypot(p[0]-P.x,p[1]-P.y);
    const list=[[1.3,0.1],[-1.3,0.1],[1.1,-0.9],[-1.1,-0.9]].map(([x,y])=>[by.x+x,by.y+y]).sort((a,b)=>far(b)-far(a));
    walkTo(nr,walkSpot(nr,list),7.5,()=>{faceTo(nr,by.x,by.y);faceTo(by,nr.x,nr.y);done()});
  },
  // 青い手を差し出す
  b2_hand:done=>{
    const by=dayMan('boy'),a=ARM.nerio={x:by.x,y:by.y-0.45,k:0};
    chasePlay(0.4,k=>{a.k=0.62*smooth(k)},done);
  },
  // 少年は主人公のほうへ寄って、スカーフをつかむ
  b2_scarf:done=>{
    const by=dayMan('boy'),near2=p=>Math.hypot(p[0]-by.x,p[1]-by.y);
    const list=[[0.8,0],[-0.8,0],[0.75,-0.3],[-0.75,-0.3],[0.75,0.3],[-0.75,0.3]].map(([x,y])=>[P.x+x,P.y+y]).sort((a,b)=>near2(a)-near2(b));
    walkTo(by,walkSpot(by,list),4.5,()=>{
      faceTo(by,P.x,P.y);const a=ARM.boy={x:P.x+(by.x<P.x?-0.36:0.36),y:P.y-0.6,k:0};
      chasePlay(0.25,k=>{a.k=smooth(k)},()=>setTimeout(done,300));
    });
  },
  // 2秒、だれも話さない。提灯運びは横を通りすぎて、噴水をぐるっと回って元の場所へ帰る
  b2_quiet:done=>{
    const l=dayMan('lantern');
    walkTo(l,DAY_HOME.lantern,4.2,()=>{l.face=2;l.sway=0},[[22.6,14.8],[22.6,10.4]]);
    setTimeout(()=>{l.sway=0.3;done()},2000);
  },
  b2_hide:done=>{const a=ARM.nerio,k0=a.k;chasePlay(0.5,k=>{a.k=k0*(1-smooth(k))},()=>{delete ARM.nerio;done()})},
  b2_leave:done=>goHome('nerio',4.5,done),
  // 少年が手をはなして元の場所へ。提灯運びがまだ歩いていたら、着くまで待つ
  b2_back:done=>{
    delete ARM.boy;goHome('boy',3.5);
    (function wait(){if(WALKS.length)setTimeout(wait,100);else done()})();
  },
});

// ===== 描画（js/draw.js の render から呼ばれる） =====
// 奥から順に描く一覧 L に足す
function boyLayers(L){
  if(phase!==0)return;
  if(SCROLL.on)L.push({y:18.01,f:()=>drawScroll(SCROLL.x*T,SCROLL.y*T,0)});
  if(ARM.nerio)L.push({y:Math.max(dayMan('nerio').y,dayMan('boy').y)+0.01,f:()=>drawArm(dayMan('nerio'),ARM.nerio)});
  if(ARM.boy)L.push({y:Math.max(P.y,dayMan('boy').y)+0.01,f:()=>drawArm(dayMan('boy'),ARM.boy,1)});
}
function drawScroll(x,y,rot){
  cx.save();cx.translate(x,y);cx.rotate(rot);
  cx.fillStyle='#7d5432';cx.fillRect(-11,-2,22,4); // 軸
  cx.fillStyle='#fbf4e4';cx.strokeStyle='#8a7a62';cx.lineWidth=1;rr(-8,-4,16,8,2);cx.fill();cx.stroke();
  cx.fillStyle='#c0453a';cx.fillRect(-1.5,-4,3,8); // ひも
  cx.restore();
}
// 差し出した腕。scarf が 1 なら、つかんだスカーフの端も描く
function drawArm(n,a,scarf){
  const x0=n.x*T,y0=n.y*T-15*(n.small?0.85:1),x1=mix(x0,a.x*T,a.k),y1=mix(y0,a.y*T,a.k),l=Math.hypot(x1-x0,y1-y0)||1,ux=(x1-x0)/l,uy=(y1-y0)/l;
  cx.save();cx.lineCap='round';
  if(scarf){cx.strokeStyle='#c0453a';cx.lineWidth=5;cx.beginPath();cx.moveTo(P.x*T,P.y*T-21);cx.lineTo(x1,y1);cx.stroke()}
  cx.strokeStyle='#0003';cx.lineWidth=7.5;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1-ux*4,y1-uy*4);cx.stroke();
  cx.strokeStyle=n.sleeve||n.body;cx.lineWidth=6;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1-ux*4,y1-uy*4);cx.stroke();
  cx.fillStyle=cx.strokeStyle=n.hand||'#f3d4b4';cx.beginPath();cx.arc(x1,y1,3.4,0,7);cx.fill();
  if(!scarf){cx.lineWidth=1.8;for(const r of[-0.55,0,0.55]){const c=Math.cos(r),s=Math.sin(r);cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x1+(ux*c-uy*s)*7,y1+(ux*s+uy*c)*7);cx.stroke()}}
  cx.restore();
}
