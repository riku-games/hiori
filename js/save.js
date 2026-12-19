// ===== セーブと起動 =====
// 続きから遊べるように残す中身（snapshot）と、読みこんで始める処理（start）、
// タイトル画面の「はじめる」「はじめからやり直す」ボタン。
// このファイルはいちばん最後に読みこむ（ほかのファイルを全部使うため）。
//
// ※ セーブは window.claude.hot（Claude のアーティファクトで公開したときの仕組み）を使っている。
//    index.html をダブルクリックで開いたときは使えないので、毎回はじめからになる。

const hot=window.claude?.hot;
// セーブする中身：主人公の位置と向き、時間帯、フラグ、音のオン・オフ
hot?.snapshot(()=>({px:P.x,py:P.y,dir:P.dir,phase,F,soundOn}));

const resetBtn=document.getElementById('reset');
// セーブの中身 d を読みこんで、ゲームを動かしはじめる
function start(d){
  d=d||{};
  if(d.F)F=Object.assign(F0(),d.F);
  if(typeof d.phase==='number')setPhase(d.phase%3);else setPhase(0);
  if(d.soundOn===false||d.soundOn===0){soundOn=0;snd.textContent='音 オフ'}
  if(typeof d.px==='number'&&!blocked(d.px,d.py)){P.x=d.px;P.y=d.py;P.dir=d.dir|0}
  if(F.s4)bag.style.display='';
  if(F.boy||F.deshi||F.kami)resetBtn.style.display='';
  requestAnimationFrame(frame);
}
document.getElementById('start').addEventListener('click',()=>{started=1;audioInit();AC?.resume?.();document.getElementById('title').style.display='none'});
resetBtn.addEventListener('click',()=>{F=F0();setPhase(0);P.x=18.5;P.y=18.2;P.dir=2;bag.style.display='none';AI.a=0;AI.temp=0;resetBtn.style.display='none';showToast('はじめからになった')});

// 起動
hot?.ready?hot.ready(start):start(hot?.data??{});
