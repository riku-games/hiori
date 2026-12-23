// ===== 音 =====
// 効果音（SFX）と、昼の水車・夜の水音の環境音。音のファイルは使わず、その場で音を作っている。

let AC=null,amb=null,dripT=0;
function audioInit(){
  if(AC)return;
  try{AC=new(window.AudioContext||window.webkitAudioContext)();
    const len=AC.sampleRate*2,b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    const src=AC.createBufferSource();src.buffer=b;src.loop=true;
    const f=AC.createBiquadFilter(),gn=AC.createGain();gn.gain.value=0;
    src.connect(f);f.connect(gn);const mf=AC.createBiquadFilter();mf.type='lowpass';mf.frequency.value=20000;
    gn.connect(mf);mf.connect(AC.destination);src.start();amb={f,gn,mf,mode:''};
  }catch(e){AC=null}
}
function tone(freq,t0,dur,vol,type='sine',f2){
  if(!AC||!soundOn)return;const o=AC.createOscillator(),gn=AC.createGain(),t=AC.currentTime+t0;
  o.type=type;o.frequency.setValueAtTime(freq,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  gn.gain.setValueAtTime(0.0001,t);gn.gain.exponentialRampToValueAtTime(vol,t+0.03);gn.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+dur+0.05);
}
// 短いざらっとした音（紙や水しぶき用）。freq は音の高さの中心
function noise(t0,dur,vol,freq){
  if(!AC||!soundOn)return;const n=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI);
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),gn=AC.createGain();
  s.buffer=b;f.type='bandpass';f.frequency.value=freq;f.Q.value=0.8;gn.gain.value=vol;
  s.connect(f);f.connect(gn);gn.connect(AC.destination);s.start(AC.currentTime+t0);
}
// 効果音。sfx('名前') で鳴らす
const SFX={
  reveal:()=>{tone(880,0,0.6,0.06);tone(1320,0.08,0.7,0.04)},
  stretch:()=>tone(170,0,0.7,0.07,'triangle',560), // 袖が伸びる
  grip:()=>{tone(523,0,1.2,0.07);tone(784,0.02,1.3,0.05);tone(1046,0.05,1.4,0.03)}, // 握り返す
  join:()=>[523,659,784,1046].forEach((f,i)=>tone(f,i*0.12,0.5,0.06)),
  sleeve:()=>tone(262,0,1.8,0.05,'sine',392), // 袖がゆっくり、やさしく伸びる
  mew:()=>{tone(820,0,0.16,0.035,'triangle',980);tone(980,0.14,0.3,0.035,'triangle',620)}, // 子ねこの声
  rustle:()=>{noise(0,0.09,0.22,4200);noise(0.13,0.14,0.28,3400)}, // かさ、と紙の音
  plop:()=>{tone(380,0,0.16,0.09,'sine',900);noise(0.02,0.3,0.12,1300);tone(620,0.16,0.14,0.04,'sine',1100)}, // 水に落ちる
  lid:()=>{tone(150,0,0.14,0.05,'sine',85);noise(0,0.07,0.05,600)}, // カバンのふたが、ぱたんと閉じる
  tick:()=>noise(0,0.07,0.13,4200), // 紙の星の角が、ぴくっと動く
  splash:()=>tone(300,0,0.35,0.05,'sine',90),
};
function sfx(k){if(AC&&soundOn)SFX[k]()}
// 環境音（毎フレーム呼ばれる）
// ambTo を 0 にすると、町の音がしずかに消える。1 で元に戻る（js/peek.js）
let ambMul=1,ambTo=1;
// 町の音を、こもらせて小さくする（1）・元に戻す（0）
function muffle(on){ambTo=on?0.4:1;if(amb)amb.mf.frequency.setTargetAtTime(on?260:20000,AC.currentTime,0.15)}
function ambient(dt){
  const ad=dt/PEEK_T.hush;ambMul=ambTo>ambMul?Math.min(ambTo,ambMul+ad):Math.max(ambTo,ambMul-ad);
  if(!amb)return;let v=0,mode='';
  if(phase===0){ // 昼は水車の音
    const d=Math.hypot(P.x-8.5,P.y-24.5);mode='wheel';
    v=Math.max(0,1-d/10)*0.14*(0.5+0.5*Math.abs(Math.sin(wheelA*4)));
  }else if(phase===2){ // 夜は近い水音
    const d=Math.abs(P.y-20.9);mode='water';v=Math.max(0,1-d/7)*0.09;
    dripT-=dt;if(dripT<0&&d<4&&ambMul===1){dripT=0.6+Math.random()*1.4;tone(700+Math.random()*500,0,0.12,0.025*(1-d/4)+0.005,'sine',300)}
  }
  if(mode!==amb.mode){amb.mode=mode;if(mode==='wheel'){amb.f.type='lowpass';amb.f.frequency.value=320}else if(mode==='water'){amb.f.type='bandpass';amb.f.frequency.value=1100;amb.f.Q.value=0.6}}
  amb.gn.gain.setTargetAtTime(soundOn?v*ambMul:0,AC.currentTime,0.08);
}
