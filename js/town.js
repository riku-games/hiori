// ===== 町のデータ =====
// マップの大きさ・地面・建物・町の人の立ち位置など。
// 町の形を変えたいときはこのファイルを書きかえる。
// 建物の描き方は js/draw.js、セリフは js/story-lines.js にある。

// マップの大きさ（横W×縦Hマス）と、1マスの大きさ（ピクセル）
const W=36,H=30,T=32;

// ----- 地面 -----
// ground: 0石畳 1草 2水 3橋 4木
const G=new Array(W*H).fill(0);
const g=(x,y)=>(x<0||y<0||x>=W||y>=H)?4:G[y*W+x];
const sg=(x,y,v)=>{if(x>=0&&y>=0&&x<W&&y<H)G[y*W+x]=v};
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(y<2||y>H-2||x<1||x>W-2)sg(x,y,4);
  else if(y===2||y===H-2||x===1||x===W-2)sg(x,y,1);
}
for(let x=1;x<W-1;x++){sg(x,20,2);sg(x,21,2)}
for(const bx of[9,10,25,26]){sg(bx,20,3);sg(bx,21,3)}
for(const [x,y] of[[33,0],[34,0],[33,1],[34,1],[33,2],[34,2]])sg(x,y,0);
for(const [x,y] of[[13,4],[22,4],[13,17],[22,18]])sg(x,y,1);

// ----- 建物や置き物 -----
// k：種類（js/draw.js の DRAW にある名前）、x,y：左上のマス、w,h：大きさ（省略すると1）
// id があるものは「調べる」ことができる（文章は js/story-lines.js の INFO_D / INFO_N）
const O=[
 {k:'tower',x:16,y:2,w:4,h:6},
 {k:'house',x:3,y:3,w:5,h:4,roof:'#b5533c'},
 {k:'house',x:25,y:3,w:5,h:4,roof:'#4b5a78'},
 {k:'house',x:2,y:9,w:5,h:4,roof:'#4b5a78'},
 {k:'house',x:29,y:10,w:5,h:4,roof:'#b5533c'},
 {k:'house',x:2,y:14,w:5,h:4,roof:'#7a6a3a'},
 {k:'fountain',x:16,y:11,w:4,h:3},
 {k:'stall',x:9,y:8,w:3,h:2,c:'#d9785a'},
 {k:'stall',x:24,y:8,w:3,h:2,c:'#7a8fc0'},
 {k:'stall',x:9,y:16,w:3,h:2,c:'#8fb07a'},
 {k:'stall',x:24,y:16,w:3,h:2,c:'#c08fb8'},
 {k:'house',x:2,y:23,w:6,h:4,roof:'#5b4a3a'},
 {k:'wheel',x:8,y:24,w:1,h:2},
 {k:'house',x:27,y:23,w:6,h:4,roof:'#6a4a8a',noren:'#3d63b8'},
 {k:'rack',x:12,y:23,w:6,h:1,cl:['#fbf4e4','#f4ecd8','#fbf4e4','#efe4cc','#fbf4e4','#f7efdc']},
 {k:'rack',x:12,y:26,w:6,h:1,cl:['#3d63b8','#c0453a','#e2b13c','#5a9a7a','#8a5aa8','#d9785a']},
 {k:'vat',x:22,y:24,c:'#3d63b8'},{k:'vat',x:23,y:24,c:'#c0453a'},{k:'vat',x:22,y:25,c:'#e2b13c'},{k:'vat',x:23,y:26,c:'#5a9a7a'},
 {k:'sign',x:13,y:7,id:'s1'},{k:'sign',x:21,y:22,id:'s2'},{k:'sign',x:30,y:15,id:'s3'},
 {k:'gate',x:33,y:2,w:2,h:1,id:'gate'},
 {k:'bed',x:19,y:17,w:2}, // 少年のそばの花壇（js/boy.js の B1 で、ふちに巻物が置かれる）
 {k:'post',x:11,y:22,id:'post'},
];
for(const o of O){o.w=o.w||1;o.h=o.h||1}

// 通れないマス（水・木・建物）
const solid=new Uint8Array(W*H);
for(let i=0;i<W*H;i++)solid[i]=(G[i]===2||G[i]===4)?1:0;
for(const o of O)for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)if(x>=0&&y>=0&&x<W&&y<H)solid[y*W+x]=1;

// ----- 町の人 -----
// 昼（工房が動いている町）と、夕方・夜（祭りの準備だけが続く町）
// id ごとの会話は js/story-flags.js の talkSeq で決まる
const ND=[
 {id:'lantern',name:'提灯運び',x:12.5,y:10.6,body:'#d9785a',hair:'#5a3a22',pole:1},
 {id:'keeper',name:'時計塔の番人',x:21.5,y:8.6,body:'#4b5a78',hair:'#cfcfcf'},
 {id:'boy',name:'少年',x:20.5,y:16.8,body:'#e2b13c',hair:'#7a4a2a',small:1},
 {id:'granny',name:'おばあさん',x:8.5,y:13.6,body:'#8a5aa8',hair:'#e8e8e8'},
 {id:'kami',name:'紙すき職人',x:10.5,y:24.6,body:'#5a9a7a',hair:'#2a2a2a'},
 {id:'deshi',name:'弟子',x:25.5,y:27.2,body:'#3d63b8',hair:'#a8402a'},
 {id:'nerio',name:'染め物職人',x:20.5,y:25.2,body:'#2d4f8a',hair:'#7a4a2a',hand:'#1f3f9a',sleeve:'#5b7fb8'}, // hand 手の色　sleeve 袖の色（js/boy.js）
];
const NN=[
 {id:'lantern',name:'提灯運び',x:27.5,y:12.8,body:'#d9785a',hair:'#5a3a22',pole:1},
 {id:'keeper',name:'時計塔の番人',x:21.5,y:8.6,body:'#4b5a78',hair:'#cfcfcf'},
 {id:'kami',name:'紙すき職人',x:16.5,y:24.7,body:'#5a9a7a',hair:'#2a2a2a'},
 {id:'nerio',name:'染め物職人',x:13.2,y:22.75,body:'#2d4f8a',hair:'#7a4a2a'},
];

// ----- 提灯をつるす綱 -----
// [[始点x,始点y],[終点x,終点y]]（マス単位）
const STR=[[[8,8.6],[16,8.2]],[[20,8.2],[28,8.6]],[[8,17.6],[16,18]],[[20,18],[28,17.6]],[[8,8.6],[8,17.6]],[[28,8.6],[28,17.6]]];
