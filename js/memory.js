// ===== おぼろげな記憶の映像 =====
// 夕方の光の中で、子どもの手が紙の星を投げ、光の向こうから星が戻ってくる。だれがいるのかは見せない（人影・顔・声は出さない）。
// どの場面からでも memoryPlay(設定, 終わったらすること) で呼べる。設定に書かなかったものは、下の MEMORY の値になる。
//   例：memoryPlay({blur:2.5,cut:0.6,len:1.3},done) … 少しはっきり見え、星を受けとって0.6秒後に切れ、全体に3割ゆっくり
// 会話の途中で使うときは、台本の「@memory」のように js/story-flags.js の FX の形で呼ぶ（終わるまでタップは効かない）。

const MEMORY={
  blur:5,    // ぼかしの強さ。1 でぼかしなし、大きいほどぼやける
  cut:-0.12, // 白くなって切れるとき。手が星を受けとる瞬間を 0 とした秒数（マイナスは受けとる前、プラスは受けとった後）
  len:1,     // 全体の長さの倍率。1.5 なら1.5倍ゆっくり
};
// それぞれの長さ（秒）。足すとおよそ4秒
const MEMORY_T={
  melt:0.6,   // 町の画面が白くにじむ
  open:0.45,  // 白の中から、夕方の景色が見えてくる
  throw:0.95, // 手が出て、星を投げる。星が光の向こうへ消える
  gone:0.7,   // 何も起きない
  back:0.8,   // 星が戻ってくる
  flash:0.12, // 白くなる
  out:0.45,   // 町の画面に戻る
};

// 小さく描いてから、もっと小さく縮め、引き伸ばしてぼかす。iPhone の Safari でも動くように、canvas の filter は使わない
const MEM_W=256; // 描く横幅。画面いっぱいには CSS で引き伸ばす
const memCv=document.getElementById('memory'),mg=memCv.getContext('2d');
const memCanvas=()=>{const c=document.createElement('canvas');return{c,g:c.getContext('2d')}};
const memPic=memCanvas(),memTown=memCanvas(),memTmp=[memCanvas(),memCanvas()];
let memFull=0; // 1 の間は映像が画面を全部おおっている（町を描くのを休む）

function memoryPlay(opt,done){
  const o={...MEMORY,...opt},T1={};for(const k in MEMORY_T)T1[k]=MEMORY_T[k]*(k==='flash'?1:o.len);
  const h=Math.max(1,Math.round(MEM_W*innerHeight/innerWidth));
  for(const c of[memCv,memPic.c,memTown.c]){c.width=MEM_W;c.height=h}
  memTown.g.drawImage(cv,0,0,MEM_W,h); // 今の町の画面を写しておく
  const start=T1.melt+T1.open,caught=start+T1.throw+T1.gone+T1.back,cut=Math.max(start,caught+o.cut),total=cut+T1.flash+T1.out;
  memCv.style.opacity=0;memCv.style.display='block';muffle(1);let back=0;
  chasePlay(total,k=>{
    const t=k*total;let white,show=1;
    if(t<T1.melt){ // 町がにじみながら白くなる
      const u=t/T1.melt;show=smooth(u*3);white=smooth((u-0.2)/0.8);
      memBlur(memTown.c,1+o.blur*u);
    }else{
      memScene(memPic.g,MEM_W,h,t-start,T1);memBlur(memPic.c,o.blur);
      white=t<start?1-smooth((t-T1.melt)/T1.open):t<cut?0:Math.min(1,(t-cut)/T1.flash);
      if(t>=cut+T1.flash)show=1-smooth((t-cut-T1.flash)/T1.out);
      if(t>=cut&&!back){back=1;muffle(0)}
    }
    if(white>0){mg.fillStyle=`rgba(255,250,240,${white})`;mg.fillRect(0,0,MEM_W,h)}
    memCv.style.opacity=show;memFull=show>=1?1:0;
  },()=>{memFull=0;memCv.style.display='none';done()});
}
// src をぼかして、画面に出す canvas に描く。半分ずつ縮めて、半分ずつ戻す（一度に引き伸ばすと四角いむらが出るため）
function memBlur(src,blur){
  const w=src.width,h=src.height,sz=[];
  for(let b=Math.min(2,blur);;b=Math.min(b*2,blur)){sz.push([Math.max(2,Math.round(w/b)),Math.max(2,Math.round(h/b))]);if(b>=blur)break}
  let from=src,fw=w,fh=h,i=0;
  for(const [a,b] of sz.concat(sz.slice(0,-1).reverse())){
    const to=memTmp[i];i=1-i;if(to.c.width<w||to.c.height!==h){to.c.width=w;to.c.height=h}
    to.g.globalCompositeOperation='copy';to.g.drawImage(from,0,0,fw,fh,0,0,a,b);from=to.c;fw=a;fh=b;
  }
  mg.drawImage(src,0,0);mg.drawImage(from,0,0,fw,fh,-3,-3,w+6,h+6); // 端が透けないように、下に元の絵を敷いて少し大きめに重ねる
}

// ===== 絵（仮） =====
// 画面の高さを 1 とした大きさで描く。t は手が動きはじめてからの秒数（マイナスは、まだ景色だけ）
function memScene(c,w,h,t,T1){
  const a=w/h,lx=a*0.4,ly=0.34; // 光の中心。星はここへ消えて、ここから戻る
  c.setTransform(h,0,0,h,0,0);
  let gr=c.createLinearGradient(0,0,0,1);gr.addColorStop(0,'#e8935a');gr.addColorStop(0.42,'#ffc77d');gr.addColorStop(0.6,'#dd8a50');gr.addColorStop(1,'#8f4f3c');
  c.fillStyle=gr;c.fillRect(0,0,a,1);
  // 光の粒（ゆっくりゆれる）
  for(const [x,y,r,o] of[[0.1,0.3,0.09,0.3],[0.22,0.52,0.06,0.25],[0.3,0.2,0.05,0.25],[0.7,0.22,0.07,0.28],[0.82,0.46,0.1,0.26],[0.93,0.24,0.06,0.25]]){
    c.fillStyle=`rgba(255,226,160,${o})`;c.beginPath();c.arc(x*a+Math.sin(t*0.8+x*9)*0.008,y,r,0,7);c.fill();
  }
  gr=c.createRadialGradient(lx,ly,0,lx,ly,0.62);gr.addColorStop(0,'rgba(255,238,184,1)');gr.addColorStop(0.28,'rgba(255,224,158,.85)');gr.addColorStop(1,'rgba(255,214,140,0)');
  c.fillStyle=gr;c.fillRect(0,0,a,1);

  // 手と星。投げるまで（0〜0.5）は手の中、そのあと光の向こうへ
  const th=t/T1.throw,bk=(t-T1.throw-T1.gone)/T1.back;
  const up=smooth(th/0.3),swing=smooth((th-0.3)/0.1)*(1-smooth((th-0.4)/0.12)),push=smooth((th-0.4)/0.12)*(1-smooth((th-0.6)/0.4)),reach=smooth(bk/0.8);
  const hx=a*0.6-0.03*push,hy=1.32-0.5*up+0.07*swing-0.12*push-0.05*reach; // 手のひらの真ん中
  const REL=0.5,px=hx-0.02,py=hy-0.1;
  let star=null;
  if(th<REL)star=[px,py,0.125,t*0.6];
  else if(th<1){const k=(th-REL)/(1-REL),e=1-(1-k)*(1-k);star=[mix(px,lx,e),mix(py,ly,e)-0.14*Math.sin(k*Math.PI),mix(0.125,0.012,e),t*13,1-smooth((k-0.6)/0.4)]}
  else if(bk>0){const k=Math.min(1,bk),e=Math.pow(k,1.4);star=[mix(lx,px,e),mix(ly,py,e)-0.16*Math.sin(k*Math.PI),mix(0.012,0.125,e),bk<1?(bk-1)*T1.back*13:0,smooth(k/0.25)]}
  const held=th<REL||bk>=1;
  if(star&&!held)memStar(c,...star);
  if(up>0)memHand(c,hx,hy,held?0:1);
  if(star&&held)memStar(c,...star);
  c.setTransform(1,0,0,1,0,0);
}
// 子どもの手と腕。open が 1 なら指を開いている
function memHand(c,x,y,open){
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='#b9704a';c.fillStyle='#b9704a';
  c.lineWidth=0.115;c.beginPath();c.moveTo(x+0.16,y+0.62);c.lineTo(x+0.02,y+0.08);c.stroke();
  c.beginPath();c.ellipse(x,y,0.088,0.095,0.1,0,7);c.fill();
  c.lineWidth=0.042;
  for(let i=0;i<4;i++){const r=(i-1.5)*(open?0.3:0.2)-0.08,l=(i===0||i===3?0.15:0.175)*(open?1:0.8);c.beginPath();c.moveTo(x+(i-1.5)*0.042,y-0.05);c.lineTo(x+(i-1.5)*0.042+Math.sin(r)*l,y-0.04-Math.cos(r)*l);c.stroke()}
  c.lineWidth=0.046;c.beginPath();c.moveTo(x-0.05,y+0.03);c.lineTo(x-0.135,y-0.045-(open?0:0.03));c.stroke(); // 親指
}
// 紙の星（町の中の星と同じ形）
function memStar(c,x,y,r,rot,alpha=1){
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.scale(r/8.5*(0.4+0.6*Math.abs(Math.cos(rot*0.5))),r/8.5); // ぼやけていても、くるくる回って見えるように幅を変える
  c.fillStyle='rgba(150,84,48,.4)';c.beginPath();c.arc(0,0,10.5,0,7);c.fill(); // 光に紛れないように、うすい影をまわりに付ける
  c.rotate(rot);
  for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.fillStyle=i%2?'#efe3cf':'#fffdf6';c.beginPath();c.moveTo(0,0);c.lineTo(8,-2.5);c.lineTo(3,-8);c.closePath();c.fill()}
  c.restore();
}

// ----- 演出（台本の「@memory」） -----
FX.memory=done=>memoryPlay({},done);
