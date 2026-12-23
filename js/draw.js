// ===== 描画 =====
// 地面・建物・人・紙の星・明かりなど、ゲーム画面の絵を描くファイル。
// 新しい種類の建物を足すときは、描く関数を作って下の DRAW に名前を足し、js/town.js の O に置く。

const hash=(x,y)=>{let h=x*374761393+y*668265263;h=(h^(h>>13))*1274126177;return((h^(h>>16))>>>0)/4294967295};
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect?cx.roundRect(x,y,w,h,r):cx.rect(x,y,w,h)}
// 夕方・夜に光るもの。描くときに [x, y, 半径, 色, 濃さ] をためておき、最後に light() でまとめて光らせる
const GLOW=[];
// 夜の暗さをまわりだけ弱める、淡い水色の光（夜のアイデ用）。[x,y,半径,強さ0〜1]。GLOW とちがい、絵の色や濃淡がそのまま見える
const LAMP=[];

// ===== 地面と木 =====
function drawGround(x0,y0,x1,y1){
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const t=g(x,y),px=x*T,py=y*T,h=hash(x,y);
    if(t===0){cx.fillStyle=(x+y)%2?'#d3bf98':'#cfba92';cx.fillRect(px,py,T,T);
      cx.fillStyle='#b9a37c';
      for(let i=0;i<3;i++){const a=hash(x*3+i,y*7);const b=hash(y*5+i,x*11);rr(px+2+a*20,py+2+b*20,8+a*4,6+b*3,3);cx.fill()}}
    else if(t===1||t===4){cx.fillStyle=h>.5?'#86ad62':'#7fa65c';cx.fillRect(px,py,T,T);
      cx.strokeStyle='#6a9149';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(px+8+h*12,py+20);cx.lineTo(px+10+h*12,py+14);cx.moveTo(px+12+h*12,py+20);cx.lineTo(px+13+h*12,py+15);cx.stroke()}
    else if(t===2||t===3){cx.fillStyle='#3f7fa6';cx.fillRect(px,py,T,T);
      cx.strokeStyle='#8cc3df88';cx.lineWidth=2;cx.beginPath();
      const o=(time*14+x*9)%T;cx.moveTo(px+o-8,py+10);cx.lineTo(px+o+4,py+10);cx.moveTo(px+((o+16)%T)-6,py+23);cx.lineTo(px+((o+16)%T)+6,py+23);cx.stroke();
      if(g(x,y-1)!==2&&g(x,y-1)!==3){cx.fillStyle='#8a7a62';cx.fillRect(px,py,T,5)}
      if(g(x,y+1)!==2&&g(x,y+1)!==3){cx.fillStyle='#8a7a62';cx.fillRect(px,py+T-4,T,4)}
      if(t===3){cx.fillStyle='#9a6b42';cx.fillRect(px,py,T,T);cx.fillStyle='#7d5432';for(let i=0;i<4;i++)cx.fillRect(px,py+i*8+6,T,2);
        cx.fillStyle='#5b3c22';cx.fillRect(px+(g(x-1,y)===3?T-3:0),py,3,T)}}
  }
}
function drawTree(px,py,s){
  cx.fillStyle='#0003';cx.beginPath();cx.ellipse(px+16,py+28,14*s,5*s,0,0,7);cx.fill();
  cx.fillStyle='#6b4a2e';cx.fillRect(px+13,py+14,6,14);
  cx.fillStyle='#3e6b3a';cx.beginPath();cx.arc(px+16,py+8,15*s,0,7);cx.fill();
  cx.fillStyle='#4f7f44';cx.beginPath();cx.arc(px+11,py+4,9*s,0,7);cx.arc(px+21,py+6,8*s,0,7);cx.fill();
}

// ===== 建物や置き物（js/town.js の O の k ごと） =====
function house(o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T,rh=h*0.48,lit=phase>0;
  cx.fillStyle='#0003';cx.fillRect(x+4,y+h-4,w,8);
  cx.fillStyle='#efe2c6';cx.fillRect(x+3,y+rh-6,w-6,h-rh+6);
  cx.strokeStyle='#6b4a2e';cx.lineWidth=3;cx.strokeRect(x+3,y+rh-6,w-6,h-rh+6);
  cx.lineWidth=2;cx.beginPath();for(let i=1;i<o.w;i++){cx.moveTo(x+i*T,y+rh);cx.lineTo(x+i*T,y+h)}cx.moveTo(x+3,y+rh+(h-rh)/2);cx.lineTo(x+w-3,y+rh+(h-rh)/2);cx.stroke();
  for(let i=0;i<o.w;i++){if(i===Math.floor(o.w/2))continue;
    const wx=x+i*T+9,wy=y+rh+6,on=lit&&hash(o.x+i,o.y)>0.35;
    cx.fillStyle=on?'#f6cf7a':'#9cc3d6';cx.fillRect(wx,wy,14,12);cx.strokeStyle='#6b4a2e';cx.strokeRect(wx,wy,14,12);
    if(on)GLOW.push([wx+7,wy+6,26,'255,200,120',0.5])}
  const dx=x+Math.floor(o.w/2)*T+6;cx.fillStyle='#7d5432';rr(dx,y+h-30,20,30,[8,8,0,0]);cx.fill();
  if(o.noren&&phase===0){cx.fillStyle=o.noren;cx.fillRect(dx-6,y+h-34,32,14);cx.fillStyle='#fff8';cx.fillRect(dx+9,y+h-34,2,14)}
  cx.fillStyle='#fbfaf6';cx.fillRect(dx-4,y+rh-2,28,12);cx.strokeStyle='#6b4a2e';cx.lineWidth=1.5;cx.strokeRect(dx-4,y+rh-2,28,12);
  cx.fillStyle=o.roof;cx.beginPath();cx.moveTo(x-4,y+rh);cx.lineTo(x+10,y+4);cx.lineTo(x+w-10,y+4);cx.lineTo(x+w+4,y+rh);cx.closePath();cx.fill();
  cx.strokeStyle='#0002';cx.lineWidth=2;cx.beginPath();for(let i=1;i<5;i++){const yy=y+4+i*(rh-4)/5;cx.moveTo(x+10-i*2.8,yy);cx.lineTo(x+w-10+i*2.8,yy)}cx.stroke();
  cx.fillStyle='#0003';cx.fillRect(x+10,y+4,w-20,4);
  cx.fillStyle='#8a7a6a';cx.fillRect(x+w-26,y-6,10,16);
}
function tower(o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T;
  cx.fillStyle='#0003';cx.fillRect(x+6,y+h-4,w,8);
  cx.fillStyle='#b9a88c';cx.fillRect(x+6,y+h-40,w-12,40);
  cx.fillStyle='#efe2c6';cx.fillRect(x+16,y+30,w-32,h-70);
  cx.strokeStyle='#6b4a2e';cx.lineWidth=3;cx.strokeRect(x+16,y+30,w-32,h-70);
  cx.fillStyle='#7d5432';rr(x+w/2-12,y+h-34,24,34,[12,12,0,0]);cx.fill();
  cx.fillStyle='#7a4f9a';cx.beginPath();cx.moveTo(x+w/2-12,y+96);cx.lineTo(x+w/2+12,y+96);cx.lineTo(x+w/2+12,y+138);cx.lineTo(x+w/2,y+130);cx.lineTo(x+w/2-12,y+138);cx.fill();
  const cxp=x+w/2,cyp=y+62;
  cx.fillStyle='#fbf4e4';cx.beginPath();cx.arc(cxp,cyp,20,0,7);cx.fill();cx.strokeStyle='#4a3a2a';cx.lineWidth=3;cx.stroke();
  cx.lineWidth=2;for(let i=0;i<12;i++){const a=i/12*Math.PI*2;cx.beginPath();cx.moveTo(cxp+Math.sin(a)*15,cyp-Math.cos(a)*15);cx.lineTo(cxp+Math.sin(a)*18,cyp-Math.cos(a)*18);cx.stroke()}
  const ha=(4+10/60)/12*Math.PI*2,ma=10/60*Math.PI*2;
  cx.lineWidth=3;cx.beginPath();cx.moveTo(cxp,cyp);cx.lineTo(cxp+Math.sin(ha)*9,cyp-Math.cos(ha)*9);cx.stroke();
  cx.lineWidth=2;cx.beginPath();cx.moveTo(cxp,cyp);cx.lineTo(cxp+Math.sin(ma)*14,cyp-Math.cos(ma)*14);cx.stroke();
  if(phase===2)GLOW.push([cxp,cyp,30,'230,235,255',0.25]);
  cx.fillStyle='#3d4660';cx.beginPath();cx.moveTo(x+8,y+34);cx.lineTo(x+w/2,y-46);cx.lineTo(x+w-8,y+34);cx.fill();
  cx.fillStyle='#0002';cx.beginPath();cx.moveTo(x+w/2,y-46);cx.lineTo(x+w-8,y+34);cx.lineTo(x+w/2,y+34);cx.fill();
}
function fountain(o){
  const x=o.x*T+o.w*T/2,y=o.y*T+o.h*T/2+4;
  cx.fillStyle='#0002';cx.beginPath();cx.ellipse(x,y+8,62,32,0,0,7);cx.fill();
  cx.fillStyle='#a8998a';cx.beginPath();cx.ellipse(x,y,60,30,0,0,7);cx.fill();
  cx.fillStyle='#4d8fb5';cx.beginPath();cx.ellipse(x,y,50,23,0,0,7);cx.fill();
  cx.strokeStyle='#bfe2f2aa';cx.lineWidth=2;
  for(let i=0;i<2;i++){const r=((time*0.6+i*0.5)%1);cx.beginPath();cx.ellipse(x,y,12+r*36,6+r*16,0,0,7);cx.globalAlpha=1-r;cx.stroke()}
  cx.globalAlpha=1;
  cx.fillStyle='#b9a88c';cx.fillRect(x-6,y-34,12,34);cx.beginPath();cx.ellipse(x,y-34,16,7,0,0,7);cx.fill();
  cx.fillStyle='#9fd3ec';for(let i=0;i<6;i++){const a=i/6*Math.PI*2+time*0.3,t2=(time*1.4+i*0.3)%1;cx.beginPath();cx.arc(x+Math.cos(a)*16*t2*1.6,y-38+t2*t2*30-t2*14,2,0,7);cx.fill()}
}
function stall(o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T;
  cx.fillStyle='#0002';cx.fillRect(x+4,y+h-6,w,8);
  cx.fillStyle='#9a6b42';for(const px of[x+4,x+w-10])cx.fillRect(px,y+6,6,h-8);
  cx.fillRect(x,y+6,w,6);cx.fillRect(x+6,y+h-22,w-12,10);
  const cw=phase===0?w/2:w-4;
  cx.fillStyle=o.c;cx.beginPath();cx.moveTo(x+2,y+12);cx.lineTo(x+2+cw,y+12);cx.lineTo(x+cw-4,y+26);cx.lineTo(x+8,y+26);cx.fill();
  cx.fillStyle='#7d5432';cx.fillRect(x+w-28,y+h-30,14,10);cx.fillRect(x+w/2,y+h-12,10,8);
  if(phase>0){cx.fillStyle='#f4c27a';cx.beginPath();cx.ellipse(x+12,y+h-28,4,6,0,0,7);cx.fill();GLOW.push([x+12,y+h-28,22,'255,190,110',0.45])}
}
function wheel(o){
  const x=o.x*T+12,y=o.y*T+T;
  cx.strokeStyle='#5b3c22';cx.lineWidth=5;cx.beginPath();cx.arc(x,y,26,0,7);cx.stroke();
  cx.lineWidth=3;for(let i=0;i<8;i++){const a=i/8*Math.PI*2+wheelA;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+Math.cos(a)*26,y+Math.sin(a)*26);cx.stroke()}
}
function rack(o){
  const x=o.x*T,y=o.y*T,w=o.w*T;
  cx.fillStyle='#7d5432';cx.fillRect(x+2,y-14,5,T+10);cx.fillRect(x+w-7,y-14,5,T+10);
  cx.strokeStyle='#5b3c22';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x+4,y-12);cx.quadraticCurveTo(x+w/2,y-4,x+w-4,y-12);cx.stroke();
  if(phase!==0)return;
  o.cl.forEach((c,i)=>{const px=x+10+i*(w-20)/o.cl.length,sw=Math.sin(time*2+i)*1.5;cx.fillStyle=c;cx.beginPath();cx.moveTo(px,y-10);cx.lineTo(px+22,y-10);cx.lineTo(px+22+sw,y+20);cx.lineTo(px+sw,y+20);cx.fill();cx.strokeStyle='#0002';cx.stroke()});
}
function vat(o){
  const x=o.x*T+16,y=o.y*T+18;
  cx.fillStyle='#0003';cx.beginPath();cx.ellipse(x,y+10,15,6,0,0,7);cx.fill();
  cx.fillStyle='#7d5432';cx.fillRect(x-14,y-6,28,16);cx.beginPath();cx.ellipse(x,y-6,14,7,0,0,7);cx.fill();
  cx.fillStyle=phase===0?o.c:'#8a6a4a';cx.beginPath();cx.ellipse(x,y-6,11,5,0,0,7);cx.fill();
}
function sign(o){
  const x=o.x*T,y=o.y*T;
  cx.fillStyle='#6b4a2e';cx.fillRect(x+14,y+8,4,22);
  cx.fillStyle='#fbfaf6';cx.fillRect(x+3,y-4,26,16);cx.strokeStyle='#6b4a2e';cx.lineWidth=2;cx.strokeRect(x+3,y-4,26,16);
  if(phase===2)GLOW.push([x+16,y+4,18,'235,240,255',0.18]);
}
function gate(o){
  const x=o.x*T,y=o.y*T,w=o.w*T;
  cx.fillStyle='#7d5432';for(let i=0;i<5;i++)cx.fillRect(x+2+i*(w-8)/4,y+2,5,26);
  cx.fillRect(x,y+8,w,4);cx.fillRect(x,y+18,w,4);
  cx.fillStyle='#e8dcc0';cx.fillRect(x+w/2-14,y+4,28,14);cx.strokeStyle='#6b4a2e';cx.strokeRect(x+w/2-14,y+4,28,14);
  cx.fillStyle='#c0453a';cx.fillRect(x+w/2-10,y+9,20,3);
}
function post(o){ // 水路の杭。夜だけ布が結ばれている
  const x=o.x*T+16,y=o.y*T;
  cx.fillStyle='#0003';cx.beginPath();cx.ellipse(x,y+26,7,3,0,0,7);cx.fill();
  cx.fillStyle='#6b4a2e';rr(x-4,y-2,8,28,2);cx.fill();cx.fillStyle='#4a3420';cx.fillRect(x-4,y+4,8,2);
  if(phase!==2)return;
  const sw=Math.sin(time*2.2)*3,c=F.deshi?'#2f55a8':'#6a6f7a';
  cx.fillStyle=c;cx.beginPath();cx.moveTo(x-4,y+6);cx.lineTo(x+4,y+6);cx.lineTo(x+14+sw,y+20);cx.lineTo(x+6+sw,y+22);cx.closePath();cx.fill();
  cx.fillStyle='#ffffff22';cx.fillRect(x-4,y+6,8,3);
}
function bed(o){ // 小さな花壇。石のふちの中に花
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T,C=['#e8b93c','#e07a8a','#fbf4e4','#9a78c8'];
  cx.fillStyle='#0003';cx.fillRect(x+3,y+h-4,w-2,6);
  cx.fillStyle='#b3a48c';rr(x+1,y+4,w-2,h-5,6);cx.fill();cx.strokeStyle='#8a7a62';cx.lineWidth=1.5;cx.stroke();
  cx.fillStyle='#5e4630';rr(x+6,y+8,w-12,h-15,4);cx.fill();
  for(let i=0;i<o.w*5;i++){
    const fx=x+10+i*(w-20)/(o.w*5-1),fy=y+11+hash(i,o.x)*8,sw=Math.sin(time*1.6+i)*0.8;
    cx.strokeStyle='#5a8a48';cx.lineWidth=2;cx.beginPath();cx.moveTo(fx,fy+5);cx.lineTo(fx+sw,fy-2);cx.stroke();
    cx.fillStyle=C[i%4];cx.beginPath();cx.arc(fx+sw,fy-4,3.2,0,7);cx.fill();
    cx.fillStyle='#fff8';cx.beginPath();cx.arc(fx+sw,fy-4,1.1,0,7);cx.fill();
  }
}
// 種類の名前 → 描く関数
const DRAW={house,tower,fountain,stall,wheel,rack,vat,sign,gate,post,bed};

// ===== 人とアイデ =====
function person(n,isP){
  const x=n.x*T,y=n.y*T,s=n.small?0.85:1,bob=isP&&moving?Math.abs(Math.sin(P.step*8))*2:n.walk?Math.abs(Math.sin(time*9))*2:Math.sin(time*2+(n.x||0))*0.6;
  cx.fillStyle='#0003';cx.beginPath();cx.ellipse(x,y,10*s,4,0,0,7);cx.fill();
  cx.save();cx.translate(x,y-bob);cx.scale(s,s);
  if(n.pole){
    cx.strokeStyle='#7d5432';cx.lineWidth=3;cx.beginPath();cx.moveTo(-20,-22);cx.lineTo(20,-22);cx.stroke();
    for(const px of[-18,18]){const sx=px+(n.sway||0)*Math.sin(time*6+px*0.03)*8; // sway：提灯のゆれの大きさ（js/boy.js）
      cx.strokeStyle='#4a3a2a';cx.lineWidth=1;cx.beginPath();cx.moveTo(px,-22);cx.lineTo(sx,-16);cx.stroke();
      cx.fillStyle=phase>0?'#f6d48a':'#f4ecd8';cx.beginPath();cx.ellipse(sx,-10,5,7,0,0,7);cx.fill();
      if(phase>0)GLOW.push([x+sx*s,y-bob-10*s,30,'255,190,110',0.55])}
  }
  cx.fillStyle=n.body;rr(-9,-24,18,22,6);cx.fill();
  if(isP){cx.fillStyle='#c0453a';cx.fillRect(-9,-24,18,5)}
  cx.fillStyle='#f3d4b4';cx.beginPath();cx.arc(0,-33,10,0,7);cx.fill();
  const f=n.face??2;
  cx.fillStyle=n.hair;cx.beginPath();
  if(f===0)cx.arc(0,-35,10.5,0,7);else cx.arc(0,-36,10.5,Math.PI,0);cx.fill();
  if(f!==0){cx.fillStyle='#3a2a1c';const ex=f===1?4:f===3?-4:0;cx.fillRect(ex-4,-33,2.5,3);cx.fillRect(ex+2,-33,2.5,3)}
  if(n.hold){drawScroll(11,-13,-1.1);cx.fillStyle=n.hand||'#f3d4b4';cx.beginPath();cx.arc(10,-11,3.2,0,7);cx.fill()} // 巻物をかかえる（js/boy.js）
  if(n.loupe){ // 虫めがねで足元をのぞく
    const lx=Math.sin(time*0.8)*6,ly=2+Math.cos(time*1.1)*2;
    cx.strokeStyle='#7d5432';cx.lineWidth=2;cx.beginPath();cx.moveTo(lx+4,ly-6);cx.lineTo(lx+9,ly-12);cx.stroke();
    cx.fillStyle='#cfe8f6aa';cx.strokeStyle='#5b3c22';cx.lineWidth=1.5;cx.beginPath();cx.arc(lx,ly,5,0,7);cx.fill();cx.stroke();
  }
  if(isP&&ST.st===0&&F.op!==2){ // 噴水に落としてから戻ってくるまでは、手元に無い
    const sx=f===3?-14:14;cx.save();cx.translate(sx,-14);cx.rotate(time*0.6);cx.fillStyle='#fbfaf6';cx.strokeStyle='#8a7a62';cx.lineWidth=1;
    for(let i=0;i<4;i++){cx.rotate(Math.PI/2);cx.beginPath();cx.moveTo(0,0);cx.lineTo(6,-2);cx.lineTo(2,-6);cx.closePath();cx.fill();cx.stroke()}cx.restore();
    if(phase===2)GLOW.push([x+sx,y-bob-14,20+Math.sin(time*2)*3,'210,225,255',0.4]);
  }
  cx.restore();
}
function drawAide(){
  if(AI.a<0.01)return;
  const x=AI.x*T,y=AI.y*T,f=AI.face,bob=Math.sin(time*2.4)*1.2;
  cx.save();cx.globalAlpha=AI.a;
  cx.fillStyle='rgba(70,110,170,.35)';cx.beginPath();cx.ellipse(x,y+1,13,5,0,0,7);cx.fill();
  cx.globalAlpha=0.78*AI.a;cx.translate(x,y-bob);cx.scale(0.88,0.88);
  // 長い袖（腕がのびる）
  const reach=8+AI.arm*30,sw=GR.on?0:Math.sin(time*1.8)*2;
  for(const s of[-1,1]){const g2=cx.createLinearGradient(0,-20,0,-20+reach+12);g2.addColorStop(0,'#e8eef6');g2.addColorStop(1,'#1f3f86');
    cx.fillStyle=g2;cx.beginPath();cx.moveTo(s*7,-22);cx.lineTo(s*13+sw*s,-22+reach+8);cx.lineTo(s*5+sw*s,-20+reach+12);cx.lineTo(s*3,-20);cx.closePath();cx.fill();
    cx.fillStyle='#1a2f66';cx.beginPath();cx.arc(s*9+sw*s,-18+reach+12,3,0,7);cx.fill()}
  const gb=cx.createLinearGradient(0,-26,0,0);gb.addColorStop(0,'#f2f5fa');gb.addColorStop(1,'#3a5aa8');
  cx.fillStyle=gb;cx.beginPath();cx.moveTo(-8,-26);cx.lineTo(8,-26);cx.lineTo(13,-1);cx.lineTo(-13,-1);cx.closePath();cx.fill();
  cx.strokeStyle='#4a3428';cx.lineWidth=1;cx.beginPath();cx.moveTo(-2,-24);cx.lineTo(2,-20);cx.lineTo(-2,-16);cx.stroke();
  cx.fillStyle='#f0dccb';cx.beginPath();cx.arc(0,-33,9.5,0,7);cx.fill();
  // 前髪は片目だけ隠す。もう片方の目と頬は、夜でも顔と分かるように見せる（左を向くときは左右を逆にする）
  if(f===3)cx.scale(-1,1);
  cx.fillStyle='#1c2236';cx.beginPath();
  if(f===0)cx.arc(0,-35,10.5,0,7);else{cx.arc(0,-36,10.5,Math.PI,0);cx.lineTo(10,-29);cx.lineTo(8,-36);cx.lineTo(1,-37);cx.lineTo(-2,-25);cx.lineTo(-6,-30);cx.lineTo(-10,-28);cx.closePath()}cx.fill();
  if(f!==0){cx.fillStyle='#24365c';cx.fillRect((f===2?0:2)+2.5,-33.5,2.5,3.5)}
  cx.restore();
  cx.fillStyle='rgba(150,190,230,.8)';
  for(let i=0;i<3;i++){const t2=(time*0.9+i*0.33)%1;cx.globalAlpha=(1-t2)*AI.a;cx.beginPath();cx.arc(x+(i-1)*9,y-6+t2*8,1.5,0,7);cx.fill()}
  cx.globalAlpha=1;
  // 顔と袖が夜でも分かるように、体のまわりを照らす。袖が伸びたら、その先も照らす
  // 手を握っている間は、手のあたたかい光と重なって白く飛ばないように、顔のまわりだけにする
  if(GR.held)LAMP.push([x,y-30,28,AI.a]);
  else{LAMP.push([x,y-20,46,AI.a]);GLOW.push([x,y-18,44,'120,190,235',0.2*AI.a])}
  // （手を握る場面は、下のあたたかい光で明るくなるので足さない）
  if(AI.arm>0&&!GR.on)LAMP.push([x,y+6+AI.arm*14,28,0.6*AI.a*Math.min(1,AI.arm*3)]);
  if(GR.held){ // 握り返した手のあたたかい光
    const hx=x,hy=y+12;GLOW.push([hx,hy,26+Math.sin(time*4)*3,'255,215,150',0.7]);
    cx.strokeStyle=`rgba(255,240,210,${Math.max(0,1-(GR.t-0.8))})`;cx.lineWidth=2;cx.beginPath();cx.arc(hx,hy,6+(GR.t-0.8)*30,0,7);cx.stroke();
  }
}

// ===== 手がかり・紙の星・火花 =====
function hints(){
  if(phase!==2)return;
  const rx=AI.x*T,ry=21.3*T;
  if(canReveal()){
    // 流れに逆らって、同じ場所にだけ広がる波紋と、水路から続く小さな濡れた足跡
    for(let i=0;i<2;i++){const r=(time*0.5+i*0.5)%1;cx.strokeStyle=`rgba(190,220,255,${0.55*(1-r)})`;cx.lineWidth=1.5;cx.beginPath();cx.ellipse(rx,ry,4+r*16,2+r*6,0,0,7);cx.stroke()}
    const steps=[[8.3,22.1],[8.8,22.35],[8.35,22.6],[8.85,22.85]];
    steps.forEach(([sx,sy],i)=>{const a=0.18+0.14*Math.sin(time*1.5-i*0.8);cx.fillStyle=`rgba(40,70,120,${Math.max(0.05,a)})`;cx.beginPath();cx.ellipse(sx*T,sy*T,3,4.5,0.2,0,7);cx.fill()});
  }else if(F.s3&&!F.s6&&!chaseOn()){
    // 消えたあとも、波紋だけがうっすら残る
    const r=(time*0.35)%1;cx.strokeStyle=`rgba(190,220,255,${0.3*(1-r)})`;cx.lineWidth=1.2;cx.beginPath();cx.ellipse(rx,ry,4+r*12,2+r*4,0,0,7);cx.stroke();
  }
}
function drawStar(){
  if(ST.st===0)return;
  for(let i=0;i<ST.trail.length;i++){const [tx,ty]=ST.trail[i];cx.fillStyle=`rgba(255,255,255,${i/ST.trail.length*0.35})`;cx.beginPath();cx.arc(tx*T,ty*T,2+i/ST.trail.length*2,0,7);cx.fill()}
  const x=ST.x*T,y=ST.y*T;
  cx.save();if(ST.st===4)cx.globalAlpha=ST.a; // 噴水に沈むとき
  cx.fillStyle='#0002';cx.beginPath();cx.ellipse(x,y+16,6,2.5,0,0,7);cx.fill();
  cx.translate(x,y);cx.rotate(time*18);cx.fillStyle='#fbfaf6';cx.strokeStyle='#8a7a62';cx.lineWidth=1;
  for(let i=0;i<6;i++){cx.rotate(Math.PI/3);cx.beginPath();cx.moveTo(0,0);cx.lineTo(8,-2.5);cx.lineTo(3,-8);cx.closePath();cx.fill();cx.stroke()}
  cx.restore();
  if(phase>0)GLOW.push([x,y,22,'210,225,255',0.45]);
}
function drawSparks(dt){
  for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.94;p.vy*=0.94;p.l-=dt*0.8;
    const c=p.c||'200,225,255';
    if(p.l>0){cx.fillStyle=`rgba(${c},${p.l})`;cx.beginPath();cx.arc(p.x*T,p.y*T,2.5,0,7);cx.fill();GLOW.push([p.x*T,p.y*T,10,c,0.5*p.l])}}
  sparks=sparks.filter(p=>p.l>0);
}

// ===== 提灯と明かり =====
function lanterns(){
  for(const [[ax,ay],[bx,by]] of STR){
    const x1=ax*T,y1=ay*T-20,x2=bx*T,y2=by*T-20,mx=(x1+x2)/2,my=(y1+y2)/2+18;
    cx.strokeStyle='#4a3a2a88';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x1,y1);cx.quadraticCurveTo(mx,my,x2,y2);cx.stroke();
    for(let i=1;i<7;i++){const t=i/7,px=(1-t)*(1-t)*x1+2*(1-t)*t*mx+t*t*x2,py=(1-t)*(1-t)*y1+2*(1-t)*t*my+t*t*y2;
      const on=phase===2||(phase===1&&i%2===1);
      cx.fillStyle=on?(i%2?'#ffe2a0':'#f7c98a'):(i%2?'#f4ecd8':'#e8c8a8');cx.beginPath();cx.ellipse(px,py+7,5,7,0,0,7);cx.fill();cx.fillStyle='#6b4a2e';cx.fillRect(px-3,py-1,6,2);cx.fillRect(px-3,py+13,6,2);
      if(on)GLOW.push([px,py+7,34+Math.sin(time*3+i*1.7)*3,'255,185,100',0.55])}
  }
}
function light(camX,camY,viewW,viewH){
  if(!phase)return;
  cx.globalCompositeOperation='multiply';cx.fillStyle=TINT[phase];cx.fillRect(camX-T,camY-T,viewW+2*T,viewH+2*T);
  cx.globalCompositeOperation='color-dodge';
  for(const [x,y,r,a] of LAMP){const gr=cx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(112,142,122,${a})`);gr.addColorStop(0.55,`rgba(112,142,122,${0.8*a})`);gr.addColorStop(1,'rgba(112,142,122,0)');cx.fillStyle=gr;cx.fillRect(x-r,y-r,r*2,r*2)}
  cx.globalCompositeOperation='lighter';
  if(phase===2){const hx=34*T,hy=-14+Math.sin(time*1.3)*2;cx.fillStyle='#ffe9b0';cx.beginPath();cx.arc(hx,hy,2.5,0,7);cx.fill();GLOW.push([hx,hy,16,'255,225,160',0.6])}
  const k=phase===1?0.6:1;
  for(const [x,y,r,c,a] of GLOW){const gr=cx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c},${a*k})`);gr.addColorStop(1,`rgba(${c},0)`);cx.fillStyle=gr;cx.fillRect(x-r,y-r,r*2,r*2)}
  cx.globalCompositeOperation='source-over';
}
// 話しかけられる相手の頭の上の「!」
function bubble(x,y){
  const b=Math.sin(time*5)*2;cx.fillStyle='#fbf4e4';cx.strokeStyle='#6b4a2e';cx.lineWidth=2;rr(x-10,y-62+b,20,20,6);cx.fill();cx.stroke();
  cx.fillStyle='#c0453a';cx.font='700 15px "Zen Maru Gothic",sans-serif';cx.textAlign='center';cx.fillText('!',x,y-46+b);
}

// ===== 1フレーム分の絵を描く（js/game.js の frame から毎回呼ばれる） =====
function render(dt){
  // カメラ：主人公を真ん中に、町の外は映さない
  const sc=S*dpr,viewW=vw/S,viewH=vh/S;
  // （追いかけの会話の間だけ、アイデのほうへ寄せる。js/chase.js の chaseCam）
  const cam=chaseCam();
  let camX=cam.x*T-viewW/2,camY=cam.y*T-viewH/2;
  camX=Math.max(0,Math.min(W*T-viewW,camX));camY=Math.max(-40,Math.min(H*T-viewH,camY));
  if(W*T<viewW)camX=(W*T-viewW)/2;
  cx.setTransform(sc,0,0,sc,-camX*sc,-camY*sc);
  cx.fillStyle='#2f4a2c';cx.fillRect(camX-T,camY-T,viewW+2*T,viewH+2*T);
  const x0=Math.max(0,Math.floor(camX/T)-1),y0=Math.max(0,Math.floor(camY/T)-1),x1=Math.min(W-1,Math.ceil((camX+viewW)/T)),y1=Math.min(H-1,Math.ceil((camY+viewH)/T));
  GLOW.length=0;LAMP.length=0;
  drawGround(x0,y0,x1,y1);
  // 建物・木・人を、奥（上）にあるものから順に描く
  const L=[];
  for(const o of O)L.push({y:o.y+o.h,f:()=>DRAW[o.k](o)});
  for(let y=y0;y<=y1+1;y++)for(let x=x0;x<=x1;x++)if(g(x,y)===4&&y<H)L.push({y:y+1,f:()=>drawTree(x*T,y*T,1)});
  P.face=P.dir;P.body='#3d6fa8';P.hair='#2a1f18';
  for(const n of N)L.push({y:n.y,f:()=>person(n)});
  L.push({y:P.y,f:()=>person(P,1)});
  if(phase===2)L.push({y:AI.z||AI.y,f:drawAide});
  chaseLayers(L);
  boyLayers(L); // 昼の少年とネリオの場面（js/boy.js）
  L.sort((a,b)=>a.y-b.y);for(const d of L)d.f();
  hints();
  lanterns();
  drawStar();drawSparks(dt);
  light(camX,camY,viewW,viewH);
  drawPrints(); // 追いかけの足跡（js/chase.js）
  if(near&&!dlgOpen)bubble(near.x*T,near.y*T-(near.t==='o'?-30:0));
  // スマホの移動用スティック
  cx.setTransform(dpr,0,0,dpr,0,0);
  if(joy.on){cx.fillStyle='#fff3';cx.strokeStyle='#fff8';cx.lineWidth=2;cx.beginPath();cx.arc(joy.ox,joy.oy,48,0,7);cx.fill();cx.stroke();
    cx.fillStyle='#fffa';cx.beginPath();cx.arc(joy.ox+joy.dx*48,joy.oy+joy.dy*48,20,0,7);cx.fill()}
}
