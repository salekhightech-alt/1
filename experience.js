import { createRelicScene } from './scene.js';

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

// Spatial interface sound design. Nothing plays until the visitor enables SFX.
let sfxContext = null;
let sfxEnabled = false;
const sfxButton = $('#sfxToggle');
function getSfxContext(){
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return null;
  if(!sfxContext) sfxContext = new AC({latencyHint:'interactive'});
  return sfxContext;
}
function oneTone(freq, start, duration, type='sine', volume=.055, endFreq=null){
  const ctx=getSfxContext(); if(!ctx || !sfxEnabled) return;
  const osc=ctx.createOscillator(), gain=ctx.createGain();
  osc.type=type; osc.frequency.setValueAtTime(freq, start);
  if(endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),start+duration);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+.018);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.03);
}
function noiseSweep(start,duration=.36,volume=.025){
  const ctx=getSfxContext();if(!ctx||!sfxEnabled)return;
  const length=Math.max(1,Math.floor(ctx.sampleRate*duration));
  const buffer=ctx.createBuffer(1,length,ctx.sampleRate);const data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/length,2);
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=buffer;filter.type='bandpass';filter.frequency.setValueAtTime(1200,start);filter.frequency.exponentialRampToValueAtTime(220,start+duration);filter.Q.value=.7;
  gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(start);src.stop(start+duration+.02);
}
function sfx(kind='tick',index=0){
  if(!sfxEnabled)return;
  const ctx=getSfxContext();if(!ctx)return;const t=ctx.currentTime+.006;
  if(kind==='scene'){noiseSweep(t,.48,.018);oneTone(180,t,.34,'sine',.025,95);}
  else if(kind==='menu'){oneTone(310,t,.12,'triangle',.035,620);oneTone(620,t+.055,.16,'sine',.025,880);}
  else if(kind==='reveal'){oneTone(420,t,.2,'sine',.026,700);}
  else if(kind==='unlock'){
    noiseSweep(t,.72,.036);
    [196,293.66,392,587.33,783.99].forEach((f,i)=>oneTone(f,t+i*.105,.56,'sine',.052,f*1.015));
    oneTone(98,t+.04,.8,'triangle',.04,49);
  }
  else if(kind==='beat')oneTone(92,t,.085,'sine',.028,58);
  else if(kind==='hit'){
    const f=[261.63,329.63,392,523.25][index%4];oneTone(f,t,.24,'triangle',.05,f*1.4);oneTone(f*2,t+.012,.12,'sine',.018,f*2.1);
  }
  else if(kind==='miss')oneTone(125,t,.2,'triangle',.03,75);
  else oneTone(540,t,.09,'sine',.025,680);
}
window.addEventListener('isalek:sfx',e=>sfx(e.detail?.kind,e.detail?.index||0));
sfxButton?.addEventListener('click',async()=>{
  const ctx=getSfxContext();if(!ctx){sfxButton.textContent='SFX UNAVAILABLE';return;}
  try{await ctx.resume();sfxEnabled=!sfxEnabled;sfxButton.classList.toggle('enabled',sfxEnabled);sfxButton.setAttribute('aria-pressed',String(sfxEnabled));
    const label=sfxButton.querySelector('[data-sfx-label]');if(label)label.textContent=sfxEnabled?'SFX ON':'SFX OFF';
    if(sfxEnabled)sfx('menu');
  }catch(e){console.info('SFX unavailable',e);}
});

// A single original digital collectible, for the first ISATIS / SALEK drop.
const relicCanvas=$('#relicCanvas');
let relicStage=null;
try{relicStage=createRelicScene(relicCanvas);}catch(error){console.warn('Relic WebGL fallback is active.',error);$('#relicVisual')?.classList.add('relic-no-webgl');}
const DEMO_ACCESS_CODE='ISATIS-001';
const unlockButton=$('#relicUnlock');
const codeInput=$('#relicCode');
const relicStatus=$('#relicStatus');
const relicVault=$('#relicVault');
const relicVisual=$('#relicVisual');
const relicPanel=$('#relicAccessPanel');
const relicOwnedLabel=$('#relicOwnedLabel');
let relicUnlocked=false;
try{relicUnlocked=localStorage.getItem('isalek-demo-relic-001')==='unlocked';}catch{}
function setRelicUnlocked(unlocked, announce=false){
  relicUnlocked=unlocked;relicStage?.setUnlocked(unlocked);relicVault?.classList.toggle('relic-unlocked',unlocked);
  relicPanel?.classList.toggle('is-unlocked',unlocked);
  if(relicOwnedLabel)relicOwnedLabel.textContent=unlocked?'ACCESS GRANTED / 001':'ACCESS SEALED / 001';
  if(relicStatus){relicStatus.textContent=unlocked?'دروازه باز شد؛ اثر سه‌بعدی آزاد است.':'این اثر قفل است. کد دسترسی محصول را وارد کن.';relicStatus.classList.toggle('status-success',unlocked);}
  const btnLabel=unlockButton?.querySelector('[data-unlock-label]');if(btnLabel)btnLabel.textContent=unlocked?'اثر آزاد شده':'بازکردن قفل';
  if(announce&&unlocked){window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'unlock'}}));
    const toast=$('#relicToast');if(toast){toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),3600);}
    document.body.dataset.sceneTheme='isatis';document.dispatchEvent(new CustomEvent('isalek:scene-change',{detail:{theme:'isatis'}}));
  }
}
setRelicUnlocked(relicUnlocked,false);
unlockButton?.addEventListener('click',()=>{
  if(relicUnlocked){relicStage?.setUnlocked(true);sfx('menu');return;}
  const code=(codeInput?.value||'').trim().toUpperCase().replace(/[\s–—]/g,'-');
  if(code===DEMO_ACCESS_CODE){try{localStorage.setItem('isalek-demo-relic-001','unlocked');}catch{}setRelicUnlocked(true,true);}
  else{if(relicStatus){relicStatus.textContent='کد معتبر نیست. کد آزمایشی را بررسی کن.';relicStatus.classList.remove('status-success');}relicAccessError();window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'miss'}}));}
});
function relicAccessError(){relicPanel?.classList.remove('access-error');void relicPanel?.offsetWidth;relicPanel?.classList.add('access-error');setTimeout(()=>relicPanel?.classList.remove('access-error'),650);}
codeInput?.addEventListener('keydown',e=>{if(e.key==='Enter')unlockButton?.click();});
$('#relicResetDemo')?.addEventListener('click',()=>{try{localStorage.removeItem('isalek-demo-relic-001');}catch{}if(codeInput)codeInput.value='';setRelicUnlocked(false);});

// A small playable rhythm game, not merely a card/teaser.
const beatStart=$('#beatStart'),beatStop=$('#beatStop'),beatPads=$$('.beat-pad'),beatScore=$('#beatScore'),beatCombo=$('#beatCombo'),beatStep=$('#beatStep'),beatState=$('#beatState');
let beatTimer=0,beatRunning=false,beatIndex=0,score=0,combo=0,hitThisBeat=false,beatDeadline=0;
const beatPattern=[0,1,2,3,1,3,2,0,2,1,3,0,1,2,0,3];
function setBeatRunning(value){
  beatRunning=value;beatStart?.classList.toggle('is-running',value);if(beatState)beatState.textContent=value?'LIVE / FOLLOW THE SIGNAL':'READY / 120 BPM';
  if(value){beatIndex=0;score=0;combo=0;updateBeatScore();tickBeat();beatTimer=window.setInterval(tickBeat,60000/120);}
  else{clearInterval(beatTimer);beatTimer=0;beatPads.forEach(p=>p.classList.remove('active','hit','miss'));}
}
function updateBeatScore(){if(beatScore)beatScore.textContent=String(score).padStart(5,'0');if(beatCombo)beatCombo.textContent=`×${combo}`;if(beatStep)beatStep.textContent=`${String((beatIndex%16)+1).padStart(2,'0')} / 16`;}
function tickBeat(){
  if(!beatRunning)return;
  if(beatIndex>0&&!hitThisBeat){combo=0;updateBeatScore();}
  hitThisBeat=false;beatDeadline=performance.now()+480;const lane=beatPattern[beatIndex%beatPattern.length];
  beatPads.forEach((pad,i)=>{pad.classList.toggle('active',i===lane);pad.classList.remove('hit','miss');});
  window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'beat'}}));
  if(beatState)beatState.textContent=`SIGNAL ${String(lane+1).padStart(2,'0')} / HIT THE LIT PAD`;
  beatIndex++;updateBeatScore();
}
function hitBeat(lane){
  if(!beatRunning){window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'hit',index:lane}}));return;}
  const active=beatPattern[(beatIndex-1)%beatPattern.length];
  if(lane===active&&!hitThisBeat&&performance.now()<=beatDeadline){hitThisBeat=true;score+=100+Math.min(200,combo*10);combo++;beatPads[lane]?.classList.add('hit');window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'hit',index:lane}}));}
  else{combo=0;beatPads[lane]?.classList.add('miss');window.dispatchEvent(new CustomEvent('isalek:sfx',{detail:{kind:'miss'}}));}
  updateBeatScore();
}
beatPads.forEach((pad,i)=>pad.addEventListener('click',()=>hitBeat(i)));
beatStart?.addEventListener('click',()=>{if(!beatRunning)setBeatRunning(true);});
beatStop?.addEventListener('click',()=>setBeatRunning(false));
const beatKeys=['a','s','d','f'];document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;const i=beatKeys.indexOf(e.key.toLowerCase());if(i>=0)hitBeat(i);});

// Global sound cues for transitions, hyper-menu movement and scroll reveals.
const hyperMenu = $('#hyperMenu');
const menuObserver = new MutationObserver(()=>{if(hyperMenu?.classList.contains('open'))sfx('menu');});
if(hyperMenu)menuObserver.observe(hyperMenu,{attributes:true,attributeFilter:['class']});
let lastScene='';
const sceneNames={cyan:'SIGNAL / CYAN',violet:'VOID / VIOLET',amber:'EMBER / AMBER',teal:'LIVING / TEAL',isatis:'ISATIS / PERSIAN ENAMEL',persia:'PERSIA / LAPIS',forest:'GARDEN / GREEN',noir:'NOIR / SILVER'};
window.addEventListener('isalek:scene-change',e=>{const name=e.detail?.theme||'';if(!name||name===lastScene)return;lastScene=name;relicStage?.setTheme(name);const readout=$('#sceneReadout');if(readout)readout.textContent=sceneNames[name]||name.toUpperCase();sfx('scene');});
const revealObserver = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('kinetic-visible');if(entry.target.matches('h1,h2,h3,.hero-kicker,.section-kicker'))sfx('reveal');revealObserver.unobserve(entry.target);}}),{threshold:.22,rootMargin:'0px 0px -40px 0px'});
$$('main h1,main h2,main h3,main .hero-kicker').forEach(el=>{el.classList.add('kinetic-type');revealObserver.observe(el);});
window.addEventListener('beforeunload',()=>{clearInterval(beatTimer);menuObserver.disconnect();relicStage?.dispose();});
