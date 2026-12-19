(() => {
  'use strict';
  document.body.classList.add('motion-ready');
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const toast = (msg) => { const el=$('#toast'); if(!el) return; el.textContent=msg; el.classList.add('show'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'),2600); };

  // Header / mobile nav
  const header=$('#siteHeader'), nav=$('#mainNav'), mobile=$('#mobileToggle');
  mobile?.addEventListener('click',()=>{
    const open=nav.classList.toggle('open');
    mobile.setAttribute('aria-expanded',String(open));
  });
  $$('#mainNav a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');mobile?.setAttribute('aria-expanded','false')}));
  const navLinks=$$('#mainNav a');
  const sections=navLinks.map(a=>$(a.getAttribute('href'))).filter(Boolean);
  if('IntersectionObserver' in window){
    const navObserver=new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){navLinks.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id));}});
    },{rootMargin:'-35% 0px -55% 0px'});
    sections.forEach(s=>navObserver.observe(s));
  }

  // Language switch: content uses authored English/Persian labels, default is English.
  let language='en';
  $('#langSwitch')?.addEventListener('click',()=>{
    language=language==='en'?'fa':'en';
    document.documentElement.lang=language;
    document.documentElement.dir=language==='fa'?'rtl':'ltr';
    document.body.classList.toggle('fa',language==='fa');
    $$('[data-en][data-fa]').forEach(el=>el.textContent=el.dataset[language]);
    $('#langSwitch em').textContent=language.toUpperCase();
    toast(language==='fa'?'زبان فارسی':'English');
  });

  // Pointer field, cursor glow, hero parallax
  let pointer={x:innerWidth*.5,y:innerHeight*.35};
  const stage=$('#heroStage'), imageLayer=$('#heroImageLayer'), reticle=$('#motionReticle');
  let device={x:0,y:0,z:0}, lastScroll=0, ticking=false;
  function updatePointer(e){
    pointer.x=e.clientX; pointer.y=e.clientY;
    root.style.setProperty('--mx',pointer.x+'px');root.style.setProperty('--my',pointer.y+'px');
    if(stage && imageLayer){
      const rect=stage.getBoundingClientRect();
      const nx=(e.clientX-rect.left)/rect.width-.5, ny=(e.clientY-rect.top)/rect.height-.5;
      stage.style.setProperty('--px',(-nx*15).toFixed(2));
      stage.style.setProperty('--py',(-ny*12).toFixed(2));
      stage.style.setProperty('--pointer-x',(nx*100+50)+'%');
      stage.style.setProperty('--pointer-y',(ny*100+50)+'%');
    }
    const lab=$('#motionPlayfield');
    if(lab && !coarse){
      const r=lab.getBoundingClientRect();
      const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
      const y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
      setReticle(x,y);
    }
  }
  if(!coarse) window.addEventListener('pointermove',updatePointer,{passive:true});
  function setReticle(x,y){
    if(!reticle)return;
    reticle.style.left=(x*100)+'%';reticle.style.top=(y*100)+'%';
    $('#motionX').textContent=((x-.5)*2).toFixed(2);
    $('#motionY').textContent=((.5-y)*2).toFixed(2);
  }

  // 3D magnetic cards. No transform is applied to links with a nested button.
  if(!reduced && !coarse){
    $$('.tilt-card').forEach(card=>{
      card.addEventListener('pointermove',e=>{
        const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        card.style.transform=`perspective(900px) rotateX(${(-y*5).toFixed(2)}deg) rotateY(${(x*7).toFixed(2)}deg) translateY(-3px)`;
        card.style.setProperty('--card-x',(x*100+50)+'%');card.style.setProperty('--card-y',(y*100+50)+'%');
      });
      card.addEventListener('pointerleave',()=>{card.style.transform='';});
    });
    $$('.magnetic').forEach(el=>{
      el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.transform=`translate(${((e.clientX-r.left-r.width/2)*.09).toFixed(1)}px,${((e.clientY-r.top-r.height/2)*.12).toFixed(1)}px)`;});
      el.addEventListener('pointerleave',()=>el.style.transform='');
    });
  }

  // Scroll transforms: progress, hero depth and subtle section movement
  function onScroll(){
    if(ticking)return;ticking=true;
    requestAnimationFrame(()=>{
      const sy=window.scrollY, max=document.documentElement.scrollHeight-innerHeight;
      const progress=max>0?sy/max:0;
      root.style.setProperty('--scroll',progress.toFixed(4));
      $('.scroll-progress span').style.width=(progress*100)+'%';
      header?.classList.toggle('scrolled',sy>24);
      if(stage){
        const r=stage.getBoundingClientRect();
        const p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
        stage.style.setProperty('--stage-scroll',p);
        if(imageLayer) imageLayer.style.filter=`saturate(${1+p*.12}) brightness(${1-p*.12})`;
      }
      ticking=false;
    });
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  // Reveal-on-entry
  if('IntersectionObserver' in window){
    const revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');revealObserver.unobserve(e.target);}});
    },{threshold:.12,rootMargin:'0px 0px -4% 0px'});
    $$('.reveal').forEach(el=>revealObserver.observe(el));
  }else{$$('.reveal').forEach(el=>el.classList.add('in-view'));}

  // Star network and hero particles
  function initCanvas(canvas,mode){
    if(!canvas)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    let w=0,h=0,dpr=1,points=[];
    const resize=()=>{
      const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,1.6);
      w=Math.max(1,r.width);h=Math.max(1,r.height);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const count=Math.max(28,Math.min(105,Math.floor(w*h/(mode==='hero'?12000:18000))));
      points=Array.from({length:count},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.16,vy:(Math.random()-.5)*.16,r:Math.random()*1.5+.3,a:Math.random()*.65+.15}));
    };
    resize();addEventListener('resize',resize,{passive:true});
    let id=0;
    const draw=()=>{
      ctx.clearRect(0,0,w,h);
      const rect=canvas.getBoundingClientRect();
      const mx=pointer.x-rect.left,my=pointer.y-rect.top;
      for(let i=0;i<points.length;i++){
        const p=points[i];
        if(!reduced){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;}
        const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);
        if(mode==='hero'&&d<125){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(mx,my);ctx.strokeStyle=`rgba(58,225,255,${(1-d/125)*.22})`;ctx.lineWidth=.65;ctx.stroke();}
        if(mode==='stars'){
          for(let j=i+1;j<points.length;j++){const q=points[j],dd=Math.hypot(p.x-q.x,p.y-q.y);if(dd<95){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=`rgba(87,140,255,${(1-dd/95)*.13})`;ctx.lineWidth=.5;ctx.stroke();}}
        }
        ctx.beginPath();ctx.arc(p.x,p.y,p.r+(d<85?.8:0),0,Math.PI*2);ctx.fillStyle=`rgba(${mode==='hero'?'117,238,255':'144,173,255'},${p.a+(d<100?.25:0)})`;ctx.fill();
      }
      if(!reduced) id=requestAnimationFrame(draw);
    };
    draw();
    return ()=>cancelAnimationFrame(id);
  }
  initCanvas($('#starfield'),'stars');initCanvas($('#heroParticles'),'hero');

  // Device orientation: request only after a button press (iOS permission model).
  let orientationEnabled=false;
  async function enableMotion(){
    const status=$('#motionStatus');
    try{
      if(typeof DeviceOrientationEvent==='undefined'){status.textContent='This device/browser does not expose orientation sensors.';toast('Motion sensor unavailable');return;}
      if(typeof DeviceOrientationEvent.requestPermission==='function'){
        const permission=await DeviceOrientationEvent.requestPermission();
        if(permission!=='granted'){status.textContent='Motion permission was not granted.';return;}
      }
      addEventListener('deviceorientation',onOrientation,{passive:true});
      orientationEnabled=true;
      status.textContent='Motion sensor active. Tilt your phone gently to move the GITI reticle.';
      $('#motionPermission span:last-child').textContent='Motion active';
      toast('Device motion enabled');
    }catch(err){status.textContent='Could not enable motion: '+(err?.message||'permission error');}
  }
  function onOrientation(e){
    if(e.gamma==null||e.beta==null)return;
    device.x=Math.max(-1,Math.min(1,e.gamma/35));
    device.y=Math.max(-1,Math.min(1,(e.beta-35)/45));
    device.z=Math.max(-1,Math.min(1,(e.alpha||0)/180));
    root.style.setProperty('--device-x',(device.x*100).toFixed(1));
    root.style.setProperty('--device-y',(device.y*100).toFixed(1));
    const x=(device.x+1)/2,y=(device.y+1)/2;setReticle(x,y);
    $('#motionZ').textContent=device.z.toFixed(2);
  }
  $('#motionEnable')?.addEventListener('click',enableMotion);
  $('#motionPermission')?.addEventListener('click',enableMotion);

  // Camera preview, local only. No upload and no landmark inference claim.
  let cameraStream=null;
  const camButton=$('#camEnable'), video=$('#cameraPreview'), camOverlay=$('#cameraOverlay'), playfield=$('#motionPlayfield');
  camButton?.addEventListener('click',async()=>{
    const status=$('#cameraStatus');
    if(cameraStream){
      cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;
      video.srcObject=null;video.hidden=true;camOverlay.hidden=true;playfield.classList.remove('camera-on');
      camButton.innerHTML='TRY CAMERA INPUT <b>◎</b>';status.textContent='Camera preview stopped.';return;
    }
    if(!navigator.mediaDevices?.getUserMedia){status.textContent='Camera access requires HTTPS and a supported browser.';return;}
    try{
      cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
      video.srcObject=cameraStream;video.hidden=false;camOverlay.hidden=false;playfield.classList.add('camera-on');
      await video.play();camButton.innerHTML='STOP CAMERA <b>×</b>';
      status.textContent='Local camera preview is active. The website does not upload or analyze this video.';
    }catch(err){status.textContent='Camera access was blocked or unavailable: '+(err?.message||'permission error');}
  });
  addEventListener('pagehide',()=>{if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop());});

  // Browser sound lab: a modest WebAudio oscillator/filter demo, explicitly separate from native VST.
  let audioCtx=null,osc1=null,osc2=null,filter=null,master=null,lfo=null,analyser=null,audioRunning=false;
  const audioButton=$('#audioToggle'),audioStatus=$('#audioStatus'),scope=$('#soundScope');
  function updateAudioControls(){
    if(!filter)return;
    filter.frequency.setTargetAtTime(Number($('#cutoff').value),audioCtx.currentTime,.04);
    filter.Q.setTargetAtTime(Number($('#resonance').value),audioCtx.currentTime,.04);
    const wave=$('#waveType').value;if(osc1)osc1.type=wave;
    $('#cutoffValue').textContent=Number($('#cutoff').value).toLocaleString()+' Hz';
    $('#resValue').textContent=Number($('#resonance').value).toFixed(1);
  }
  function startAudio(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){audioStatus.textContent='Web Audio is not supported in this browser.';return;}
    audioCtx=new AC({latencyHint:'interactive'});
    osc1=audioCtx.createOscillator();osc2=audioCtx.createOscillator();
    filter=audioCtx.createBiquadFilter();master=audioCtx.createGain();lfo=audioCtx.createOscillator();const lfoGain=audioCtx.createGain();analyser=audioCtx.createAnalyser();
    osc1.type=$('#waveType').value;osc1.frequency.value=55;osc2.type='sine';osc2.frequency.value=110;osc2.detune.value=8;
    filter.type='lowpass';filter.frequency.value=Number($('#cutoff').value);filter.Q.value=Number($('#resonance').value);
    master.gain.value=.0001;analyser.fftSize=512;
    osc1.connect(filter);osc2.connect(filter);filter.connect(master);master.connect(analyser);analyser.connect(audioCtx.destination);
    lfo.frequency.value=.16;lfoGain.gain.value=240;lfo.connect(lfoGain);lfoGain.connect(filter.frequency);
    const now=audioCtx.currentTime;master.gain.setTargetAtTime(.13,now,.2);
    osc1.start();osc2.start();lfo.start();audioRunning=true;
    audioButton.innerHTML='STOP SOUND PREVIEW <b>■</b>';audioStatus.textContent='Playing a browser-generated synthesis preview. Not the native GITI MOTHER DSP.';
    updateAudioControls();drawScope();
  }
  function stopAudio(){
    if(!audioCtx)return;
    try{master.gain.setTargetAtTime(.0001,audioCtx.currentTime,.04);osc1.stop(audioCtx.currentTime+.22);osc2.stop(audioCtx.currentTime+.22);lfo.stop(audioCtx.currentTime+.22);}catch(e){}
    setTimeout(()=>{audioCtx?.close().catch(()=>{});audioCtx=null;osc1=osc2=filter=master=lfo=analyser=null;},300);
    audioRunning=false;audioButton.innerHTML='START SOUND PREVIEW <b>▶</b>';audioStatus.textContent='Audio preview stopped.';
  }
  audioButton?.addEventListener('click',()=>audioRunning?stopAudio():startAudio());
  ['cutoff','resonance','waveType'].forEach(id=>$('#'+id)?.addEventListener('input',updateAudioControls));
  function drawScope(){
    if(!scope||!analyser||!audioRunning)return;
    const ctx=scope.getContext('2d'),w=scope.clientWidth,h=scope.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
    if(scope.width!==Math.round(w*dpr)||scope.height!==Math.round(h*dpr)){scope.width=Math.round(w*dpr);scope.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);const data=new Uint8Array(analyser.frequencyBinCount);analyser.getByteTimeDomainData(data);ctx.clearRect(0,0,w,h);
    ctx.beginPath();for(let i=0;i<data.length;i++){const x=i/(data.length-1)*w,y=(data[i]/255)*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.strokeStyle='#47efff';ctx.lineWidth=2;ctx.shadowBlur=13;ctx.shadowColor='#26dbff';ctx.stroke();ctx.shadowBlur=0;
    requestAnimationFrame(drawScope);
  }

  // Game launcher modal
  const dialog=$('#gameDialog'),frame=$('#gameFrame');let currentGame='';
  $$('[data-game]').forEach(btn=>btn.addEventListener('click',()=>{
    currentGame=btn.dataset.game;frame.src=currentGame;
    if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');dialog.style.display='block';}
  }));
  function closeGame(){if(dialog.open)dialog.close();else{dialog.removeAttribute('open');dialog.style.display='none';}frame.src='about:blank';currentGame='';}
  $('#gameClose')?.addEventListener('click',closeGame);
  dialog?.addEventListener('click',e=>{if(e.target===dialog)closeGame();});
  $('#gameNewTab')?.addEventListener('click',()=>{if(currentGame)window.open(currentGame,'_blank','noopener');});
  $('#gameFullscreen')?.addEventListener('click',()=>{if(frame.requestFullscreen)frame.requestFullscreen().catch(()=>toast('Fullscreen unavailable'));});
  dialog?.addEventListener('close',()=>{frame.src='about:blank';currentGame='';});

  // Footer year + keyboard escape
  $('#year').textContent=new Date().getFullYear();
  addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog?.open)closeGame();});
})();