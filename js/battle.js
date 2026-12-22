// ===== バトル試作の動き =====
// 技選び → 仲間ごとに行動を選ぶ（「おまかせ」もできる）→ 素早さ順の行動 → 勝ち負け までの流れと画面。
// 数値や名前は js/battle-data.js、見た目は css/battle.css。
// 始め方は2つ：タイトルの「バトル試作」（Battle.show）と、ストーリーから呼ぶ Battle.story（ファイルの最後のほう）。
// セーブはしない（ストーリーの進み具合は、呼んだ側の js/story-flags.js が覚える）。
// 中の名前がほかのファイルとぶつからないよう、全体を (()=>{ … })() で包んである（外から見えるのは Battle だけ）。

const Battle=(()=>{
const D=BATTLE_DATA,R=D.rules;
const root=document.getElementById('battle');

// ----- 画面の部品を作る小さな道具 -----
function el(cls,text,tag='div'){const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
function btn(cls,name,desc,fn){
  const b=el('bt-btn '+cls,null,'button');b.type='button';b.append(el('bt-bn',name,'span'));
  if(desc)b.append(el('bt-bd',desc,'span'));
  b.disabled=!fn;if(fn)b.addEventListener('click',fn);return b;
}

// ----- 状態 -----
// 選んだ技は、タイトルに戻っても（ページを閉じるまで）覚えておく
const picks={};D.allies.forEach(a=>picks[a.id]=a.skills.slice(0,R.pickCount).map((_,i)=>i));
let encounter=0,tab=0;
let open=0;
let allies=[],enemies=[]; // allies は前の3体→控えの順。入れ替えると並びが変わる
let items=[],itemUsed=0,turn=0;
let phase='';            // 'command' 指示を出せるとき／'run' 行動中／'' それ以外（控えを選ぶ、道具を使っている間など）
let auto=0;              // オート：1の間は、選ばなくても全員おまかせで続く
let review=0;            // このターンに「おまかせ」を押したか。1なら、動きはじめる前に確認の画面を出す
let targeting=null;      // 相手を選んでいるとき {list, pick}
let session=0;           // 戦闘を抜けたら番号が変わり、前の戦闘の続きが動かなくなる
let ui={};
let story=null;          // ストーリーから始めた戦闘なら、Battle.story に渡された中身。バトル試作のときは null
let tip=null,bigTipped=0; // 操作の案内：いま出しているもの {text, skill}／大技の案内をもう出したか

const alive=u=>u.hp>0;
const front=()=>allies.slice(0,R.frontCount);
const bench=()=>allies.slice(R.frontCount);
const liveFront=()=>front().filter(alive);
const liveBench=()=>bench().filter(alive);
const liveEnemies=()=>enemies.filter(alive);

// ----- 待ち時間（戦闘中に画面をタップすると早送り） -----
let hurry=null;
function wait(ms=R.messageWait){
  const s=session;
  return new Promise(done=>{
    const t0=performance.now();let id;
    const end=()=>{clearTimeout(id);hurry=null;if(s===session)done()};
    id=setTimeout(end,ms);hurry=()=>{if(performance.now()-t0>150)end()};
  });
}
// オートで行動中のタップは、早送りではなく「このターンの終わりで止める」になる。
// 最後の true は「ボタンより先に受け取る」指定。ボタンで行動が始まったとき、同じタップで止まらないようにするため
root.addEventListener('click',e=>{
  if(auto&&phase==='run'){if(!e.target.closest('.bt-auto,.bt-timing'))setAuto(0)}
  else if(hurry)hurry();
},true);

// ===== 技選びの画面 =====
function showSelect(){
  session++;hurry=null;root.replaceChildren();root.className='bt-select';
  const a=D.allies[tab],p=picks[a.id];
  const head=el('bt-head');
  head.append(btn('bt-small','タイトルへ','',close),el('bt-h','技を4つずつ選ぶ'.replace('4',R.pickCount)));
  const enc=el('bt-enc');enc.append(el('','相手','span'));
  D.encounters.forEach((e,i)=>enc.append(btn('bt-small'+(i===encounter?' on':''),e.name,'',()=>{encounter=i;showSelect()})));
  head.append(enc);
  const body=el('bt-sbody'),tabs=el('bt-tabs'),main=el('bt-smain');
  D.allies.forEach((x,i)=>{
    const n=picks[x.id].length,b=btn('bt-tab'+(i===tab?' on':''),x.name,(i<R.frontCount?'前':'控え')+'　'+n+'/'+R.pickCount,()=>{tab=i;showSelect()});
    b.style.setProperty('--c',x.color);if(n<R.pickCount)b.classList.add('ng');tabs.append(b);
  });
  const info=el('bt-info');
  info.append(el('',a.name,'b'),typeBadge(a.type),el('',`HP${a.hp}　攻撃${a.atk}　防御${a.def}　素早さ${a.spd}`,'span'),el('bt-ultinfo',`必殺：${a.ult.name}（${a.ult.desc}）`,'span'));
  const grid=el('bt-sgrid');
  a.skills.forEach((s,i)=>{
    const on=p.includes(i),full=!on&&p.length>=R.pickCount;
    const b=btn('bt-pick'+(on?' on':'')+(full?' full':''),(on?'✓ ':'')+s.name,s.desc,()=>{
      if(on)p.splice(p.indexOf(i),1);
      else if(full){note.textContent=`技は${R.pickCount}つまで。先にどれかを外してね`;return}
      else{p.push(i);p.sort((x,y)=>x-y)}
      showSelect();
    });
    b.setAttribute('aria-pressed',on);grid.append(b);
  });
  const lack=D.allies.filter(x=>picks[x.id].length<R.pickCount);
  const foot=el('bt-sfoot'),note=el('bt-note',lack.length?`あと少し：${lack.map(x=>x.name).join('、')}の技が足りない`:'タップで付け外し。準備ができたら戦闘へ');
  foot.append(note,btn('bt-go','戦闘へ','',lack.length?null:startBattle));
  main.append(info,grid,foot);body.append(tabs,main);root.append(head,body);
}
function typeBadge(t){return el('bt-type '+(t==='カタリ'?'ka':'na'),t,'span')}

// ===== 戦闘のはじまり =====
function makeUnit(d,side,name){
  const u={d,side,name:name||d.name,type:d.type,maxhp:d.hp,hp:d.hp,gauge:0,buffs:[],guard:null,taunt:0,flinch:0,noFlinch:0,charge:0,nextBig:d.big?d.big.first:0,row:d.row||'front',cmd:null};
  // 仲間の技：ストーリーでは最初の4つで固定（バトル試作で選んだ技は関係ない）
  if(side==='enemy')u.skills=d.skills;else u.skills=story?d.skills.slice(0,R.pickCount):picks[d.id].map(i=>d.skills[i]);
  const c=u.el=el('bt-unit '+side,null,'button');c.type='button';c.style.setProperty('--c',d.color);
  u.body=el('bt-body'+(d.look?' '+d.look:''));u.st=el('bt-st');u.hpBar=el('bt-hp');u.hpBar.append(el(''));u.hpNum=el('bt-hpn');
  const nm=el('bt-name');nm.append(el('',u.name,'span'),typeBadge(d.type));
  c.append(u.st,u.body,nm,u.hpBar,u.hpNum);
  if(side==='ally'){u.gBar=el('bt-ga');u.gBar.append(el(''));u.tag=el('bt-tag');c.append(u.gBar,u.tag)}
  c.addEventListener('click',()=>{
    if(targeting&&targeting.list.includes(u))targeting.pick(u);
    else if(phase==='command'&&liveFront().includes(u))orderFor(u);
  });
  return u;
}
function startBattle(){
  session++;hurry=null;targeting=null;turn=0;phase='';auto=0;tip=null;bigTipped=0;
  allies=(story?story.allies.map(id=>D.allies.find(d=>d.id===id)):D.allies).map(d=>makeUnit(d,'ally'));
  // 同じ敵が2体以上いるときは A・B… を付ける
  const foes=(story||D.encounters[encounter]).enemies.map(x=>typeof x==='string'?{id:x}:x),ids=foes.map(x=>x.id);
  enemies=foes.map((x,i)=>{const id=x.id,d={...D.enemies[id],...x},same=ids.filter(y=>y===id).length>1;
    return makeUnit(d,'enemy',same?d.name+'ABC'[ids.slice(0,i).filter(y=>y===id).length]:null)});
  items=story?[]:D.items.map(d=>({d,left:d.count}));
  root.replaceChildren();root.className='bt-fight';
  ui={turn:el('bt-turn'),msg:el('bt-msg'),front:el('bt-front'),bench:el('bt-bench'),foe:el('bt-foe'),panel:el('bt-panel')};
  ui.msg.setAttribute('aria-live','polite');
  ui.auto=btn('bt-small bt-auto','','',()=>{setAuto(!auto);if(auto&&phase==='command')resolve()});setAuto(0);
  const top=el('bt-top');top.append(quitButton(),ui.turn,ui.msg,ui.auto);
  const field=el('bt-field'),left=el('bt-left');left.append(ui.front,ui.bench);field.append(left,ui.foe);
  root.append(top,field,ui.panel);
  layout();refresh();nextTurn();
}
// 「やめる」は、まちがえて押しても大丈夫なように2回押し
function quitButton(){
  let sure=0;
  const b=btn('bt-small','やめる','',()=>{
    if(sure)return leave('quit');
    sure=1;b.firstChild.textContent='本当に？';setTimeout(()=>{sure=0;b.firstChild.textContent='やめる'},2500)});
  return b;
}

// ----- 並びを画面に反映（入れ替えや、敵が前に出たとき） -----
function layout(){
  ui.front.replaceChildren(...front().map(u=>u.el));
  ui.bench.replaceChildren(el('bt-bl','控え'),...bench().map(u=>u.el));
  ui.bench.style.display=bench().length?'':'none'; // 控えがいない戦闘では欄ごと出さない
  // 敵は左が前、右が後ろ
  ui.foe.replaceChildren(...enemies.filter(e=>e.row==='front').concat(enemies.filter(e=>e.row==='back')).map(e=>e.el));
}
// ----- HP・ゲージ・状態を画面に反映 -----
const STAT={atk:'攻',def:'防',spd:'速'};
function refresh(actor){
  for(const u of allies.concat(enemies)){
    const c=u.el.classList;
    u.hpBar.firstChild.style.width=u.hp/u.maxhp*100+'%';u.hpNum.textContent=u.hp+' / '+u.maxhp;
    c.toggle('low',u.hp<u.maxhp*0.3);c.toggle('dead',!alive(u));c.toggle('actor',u===actor);c.toggle('back',u.row==='back');
    c.toggle('can',!!targeting&&targeting.list.includes(u));
    c.toggle('charge',!!u.charge);
    if(u.gBar){
      const isFront=alive(u)&&front().includes(u);
      u.gBar.firstChild.style.width=u.gauge/D.gauge.max*100+'%';c.toggle('full',isFront&&u.gauge>=D.gauge.max);
      // カードの札：選んだ技の名前か「おまかせ」。まだ選んでいない仲間と、もう動いた仲間には出ない
      u.tag.textContent=isFront&&u.cmd?u.cmd.label:'';
      c.toggle('ordered',!!u.cmd&&u.cmd.kind!=='auto');
    }
    const s=u.buffs.map(b=>STAT[b.stat]+(b.mul>1?'↑':'↓'));
    if(u.guard)s.push('守');if(u.taunt)s.push('引きうけ');if(u.flinch)s.push('ひるみ');if(u.row==='back'&&alive(u))s.push('後ろ');
    if(u.charge)s.push('大技がくる！');
    u.st.textContent=s.join(' ');
  }
}
function say(t){ui.msg.textContent=t;ui.msg.classList.remove('guide')}
// 操作の案内をメッセージの帯に出す（／で改行）
function sayTip(){ui.msg.replaceChildren(...tip.text.split('／').map(t=>el('',t)));ui.msg.classList.add('guide')}
// キャラの上に数字や文字を浮かべる
function pop(u,text,cls=''){const p=el('bt-pop '+cls,text);p.style.top=18+u.el.querySelectorAll('.bt-pop').length%3*20+'%';u.el.append(p);setTimeout(()=>p.remove(),900)}
function shake(u){u.el.classList.remove('hit');void u.el.offsetWidth;u.el.classList.add('hit')}

// ===== 行動を選ぶ =====
function nextTurn(){
  if(!auto)guardTap();
  phase='';review=0;turn++;itemUsed=0;allies.forEach(u=>u.cmd=null);
  ui.turn.textContent=turn+'ターン目';
  setTip();
  fillFront();
}
// 操作の案内（ストーリーの戦闘で guide を渡されたときだけ）。1ターン目と、敵が初めて大技をためたときに1回ずつ
function setTip(){
  tip=null;const g=story&&story.guide;if(!g)return;
  if(turn===1&&g.start)tip={text:g.start};
  else if(!bigTipped&&g.big&&liveEnemies().some(e=>e.charge)){
    bigTipped=1;tip={text:g.big,skill:g.skill};
    if(auto)setAuto(0); // オートのまま通りすぎて、案内を見のがさないように
  }
}
// 前の仲間が倒れていて、控えに元気な仲間がいれば、代わりを選ぶ（行動は使わない）
function fillFront(){
  const down=front().find(u=>!alive(u)),cand=liveBench();
  if(!down||!cand.length)return auto?resolve():command();
  say(`${down.name}の代わりに、だれが前に出る？`);
  chooseTarget('前に出る仲間を選ぶ',cand,u=>{swap(down,u);fillFront()},null);
}
function swap(a,b){const i=allies.indexOf(a),j=allies.indexOf(b);allies[i]=b;allies[j]=a;layout();refresh()}

function panel(title,...kids){
  const h=el('bt-ptitle',title);ui.panel.replaceChildren(h,...kids);
}
function setAuto(on){
  auto=on?1:0;ui.auto.classList.toggle('on',!!auto);ui.auto.setAttribute('aria-pressed',!!auto);
  ui.auto.firstChild.textContent=auto?'オート中':'オート';
  if(phase==='run')skipNote(auto?0:1);
}
function skipNote(stopping){
  ui.panel.replaceChildren(el('bt-ptitle bt-skip',auto?'オート中：タップすると、このターンの終わりで止まる':stopping?'このターンの終わりで止まります（タップで早送り）':'タップで早送り'));
}
// まだ選んでいない仲間の番にする。全員選び終わったら行動が始まる（「おまかせ」を使ったターンは、その前に確認）
function command(){
  phase='command';targeting=null;
  const u=liveFront().find(u=>!u.cmd);
  if(u)orderFor(u);else if(review)confirmOrders();else resolve();
}
// 「おまかせ」のあとの確認。仲間を選ぶと選び直せて、「すすむ」で行動が始まる
function confirmOrders(){
  refresh();
  const team=liveFront(),big=liveEnemies().find(e=>e.charge);
  if(tip&&tip.skill&&!team.some(u=>u.cmd.label===tip.skill))sayTip();
  else say(big?`${big.name}が大技をためている！`:'これでいい？');
  const row=el('bt-row bt-targets');
  team.forEach(u=>{const b=btn('bt-target',u.name,u.cmd.label,()=>orderFor(u));b.style.setProperty('--c',u.d.color);row.append(b)});
  if(!story)row.append(itemButton());
  row.append(btn('bt-go bt-start','すすむ','これで戦う',resolve));
  panel('変えたい仲間をタップすると選び直せる',row);
}
// 仲間1人の行動を選ぶ。選び終わった仲間も、カードをタップするか「もどる」で選び直せる
function orderFor(u){
  targeting=null;refresh(u);
  const big=liveEnemies().find(e=>e.charge),team=liveFront(),i=team.indexOf(u);
  if(tip)sayTip();else say(big?`${big.name}が大技をためている！`:`${u.name}はどうする？`);
  const skills=el('bt-grid'),side=el('bt-side'+(story?' few':''));
  u.skills.forEach(s=>skills.append(btn('bt-skill'+(u.cmd&&u.cmd.skill===s?' on':'')+(tip&&tip.skill===s.name?' bt-hint':''),s.name,s.desc,()=>pickSkill(u,s,false))));
  const full=u.gauge>=D.gauge.max;
  side.append(
    btn('bt-ult'+(full?' ready':''),'必殺技',full?u.d.ult.name:`ゲージ ${u.gauge}/${D.gauge.max}`,full?()=>pickSkill(u,u.d.ult,true):null),
    ...(story?[]:[btn('bt-swap','入れ替え','控えと交代',swapList(u).length?()=>pickSwap(u):null),itemButton()]),
    ...(review?[btn('bt-back','もどる','変えない',command)]
      :allies.length>1?[btn('bt-back','もどる','前の仲間へ',i?()=>orderFor(team[i-1]):null)]:[]));
  // 「おまかせ」はいつも右の端。この仲間と、まだ選んでいない仲間をまとめて任せて、確認の画面に進む。
  // 「すすむ」が同じ場所に出るので、続けて押されないように guardTap をはさむ
  const rest=team.filter(x=>x===u||!x.cmd);
  const row=el('bt-row');row.append(skills,side,btn('bt-omakase','おまかせ',rest.length<2?'自分で戦う':rest.length===team.length?'みんな':`残り${rest.length}人`,
    ()=>{rest.forEach(x=>x.cmd={kind:'auto',label:'おまかせ'});review=1;guardTap();command()}));
  panel(`${u.name}の行動を選ぶ`+(team.length>1?`（${i+1}/${team.length}）`:'')+(u.cmd?`　今は ${u.cmd.label}`:''),row);
}
function itemButton(){
  const any=items.some(it=>it.left&&itemTargets(it.d).length);
  return btn('bt-item','道具',itemUsed?'このターンは使った':'主人公が使う',itemUsed||!any?null:showItems);
}
function setCmd(u,cmd){u.cmd=cmd;command()}

function pickSkill(u,s,ult){
  const done=t=>setCmd(u,{kind:'skill',skill:s,ult,target:t,label:s.name}),again=()=>orderFor(u);
  // 相手が1人しかいないときは、選ばずに決まる
  const only=s.target==='enemy'?liveEnemies():s.target==='ally'?liveFront():[];
  if(only.length===1)done(only[0]);
  else if(s.target==='enemy')chooseTarget(`${s.name}：だれを狙う？`,liveEnemies(),done,again,t=>{
    const m=D.affinity[u.type][t.type],a=m>1?`◎ 相性がいい ×${m}`:m<1?`△ 相性が悪い ×${m}`:'相性ふつう';
    return a+(isFar(t)&&!s.far?'／後ろで届きにくい':'')});
  else if(s.target==='ally')chooseTarget(`${s.name}：だれに使う？`,liveFront(),done,again);
  else done(null);
}
// 入れ替えの相手：元気な控えのうち、ほかの仲間がまだ選んでいないもの
const swapList=u=>liveBench().filter(b=>!allies.some(x=>x!==u&&x.cmd&&x.cmd.kind==='swap'&&x.cmd.target===b));
function pickSwap(u){chooseTarget(`${u.name}と入れ替わるのは？`,swapList(u),t=>setCmd(u,{kind:'swap',target:t,label:'→ '+t.name}),()=>orderFor(u))}

// 相手選び。下のボタンでも、キャラを直接タップしてもよい
function chooseTarget(title,list,pick,cancel,note){
  targeting={list,pick:t=>{targeting=null;pick(t)}};refresh();
  const row=el('bt-row bt-targets');
  list.forEach(t=>{const b=btn('bt-target',t.name,note?note(t):`${t.type}　HP ${t.hp}/${t.maxhp}`,()=>targeting.pick(t));b.style.setProperty('--c',t.d.color);
    if(tip&&tip.skill&&t.charge)b.classList.add('bt-hint');row.append(b)});
  if(cancel)row.append(btn('bt-back','やめる','えらび直す',()=>{targeting=null;cancel()}));
  panel(title,row);
}

// ===== 主人公の道具 =====
const itemTargets=d=>d.use==='fallen'?allies.filter(u=>!alive(u)):d.use==='front'?liveFront():allies.filter(u=>alive(u)&&(!d.heal||u.hp<u.maxhp));
function showItems(){
  const row=el('bt-row bt-targets');
  items.forEach(it=>row.append(btn('bt-item',`${it.d.name} ×${it.left}`,it.d.desc,it.left&&itemTargets(it.d).length?()=>
    chooseTarget(`${it.d.name}：だれに使う？`,itemTargets(it.d),t=>useItem(it,t),showItems):null)));
  row.append(btn('bt-back','やめる','使わない',command));
  refresh();panel('主人公の道具（1ターンに1回・すぐ効く）',row);
}
async function useItem(it,t){
  phase='';it.left--;itemUsed=1;const d=it.d;
  ui.panel.replaceChildren();
  say(`主人公は${t.name}に「${d.name}」を使った`);tone(660,0,0.4,0.05);
  if(d.revive){t.hp=Math.round(t.maxhp*d.revive);pop(t,'復活','heal')}
  if(d.heal)heal(t,d.heal);
  if(d.buff)addBuff(t,d.buff);
  refresh();await wait();command();
}

// ===== 行動（素早さ順） =====
function stat(u,k){return u.buffs.reduce((v,b)=>b.stat===k?v*b.mul:v,u.d[k])}
const rnd=(a,b)=>a+Math.random()*(b-a);
const pickOne=l=>l[Math.floor(Math.random()*l.length)];
// 前に敵が残っているあいだの、後ろの敵か
const isFar=t=>t.side==='enemy'&&t.row==='back'&&enemies.some(e=>alive(e)&&e.row==='front');

// ===== おまかせ =====
// 使える技と相手の組み合わせに点数をつけて選ぶ。数値は js/battle-data.js の omakase。
// 敵が大技をためていても、点数には入れない（気づいて対応するのはプレイヤーの役目）
const O=D.omakase;
const hasBuff=(x,b)=>x.buffs.some(y=>y.stat===b.stat&&(y.mul>1)===(b.mul>1));
const isLow=x=>x.hp<=x.maxhp*O.lowHp;
function omakase(u){
  const list=[];
  for(const s of u.skills){
    const targets=s.target==='enemy'?liveEnemies().map(t=>[t]):s.target==='ally'?liveFront().map(t=>[t])
      :[s.target==='enemies'?liveEnemies():s.target==='allies'?liveFront():[u]];
    for(const l of targets){
      const v=scoreSkill(u,s,l);
      if(v>0)list.push({skill:s,target:s.target==='enemy'||s.target==='ally'?l[0]:null,v:v*rnd(1-O.spread,1+O.spread)});
    }
  }
  if(!list.length)return null;
  return Math.random()<O.whim?pickOne(list):list.reduce((a,b)=>b.v>a.v?b:a);
}
// 点数。0なら使わない（同じ強化・弱体の重ねがけ、満タンの味方への回復など）
function scoreSkill(u,s,l){
  const care=l[0].side==='ally'; // 味方に使う技か
  if(s.buff&&l.every(x=>hasBuff(x,s.buff)))return 0;
  if(s.selfBuff&&hasBuff(u,s.selfBuff))return 0;
  if(s.guard&&l.every(x=>x.guard))return 0;
  let v=0;
  if(s.power)for(const x of l){
    const a=D.affinity[u.type][x.type],far=isFar(x);
    const dmg=s.power*(s.hits||1)*(s.hit??1)*stat(u,'atk')/stat(x,'def')*a*(far&&!s.far?R.backRowMul:1);
    let p=Math.min(dmg,x.hp)*(a>1?O.goodType:1)*(1+O.weak*(1-x.hp/x.maxhp));
    if(dmg>=x.hp)p+=O.finish;
    if(s.flinch&&!x.flinch&&!x.noFlinch)p+=O.flinch*(s.pull&&far?s.flinchPulled??s.flinch:s.flinch);
    if(s.pull&&far)p+=O.pull;
    v+=p*(s.target==='enemies'?O.area:1);
  }
  if(s.buff&&!care)v+=O.buff;
  if(s.selfBuff)v+=O.buff*0.5;
  if(!care)return v;
  // ここから味方に使う技。ピンチの味方を助けられるときは点数を上げる
  const low=l.some(isLow)?O.emergency:1;
  if(s.heal){const n=l.reduce((n,x)=>n+Math.min(s.heal,x.maxhp-x.hp),0);if(!n)return 0;v+=n*O.heal*low}
  if(s.taunt){ // 引きうけ：ほかの仲間がピンチなら優先。自分がピンチならやらない
    if(isLow(u))return 0;
    v+=O.guard*(liveFront().some(x=>x!==u&&isLow(x))?O.emergency:1);
  }else if(s.guard)v+=O.guard*low;
  if(s.buff)v+=O.buff*(s.buff.stat==='def'?low:1);
  if(s.gauge){if(l.every(x=>x.gauge>=D.gauge.max))return 0;v+=O.gauge}
  return v;
}

async function resolve(){
  phase='run';targeting=null;tip=null;refresh();skipNote();
  // このターンに動く予定。同じ素早さのときは tie（くじ）で決める
  let acts=liveFront().map(u=>({u,tie:Math.random()}));
  // 大技をためている敵は、最後の1回が大技になる（big は素早さに関係なく、ターンのいちばん最後）
  for(const e of liveEnemies()){const n=e.d.actions||1;for(let i=0;i<n;i++)acts.push({u:e,tie:Math.random()-i*2,big:!!e.charge&&i===n-1})}
  while(acts.length){
    // 途中で素早さが変わることもあるので、毎回いちばん速い人を探す
    acts.sort((a,b)=>!!a.big-!!b.big||stat(b.u,'spd')-stat(a.u,'spd')||b.tie-a.tie);
    const {u,big}=acts.shift();
    if(!alive(u)||big&&!u.charge)continue; // ひるんで中止になった大技は出ない
    refresh(u);
    if(u.flinch){u.flinch=0;u.noFlinch=2;say(`${u.name}はひるんで動けない！`);refresh(u);await wait();continue}
    if(big){u.charge=0;await skillAct(u,u.d.big,null,false)}
    else if(u.side==='enemy')await enemyAct(u);
    else{
      const c=u.cmd&&u.cmd.kind!=='auto'?u.cmd:omakase(u);u.cmd=null;
      if(!c){say(`${u.name}は様子を見ている`);await wait()} // おまかせで、使える技がひとつもないとき
      else if(c.kind==='swap')await swapAct(u,c.target);
      else await skillAct(u,c.skill,c.target,c.ult);
    }
    if(!liveEnemies().length)return finish(true);
    if(!liveFront().length){if(!liveBench().length)return finish(false);break} // 前が全滅したら、このターンはそこで終わり
  }
  // ターンの終わり：効果の残りターンを減らす
  for(const u of allies.concat(enemies)){
    u.buffs.forEach(b=>b.left--);u.buffs=u.buffs.filter(b=>b.left>0);
    if(u.guard&&--u.guard.left<=0)u.guard=null;
    if(u.taunt)u.taunt--;if(u.noFlinch)u.noFlinch--;
  }
  refresh();nextTurn();
}
async function swapAct(u,t){
  say(`${u.name}は下がり、${t.name}が前に出た`);u.taunt=0;swap(u,t);await wait();
}
async function enemyAct(e){
  // 大技の予告。これで1回分の行動を使う。前のひるみで「ひるまない」状態でも、ためている間は止められるようにする
  const big=e.d.big;
  if(big&&!e.charge&&turn>=e.nextBig){
    e.charge=1;e.nextBig=turn+big.every;e.noFlinch=0;
    refresh(e);say(`${e.name}は${big.tell}`);pop(e,'！！','big');tone(110,0,0.9,0.08,'triangle',70);
    await wait(R.messageWait*1.8);return;
  }
  // けが人がいないときは回復技を選ばない
  const l=e.skills.filter(s=>!s.heal||liveEnemies().some(x=>x.hp<x.maxhp*0.7));
  let r=Math.random()*l.reduce((n,s)=>n+(s.weight||1),0),s=l[0];
  for(const x of l){r-=x.weight||1;if(r<0){s=x;break}}
  let t=null;
  if(s.target==='enemy'){const taunt=liveFront().filter(x=>x.taunt);t=pickOne(taunt.length?taunt:liveFront())}
  if(s.target==='ally')t=liveEnemies().sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];
  await skillAct(e,s,t,false);
}

// 技を1つ使う
async function skillAct(u,s,t,ult){
  const foes=()=>u.side==='ally'?liveEnemies():liveFront(),pals=()=>u.side==='ally'?liveFront():liveEnemies();
  // 狙った相手がもういないときは、別の相手に変える
  if(s.target==='enemy'&&!foes().includes(t))t=foes().find(x=>!isFar(x))||foes()[0];
  if(s.target==='ally'&&!pals().includes(t))t=pals().sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];
  let mul=1;
  say(`${u.name}の${ult?'必殺技':''}「${s.name}」！`);
  if(ult){u.gauge=0;refresh(u);await wait(500);mul=await timing(s.name)}
  else if(u.side==='ally')addGauge(u,D.gauge.onAct);
  u.el.classList.add('go');await wait(R.messageWait*0.5);u.el.classList.remove('go');
  const list=s.target==='enemy'||s.target==='ally'?[t]:s.target==='enemies'?foes():s.target==='allies'?pals():[u];
  for(let h=0;h<(s.power?s.hits||1:1);h++){
    if(h)await wait(R.messageWait*0.3);
    for(const x of list)if(alive(x))hitOne(u,x,s,mul);
    refresh(u);
  }
  if(s.selfBuff)addBuff(u,s.selfBuff);
  refresh(u);await wait();
  if(u.side==='ally'&&list.some(x=>x.stopped)){
    list.forEach(x=>x.stopped=0);say('ひるんで、大技は中止になった！');await wait(R.messageWait*1.3);
  }
  const fell=list.filter(x=>!alive(x));
  if(fell.length){say(fell.map(x=>x.name).join('と')+'は倒れた！');tone(200,0,0.5,0.06,'triangle',70);await wait()}
}
// 1人に1回分の効果を出す
function hitOne(u,x,s,mul){
  if(s.power){
    if(s.hit!=null&&Math.random()>s.hit){pop(x,'はずれ','miss');return}
    const a=D.affinity[u.type][x.type];
    let d=s.power*mul*stat(u,'atk')/stat(x,'def')*a*rnd(R.randomMin,R.randomMax);
    if(isFar(x)&&!s.far)d*=R.backRowMul;
    if(x.guard)d*=x.guard.cut;
    d=Math.max(1,Math.round(d));
    const endure=x.guard&&x.guard.endure&&x.hp>1&&x.hp-d<=0; // HP1になったあとは、もう耐えられない
    x.hp=endure?1:Math.max(0,x.hp-d);
    pop(x,endure?d+' 耐えた！':a>1?d+' 効果大':a<1?d+' いまひとつ':d,a>1?'big':'');
    shake(x);tone(a>1?260:200,0,0.18,0.07,'triangle',90);
    if(!alive(x)){fall(x);return}
    if(x.side==='ally')addGauge(x,D.gauge.onDamaged);
    // 引き出し・ひるみ
    let fl=s.flinch||0;
    if(s.pull&&x.row==='back'){x.row='front';fl=s.flinchPulled??fl;layout()}
    // 大技をためている間：倍率を掛けてから、上限（flinchMax）でおさえる。引き出したときの「必ずひるむ」にも効く
    if(x.charge)fl=Math.min(fl*(x.d.big.flinchMul??1),x.d.big.flinchMax??1);
    if(!x.noFlinch&&!x.flinch&&Math.random()<fl){
      x.flinch=1;setTimeout(()=>pop(x,'ひるんだ','miss'),250);
      if(x.charge){x.charge=0;x.stopped=1} // ためていた大技は中止
    }
  }
  if(s.heal)heal(x,Math.round(s.heal*mul));
  if(s.gauge){addGauge(x,s.gauge);pop(x,'ゲージ+'+s.gauge,'heal')}
  if(s.buff)addBuff(x,s.buff);
  if(s.guard){x.guard={...s.guard,left:s.guard.turns};pop(x,'守り','heal')}
  if(s.taunt)x.taunt=s.taunt;
}
function heal(u,n){const v=Math.min(n,u.maxhp-u.hp);u.hp+=v;pop(u,'+'+v,'heal');tone(523,0,0.3,0.04);tone(784,0.08,0.3,0.03)}
function addGauge(u,n){u.gauge=Math.min(D.gauge.max,u.gauge+n)}
// 同じ種類の上げ下げは重ならず、かけ直しになる
function addBuff(u,b){
  u.buffs=u.buffs.filter(x=>x.stat!==b.stat||(x.mul>1)!==(b.mul>1));u.buffs.push({...b,left:b.turns});
  pop(u,STAT[b.stat]+(b.mul>1?'↑':'↓'),b.mul>1?'heal':'miss');
}
function fall(u){u.hp=0;u.buffs=[];u.guard=null;u.taunt=0;u.flinch=0;u.noFlinch=0;u.charge=0;u.stopped=0;u.cmd=null}

// ===== 必殺技のタイミング入力 =====
// 左右に動くバーを、画面のどこかをタップ（PCはスペースかEnter）して止める。倍率を返す
let stopBar=null;
function timing(name){
  const s=session,Z=D.timing;
  return new Promise(done=>{
    const box=el('bt-timing'),bar=el('bt-bar'),mark=el('bt-mark'),txt=el('bt-ttext','まんなかでタップ！');
    // 外側の色から順に重ねて描く
    [...Z.zones].reverse().forEach(z=>{const b=el('bt-zone');b.style.cssText=`left:${50-z.within*50}%;width:${z.within*100}%;background:${z.color}`;bar.append(b)});
    bar.append(mark);box.append(el('bt-tname',name),bar,txt);root.append(box);
    const t0=performance.now();let on=1;
    const pos=()=>-Math.cos((performance.now()-t0)/Z.period*Math.PI*2); // -1左端 〜 0中央 〜 1右端
    const put=x=>mark.style.left=50+x*50+'%';
    const loop=()=>{if(!on||s!==session)return;put(pos());requestAnimationFrame(loop)};loop();
    stopBar=()=>{
      if(!on||performance.now()-t0<250)return; // 出た直後のタップは無視（早送りの連打で止まらないように）
      on=0;stopBar=null;const x=pos();put(x);
      const z=Z.zones.find(z=>Math.abs(x)<=z.within)||Z.zones[Z.zones.length-1];
      txt.textContent=`${z.label}　威力 ×${z.mul}`;txt.style.color=z.color;tone(z.mul>1?880:330,0,0.4,0.06);
      setTimeout(()=>{box.remove();if(s===session)done(z.mul)},800);
    };
    box.addEventListener('pointerdown',e=>{e.stopPropagation();stopBar&&stopBar()});
  });
}

// ===== 勝ち負け =====
function finish(win){
  phase='';setAuto(0);refresh();say(win?'敵をぜんぶ倒した！':'前に出られる仲間がいない…');
  if(win)[523,659,784,1046].forEach((f,i)=>tone(f,i*0.12,0.5,0.06));else tone(300,0,0.9,0.06,'triangle',110);
  ui.panel.replaceChildren();
  const box=el('bt-result '+(win?'win':'lose')),row=el('bt-row');
  if(story){
    if(win&&story.onWin)story.onWin(); // 勝ったことは、ボタンを押す前に伝える（ここで閉じられても残るように）
    row.append(btn('bt-go','町にもどる','',()=>leave(win?'win':'lose')));
  }else row.append(btn('bt-go','もう一度戦う','',startBattle),btn('bt-totitle','タイトルに戻る','',close));
  box.append(el('bt-rt',win?'勝ち！':'負け…'),el('bt-rs',`${turn}ターン`),row);root.append(box);
}

// ===== 開く・閉じる =====
function openRoot(){open=1;audioInit();AC?.resume?.();root.style.display='flex'}
function show(){story=null;openRoot();showSelect()}
function close(){open=0;session++;phase='';auto=0;hurry=null;targeting=null;stopBar=null;tip=null;root.style.display='none';root.replaceChildren()}
// 画面を閉じて、ストーリーの戦闘なら結果を呼んだ側に伝える
function leave(result){const s=story;close();story=null;if(s&&s.onEnd)s.onEnd(result)}

// ストーリーから戦闘を始める。技選びの画面は出さず、道具・控え・入れ替えもなし。
//  allies 仲間の id の配列（js/battle-data.js の allies。3人まで）
//  enemies 敵の配列（書き方は js/battle-data.js の stories）
//  guide  操作の案内 {start, big, skill}（なくてもよい。書き方は js/story-lines.js の S8_GUIDE）
//  onWin  勝った瞬間にすること（なくてもよい）
//  onEnd  画面が閉じたあとにすること。'win' 勝ち／'lose' 負け／'quit' やめた のどれかが渡される
// 町から呼ぶときは、町の動きも止めるために js/game.js の storyBattle を使う
let openedAt=0,pressed=1;
function startStory(opt){story=opt;openRoot();startBattle()}
// 会話を進めるタップや早送りの連打の続きで、技のボタンが押されないように、
// ターンが始まって0.35秒たってから押しはじめたタップだけ受け取る
function guardTap(){openedAt=performance.now();pressed=0}
root.addEventListener('pointerdown',()=>{if(performance.now()-openedAt>350)pressed=1},true);
addEventListener('click',e=>{if(open&&!pressed&&e.detail){e.stopImmediatePropagation();e.preventDefault()}},true);
document.getElementById('battleStart').addEventListener('click',show);
// バトル中のキー操作が、町のほう（js/game.js）に伝わらないようにする
addEventListener('keydown',e=>{
  if(!open)return;e.stopImmediatePropagation();
  if(stopBar&&(e.key===' '||e.key==='Enter')){e.preventDefault();stopBar()}
},true);

return{show,close,story:startStory};
})();
