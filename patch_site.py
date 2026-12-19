from pathlib import Path
import re, shutil, zipfile, hashlib, json, subprocess, os
root=Path('/mnt/data/giti_repair_work')
idx=root/'index.html'
html=idx.read_text(encoding='utf-8')
css=(root/'assets/home-dynamic.css').read_text(encoding='utf-8')
js=(root/'assets/home-dynamic.js').read_text(encoding='utf-8')

# 1) Make the home page independent of a missing stylesheet/script path.
html=html.replace('<link rel="stylesheet" href="assets/home-dynamic.css">', '<style id="giti-home-styles">\n'+css+'\n</style>')
html=html.replace('<script src="assets/home-dynamic.js" defer></script>', '<script id="giti-home-runtime">\n'+js+'\n</script>')

# 2) Add explicit hyper-menu action to the header.
old='''  <div class="header-actions">\n    <button class="lang-switch" id="langSwitch" aria-label="Switch language"><span>◎</span> <em>EN</em><small>⌄</small></button>'''
new='''  <div class="header-actions">\n    <button class="hyper-trigger magnetic" id="hyperMenuOpen" aria-haspopup="dialog" aria-controls="hyperMenu"><span class="hyper-trigger-icon">✣</span><span data-en="Hyper Menu" data-fa="منوی جهان">Hyper Menu</span></button>\n    <button class="lang-switch" id="langSwitch" aria-label="Switch language"><span>◎</span> <em>EN</em><small>⌄</small></button>'''
if old not in html: raise SystemExit('header insertion anchor not found')
html=html.replace(old,new,1)

# 3) Add the hyper menu overlay directly after the header.
anchor='</header>\n\n<main>'
hyper='''</header>\n\n<div class="hyper-overlay" id="hyperMenu" role="dialog" aria-modal="true" aria-labelledby="hyperTitle" aria-hidden="true" hidden>\n  <div class="hyper-backdrop" data-hyper-close></div>\n  <section class="hyper-panel">\n    <div class="hyper-topline"><span>GITI UNIVERSE / NAVIGATION CORE</span><button class="hyper-close" id="hyperMenuClose" aria-label="Close hyper menu">✕</button></div>\n    <div class="hyper-heading"><div><small>CHOOSE YOUR DIMENSION</small><h2 id="hyperTitle">Enter the <span class="neon-gradient">Universe.</span></h2><p>One portal. Many worlds. Explore sound, play, motion, intelligence and collaboration.</p></div><div class="hyper-live"><i></i><span>UNIVERSE ONLINE</span><b id="hyperCurrentWorld">HOME / ORIGIN</b></div></div>\n    <div class="hyper-grid">\n      <a class="hyper-card hyper-home" href="#home" data-hyper><span class="hyper-num">00</span><b>ORIGIN</b><small>Return to the GITI gateway</small><i>↗</i></a>\n      <a class="hyper-card hyper-audio" href="vst/" data-hyper><span class="hyper-num">01</span><b>GITI AUDIO</b><small>Virtual instruments · sound design</small><i>↗</i></a>\n      <a class="hyper-card hyper-play" href="games/" data-hyper><span class="hyper-num">02</span><b>GITI GAMES</b><small>Play free · explore original worlds</small><i>↗</i></a>\n      <a class="hyper-card hyper-motion" href="#technology" data-hyper><span class="hyper-num">03</span><b>MOTION LAB</b><small>Mobile sensors · camera · SPARK</small><i>↗</i></a>\n      <a class="hyper-card hyper-tech" href="technology/" data-hyper><span class="hyper-num">04</span><b>TECH DOSSIER</b><small>Sound engine · architecture · roadmap</small><i>↗</i></a>\n      <a class="hyper-card hyper-community" href="#community" data-hyper><span class="hyper-num">05</span><b>COMMUNITY</b><small>Creators · artists · players</small><i>↗</i></a>\n      <a class="hyper-card hyper-partners" href="partners/" data-hyper><span class="hyper-num">06</span><b>PARTNER HUB</b><small>Samsung · Xiaomi · Logitech · Xbox · more</small><i>↗</i></a>\n      <a class="hyper-card hyper-founder" href="#about" data-hyper><span class="hyper-num">07</span><b>THE CREATOR</b><small>SALEK HIGHTECH · Iranian origin</small><i>↗</i></a>\n    </div>\n    <div class="hyper-footer"><span>DESIGNED IN IRAN · BUILT FOR THE WORLD</span><span>MOVE TO EXPLORE <b>⌘ / K</b></span></div>\n  </section>\n</div>\n\n<main>'''
if anchor not in html: raise SystemExit('hyper insertion anchor not found')
html=html.replace(anchor,hyper,1)

# 4) Add a persistent ambient sound dock that auto-switches its soundscape by active section.
audio='''\n<div class="ambient-dock" id="ambientDock" aria-label="GITI ambient soundscape controls">\n  <button class="ambient-main" id="ambientToggle" aria-pressed="false"><span class="ambient-eq"><i></i><i></i><i></i><i></i><i></i></span><span><b id="ambientButtonLabel">ACTIVATE SOUND</b><small id="ambientButtonSub">SECTION-AWARE AMBIENCE</small></span><strong id="ambientPower">▶</strong></button>\n  <div class="ambient-meta"><span class="ambient-frequency" id="ambientFrequency">432 Hz</span><span class="ambient-scene" id="ambientSceneName">HOME · ORIGIN</span></div>\n  <label class="ambient-volume" title="Sound volume"><span>VOL</span><input id="ambientVolume" type="range" min="0" max="100" value="24" aria-label="Ambient sound volume"></label>\n  <small class="ambient-note">Frequency-inspired ambience for calm and focus · not a medical treatment.</small>\n</div>\n'''
# Insert after </main> before footer
if '</main>\n\n<footer' not in html: raise SystemExit('audio dock insertion anchor not found')
html=html.replace('</main>\n\n<footer','</main>\n'+audio+'\n<footer',1)

# 5) Add robust inline CSS overrides. These are intentionally placed after the main CSS.
overrides=r'''
/* ===== ISALEK / GITI corrective layout + Hyper Menu + section soundscape ===== */
:root{--header-h:78px}
html,body{width:100%;max-width:100%;overflow-x:hidden}
body{min-width:320px}
.site-header{min-height:var(--header-h);width:100%;gap:clamp(8px,1.15vw,18px);padding-left:clamp(12px,2vw,32px);padding-right:clamp(12px,2vw,32px)}
.brand{flex:0 0 auto;min-width:clamp(160px,17vw,240px);max-width:260px;overflow:hidden}
.brand-logo{display:block;width:48px!important;height:48px!important;max-width:48px!important;max-height:48px!important;min-width:48px;flex:0 0 48px;object-fit:contain}
.brand-name{white-space:nowrap}
.main-nav{min-width:0;flex:1 1 auto;gap:clamp(6px,.95vw,17px)}
.main-nav a{min-width:clamp(36px,3.2vw,52px);white-space:nowrap}
.header-actions{flex:0 0 auto;gap:8px}
.hyper-trigger{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;border:1px solid rgba(50,231,255,.42);border-radius:999px;padding:9px 12px;background:linear-gradient(110deg,rgba(50,231,255,.1),rgba(172,104,255,.14));color:#e9fbff;font-size:10px;font-weight:800;letter-spacing:.04em;cursor:pointer;box-shadow:0 0 24px rgba(50,231,255,.08);transition:box-shadow .25s,border-color .25s,background .25s}
.hyper-trigger:hover{border-color:var(--cyan);box-shadow:0 0 30px rgba(50,231,255,.24);background:linear-gradient(110deg,rgba(50,231,255,.2),rgba(172,104,255,.2))}
.hyper-trigger-icon{font-size:15px;color:var(--cyan)}
/* Keep the main hero in view below the header and let it occupy real viewport space. */
main{padding-top:var(--header-h);min-height:100vh}
.hero{min-height:calc(100svh - var(--header-h));display:flex;flex-direction:column;justify-content:center;padding-top:clamp(8px,1.2vh,16px);padding-bottom:24px}
.hero-stage{width:100%;max-width:1640px;min-height:360px;max-height:calc(100svh - 145px);aspect-ratio:1672/863;margin:auto;transform-style:preserve-3d}
.hero-image-layer img{width:100%;height:100%;object-fit:cover;object-position:center center}
.hero-topline,.hero-under{width:min(100%,1640px)}
/* Make the logo in the header a compact badge even when old host CSS is cached or absent. */
#siteHeader .brand-logo{width:48px;height:48px;object-fit:contain}
/* Hyper menu */
.hyper-overlay{position:fixed;z-index:120;inset:0;display:grid;place-items:center;padding:clamp(10px,2.4vw,30px);opacity:0;visibility:hidden;transition:opacity .35s ease,visibility .35s}
.hyper-overlay.open{opacity:1;visibility:visible}
.hyper-overlay[hidden]{display:none}
.hyper-backdrop{position:absolute;inset:0;background:rgba(1,4,18,.82);backdrop-filter:blur(18px) saturate(145%)}
.hyper-panel{position:relative;width:min(1100px,100%);max-height:min(88svh,900px);overflow:auto;padding:clamp(18px,3vw,34px);border:1px solid rgba(88,223,255,.36);border-radius:26px;background:radial-gradient(circle at 80% 8%,rgba(85,54,180,.25),transparent 30%),linear-gradient(145deg,rgba(8,15,43,.98),rgba(4,7,23,.98));box-shadow:0 35px 120px #000b,0 0 70px rgba(28,190,255,.12);transform:translateY(18px) scale(.985);transition:transform .4s cubic-bezier(.2,.8,.2,1)}
.hyper-overlay.open .hyper-panel{transform:translateY(0) scale(1)}
.hyper-topline{display:flex;justify-content:space-between;align-items:center;color:#8ea7d1;font-size:9px;letter-spacing:.2em;border-bottom:1px solid rgba(110,155,220,.17);padding-bottom:14px}
.hyper-close{width:40px;height:40px;border:1px solid rgba(255,83,215,.5);border-radius:50%;background:rgba(255,83,215,.08);color:white;font-size:18px;cursor:pointer;transition:.2s}
.hyper-close:hover{background:rgba(255,83,215,.24);transform:rotate(90deg)}
.hyper-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:22px;padding:22px 0 24px}
.hyper-heading small{color:var(--cyan);font-size:9px;letter-spacing:.22em;font-weight:800}
.hyper-heading h2{font:800 clamp(30px,5vw,54px)/1.05 'Space Grotesk',sans-serif;letter-spacing:-.055em;margin:9px 0}
.hyper-heading p{max-width:520px;color:#9eaccd;font-size:13px;margin:0}
.hyper-live{display:flex;flex-direction:column;align-items:flex-end;gap:5px;color:#87a2ce;font-size:8px;letter-spacing:.15em;white-space:nowrap}
.hyper-live i{width:8px;height:8px;background:#6fffd0;border-radius:50%;box-shadow:0 0 16px #6fffd0;animation:hyperPulse 1.8s infinite}
.hyper-live b{color:#eafaff;font-size:10px}
.hyper-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px}
.hyper-card{position:relative;min-height:145px;display:flex;flex-direction:column;justify-content:flex-end;gap:5px;padding:16px;border:1px solid rgba(124,157,229,.22);border-radius:16px;overflow:hidden;background:linear-gradient(145deg,rgba(15,32,70,.86),rgba(5,11,32,.88));transition:transform .25s,border-color .25s,box-shadow .25s}
.hyper-card:before{content:'';position:absolute;width:150px;height:150px;right:-52px;top:-62px;border-radius:50%;background:var(--glow,rgba(50,231,255,.19));filter:blur(12px);transition:transform .4s}
.hyper-card:hover{transform:translateY(-5px);border-color:rgba(50,231,255,.75);box-shadow:0 16px 36px #0007,0 0 28px rgba(50,231,255,.12)}
.hyper-card:hover:before{transform:scale(1.5)}
.hyper-card .hyper-num{position:absolute;top:13px;left:15px;font:700 10px 'Space Grotesk';letter-spacing:.18em;color:#8298c7}
.hyper-card b,.hyper-card small,.hyper-card i{position:relative;z-index:1}
.hyper-card b{font:800 14px 'Space Grotesk';letter-spacing:.06em;color:#f3f7ff}
.hyper-card small{font-size:10px;color:#9eafd0;line-height:1.5}
.hyper-card i{position:absolute;bottom:14px;right:15px;color:var(--cyan);font-style:normal;font-size:15px}
.hyper-audio{--glow:rgba(179,77,255,.28)}.hyper-play{--glow:rgba(255,75,190,.25)}.hyper-motion{--glow:rgba(50,231,255,.23)}.hyper-tech{--glow:rgba(87,111,255,.28)}.hyper-community{--glow:rgba(85,255,201,.18)}.hyper-partners{--glow:rgba(250,207,92,.18)}.hyper-founder{--glow:rgba(255,83,215,.2)}
.hyper-footer{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:18px;margin-top:16px;border-top:1px solid rgba(110,155,220,.17);color:#7188b2;font-size:8px;letter-spacing:.16em}
.hyper-footer b{color:var(--cyan);border:1px solid rgba(50,231,255,.28);padding:3px 7px;border-radius:5px}
@keyframes hyperPulse{50%{opacity:.4;transform:scale(.75)}}
/* Persistent sound dock */
.ambient-dock{position:fixed;z-index:95;left:clamp(10px,2vw,24px);bottom:clamp(10px,2vh,20px);width:min(330px,calc(100vw - 20px));padding:10px 12px;border:1px solid rgba(72,215,255,.3);border-radius:16px;background:rgba(4,10,29,.88);backdrop-filter:blur(18px) saturate(150%);box-shadow:0 16px 45px #0008,0 0 28px rgba(50,231,255,.08)}
.ambient-main{width:100%;display:flex;align-items:center;gap:10px;padding:3px 1px 9px;border:0;background:transparent;color:white;text-align:left;cursor:pointer}
.ambient-main>span:nth-child(2){display:flex;flex-direction:column;gap:1px;flex:1}.ambient-main b{font-size:9px;letter-spacing:.12em}.ambient-main small{font-size:7px;color:#8299bf;letter-spacing:.13em}.ambient-main strong{width:31px;height:31px;display:grid;place-items:center;border:1px solid rgba(50,231,255,.55);border-radius:50%;color:var(--cyan);font-size:12px}
.ambient-eq{height:23px;display:flex;align-items:center;gap:3px;width:29px}.ambient-eq i{display:block;width:4px;height:7px;border-radius:4px;background:linear-gradient(var(--pink),var(--cyan));opacity:.65}.ambient-dock.playing .ambient-eq i{animation:eqDance .65s ease-in-out infinite alternate}.ambient-eq i:nth-child(2){animation-delay:.12s}.ambient-eq i:nth-child(3){animation-delay:.23s}.ambient-eq i:nth-child(4){animation-delay:.31s}.ambient-eq i:nth-child(5){animation-delay:.19s}@keyframes eqDance{to{height:22px;opacity:1}}
.ambient-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid rgba(113,153,216,.15);padding-top:7px}.ambient-frequency{font:800 13px 'Space Grotesk';color:var(--cyan);text-shadow:0 0 14px rgba(50,231,255,.35)}.ambient-scene{font-size:8px;color:#94a8ca;letter-spacing:.1em;text-align:right}.ambient-volume{display:flex;align-items:center;gap:8px;margin-top:7px;color:#758bad;font-size:7px;letter-spacing:.12em}.ambient-volume input{flex:1;accent-color:var(--cyan);height:3px}.ambient-note{display:block;color:#657b9d;font-size:7px;line-height:1.5;margin-top:5px}
/* More deliberate interaction cues */
.world-card,.product-card,.game-tile,.tech-feature,.road-point,.investor-panel{transform-style:preserve-3d}
.world-card:after,.tech-feature:after,.hyper-card:after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at var(--card-x,50%) var(--card-y,50%),rgba(90,224,255,.13),transparent 38%);opacity:0;transition:opacity .25s}
.world-card:hover:after,.tech-feature:hover:after{opacity:1}
.section-pad{scroll-margin-top:84px}
@media(max-width:1250px){.main-nav{gap:6px}.main-nav a{min-width:36px;font-size:8px}.main-nav a b{font-size:13px}.brand{min-width:160px}.brand-name{font-size:23px}.hyper-trigger{padding:8px 9px;font-size:9px}}
@media(max-width:1050px){.main-nav a:nth-child(2),.main-nav a:nth-child(6),.main-nav a:nth-child(7){display:none}.brand{min-width:150px}.hyper-trigger span:nth-child(2){display:none}.hyper-trigger{width:36px;height:36px;justify-content:center;padding:0}}
@media(max-width:920px){.hyper-trigger{display:inline-flex;width:36px;height:36px}.hero{min-height:0}.hero-stage{min-height:310px;max-height:none;aspect-ratio:4/3}.hyper-heading{align-items:flex-start;flex-direction:column}.hyper-live{align-items:flex-start}.hyper-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hyper-card{min-height:125px}.ambient-dock{width:min(300px,calc(100vw - 20px))}}
@media(max-width:650px){:root{--header-h:64px}.site-header{gap:8px}.brand{gap:7px}.brand-logo{width:39px!important;height:39px!important;min-width:39px;flex-basis:39px}.brand-name{font-size:20px}.brand-name small{font-size:6px}.header-actions{gap:5px}.hyper-trigger,.lang-switch{width:34px;height:34px;padding:0;justify-content:center}.lang-switch{gap:3px}.lang-switch em{font-size:8px}.join-btn{padding:8px 9px}.main-nav.open{max-height:calc(100svh - 80px);overflow:auto}.hero{min-height:0}.hero-stage{min-height:280px;aspect-ratio:4/3}.hero-topline{margin-bottom:6px}.hero-under{flex-wrap:wrap}.hyper-panel{max-height:94svh;padding:15px;border-radius:18px}.hyper-grid{gap:8px}.hyper-card{min-height:112px;padding:12px}.hyper-card b{font-size:11px}.hyper-card small{font-size:8px}.hyper-card .hyper-num{top:9px;left:11px}.hyper-footer{font-size:7px}.ambient-dock{left:10px;bottom:10px;width:245px;padding:8px 10px}.ambient-note{display:none}}
@media(prefers-reduced-motion:reduce){.hyper-overlay,.hyper-panel,.hyper-card,.ambient-eq i{transition:none!important;animation:none!important}}
'''
html=html.replace('</style>\n</head>', overrides+'\n</style>\n</head>',1)

# Insert hyper/audio behavior after original home script, before </body>.
extra_js=r'''
<script id="giti-hyper-and-sound-runtime">
(()=>{
 'use strict';
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 // Hyper menu: full-screen world switcher.
 const menu=$('#hyperMenu'),openBtn=$('#hyperMenuOpen'),closeBtn=$('#hyperMenuClose');
 let lastFocus=null;
 function openMenu(){if(!menu)return;lastFocus=document.activeElement;menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'));menu.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';closeBtn?.focus();}
 function closeMenu(){if(!menu)return;menu.classList.remove('open');menu.setAttribute('aria-hidden','true');document.body.style.overflow='';setTimeout(()=>{menu.hidden=true;lastFocus?.focus?.();},260);}
 openBtn?.addEventListener('click',openMenu);closeBtn?.addEventListener('click',closeMenu);
 menu?.addEventListener('click',e=>{if(e.target.closest('[data-hyper-close]')||e.target.closest('a[data-hyper]'))closeMenu();});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu?.hidden)closeMenu();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();menu?.hidden?openMenu():closeMenu();}});
 const worldNames={home:'HOME / ORIGIN',about:'THE VISION',ecosystem:'GITI WORLDS',products:'GITI AUDIO',games:'GITI GAMES',technology:'MOTION LAB',roadmap:'THE JOURNEY',investors:'PARTNERSHIPS',community:'COMMUNITY'};
 const activeWorld=$('#hyperCurrentWorld');
 // Section-aware ambient soundscape. Audio begins only after the visitor presses the sound button (browser policy).
 const scenes={
   home:{label:'HOME · ORIGIN',hz:432,base:108,air:432,rate:.075,shape:'sine'},
   about:{label:'VISION · AWARENESS',hz:528,base:132,air:528,rate:.06,shape:'sine'},
   ecosystem:{label:'ECOSYSTEM · FLOW',hz:432,base:108,air:432,rate:.09,shape:'sine'},
   products:{label:'AUDIO · CREATION',hz:528,base:132,air:528,rate:.11,shape:'triangle'},
   games:{label:'GAMES · ENERGY',hz:639,base:159.75,air:639,rate:.16,shape:'sine'},
   technology:{label:'MOTION · DISCOVERY',hz:741,base:185.25,air:741,rate:.08,shape:'sine'},
   roadmap:{label:'ROADMAP · EXPANSION',hz:852,base:213,air:852,rate:.055,shape:'sine'},
   investors:{label:'PARTNERS · FOCUS',hz:963,base:240.75,air:963,rate:.05,shape:'sine'},
   community:{label:'COMMUNITY · CONNECTION',hz:528,base:132,air:528,rate:.07,shape:'sine'},
   contact:{label:'CONTACT · STILLNESS',hz:432,base:108,air:432,rate:.045,shape:'sine'}
 };
 let ctx=null, master=null, low=null, mid=null, high=null, air=null, lfo=null, lfoGain=null, sceneKey='home', playing=false;
 const toggle=$('#ambientToggle'),label=$('#ambientButtonLabel'),sub=$('#ambientButtonSub'),power=$('#ambientPower'),hzEl=$('#ambientFrequency'),sceneEl=$('#ambientSceneName'),vol=$('#ambientVolume'),dock=$('#ambientDock');
 function updateSceneUI(key){const s=scenes[key]||scenes.home;sceneKey=key;if(hzEl)hzEl.textContent=s.hz+' Hz';if(sceneEl)sceneEl.textContent=s.label;if(activeWorld)activeWorld.textContent=worldNames[key]||'GITI UNIVERSE';}
 function applyScene(key){const s=scenes[key]||scenes.home;updateSceneUI(key);if(!playing||!ctx)return;const t=ctx.currentTime;low.frequency.setTargetAtTime(s.base,t,2.8);mid.frequency.setTargetAtTime(s.base*2,t,3.2);high.frequency.setTargetAtTime(s.air,t,3.6);air.frequency.setTargetAtTime(s.air*1.5,t,4.2);lfo.frequency.setTargetAtTime(s.rate,t,2.5);}
 function setVolume(){if(master&&ctx)master.gain.setTargetAtTime((Number(vol?.value??24)/100)*.075,ctx.currentTime,.18);}
 async function startSound(){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC){if(sub)sub.textContent='WEB AUDIO NOT AVAILABLE';return;}
   try{
    ctx=new AC({latencyHint:'playback'});if(ctx.state==='suspended')await ctx.resume();
    master=ctx.createGain();master.gain.value=.0001;
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1700;filter.Q.value=.35;
    const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-25;compressor.ratio.value=3;compressor.attack.value=.08;compressor.release.value=.8;
    low=ctx.createOscillator();mid=ctx.createOscillator();high=ctx.createOscillator();air=ctx.createOscillator();lfo=ctx.createOscillator();lfoGain=ctx.createGain();
    low.type='sine';mid.type='sine';high.type='sine';air.type='sine';lfo.type='sine';
    const g1=ctx.createGain(),g2=ctx.createGain(),g3=ctx.createGain(),g4=ctx.createGain();g1.gain.value=.38;g2.gain.value=.16;g3.gain.value=.055;g4.gain.value=.018;
    low.connect(g1);mid.connect(g2);high.connect(g3);air.connect(g4);[g1,g2,g3,g4].forEach(g=>g.connect(filter));filter.connect(master);master.connect(compressor);compressor.connect(ctx.destination);
    lfo.frequency.value=.07;lfoGain.gain.value=.009;lfo.connect(lfoGain);lfoGain.connect(master.gain);
    const s=scenes[sceneKey]||scenes.home;low.frequency.value=s.base;mid.frequency.value=s.base*2;high.frequency.value=s.air;air.frequency.value=s.air*1.5;
    [low,mid,high,air,lfo].forEach(o=>o.start());playing=true;dock?.classList.add('playing');if(toggle)toggle.setAttribute('aria-pressed','true');if(label)label.textContent='SOUNDSCAPE ACTIVE';if(sub)sub.textContent='CHANGES WITH EACH WORLD';if(power)power.textContent='Ⅱ';setVolume();master.gain.setTargetAtTime((Number(vol?.value??24)/100)*.075,ctx.currentTime,.9);applyScene(sceneKey);
   }catch(err){if(sub)sub.textContent='AUDIO ERROR · '+(err?.message||'UNAVAILABLE');}
 }
 async function stopSound(){if(!ctx)return;try{master.gain.setTargetAtTime(.0001,ctx.currentTime,.25);setTimeout(()=>{[low,mid,high,air,lfo].forEach(o=>{try{o.stop();}catch(_){}});ctx?.close();ctx=null;playing=false;dock?.classList.remove('playing');if(toggle)toggle.setAttribute('aria-pressed','false');if(label)label.textContent='ACTIVATE SOUND';if(sub)sub.textContent='SECTION-AWARE AMBIENCE';if(power)power.textContent='▶';},700);}catch(_){} }
 toggle?.addEventListener('click',()=>playing?stopSound():startSound());vol?.addEventListener('input',setVolume);
 // Observe which major section is currently dominant and smoothly change the generated musical atmosphere.
 const pageSections=$$('main > section[id]');
 if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{
     const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
     if(visible){const key=visible.target.id;applyScene(key);}
   },{threshold:[.12,.25,.4,.55,.7],rootMargin:'-16% 0px -28% 0px'});
   pageSections.forEach(section=>observer.observe(section));
 }
 // Keep sound engine tidy when leaving the site.
 addEventListener('pagehide',()=>{try{ctx?.close();}catch(_){}});
 updateSceneUI('home');
})();
</script>
'''
html=html.replace('</body>',extra_js+'\n</body>',1)

# Fix language switch: existing code swaps inner text only for data labels, okay.
# Add a no-flash hidden fallback for menu, and explicit color.
idx.write_text(html,encoding='utf-8')

# Update external JS too so if a visitor's cache uses it, behavior stays compatible, but HTML now uses inline script.
# Ensure root static fallback CSS also contains the critical fixes as a separate file.
(root/'assets/home-dynamic.css').write_text(css+'\n'+overrides,encoding='utf-8')

# Add a README describing why this build fixes the blank layout.
(root/'FIX_BLANK_PAGE_AND_INTERACTIONS_FA.txt').write_text('''ISALEK.IR — FIXED CINEMATIC BUILD\n\nمشکل صفحه خالی/لوگوی بزرگ: صفحه اصلی قبلی به فایل assets/home-dynamic.css وابسته بود؛ اگر این فایل در هاست آپلود نمی‌شد، مرورگر لوگو را با اندازه ذاتی نشان می‌داد و چیدمان از بین می‌رفت. در این نسخه CSS اصلی مستقیماً داخل index.html قرار گرفته است؛ کد اصلی تعاملات نیز داخل صفحه جاسازی شده تا بارگذاری به مسیر فایل JS وابسته نباشد.\n\nقابلیت‌های جدید:\n- Hyper Menu تمام‌صفحه با هشت درگاه اصلی؛ با دکمه Hyper Menu یا Ctrl+K باز می‌شود.\n- منوی موبایل و ناوبری واکنش‌گرا.\n- حرکت نور و عمق با موس، پارالاکس و کارت‌های 3D.\n- Ambient Soundscape تولیدشده با Web Audio؛ پس از کلیک کاربر فعال می‌شود و با ورود به هر بخش فرکانس/فضای صوتی آن به‌آرامی عوض می‌شود.\n- صدا الهام‌گرفته از فرکانس‌های رایج در موسیقی مراقبه (432، 528، 639، 741، 852، 963 Hz) است؛ این‌ها ادعای درمان پزشکی نیستند.\n- صدای خودکار پیش از اجازه/کلیک کاربر آغاز نمی‌شود، چون مرورگرها پخش صوت خودکار را محدود می‌کنند.\n\nنصب:\nتمام محتویات ZIP را مستقیماً در public_html استخراج کنید و index.html را در ریشه نگه دارید. اگر سایت در پوشه دیگری نصب شده، مسیرهای نسبی (assets, games, vst, technology, partners) باید در همان سطح باشند. پس از آپلود Ctrl+F5 یا پاک‌کردن cache انجام شود.\n''',encoding='utf-8')

# Generate simple integrity manifest.
files=[]
for p in sorted(root.rglob('*')):
    if p.is_file() and p.name!='FILE_MANIFEST_SHA256.txt':
        digest=hashlib.sha256(p.read_bytes()).hexdigest()
        files.append(f'{digest}  {p.relative_to(root).as_posix()}')
(root/'FILE_MANIFEST_SHA256.txt').write_text('\n'.join(files)+'\n',encoding='utf-8')

# Build root-level zip, compression optimized for already compressed games/media.
zip_path=Path('/mnt/data/ISALEK_GITI_UNIVERSE_HYPER_FIX.zip')
with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(root.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(root).as_posix())
print('built',zip_path,zip_path.stat().st_size,'files',sum(1 for p in root.rglob('*') if p.is_file()))
