// ===== 始まりの場面 =====
// はじめて遊ぶときだけの場面。A1（カバンの底から紙の星が出てきて、噴水に落とす）→ 少し歩く → A2（星が戻ってくる）。
// 進み具合はフラグ F.op。途中で閉じても、次はその続きから始まる（3 で閉じたときは 2 に戻り、A2 の最初から。js/save.js の start）。セリフは js/story-lines.js の A1・A1_SINK・A2・A2_BACK。
//   0 まだ（黒い画面から）　1 噴水の前で、はじくのを待っている　2 A1 が済んで歩ける（星は手元にない）
//   3 星が戻って、もう一度はじくのを待っている　4 A2 まで済んだ（ふつうに遊べる）

const OPEN_WALK=5; // A1 のあと、何マス歩いたら A2 が始まるか
const OP={walk:0,thrown:0,guide:0,then:null}; // walk 歩いた長さ　thrown A2 で星を投げた　guide 案内を出している　then A2 のあとに話す人
const blackBox=document.getElementById('black');
blackBox.addEventListener('pointerdown',()=>{if(dlgOpen)nextDlg()}); // 黒い画面の間は、どこをタップしても進む

// はじくのを待っている間：歩く・話す・時間・メモは動かない
const openWait=()=>F.op===1||F.op===3;

// タイトルの「はじめる」を押したとき（js/save.js から呼ばれる）
function openStart(){
  if(F.op!==0)return;
  hideToast();blackBox.classList.add('on');
  run(A1,()=>{F.op=1});
}
// はじめからやり直すとき、覚えていることを消す
function openReset(){OP.walk=0;OP.thrown=0;OP.guide=0;OP.then=null;ST.st=0;ST.trail=[]}

// 紙の星をはじいたとき（js/game.js の throwStar から呼ばれる）。true を返すと、ふだんの投げ方はしない
function openThrow(dx){
  if(F.op===3)OP.thrown=1;
  if(F.op>=3)return false;
  if(F.op===1)openSink(dx<0?-1:1);
  return true;
}
// どの向きにはじいても噴水に落ちる。左右だけ、はじいたほうに少しずらす（主人公の体に隠れないように）
function openSink(side){
  const x=P.x,y=P.y-0.45,tx=18+0.95*side,ty=12.85;
  lockTown();P.dir=0;Object.assign(ST,{st:4,x,y,a:1,trail:[]});
  chasePlay(0.75,k=>{ST.x=mix(x,tx,k);ST.y=mix(y,ty,k)-Math.sin(k*Math.PI)*1.2},()=>{
    sfx('plop');burst(tx,ty,18,'170,210,255');
    // しばらく浮いてから、沈んで見えなくなる
    chasePlay(1.6,k=>{const s=smooth((k-0.35)/0.6);ST.a=1-s;ST.y=ty+0.15*s},()=>{
      fxRun=0;run(A1_SINK,()=>{ST.st=0;OP.walk=0;F.op=2});
    });
  });
}
// A2 を始める。who は、先に話しかけた相手（いれば、A2 のあとにその人との会話へ続く）
function openReturn(who){
  OP.then=who||null;
  run(A2,()=>{OP.thrown=0;F.op=3});
}

// 毎フレーム（js/game.js の frame から呼ばれる）
function openUpdate(){
  if(!started||dlgOpen||switching){if(OP.guide&&dlgOpen){OP.guide=0;hideToast()}return}
  if(F.op===2&&OP.walk>=OPEN_WALK){openReturn();return}
  if(F.op===3&&OP.thrown&&ST.st===0){
    OP.thrown=0;
    // 最後にメモを開いて、次の行き先を見せる。閉じたら歩ける（先に話しかけた人がいれば、その会話へ続く）
    run(A2_BACK,()=>run(memoSeq(),()=>{F.op=4;const n=OP.then;OP.then=null;if(n)talkTo(n)}));
    return;
  }
  // 操作の案内は、はじくまで出したままにする
  const g=openWait()&&ST.st===0?1:0;
  if(g!==OP.guide){OP.guide=g;if(g)showGuide(F.op===1?OPEN_GUIDE1:OPEN_GUIDE2);else hideToast()}
}

// ===== 演出（台本の「@名前」） =====
Object.assign(FX,{
  lights:done=>{blackBox.classList.remove('on');setTimeout(done,1100)}, // 黒い画面が明るくなる
  rustle:done=>{sfx('rustle');burst(P.x,P.y-0.5,5,'255,250,235');setTimeout(done,700)}, // かさ、と紙の音（音を消していても分かるように、小さな粒も出す）
});
