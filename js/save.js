// ===== セーブと起動 =====
// 続きから遊べるように残す中身（snapshot）と、読みこんで始める処理（start）、
// タイトル画面の「はじめる」「はじめからやり直す」ボタン。
// このファイルはいちばん最後に読みこむ（ほかのファイルを全部使うため）。
//
// セーブ先は2種類：
//  ・window.claude.hot があるとき（Claude のアーティファクトで開いたとき）→ そちらに任せる
//  ・無いとき（index.html をダブルクリックで開いた・Webに公開した）→ ブラウザの localStorage に保存する
//    2秒ごと、ページを閉じるとき、別のタブに切りかえたときに保存する

const hot=window.claude?.hot;
// セーブする中身：主人公の位置と向き、時間帯、フラグ、音のオン・オフ
const snap=()=>({px:P.x,py:P.y,dir:P.dir,phase,F,soundOn});
hot?.snapshot(snap);

// ----- localStorage への保存と読みこみ -----
// SAVE_KEY は保存の名前。セーブの中身の形を大きく変えたときは v1 → v2 のように変えると、古いセーブを読まなくなる
const SAVE_KEY='hiori-town-save-v1';
function saveLocal(){
  if(hot)return; // hot があるときは使わない
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(snap()))}catch(e){} // 保存できないブラウザでも止まらないように
}
function loadLocal(){
  try{const d=JSON.parse(localStorage.getItem(SAVE_KEY));return d&&typeof d==='object'?d:{}}catch(e){return{}}
}

const resetBtn=document.getElementById('reset');
// セーブの中身 d を読みこんで、ゲームを動かしはじめる
function start(d){
  d=d||{};
  if(d.F){
    F=Object.assign(F0(),d.F);
    // 始まりの場面ができる前のセーブ：調査が始まっていたら、A1・A2 は済んだことにする。もう話した相手の A3 も出さない
    if(d.F.op===undefined&&Object.values(d.F).some(v=>v)){F.op=4;if(F.kami)F.a3_kami=1;if(F.s4)F.a3_granny=1}
  }
  if(F.s4||F.s5||F.s6||F.s7||F.s8)F.c=3; // 追いかけの場面ができる前のセーブ：先へ進んでいたら、済んだことにする
  if(F.s5||F.s6||F.s7||F.s8)F.b2=1; // B2（よけた手）ができる前のセーブ：ネリオの告白まで済んでいたら、済んだことにする
  if(F.op===3)F.op=2; // A2 の途中で閉じたら、A2 の最初から
  const fresh=F.op<2; // A1 がまだなら、昼の噴水の前から始める
  if(typeof d.phase==='number'&&!fresh)setPhase(d.phase%3);else setPhase(0);
  if(d.soundOn===false||d.soundOn===0){soundOn=0;snd.textContent='音 オフ'}
  if(!fresh&&typeof d.px==='number'&&!blocked(d.px,d.py)){P.x=d.px;P.y=d.py;P.dir=d.dir|0}
  // CSS で最初は隠してあるので、出すときは '' ではなく 'block' にする
  if(F.s4)bag.style.display='block';
  if(F.op||F.boy||F.deshi||F.kami)resetBtn.style.display='block';
  requestAnimationFrame(frame);
}
document.getElementById('start').addEventListener('click',()=>{started=1;audioInit();AC?.resume?.();document.getElementById('title').style.display='none';openStart()});
resetBtn.addEventListener('click',()=>{F=F0();askMiss.fill(0);setPhase(0);Object.assign(P,START);openReset();bag.style.display='none';chaseEnd();resetBtn.style.display='none';showToast('はじめからになった');saveLocal()});

// 起動
if(hot?.ready)hot.ready(start);
else if(hot)start(hot.data??{});
else{
  start(loadLocal());
  setInterval(saveLocal,2000);
  addEventListener('pagehide',saveLocal);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveLocal()});
}
