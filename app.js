// Page layout, shared by the menu page and every card page
document.body.insertAdjacentHTML('afterbegin',`<main id="st">
<div class="scr on" id="load"><div class="c" id="pct" style="top:420px;font-size:36px">Loading 0%</div></div>
<div class="scr" id="menu"></div>
<div class="scr" id="view"><button id="back">Back</button>
 <div id="hit"><div id="card">
  <div class="win full">
   <img src="assets/bg.png" alt="" style="inset:-4%;width:108%;height:108%;translate:calc(var(--px)*-1%) calc(var(--py)*-1%)">
   <img src="assets/stars.png" alt="" style="left:9%;top:2%;width:84%;height:87%;translate:calc(var(--px)*-5%) calc(var(--py)*-4%)">
   <img class="full" id="ch" alt="" style="scale:1.04;translate:calc(var(--px)*3.5%) calc(var(--py)*2%)">
   <img class="full" id="tt" alt="" style="translate:calc(var(--px)*5%) calc(var(--py)*3%)">
   <div class="msg" id="msg"></div>
  </div>
  <img class="full" id="fr" alt="">
  <div class="fx shine"></div><div class="fx glitter"></div><div class="fx glare"></div>
 </div></div>
 <div class="c bob" id="tip" style="top:730px;font-size:20px"></div>
</div></main>`);

const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const fit=()=>$('st').style.transform=`translate(-50%,-50%) scale(${Math.min(innerWidth/402,innerHeight/874)})`;onresize=fit;fit();
const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id==id)};

// Each card has its own folder (the-cool-kid/ and so on). The root folder is the menu.
const ROOT=document.baseURI;
const cardAt=()=>{const p=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'').split('/').pop();return CARDS.find(c=>c.slug==p)};
const first=CARDS.find(c=>c.id==document.body.dataset.card);
const go=slug=>{try{history.pushState(null,'',new URL(slug?slug+'/':'./',ROOT))}catch{}};

// Sound. One music player, so phones only need to unlock it once.
const au={};for(const n of ['start','teleport']){au[n]=new Audio(`assets/${n}.mp3`)}
const play=n=>{au[n].currentTime=0;au[n].play().catch(()=>{})};
const music=new Audio();music.loop=true;music.preload='auto';let started=false;
const cue=n=>{const src=new URL(`assets/music/${n}.m4a`,ROOT).href;if(music.src!=src)music.src=src};
const song=n=>{cue(n);music.play().catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(!started)return;if(document.hidden)music.pause();else music.play().catch(()=>{})});
let ctx;function beep(){if(!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='square';o.frequency.value=900;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.05)}

// Holding on to the preloaded pictures stops the phone throwing them away before they're used.
const kept=[];

// Load everything first
async function load(){
 cue(first?first.song:'menu');
 const imgs=['bg.png','stars.png','window.png','shape.png',...CARDS.map(c=>`icon_${c.id}.webp`),...(first?[first]:CARDS).flatMap(c=>['frame','char','title'].map(k=>`${k}_${c.id}.webp`))];
 let done=0,over=false;const total=imgs.length+4;
 const tick=p=>p.catch(()=>{}).then(()=>{done++;if(!over)$('pct').textContent=`Loading ${Math.round(done/total*100)}%`});
 await Promise.race([Promise.all([...imgs.map(n=>{const i=new Image();i.src='assets/'+n;kept.push(i);return tick(i.decode())}),
  ...Object.keys(au).map(n=>tick(fetch(`assets/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{if(au[n].paused)au[n].src=URL.createObjectURL(b)}))),
  tick(document.fonts.load('32px "Jersey 10"'))]),wait(45000)]);
 over=true;$('pct').textContent=first?'Tap to open ▼':'Tap to continue ▼';$('pct').classList.add('bob');
 // iPhones can ignore taps on anything that doesn't look clickable
 $('load').style.cursor=document.body.style.cursor='pointer';
 // the handler sits on the page itself, and the loading screen gets one too so Safari treats it as tappable
 const enter=()=>{document.body.onclick=$('load').onclick=null;document.body.style.cursor='';try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{}started=true;if(first){askTilt();open_(first)}else{song('menu');show('menu')}};
 document.body.onclick=enter;$('load').onclick=()=>{}}

// Phone tilt. iPhones ask permission, and only after a tap.
let gyro=null,base=null,asked=false;const DO=window.DeviceOrientationEvent;
const clamp=v=>Math.max(-1,Math.min(1,v));
function tilt(e){if(e.gamma==null)return;base??=[e.gamma,e.beta];gyro=[clamp((e.gamma-base[0])/22),clamp((e.beta-base[1])/22)]}
if(DO&&!DO.requestPermission)addEventListener('deviceorientation',tilt);
function askTilt(){if(asked||!DO?.requestPermission)return;asked=true;DO.requestPermission().then(s=>{if(s=='granted')addEventListener('deviceorientation',tilt)}).catch(()=>{})}

// Menu
// the hovered button grows and nudges its neighbours out of the way
const lift=n=>document.querySelectorAll('.opt').forEach((e,j)=>{e.classList.toggle('on',j===n);e.style.translate=n==null||j===n?'0 0':j<n?'0 -26px':'0 14px'});
CARDS.forEach((c,i)=>{const b=document.createElement('button');b.className='opt';b.style.top=41+i*119+'px';b.innerHTML=`<img src="assets/icon_${c.id}.webp" alt=""><span></span>`;b.lastChild.textContent=c.name;
 b.onpointerenter=()=>{lift(i);beep()};b.onpointerleave=()=>lift();
 b.onclick=async()=>{askTilt();play('start');song(c.song);lift(i);await wait(350);lift();go(c.slug);open_(c)};$('menu').append(b)});

// Card
const card=$('card'),hit=$('hit');let flipped=false,angle=0,x=0,y=0,o=.6,tx=0,ty=0,held=false,last=-1e4,start=null;
function setFlip(v){flipped=v;hit.style.touchAction=v?'auto':'none';$('tip').textContent=v?'Tap to flip back':'Tap to flip'}
// The card is only shown once its pictures are ready. "Loading..." appears if that takes a moment.
const waiting=document.createElement('div');waiting.className='c';waiting.textContent='Loading...';waiting.hidden=true;
waiting.style.cssText='top:0;height:100%;padding-top:420px;font-size:36px;background:#010211e6;z-index:5';$('st').append(waiting);
let turn=0;
async function open_(c){const t=++turn;for(const [id,k] of [['ch','char'],['tt','title'],['fr','frame']])$(id).src=`assets/${k}_${c.id}.webp`;
 const slow=setTimeout(()=>waiting.hidden=false,150);
 await Promise.race([Promise.all([...$('view').querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))),wait(10000)]);
 clearTimeout(slow);if(t!=turn)return;waiting.hidden=true;
 $('msg').replaceChildren(...[c.name,...c.msg].map((t,i)=>{const p=document.createElement('p');if(i==0){const b=document.createElement('b');b.textContent='To: ';p.append(b)}p.append(t);return p}));
 setFlip(false);angle=0;base=null;song(c.song);show('view');$('msg').scrollTop=0}
const openMenu=()=>{turn++;waiting.hidden=true;song('menu');show('menu')};
$('back').onclick=()=>{play('start');go();openMenu()};
// the phone's own back and forward buttons
onpopstate=()=>{if(!started)return;const c=cardAt();c?open_(c):openMenu()};
function point(e){const r=hit.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1);ty=clamp((e.clientY-r.top)/r.height*2-1);held=true;last=performance.now()}
hit.onpointerdown=e=>{start=[e.clientX,e.clientY];if(!flipped){hit.setPointerCapture(e.pointerId);point(e)}};
hit.onpointermove=e=>{if(!flipped)point(e)};
const release=()=>{held=false;last=performance.now()};
hit.onpointerleave=release;
hit.onpointercancel=()=>{start=null;release()};
// a finger that moved less than 24px counts as a tap; more than that is a tilt or a scroll
hit.onpointerup=e=>{release();const tap=start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<=24;start=null;if(tap){play('teleport');setFlip(!flipped)}};
(function frame(t){
 if(flipped)tx=ty=0;else if(!held&&t-last>900){if(gyro)[tx,ty]=gyro;else{tx=Math.sin(t/1300)*.45;ty=Math.cos(t/1700)*.3}}
 x+=(tx-x)*.1;y+=(ty-y)*.1;o+=((flipped?0:held?1:.6)-o)*.1;angle+=((flipped?180:0)-angle)*.15;
 const back=angle>90,s=card.style;card.classList.toggle('back',back);
 s.setProperty('--f',(back?angle-180:angle)+'deg');s.setProperty('--px',x.toFixed(4));s.setProperty('--py',y.toFixed(4));s.setProperty('--mx',50+x*50+'%');s.setProperty('--my',50+y*50+'%');s.setProperty('--o',o.toFixed(3));
 requestAnimationFrame(frame)})(0);
load();
