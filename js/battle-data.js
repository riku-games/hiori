// ===== バトル試作のデータ =====
// 技・仲間・敵・道具・相性の倍率など、あとで調整する数値はぜんぶここにある。
// 動き（順番・計算・画面）は js/battle.js。名前も数値もすべて仮。
//
// ----- 技の書き方 -----
//  name 名前　desc ボタンに出る短い説明
//  target だれに使うか：'enemy' 敵1体／'enemies' 敵全体／'ally' 味方1体／'allies' 前の味方全員／'self' 自分
//  （ここから下は、使うものだけ書く。いくつ組み合わせてもよい）
//  power  攻撃の威力。ダメージ＝ power × 攻撃÷防御 × 相性 × 乱数
//  hits   攻撃する回数（書かなければ1）
//  hit    当たる確率 0〜1（書かなければ必ず当たる）
//  far    true なら遠くまで届く（後ろの敵にもダメージが減らない）
//  pull   true なら後ろの敵を前に引き出す
//  flinch ひるませる確率 0〜1。ひるむと次の行動を1回休む
//  flinchPulled 後ろから引き出したときの、ひるませる確率
//  heal   HPの回復量
//  gauge  必殺技ゲージを増やす量
//  buff   能力の変化 {stat:'atk'攻撃|'def'防御|'spd'素早さ, mul:倍率, turns:続くターン数（使ったターンも数える）}
//  selfBuff 使った本人にかかる能力の変化（書き方は buff と同じ）
//  guard  守り {cut:受けるダメージの倍率, turns, endure:true なら倒れる攻撃をHP1で耐える（HP1からは耐えない）}
//  taunt  敵の攻撃を自分に集めるターン数
//
// ----- 敵の大技（big）の書き方 -----
// 予告した次のターンの、いちばん最後に出す。ためている間にひるむと中止になる。
//  tell   予告のメッセージ（頭に敵の名前が付く）
//  first  最初に予告するターン　every 予告してから、次に予告するまでのターン数
//  flinchMul ためている間、ひるませる確率に掛ける倍率（1より大きいと止めやすい）
//  flinchMax ためている間、ひるませる確率の上限。0.4なら、どんな技でも4割までしか止まらない（後ろから引き出したときも）。
//         0なら絶対に止まらない。書かなければ上限なし。必ず止まるのは「噂の切れ端」だけにするので、新しい敵では必ず決める
//  あとは技と同じ（name・target・power など）
const BATTLE_DATA={

  // ----- 相性の倍率：affinity[攻撃する側][受ける側] -----
  affinity:{
    'カタリ':{'カタリ':0.8,'ナゴリ':1.5},
    'ナゴリ':{'カタリ':1.5,'ナゴリ':0.8},
  },

  // ----- 戦い全体のルール -----
  rules:{
    pickCount:4,        // 戦闘に持っていく技の数
    frontCount:3,       // 前に出る人数（残りは控え）
    backRowMul:0.6,     // 前に敵がいるとき、後ろの敵へのふつうの攻撃にかかる倍率
    randomMin:0.9,randomMax:1.1, // ダメージの乱数
    messageWait:800,    // 戦闘中のメッセージを見せる時間（ミリ秒）
  },

  // ----- おまかせの選び方 -----
  // 使える技と相手の組み合わせに点数をつけて、いちばん高いものを選ぶ。
  // 攻撃の点数は「だいたいのダメージ」。ほかの点数も、ダメージ何点分の値打ちかで考える。
  omakase:{
    lowHp:0.4,          // HPがこの割合以下の味方がいたら、回復や守りを優先する
    emergency:2.5,      // そのとき、回復や守りの点数に掛ける倍率
    spread:0.35,        // 点数のばらつき（0.35なら 0.65〜1.35倍）。大きいほど選び方が読めなくなる
    whim:0.1,           // 点数を見ずに、使える技から気まぐれで選ぶ確率
    goodType:1.2,       // 有利な相性の敵を狙うときの倍率（ダメージが増える分とは別）
    weak:0.5,           // HPの少ない敵ほど狙う強さ（0.5なら、残りわずかの敵は約1.5倍）
    finish:15,          // 倒せそうなときに足す点
    area:0.8,           // 敵全体の攻撃に掛ける倍率（1人に集中しにくい分）
    flinch:15,          // ひるませる技に足す点（確率を掛ける）
    pull:12,            // 後ろの敵を引き出せるときに足す点
    heal:0.6,           // 回復できるHP1あたりの点
    guard:22,           // 守り・引きうけの点
    buff:22,            // 強化・弱体の点
    gauge:12,           // 必殺技ゲージを増やす点
  },

  // ----- 必殺技ゲージ -----
  gauge:{
    max:100,
    onAct:16,           // 技を使ったとき
    onDamaged:8,        // ダメージを受けたとき
  },

  // ----- 必殺技のタイミング入力 -----
  // バーは中央が0、両端が1。止めた位置が within 以下の、最初の行の倍率になる
  timing:{
    period:1600,        // バーが左右に1往復する時間（ミリ秒）。小さいほど難しい
    zones:[
      {within:0.10,mul:1.6,label:'ぴったり！',color:'#e8b53a'},
      {within:0.30,mul:1.3,label:'いいね！',color:'#7fb069'},
      {within:0.60,mul:1.0,label:'まあまあ',color:'#6f9bb8'},
      {within:1.00,mul:0.7,label:'ずれた…',color:'#8a7a6a'},
    ],
  },

  // ----- 主人公の道具（1ターンに1回。選ぶとすぐ効く） -----
  // use：'alive' 倒れていない仲間（控えも可）／'fallen' 倒れた仲間（控えも可）／'front' 前の倒れていない仲間
  items:[
    {id:'heal',  name:'薬草茶',  desc:'HPを50回復',             count:2,use:'alive', heal:50},
    {id:'revive',name:'気つけの鈴',desc:'倒れた仲間がHP3割で復活',count:1,use:'fallen',revive:0.3},
    {id:'speed', name:'追い風の札',desc:'3ターン 素早さ1.5倍',    count:2,use:'front', buff:{stat:'spd',mul:1.5,turns:3}},
  ],

  // ----- 仲間 -----
  // 上から3体が前、残りが控え。技の一覧は上から4つが最初に選ばれている
  allies:[
    {id:'aide',name:'アイデ',type:'カタリ',color:'#5b8fc9',hp:115,atk:22,def:20,spd:19,
      skills:[
        {name:'引っぱる',desc:'敵を前に引き出し、ひるませる',target:'enemy',power:8,far:true,pull:true,flinch:0.4,flinchPulled:1},
        {name:'支える',desc:'2ターン守り、1度は耐える',target:'ally',guard:{cut:0.5,turns:2,endure:true}},
        {name:'袖を伸ばす',desc:'遠くの敵にも届く攻撃',target:'enemy',power:22,far:true},
        {name:'手をにぎる',desc:'味方1体のHPを45回復',target:'ally',heal:45},
        {name:'袖でくるむ',desc:'前の味方の防御を上げる',target:'allies',buff:{stat:'def',mul:1.35,turns:3}},
        {name:'水しぶき',desc:'敵全体の素早さを下げる',target:'enemies',power:8,far:true,buff:{stat:'spd',mul:0.7,turns:3}},
      ],
      ult:{name:'みんなの手',desc:'前の味方を大きく回復して守る',target:'allies',heal:65,guard:{cut:0.6,turns:2,endure:true}}},

    {id:'iwane',name:'イワネ',type:'ナゴリ',color:'#8a7560',hp:165,atk:26,def:28,spd:8,
      skills:[
        {name:'岩なぐり',desc:'敵1体を攻撃',target:'enemy',power:23},
        {name:'前に立つ',desc:'2ターン 敵の攻撃を引きうける',target:'self',taunt:2,guard:{cut:0.7,turns:2}},
        {name:'地ならし',desc:'敵全体を攻撃',target:'enemies',power:13},
        {name:'ひと休み',desc:'自分のHPを60回復',target:'self',heal:60},
        {name:'大岩落とし',desc:'強いが外れやすい',target:'enemy',power:42,hit:0.65},
        {name:'かたくなる',desc:'自分の防御を大きく上げる',target:'self',buff:{stat:'def',mul:1.7,turns:3}},
      ],
      ult:{name:'山くずし',desc:'敵全体に大ダメージ',target:'enemies',power:38,far:true}},

    {id:'tomori',name:'トモリ',type:'カタリ',color:'#d9793f',hp:105,atk:33,def:17,spd:14,
      skills:[
        {name:'火の玉',desc:'遠くの敵にも届く攻撃',target:'enemy',power:22,far:true},
        {name:'灯りの輪',desc:'敵全体を攻撃',target:'enemies',power:13,far:true},
        {name:'大きな炎',desc:'強いが外れやすい',target:'enemy',power:36,hit:0.7,far:true},
        {name:'はげます灯',desc:'味方1体の攻撃を上げる',target:'ally',buff:{stat:'atk',mul:1.4,turns:3}},
        {name:'目くらまし',desc:'敵1体の攻撃を下げる',target:'enemy',power:8,far:true,buff:{stat:'atk',mul:0.65,turns:3}},
        {name:'火花',desc:'弱い攻撃を3回',target:'enemy',power:9,hits:3,far:true},
      ],
      ult:{name:'千の提灯',desc:'敵全体に大ダメージ',target:'enemies',power:34,far:true}},

    {id:'sumi',name:'スミ',type:'ナゴリ',color:'#4d4a63',hp:110,atk:34,def:17,spd:16,
      skills:[
        {name:'墨の刃',desc:'敵1体を攻撃',target:'enemy',power:24},
        {name:'連ね書き',desc:'敵1体を2回攻撃',target:'enemy',power:13,hits:2},
        {name:'にじむ影',desc:'攻撃して防御を下げる',target:'enemy',power:13,buff:{stat:'def',mul:0.7,turns:3}},
        {name:'筆を整える',desc:'自分の攻撃を大きく上げる',target:'self',buff:{stat:'atk',mul:1.6,turns:3}},
        {name:'墨つぶて',desc:'遠くの敵にも届く攻撃',target:'enemy',power:19,far:true},
        {name:'一筆入魂',desc:'強いが外れやすい',target:'enemy',power:40,hit:0.65},
      ],
      ult:{name:'黒の一文字',desc:'敵1体に特大ダメージ',target:'enemy',power:68,far:true}},

    {id:'tsumugi',name:'ツムギ',type:'カタリ',color:'#c77fa6',hp:110,atk:22,def:19,spd:13,
      skills:[
        {name:'糸の手当て',desc:'味方1体のHPを60回復',target:'ally',heal:60},
        {name:'糸の輪',desc:'前の味方のHPを28回復',target:'allies',heal:28},
        {name:'針とばし',desc:'遠くの敵にも届く攻撃',target:'enemy',power:21,far:true},
        {name:'からめ糸',desc:'敵の素早さを下げる',target:'enemy',power:12,far:true,buff:{stat:'spd',mul:0.6,turns:3}},
        {name:'守りの布',desc:'味方1体の防御を上げる',target:'ally',buff:{stat:'def',mul:1.6,turns:3}},
        {name:'結び目',desc:'味方の必殺技ゲージ+30',target:'ally',gauge:30},
      ],
      ult:{name:'大きな織物',desc:'前の味方を大きく回復',target:'allies',heal:80,buff:{stat:'def',mul:1.3,turns:3}}},

    {id:'kazari',name:'カザリ',type:'ナゴリ',color:'#5f9e7c',hp:100,atk:28,def:16,spd:22,
      skills:[
        {name:'風切り',desc:'敵1体を攻撃',target:'enemy',power:22},
        {name:'追い風',desc:'前の味方の素早さを上げる',target:'allies',buff:{stat:'spd',mul:1.35,turns:3}},
        {name:'つむじ風',desc:'敵全体を攻撃',target:'enemies',power:13,far:true},
        {name:'足ばらい',desc:'攻撃。たまにひるませる',target:'enemy',power:14,flinch:0.45},
        {name:'羽とばし',desc:'遠くの敵にも届く攻撃',target:'enemy',power:19,far:true},
        {name:'風に乗る',desc:'攻撃して自分の素早さを上げる',target:'enemy',power:15,selfBuff:{stat:'spd',mul:1.4,turns:3}},
      ],
      ult:{name:'百の風車',desc:'敵1体を5回攻撃',target:'enemy',power:14,hits:5,far:true}},
  ],

  // ----- 敵 -----
  // row：'front' 前／'back' 後ろ　actions：1ターンに動く回数（書かなければ1）　weight：その技の選ばれやすさ
  enemies:{
    kage:{name:'かげぼうし',type:'ナゴリ',color:'#6a5a8c',hp:185,atk:30,def:18,spd:12,row:'front',
      skills:[
        {name:'つかみかかる',target:'enemy',power:21,weight:3},
        {name:'影をのばす',target:'enemies',power:11,weight:1},
      ]},
    kasa:{name:'やぶれ傘',type:'カタリ',color:'#b5574c',hp:155,atk:32,def:16,spd:15,row:'front',
      skills:[
        {name:'傘でつく',target:'enemy',power:21,weight:3},
        {name:'くるくる回る',target:'enemy',power:10,hits:2,weight:2},
      ]},
    tomoshi:{name:'まよい火',type:'カタリ',color:'#4f9aa8',hp:125,atk:32,def:15,spd:17,row:'back',
      skills:[
        {name:'青い火',target:'enemy',power:20,weight:3},
        {name:'あやしい光',target:'enemy',power:9,buff:{stat:'atk',mul:0.7,turns:3},weight:1},
        {name:'火を分ける',target:'ally',heal:40,weight:1},
      ]},
    nushi:{name:'淵のぬし',type:'ナゴリ',color:'#3d5a73',hp:610,atk:50,def:21,spd:13,row:'front',actions:2,
      skills:[
        {name:'尾でなぐ',target:'enemies',power:16,weight:2},
        {name:'かみつく',target:'enemy',power:21,weight:3},
        {name:'うなり声',target:'self',buff:{stat:'atk',mul:1.3,turns:3},weight:1},
      ],
      big:{name:'淵の大波',target:'enemies',power:30,tell:'大きく息を吸いこんだ！',first:3,every:4,flinchMul:1,flinchMax:0.4}},
    // ストーリー用（アイデとの最初のバトル）。look は絵の種類で、見た目は css/battle.css の .bt-body.hand
    uwasa:{name:'噂の切れ端',type:'カタリ',color:'#5fa8dc',look:'hand',hp:46,atk:18,def:14,spd:12,row:'front',
      skills:[
        {name:'つかむ',target:'enemy',power:14},
      ],
      // アイデの「引っぱる」は、ひるませる確率0.4。0.4×3で1をこえるので、ためている間は必ず止まる
      big:{name:'引きずり込む',target:'enemy',power:45,tell:'水の中で力をためている！',first:2,every:3,flinchMul:3}},
  },

  // ----- ストーリーのバトル（だれとだれが戦うか） -----
  // 技はそれぞれ最初の4つで固定。道具・控え・入れ替えは出ない。始め方は js/story-flags.js の aideBattle が見本。
  // 敵は名前だけ書くか、{id:名前, 変えたいところ} と書く（big:null で大技なし）
  stories:{
    aide:{allies:['aide'],enemies:['uwasa',{id:'uwasa',row:'back',big:null}]},
  },

  // ----- 戦う相手の組み合わせ（1〜3体）。いちばん上が最初に選ばれている -----
  encounters:[
    {name:'3体',enemies:['kage','kasa','tomoshi']},
    {name:'2体',enemies:['kage','tomoshi']},
    {name:'1体（強い）',enemies:['nushi']},
  ],
};
