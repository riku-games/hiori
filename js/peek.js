// ===== カバンをのぞく演出 =====
// 始まりの場面の A2 で、カバンを大写しにして、恐る恐る開ける。セリフと順番は js/story-lines.js の A2。
// 前半が進み方、後半が絵。絵を差しかえるときは、後半の peekBagBack・peekBagFront・peekBagLid・peekStar だけを直す。

// ----- 動きの長さ（秒）。調整するときはここだけ直す -----
const PEEK_T={
  hush:0.5,    // 町の音が小さくなる・元に戻るまで
  fadeIn:0.5,  // カバンの大写しに切りかわる
  fadeOut:0.4, // 町の画面に戻る
  hint:3,      // さわられないとき「カバンをタップ」を出すまで
  guard:0.35,  // 動きが終わってから、タップを受け取りはじめるまで（連打で飛ばないように）
  lift:0.7,    // 1回目：ふたが少し持ち上がる
  rustle:0.6,  // 　　　 中で、かさ、と音がする
  shut:0.16,   // 　　　 ふたが閉じる
  after:0.6,   // 　　　 閉じてからセリフまで
  open:1.5,    // 2回目：ふたがゆっくり開く
  dark:1.5,    // 　　　 真っ暗のまま、音なし
  appear:1.6,  // 　　　 白いものが見えてきて、星だと分かる
  still:1,     // 　　　 止まっている
  twitch:0.45, // 　　　 角が1つだけ、ぴくっと動く
  end:0.6,     // 　　　 動いてからセリフまで
};
const PEEK_HINT='カバンをタップ';

// on 出ている　fade 濃さ　lid ふたの開き具合（0 閉じている〜1 全開）　star 星の見え方　twitch 角の動き（-1〜1）
// shake 揺れの強さ　mark 音がしたしるしの濃さ　still 1なら待っている間の揺れを止める　tap タップを待っているとき、押されたらすること
const PK={on:0,t:0,idle:0,fade:0,lid:0,star:0,twitch:0,shake:0,mark:0,still:0,tap:null,lock:0};
const peekCv=document.getElementById('peek'),pg=peekCv.getContext('2d');
peekCv.addEventListener('pointerdown',()=>{if(dlgOpen)nextDlg()}); // 画面のどこをタップしても進む

const peekLock=()=>{PK.lock=performance.now()+PEEK_T.guard*1000};
// 会話を進める操作のたびに呼ばれる（js/game.js の nextDlg）。true を返すと、会話は進まない
function peekTap(){
  if(!PK.on)return false;
  if(performance.now()<PK.lock)return true;
  if(!PK.tap)return false; // 動いている途中は fxRun が止める。セリフが出ているときは会話が進む
  const f=PK.tap;PK.tap=null;f();return true;
}
function peekWait(f){PK.tap=f;PK.idle=0;peekLock()}
// 動きを順番に続ける。list は [長さ, 動き(0〜1), はじめに1回すること] の並び
function peekPlay(list,done){
  const go=i=>{
    if(i>=list.length){peekLock();done();return}
    const [sec,fn,first]=list[i];if(first)first();chasePlay(sec,fn,()=>go(i+1));
  };
  go(0);
}

// ----- 演出（台本の「@名前」） -----
Object.assign(FX,{
  hush:done=>{ambTo=0;done()}, // 町の音を小さくする
  peek_show:done=>{
    Object.assign(PK,{on:1,t:0,idle:0,fade:0,lid:0,star:0,twitch:0,shake:0,mark:0,still:0,tap:null});
    peekCv.style.display='block';
    peekPlay([[PEEK_T.fadeIn,k=>{PK.fade=k}]],done);
  },
  // 1回目のタップ：少しだけ開けて、すぐ閉じる
  peek_lift:done=>peekWait(()=>peekPlay([
    [PEEK_T.lift,k=>{PK.lid=0.3*smooth(k)}],
    [PEEK_T.rustle,k=>{PK.shake=Math.sin(k*Math.PI);PK.mark=Math.sin(k*Math.PI);PK.lid=0.3+0.015*Math.sin(k*30)*(1-k)},()=>sfx('rustle')],
    [PEEK_T.shut,k=>{PK.lid=0.3*(1-k*k)}],
    [PEEK_T.after,k=>{PK.shake=0.5*(1-smooth(k*3))},()=>sfx('lid')],
  ],done)),
  // 2回目のタップ：ゆっくり開けると、奥に星がいる。最後に町の音を戻す
  peek_open:done=>peekWait(()=>peekPlay([
    [PEEK_T.open,k=>{PK.lid=smooth(k)},()=>{PK.still=1}],
    [PEEK_T.dark],
    [PEEK_T.appear,k=>{PK.star=smooth(k)}],
    [PEEK_T.still],
    [PEEK_T.twitch,k=>{PK.twitch=Math.sin(k*Math.PI*3)*(1-k);PK.mark=0.8*Math.sin(k*Math.PI)},()=>sfx('tick')],
    [PEEK_T.end],
  ],()=>{ambTo=1;done()})),
  peek_close:done=>peekPlay([[PEEK_T.fadeOut,k=>{PK.fade=1-k}]],()=>{PK.on=0;peekCv.style.display='none';done()}),
});

// 毎フレーム（js/game.js の frame から呼ばれる）
function peekUpdate(dt){
  if(!PK.on)return;
  PK.t+=dt;if(PK.tap)PK.idle+=dt;
  const w=innerWidth,h=innerHeight,pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(peekCv.width!==pw||peekCv.height!==ph){peekCv.width=pw;peekCv.height=ph}
  pg.setTransform(dpr,0,0,dpr,0,0);pg.clearRect(0,0,w,h);
  peekCv.style.opacity=PK.fade;
  peekDraw(w,h);
}

// ===== 絵（仮） =====
// カバンは、横の真ん中を x=0、上の端を y=-24、底を y=218 とした大きさで描く。画面に合わせた拡大は peekDraw がする
const PEEK_TOP=-24,PEEK_BOTTOM=218;
function peekDraw(w,h){
  // 下の会話ウィンドウ（約140）に隠れないように、その上に収める
  const room=h-150,s=Math.min(room/(PEEK_BOTTOM-PEEK_TOP),w*0.7/300,1.9),mx=w/2,my=8+room/2;
  pg.fillStyle='#0f0b08';pg.fillRect(0,0,w,h);
  const gr=pg.createRadialGradient(mx,my,20*s,mx,my,260*s);gr.addColorStop(0,'#4a3524');gr.addColorStop(1,'rgba(15,11,8,0)');
  pg.fillStyle=gr;pg.fillRect(0,0,w,h);
  // 待っている間は、ゆっくり揺れながら、ときどき小さくふるえる
  const idle=PK.still?0:Math.sin(PK.t*1.7)*0.009+(PK.t%2.4<0.4?Math.sin(PK.t*42)*0.007:0);
  pg.save();
  pg.translate(mx,my-(PEEK_TOP+PEEK_BOTTOM)/2*s);pg.scale(s,s);
  pg.translate(0,PEEK_BOTTOM);pg.rotate(idle+Math.sin(PK.t*48)*0.014*PK.shake);pg.translate(0,-PEEK_BOTTOM);
  peekBagBack(pg);
  if(PK.lid>0.5)peekBagLid(pg,PK.lid);
  peekBagMouth(pg);
  peekBagFront(pg);
  if(PK.lid<=0.5)peekBagLid(pg,PK.lid);
  if(PK.mark>0.01)peekMarks(pg,PK.mark);
  pg.restore();
  if(PK.tap&&PK.idle>PEEK_T.hint){
    pg.globalAlpha=Math.min(1,(PK.idle-PEEK_T.hint)*2)*0.8;pg.fillStyle='#fbf4e4';pg.font='500 15px "Zen Maru Gothic",sans-serif';pg.textAlign='center';
    pg.fillText(PEEK_HINT,mx,h-108);pg.globalAlpha=1;
  }
}
// 肩ひもと影
function peekBagBack(c){
  c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(0,212,140,13,0,0,7);c.fill();
  c.strokeStyle='#5a3820';c.lineWidth=11;c.lineCap='round';c.beginPath();c.moveTo(-122,82);c.bezierCurveTo(-150,-42,150,-42,122,82);c.stroke();
}
// カバンの口（中は真っ暗）と、奥にいる星
function peekBagMouth(c){
  c.save();c.beginPath();c.ellipse(0,80,118,38,0,0,7);c.fillStyle='#050302';c.fill();c.clip();
  if(PK.star>0){
    const a=PK.star,g=c.createRadialGradient(0,84,0,0,84,62);
    g.addColorStop(0,`rgba(235,240,250,${0.34*Math.min(1,a*2)})`);g.addColorStop(1,'rgba(235,240,250,0)');c.fillStyle=g;c.fillRect(-70,20,140,130);
    c.globalAlpha=smooth((a-0.35)/0.65);peekStar(c,0,84,PK.twitch);
  }
  c.restore();
}
// 紙の星。町の中の星（js/draw.js の drawStar）と同じ形を大きくしたもの。twitch で右上の角だけが動く
function peekStar(c,x,y,twitch){
  c.save();c.translate(x,y);c.scale(3.4,3.4);c.lineWidth=0.45;c.lineJoin='round';c.strokeStyle='#8a7a62';
  for(let i=0;i<6;i++){
    c.save();c.rotate(i*Math.PI/3-0.35);
    if(i===0){c.rotate(twitch*0.38);c.scale(1+Math.abs(twitch)*0.12,1+Math.abs(twitch)*0.12)}
    c.fillStyle=i%2?'#e9e4d8':'#fbfaf6';c.beginPath();c.moveTo(0,0);c.lineTo(8,-2.5);c.lineTo(3,-8);c.closePath();c.fill();c.stroke();
    c.strokeStyle='rgba(138,122,98,.45)';c.beginPath();c.moveTo(0,0);c.lineTo(5.5,-5.2);c.stroke();c.strokeStyle='#8a7a62'; // すり切れた折り目
    c.restore();
  }
  c.restore();
}
// カバンの前の面
function peekBagFront(c){
  c.beginPath();c.moveTo(-122,80);c.bezierCurveTo(-116,131,116,131,122,80);c.lineTo(134,188);c.quadraticCurveTo(136,214,108,214);c.lineTo(-108,214);c.quadraticCurveTo(-136,214,-134,188);c.closePath();
  const g=c.createLinearGradient(0,80,0,214);g.addColorStop(0,'#8f5f38');g.addColorStop(1,'#6b4326');c.fillStyle=g;c.fill();
  c.strokeStyle='#4a2c18';c.lineWidth=3;c.stroke();
  c.strokeStyle='#c99a66';c.lineWidth=1.6;c.setLineDash([7,6]);c.beginPath();c.moveTo(-122,180);c.quadraticCurveTo(-122,203,-102,203);c.lineTo(102,203);c.quadraticCurveTo(122,203,122,180);c.stroke();c.setLineDash([]);
}
// ふた。k は 0 閉じている〜1 全開。奥のふちを軸にして、手前から上へ回る
function peekBagLid(c,k){
  const th=k*2.75,cs=Math.cos(th),y0=48,y1=y0+108*(cs>0?cs:cs*0.6),hw=116*(1+0.1*Math.sin(th)),d=cs>0?20*cs:-14;
  if(cs>0&&k>0){ // 持ち上がったふたの下のかげ
    c.fillStyle=`rgba(5,3,2,${Math.min(0.75,k*4)})`;c.beginPath();c.moveTo(-116,82);c.lineTo(116,82);c.quadraticCurveTo(108,y1+d+16,0,y1+d+20);c.quadraticCurveTo(-108,y1+d+16,-116,82);c.fill();
  }
  c.beginPath();c.moveTo(-119,78);c.quadraticCurveTo(-116,y0-8,-92,y0-8);c.lineTo(92,y0-8);c.quadraticCurveTo(116,y0-8,119,78);
  if(cs>0){c.lineTo(hw,y1-14);c.quadraticCurveTo(hw-4,y1+d*0.6,hw-34,y1+d*0.8);c.quadraticCurveTo(0,y1+d*1.4,-hw+34,y1+d*0.8);c.quadraticCurveTo(-hw+4,y1+d*0.6,-hw,y1-14)}
  else{c.lineTo(hw,y1+16);c.quadraticCurveTo(hw-6,y1,hw-34,y1-2);c.quadraticCurveTo(0,y1-8,-hw+34,y1-2);c.quadraticCurveTo(-hw+6,y1,-hw,y1+16)}
  c.closePath();
  c.fillStyle=cs>0?'#a06c42':'#5e3b22';c.fill();c.strokeStyle='#4a2c18';c.lineWidth=3;c.stroke();
  if(cs>0.2){ // 留め具
    c.fillStyle='#6b4326';c.fillRect(-11,y1+d-20*cs,22,30*cs);c.strokeRect(-11,y1+d-20*cs,22,30*cs);
    c.fillStyle='#d8b45a';c.beginPath();c.ellipse(0,y1+d-3*cs,5,5*cs,0,0,7);c.fill();
  }
}
// 音がしたしるし（音を消していても分かるように）
function peekMarks(c,a){
  c.strokeStyle=`rgba(251,244,228,${0.75*a})`;c.lineWidth=3;c.lineCap='round';
  for(const sd of[-1,1])for(const [x,y,x2,y2] of[[132,52,146,42],[138,72,155,69]]){c.beginPath();c.moveTo(sd*x,y);c.lineTo(sd*x2,y2);c.stroke()}
}
