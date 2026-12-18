/* stompbox-lab-v5-beatbox.js
   GREEN PHONE EDIT: beatbox pedal. Fifty recorded mouth sounds on pads, plus a stomp switch.
   Stomped on, it plays its own beat. When the band loop is playing on this phone, it stops its own beat
   and the loop's drum part is played with mouth sounds instead.
   Pads and beats go into the front of the pedal chain, so every other pedal works on them.
   Loads after the main script and uses its ctx, chainIn, S, APPLY, knob, change, board and loop. */
(function(){
"use strict";
const DIR="beatbox-sounds/",ID="beatbox";
const many=(file,label,n)=>Array.from({length:n},(_,i)=>[file+(i+1),label+" "+(i+1)]);
const SOUNDS=[].concat(
  many("kick","Kick",3),many("snare","Snare",6),many("hihat","Hat",2),many("crash","Crash",3),many("tom","Tom",3),
  many("bass","Bass",4),[["clap","Clap"],["snap","Snap"],["swish","Swish"]],
  many("scratch","Scratch",4),many("laser","Laser",4),many("trumpet","Horn",4),
  [["explosion","Boom"],["winddown","Wind down"],["peacock","Peacock"],["fart","Fart"],["hehe","Hehe"],["uhuh","Uh uh"],
   ["ohyeah","Oh yeah"],["shamone","Shamone"],["onetwothree","1 2 3"]],
  many("loop","Loop",4),[["freestyle","Freestyle"]]);
const LONG=/^(loop|freestyle)/;
const COLOR={kick:"#ffd9a8",snare:"#ffc2b3",hihat:"#fff0a6",crash:"#fff0a6",tom:"#ffd9a8",bass:"#c9d8ff",
  scratch:"#d5f0c8",laser:"#c4efea",trumpet:"#ffe08a",loop:"#ffffff",freestyle:"#ffffff"};

/* Sixteen steps a bar. x is a hit, o is a quiet hit. */
const BEATS=[
  {bpm:92, v:{kick1:"x.......x.x.....x......xx.x.....",snare3:"....x.......x.......x.......x..o",hihat1:"..x...x...x...x...x...x...x...xx"}},
  {bpm:124,v:{kick2:"x...x...x...x...x...x...x...x...",clap:"....x.......x.......x.......x...",hihat2:"..x...x...x...x...x...x...x...x.",bass4:"......x..x............x..x..x..."}},
  {bpm:168,v:{kick2:"x.x.......xx....x.x.......x.....",snare1:"....x..o.o..x..o....x..o.o....x.",hihat1:"..x...x.x.....x...x...x.x...x..."}},
  {bpm:140,v:{kick3:"x.............x.x.........x.....",snare5:"........x...............x.......",hihat1:"x.x.x.x...x.x.xxx.x.xxx...x.xxxx",bass1:"....................x..........."}},
  {bpm:100,v:{kick1:"x..x......x.....x..x......x.....",snare4:"....x.......x.......x.......x...",hihat1:"..x...x.x.....x...x...x.........",scratch1:"..............x...........x.x..."}},
  {bpm:108,v:{kick2:"x..x..x...x.....x..x..x...x.....",snare2:"....x.......x..o....x.......x..o",hihat1:"..x..x..x.x..x....x..x..x.x.....",trumpet2:"..........................x..x.."}},
];
/* Which mouth sounds stand in for the loop's drum names. */
const DRUMS={bd:["kick1","kick2"],sd:["snare3","snare1"],hh:["hihat1"],oh:["hihat2"],cp:["clap","snare5"],ck:["snap"],cl:["swish"]};

S[ID]={on:false,pitch:.5,loose:.3,speed:(BEATS[0].bpm-60)/120,level:.7};
let out=null,beatNo=0,step=0,nextAt=0;
const raw={},bufs={},playing=new Set(),longOnes=new Map(),pads=new Map();
const path=n=>DIR+n+(LONG.test(n)?".mp3":".wav");
const bpm=()=>Math.round(60+S[ID].speed*120);

function fetchRaw(n){
  if(!raw[n]){raw[n]=fetch(path(n)).then(r=>{if(!r.ok)throw new Error(n+" "+r.status);return r.arrayBuffer()});
    raw[n].catch(()=>{delete raw[n]})}
  return raw[n];
}
function load(n){
  if(!bufs[n]){bufs[n]=fetchRaw(n).then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a.slice(0),ok,no))).then(b=>{bufs[n].ready=b;return b});
    bufs[n].catch(()=>{delete bufs[n]})}
  return bufs[n];
}
function wake(){
  initAudio();
  if(!out){out=ctx.createGain();out.gain.value=S[ID].level*1.3;out.connect(chainIn)}
}
APPLY[ID]=function(){if(out)set(out.gain,S[ID].level*1.3);showSpeed()};

function glow(n,at){
  const el=pads.get(n);if(!el)return;
  setTimeout(()=>{el.classList.add("hit");setTimeout(()=>{if(!longOnes.has(n))el.classList.remove("hit")},110)},Math.max(0,(at-ctx.currentTime)*1000));
}
function fade(v,at,sec){
  v.g.gain.setValueAtTime(v.level,at);v.g.gain.linearRampToValueAtTime(0,at+sec);
  try{v.src.stop(at+sec+.01)}catch(e){}
}
/* One hit. There is one mouth, so a later hit fades the hit before it. Hits struck together both sound. */
function strike(n,at,vel){
  const b=bufs[n]&&bufs[n].ready;if(!b)return false;
  const loose=S[ID].loose,long=LONG.test(n),src=ctx.createBufferSource(),g=ctx.createGain();
  const wander=long?0:(Math.random()*2-1)*loose*2.5;
  src.buffer=b;src.playbackRate.value=Math.pow(2,((S[ID].pitch-.5)*24+wander)/12);
  const level=vel*(long?1:1-Math.random()*loose*.45),v={src,g,at,level};
  g.gain.setValueAtTime(level,at);src.connect(g);g.connect(out);src.start(at);
  if(long)longOnes.set(n,v);
  else{
    playing.forEach(p=>{if(at-p.at>.015){fade(p,at,.035);playing.delete(p)}});
    playing.add(v);
  }
  src.onended=()=>{playing.delete(v);if(longOnes.get(n)===v){longOnes.delete(n);const el=pads.get(n);if(el)el.classList.remove("hit")}};
  glow(n,at);
  return true;
}
function tap(n){
  wake();
  const on=longOnes.get(n);
  if(on){fade(on,ctx.currentTime,.03);longOnes.delete(n);pads.get(n).classList.remove("hit");return}
  load(n).then(()=>strike(n,ctx.currentTime,1),()=>{pads.get(n).title="did not load, tap again"});
}

/* Called by the loop engine for every drum step. True means this pedal made the sound. */
function drum(name,at,vel){
  if(!S[ID].on||!out||!DRUMS[name])return false;
  const set=DRUMS[name],n=set.length>1&&Math.random()<S[ID].loose*.5?set[1]:set[0];
  return strike(n,at,vel/100);
}
const bandPlaying=()=>!!(loop.armed&&loop.state&&loop.state.playing);

function tick(){
  if(!S[ID].on||!ctx||ctx.state!=="running"||bandPlaying()){nextAt=0;return}
  const B=BEATS[beatNo],names=Object.keys(B.v);
  if(!names.every(n=>bufs[n]&&bufs[n].ready)){names.forEach(load);return}
  if(nextAt<ctx.currentTime-.05){nextAt=ctx.currentTime+.06;step=0}
  while(nextAt<ctx.currentTime+.14){
    names.forEach(n=>{const c=B.v[n][step%32];if(c==="x")strike(n,nextAt,n.indexOf("hihat")===0?.6:1);else if(c==="o")strike(n,nextAt,.4)});
    nextAt+=15/bpm();step++;
  }
}
setInterval(tick,25);

/* ---------- face of the pedal ---------- */
const css=document.createElement("style");
css.textContent=`.pedal.mouth{grid-column:1/-1;--c:#e79ab5}
.mouth .row{display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap;width:100%}
.mouth .pads{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:5px;width:100%}
.mouth .pad,.mouth .beat{border:1px solid rgba(60,20,40,.35);color:#1a1418;font:600 .68rem/1.1 var(--f-body);cursor:pointer;
  touch-action:manipulation;border-radius:8px;padding:2px;box-shadow:0 2px 0 rgba(60,20,40,.35)}
.mouth .pad{height:40px;background:var(--p,#f6e9ee)}
.mouth .pad.hit{background:#1d1a20;color:#fff;transform:translateY(2px);box-shadow:none}
.mouth .beats{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}
.mouth .beat{background:#fff6f9;padding:9px 11px}
.mouth .beat[aria-pressed="true"]{background:#1d1a20;color:#fff}
.mouth .credit{font:500 .62rem/1.3 var(--f-body);margin:0;text-align:center;color:#1a1418}`;
document.head.appendChild(css);

const d=document.createElement("section");d.className="pedal mouth";
const row=document.createElement("div");row.className="row";
const kn=document.createElement("div");kn.className="knobs";
[["pitch","Pitch"],["loose","Loose"],["speed","Speed"],["level","Level"]].forEach(([k,l])=>kn.appendChild(knob(ID,k,l)));
row.appendChild(kn);
const sw=document.createElement("div");sw.style.cssText="display:grid;justify-items:center;gap:12px";
sw.innerHTML='<div class="led"></div><button class="stomp" id="sw-beatbox" aria-label="Beatbox on or off" aria-pressed="false"></button>';
row.appendChild(sw);d.appendChild(row);
d.insertAdjacentHTML("beforeend",'<div class="name">Beatbox<em id="mouthSpeed"></em></div>');
const beats=document.createElement("div");beats.className="beats";
BEATS.forEach((B,i)=>{const b=document.createElement("button");b.className="beat";b.textContent="Beat "+(i+1);b.setAttribute("aria-pressed",i===0);
  b.addEventListener("click",()=>{beatNo=i;nextAt=0;wake();change(ID+".speed",(B.bpm-60)/120);
    if(!S[ID].on)change(ID+".on",true);
    beats.querySelectorAll("button").forEach((x,j)=>x.setAttribute("aria-pressed",j===i))});
  beats.appendChild(b)});
d.appendChild(beats);
const box=document.createElement("div");box.className="pads";
SOUNDS.forEach(([n,label])=>{const b=document.createElement("button");b.className="pad";b.textContent=label;b.dataset.n=n;
  const c=COLOR[n.replace(/\d+$/,"")];if(c)b.style.setProperty("--p",c);
  b.addEventListener("pointerdown",e=>{e.preventDefault();tap(n)});
  b.addEventListener("click",e=>{if(e.detail===0)tap(n)});
  b.addEventListener("contextmenu",e=>e.preventDefault());
  pads.set(n,b);box.appendChild(b)});
d.appendChild(box);
d.insertAdjacentHTML("beforeend",'<p class="credit">Mouth sounds by Jeroen Janssens, CC BY 4.0, trimmed. github.com/jeroenjanssens/beatbox-samples</p>');
sw.lastChild.addEventListener("click",()=>{wake();SOUNDS.forEach(s=>load(s[0]));change(ID+".on",!S[ID].on)});
board.prepend(d);pedalEls[ID]=d;
function showSpeed(){document.getElementById("mouthSpeed").textContent="MOUTH DRUMS, "+bpm()+" BPM"}
showSpeed();refreshPedal(ID);
addEventListener("load",()=>setTimeout(()=>SOUNDS.forEach(s=>fetchRaw(s[0]).catch(()=>{})),400));

window.StompboxBeatbox={drum:drum,sounds:SOUNDS.map(s=>s[0])};
})();
