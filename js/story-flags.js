// ===== フラグと話の進み方 =====
// 「だれと、いつ話すと、何が起きるか」を決めるファイル。
// セリフの文章そのものは js/story-lines.js にある。

// ===== 調査の進み具合（台本 claude/aide-event-script.md のフラグ） =====
// 0 はまだ、1 は済んだ。boy:少年と話した deshi:弟子と話した kami:紙すき職人と話した
// q1：ネリオへの突きつけの1問目が済んだ（2問目が済むと s5 に進む）
// s2〜s7：台本の段階2〜7が済んだ
// c：夜の町でアイデを追いかける場面の進み具合（s3 と s4 の間。0 屋台の裏へ、1 噴水へ、2 右の橋へ、3 済んだ。js/chase.js）
// b2：昼の少年との「よけた手」の場面（B2）が済んだ。s4 とどちらが先でもよく、両方済むとネリオへの突きつけが始まる
// s8：アイデとの最初のバトルに勝った　ua/ub：次の行き先のお知らせを出した
// op：始まりの場面の進み具合（0 まだ、1 A1 の途中、2 A1 が済んだ、3 A2 の途中、4 A2 も済んだ。js/opening.js）
// a3_名前：星のことを聞いた（A3）相手。lantern 提灯運び　kami 紙すき職人　granny おばあさん
const F0=()=>({op:0,a3_lantern:0,a3_kami:0,a3_granny:0,boy:0,deshi:0,kami:0,s2:0,s3:0,c:0,s4:0,b2:0,q1:0,s5:0,s6:0,s7:0,s8:0,ua:0,ub:0});
let F=F0();
const nerioName=()=>F.deshi?'ネリオ':'染め物職人';

// 条件がそろったら、次の行き先をお知らせする
const chk=()=>{
  if(F.boy&&F.deshi&&!F.ua){F.ua=1;setTimeout(()=>showToast('夜の水路を調べてみよう'),300)}
  // s2 と s3 がそろったあとは、追いかけの場面が始まる（お知らせも js/chase.js が出す）
};
// 夜のネリオに手がかりを突きつけられるか。おばあさんの手ぬぐい（s4）と、少年の「よけた手」（b2）の両方が要る
const askReady=()=>F.s4&&F.b2;
const chkAsk=()=>{if(askReady())setTimeout(()=>showToast('夜、ネリオに会いに行ってみよう'),300)};
// 少し間を置いてからお知らせを出す。間の途中も自由に動ける。
// 会話や時間の切りかえと重なったら終わるまで待ち、ok() が成り立たなくなっていたら出さない
function toastAfter(ms,text,ok){
  setTimeout(function go(){
    if(!ok())return;
    if(dlgOpen||switching){setTimeout(go,300);return}
    showToast(text);
  },ms);
}

// 話の進み具合で、昼の町の人の立ち位置を変える
function placeNPCs(){
  const nr=ND.find(n=>n.id==='nerio'),by=ND.find(n=>n.id==='boy');
  // 告白のあとの昼は、父と息子が工房の前に並んで立つ
  if(F.s5){nr.x=29.6;nr.y=27.7;by.x=31.3;by.y=27.7;nr.face=1;by.face=3}else{nr.x=20.5;nr.y=25.2;by.x=20.5;by.y=16.8}
  by.loupe=F.s6?1:0;
}

// ===== ネリオに手がかりを突きつける場面 =====
// 問い i（0が1問目、1が2問目）の [言い分, そのあとにすること] を返す。中身は js/story-lines.js の ASK
const askMiss=[0,0]; // 問いごとに外した回数（ヒント用。セーブはしない）
const askSeq=i=>[ASK[i].say,()=>askClue(i)];
// 手がかりを選ぶ画面を出す。「やめておく」を選ぶと、何も進まずに会話が終わる
function askClue(i){
  const q=ASK[i];
  showChoices(q.say[q.say.length-1],CLUES.filter(c=>!c.need||F[c.need]),ASK_QUIT,id=>{
    if(id!==q.ans){
      askMiss[i]++;
      const h=q.hint[Math.min(askMiss[i],q.hint.length)-1]; // 外すたびにヒント。最後の段階まで行ったら、同じものを出し続ける
      run(q.ng[id].concat(h),()=>askClue(i));
    }else if(i===0)run(q.ok,()=>{F.q1=1;const [s,e]=askSeq(1);run(s,e)});
    // 告白のあとは、水の音だけの間を3秒置いてからお知らせ
    else run(S5,()=>{F.s5=1;toastAfter(3000,'昼にすると、何かが変わっているかも',()=>F.s5&&!F.s6&&phase!==0)});
  });
}

// ===== アイデとの最初のバトル =====
// 夜の水車でアイデに話しかけたとき：[セリフ, 話し終わったときにすること] を返す
// 仲間になったら（S7）、そのまま S8 → バトルへ続く。途中でやめたときは、次に話しかけると S8 から始まる
function aideSeq(){
  if(!F.s7)return[S7,()=>run(S8,aideBattle)];
  if(!F.s8)return[S8,aideBattle];
  return[S7_RE];
}
// 勝ったら S8_WIN、負けたら「もう一回」か「あとで」を選ぶ。「やめる」で抜けたときは、そのまま町に戻る
function aideBattle(){
  storyBattle({...BATTLE_DATA.stories.aide,guide:S8_GUIDE,
    onWin:()=>{F.s8=1},
    onEnd:r=>{
      if(r==='win')run(S8_WIN);
      else if(r==='lose')run(S8_LOSE.slice(0,-1),()=>
        showChoices(S8_LOSE[S8_LOSE.length-1],[{id:'again',label:S8_AGAIN}],S8_LATER,aideBattle));
    }});
}

// ===== メモ（次にやること） =====
// 上から順に見て、最初に当てはまるものを出す。文章は js/story-lines.js の MEMO
function memoSeq(){
  const k=F.s8?'s8':F.s7?'s7':F.s6?'s6':F.s5?'s5':F.s4?(F.b2?'s4':'hand'):
    F.s2&&F.s3?(F.c>=3?'granny':F.c===2?'cry':'chase'):
    F.boy&&F.deshi?(F.s2?'star':'post'):
    F.boy?'deshi':
    // 星が戻ってきたら、まず星のことを聞く。だれか1人と話が進んだら、少年の案内に変わる
    F.op>=3&&!(F.deshi||F.kami||F.a3_lantern||F.a3_kami||F.a3_granny)?'open':'first';
  return[MEMO[k]];
}

// 町の人に話しかけたとき：[セリフ, 話し終わったときにすること] を返す
function talkSeq(id){
  // 星のことを聞く（A3）：最初の1回だけ、いつものセリフの前に出す
  if(A3[id]&&!F['a3_'+id])return[A3[id],()=>{F['a3_'+id]=1;const [s,e]=talkSeq(id);run(s,e)}];
  const day=phase===0,night=phase===2;
  switch(id){
  case 'lantern':return day?[LANTERN_D]:[LANTERN_N];
  case 'keeper':return day?[KEEPER_D]:[KEEPER_N];
  case 'boy':if(F.s6)return[BOY_END];
    if(F.s5)return[S6,()=>{F.s6=1;placeNPCs();setTimeout(()=>showToast('夜の水路へ行ってみよう'),300)}];
    if(!F.boy)return[BOY1,()=>{boyEnd();F.boy=1;chk()}];
    if(F.b2)return[B2_RE];
    if(F.c>=3)return[B2,()=>{boyEnd();F.b2=1;chkAsk()}];return[BOY_RE];
  case 'granny':if(F.s6)return[GRANNY_END];
    if(F.s4)return[S4_RE];
    if(F.s2&&F.s3&&F.c>=3)return[S4,()=>{F.s4=1;chkAsk()}];return[GRANNY0];
  case 'kami':if(!day)return[KAMI_N];
    if(F.s6)return[KAMI_END];
    if(!F.kami)return[KAMI1,()=>{F.kami=1}];return[KAMI_RE];
  case 'deshi':if(F.s6)return[DESHI_END];
    if(!F.deshi)return[DESHI1,()=>{F.deshi=1;chk()}];return[DESHI_RE];
  case 'nerio':
    if(day){if(F.s6)return[NERIO_D_END];
      if(F.s5)return[S6,()=>{F.s6=1;placeNPCs();setTimeout(()=>showToast('夜の水路へ行ってみよう'),300)}];return[NERIO_D]}
    if(!night)return[NERIO_N]; // 夕方は夜のセリフだけで、調査は進まない
    if(F.s6)return[NERIO_N_END];
    if(F.s5)return[S5_RE];
    if(askReady())return askSeq(F.q1?1:0); // 手がかりを突きつけて、2問とも合ったら S5
    if(F.s2)return[S2_RE];return[NERIO_N];
  }
}

// 物を調べたとき
// 杭の布：弟子と話す前は湿った布、話したあとは藍染めの布、告白のあとはネリオが結んだ目印
function objSeq(o){
  if(o.id!=='post'){const I=phase===0?INFO_D:INFO_N;return I[o.id]?[I[o.id]]:null}
  if(phase!==2)return[POST_DAY];
  if(F.s5)return[POST_END];
  if(!F.deshi)return[POST_WET];
  if(F.boy&&!F.s2)return[S2,()=>{F.s2=1;chk()}];
  return[POST_INDIGO];
}

// ===== 演出 =====
// 台本の「@名前」の行で呼ばれる。終わったら done() を呼ぶと、次のセリフに進む
// 追いかけの場面の演出（flee・cat_slip など）は js/chase.js で、
// 始まりの場面の演出（lights・rustle）は js/opening.js で、
// 昼の少年とネリオの場面の演出（b1_・b2_ で始まるもの）は js/boy.js で足している
const FX={
  vanish:done=>{AI.temp=0;burst(AI.x,21,14,'170,210,255');sfx('splash');setTimeout(()=>{F.s3=1;chk();done()},900)},
  towel:done=>{bag.style.display='block';showToast('古い手ぬぐいを手に入れた');setTimeout(done,700)},
  grab:done=>{GR.on=1;GR.t=0;GR.held=0;GR.done=done;GR.sx=P.x;GR.sy=P.y;sfx('stretch')},
  wait1:done=>setTimeout(done,1000), // 1秒の間
  wait2:done=>setTimeout(done,2000), // 2秒の間
  join:done=>{F.s7=1;showToast('アイデが仲間になった！');sfx('join');burst(AI.x,AI.y-0.5,30,'255,230,170');setTimeout(done,1400)},
};
