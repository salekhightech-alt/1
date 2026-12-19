const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let universe = null;
// Load the WebGL layer independently: a blocked CDN must never block the whole page.
let instrumentStage = null;
import('./scene.js').then(({ createUniverse, createInstrumentStage }) => {
  try {
    const canvas = $('#universeCanvas');
    if (!canvas) throw new Error('Universe canvas was not found.');
    universe = createUniverse(canvas);
    universe?.setTheme(document.body.dataset.sceneTheme || 'cyan');
    const instrumentCanvas = $('#instrumentCanvas');
    if (instrumentCanvas) instrumentStage = createInstrumentStage(instrumentCanvas);
    document.documentElement.classList.add('webgl-ready');
    window.dispatchEvent(new Event('isalek:webgl-ready'));
  } catch (error) {
    console.warn('WebGL is unavailable; the CSS fallback remains active.', error);
    document.documentElement.classList.add('webgl-fallback');
    window.dispatchEvent(new Event('isalek:webgl-fallback'));
  }
}).catch((error) => {
  console.warn('The 3D library could not be loaded; the page remains usable.', error);
  document.documentElement.classList.add('webgl-fallback');
  window.dispatchEvent(new Event('isalek:webgl-fallback'));
});

// Reveal content only when it approaches the viewport.
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
$$('.reveal').forEach((element) => revealObserver.observe(element));

// Scroll progress and active scene position.
const progress = $('#scrollProgress');
const updateScroll = () => {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  if (progress) progress.style.height = `${ratio * 100}%`;
  universe?.setScroll(ratio);
};
window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('resize', updateScroll, { passive: true });
updateScroll();

// Mobile navigation.
const nav = $('#mainNav');
const menuToggle = $('#menuToggle');
// Mobile menu is the full-screen hyper navigation, not a compressed dropdown.
$$('#mainNav a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
}));

// Simple Persian/English UI switch for key content.
let currentLanguage = 'fa';
$('#languageToggle')?.addEventListener('click', (event) => {
  currentLanguage = currentLanguage === 'fa' ? 'en' : 'fa';
  const isEnglish = currentLanguage === 'en';
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = isEnglish ? 'ltr' : 'rtl';
  document.body.classList.toggle('lang-en', isEnglish);
  $$('[data-fa][data-en]').forEach((element) => {
    element.textContent = element.dataset[currentLanguage];
  });
  event.currentTarget.textContent = isEnglish ? 'FA' : 'EN';
});

// 3D tilt for product cards and pillars; disabled for touch and reduced-motion.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (!reducedMotion && finePointer) {
  $$('.pillar-card, .game-card, .product-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// The 50-node display is a navigation index. Unknown machine names are not invented.
const machines = [
  { n: 1, title: 'نَفَسِ نخست', en: 'THE FIRST BREATH', family: 'BREATH / WIND', desc: 'اولین سیگنال؛ شروع یک ارتباط تازه از راه صدا.', enDesc: 'The first signal — a new connection begins through sound.' },
  { n: 2, title: 'بارانِ سنتور', en: 'SANTUR RAIN', family: 'STRINGS', desc: 'الگوی بارشِ نت‌ها؛ هویتی از خانواده‌ی سازهای زهی.', enDesc: 'A rain-like sequence of notes from the string family.' },
  { n: 13, title: 'زبانِ مادر', en: 'MOTHER TONGUE', family: 'VOICE / SONG', desc: 'رنگ‌های آوایی می‌سازد تا غریبه‌ها احساس درک‌شدن کنند.', enDesc: 'Builds vocal colors that help strangers feel understood.' },
  { n: 14, title: 'قدم بزن، رژه نرو', en: 'WALK, NOT MARCH', family: 'PULSE / PERCUSSION', desc: 'ریتمی دعوت‌کننده می‌سازد؛ بدون اجبار و فرمان.', enDesc: 'Creates an inviting rhythm, without force or command.' },
  { n: 15, title: 'شیشه‌ی رودخانه', en: 'RIVER GLASS', family: 'EARTH / WATER', desc: 'با حرکت ملایم آب، نگرانی را به جریان می‌سپارد.', enDesc: 'Lets worry flow away with the gentle motion of water.' },
  { n: 16, title: 'بادبادکِ باد', en: 'KITE WIND', family: 'BREATH / WIND', desc: 'پیامی کوچک را از میان دره‌ای از نویز عبور می‌دهد.', enDesc: 'Carries a small message through a valley of noise.' },
  { n: 17, title: 'مدِ کمانچه', en: 'KAMANCHEH TIDE', family: 'STRINGS', desc: 'اندوه را مانند موجی بلند و آرام از وجود شنونده عبور می‌دهد.', enDesc: 'Moves sadness through the listener like a slow, rising tide.' },
  { n: 18, title: 'هم‌سراییِ نمک', en: 'CHOIR OF SALT', family: 'VOICE / SONG', desc: 'با آکوردهای کشیده، جمعیت را در شرایط دشوار پایدار نگه می‌دارد.', enDesc: 'Uses sustained chords to steady a group in difficult moments.' },
  { n: 19, title: 'اخگرِ ضرب', en: 'ZARB EMBER', family: 'PULSE / PERCUSSION', desc: 'تردید را به حرکت و اقدام تبدیل می‌کند.', enDesc: 'Turns hesitation into movement and action.' },
  { n: 20, title: 'دارِ باران', en: 'RAIN LOOM', family: 'EARTH / WATER', desc: 'با الگوی بارش، فضای بیش‌ازحد داغ و متشنج را خنک می‌کند.', enDesc: 'Cools an overheated, tense space with a rainfall pattern.' },
  { n: 21, title: 'نیِ یخ‌زده', en: 'FROST REED', family: 'BREATH / WIND', desc: 'وحشت را به آرامشی سرد و پایدار تبدیل می‌کند.', enDesc: 'Transforms panic into a cool, steady calm.' },
  { n: 22, title: 'اخگرِ عود', en: 'OUD EMBER', family: 'STRINGS', desc: 'با گرمای بم، نگاه سخت و خشمگین را نرم می‌کند.', enDesc: 'Softens a harsh, angry gaze with warm low tones.' },
  { n: 23, title: 'شکوفه‌ی غزل', en: 'GHAZAL BLOOM', family: 'VOICE / SONG', desc: 'دلتنگی را به اراده و تصمیم تبدیل می‌کند.', enDesc: 'Turns longing into resolve and decision.' },
  { n: 24, title: 'سرودِ سندان', en: 'ANVIL PSALM', family: 'PULSE / PERCUSSION', desc: 'خشم خام را با هر ضربه به طنینِ کوک‌شده تبدیل می‌کند.', enDesc: 'Turns raw anger into tuned resonance, one strike at a time.' },
  { n: 25, title: 'حنجره‌ی جنگل', en: 'FOREST THROAT', family: 'EARTH / WATER', desc: 'یادآوری می‌کند که انسان بخشی از طبیعت و محیط زنده است.', enDesc: 'Reminds us that humans are part of a living environment.' },
  { n: 26, title: 'آهِ موسمی', en: 'MONSOON SIGH', family: 'BREATH / WIND', desc: 'گرفتگی بدن را با یک بازدم طولانی و آرام کاهش می‌دهد.', enDesc: 'Eases bodily tension with a long, calm exhale.' },
  { n: 27, title: 'فانوسِ بربط', en: 'BARBAT LANTERN', family: 'STRINGS', desc: 'با الگویی تکرارشونده، گم‌شدگان را به ضربانی مشترک راهنمایی می‌کند.', enDesc: 'Guides the lost toward a shared pulse with a repeating pattern.' },
  { n: 28, title: 'ندای غروب', en: 'CALL AT DUSK', family: 'VOICE / SONG', desc: 'با یک نت کشیده، افراد پراکنده را دوباره گرد هم می‌آورد.', enDesc: 'Brings scattered people together with a sustained note.' },
  { n: 29, title: 'طبلِ سنگی', en: 'STONE DRUM', family: 'PULSE / PERCUSSION', desc: 'حس زمینِ محکم و ثبات را به فضا بازمی‌گرداند.', enDesc: 'Returns a sense of solid ground and stability to the space.' },
  { n: 30, title: 'زمزمه‌ی کویرِ نمک', en: 'SALT DESERT HUM', family: 'EARTH / WATER', desc: 'با یک صدای بم و پیوسته، نگرانی را کوچک‌تر و قابل‌تحمل‌تر می‌کند.', enDesc: 'Makes worry feel smaller and more manageable with a steady low hum.' },
  { n: 31, title: 'هم‌سراییِ ابر', en: 'CLOUD CHOIR', family: 'BREATH / WIND', desc: 'تنش را پیش از تبدیل‌شدن به خشم حل می‌کند.', enDesc: 'Resolves tension before it becomes anger.' }
];
const machineOrbit = $('#machineOrbit');
const machineFamilyNames = ['BREATH / WIND', 'STRINGS', 'VOICE / SONG', 'PULSE / PERCUSSION', 'EARTH / WATER'];
let selectedMachineIndex = 0;
const nodes = [];
if (machineOrbit) {
  for (let i = 1; i <= 50; i++) {
    const angle = (i - 1) / 50 * Math.PI * 2;
    const radius = 48 - ((i - 1) % 3) * 3.2;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `machine-node family-${Math.floor((i - 1) / 10)}`;
    button.style.left = `${50 + Math.cos(angle) * radius}%`;
    button.style.top = `${50 + Math.sin(angle) * radius}%`;
    button.setAttribute('aria-label', `GITI ${String(i).padStart(3, '0')}`);
    button.title = `GITI ${String(i).padStart(3, '0')}`;
    button.addEventListener('click', () => selectMachine(i));
    machineOrbit.appendChild(button);
    nodes.push(button);
  }
}
function machineData(number) {
  const exact = machines.find((machine) => machine.n === number);
  if (exact) return exact;
  const family = Math.floor((number - 1) / 10);
  return {
    n: number,
    title: `گیتی ${String(number).padStart(3, '0')}`,
    en: `GITI SIGNAL ${String(number).padStart(3, '0')}`,
    family: machineFamilyNames[family],
    desc: 'هویت صوتی این گیتی در فهرست اصلی جهان GITI تعریف شده است.',
    enDesc: 'This GITI has its own sonic identity in the complete GITI index.'
  };
}
function selectMachine(number) {
  selectedMachineIndex = Math.max(1, Math.min(50, number));
  const data = machineData(selectedMachineIndex);
  $('#machineCount').textContent = `${String(number).padStart(3, '0')} / 050`;
  $('#machineNumber').textContent = String(number).padStart(3, '0');
  $('#machineTitle').textContent = currentLanguage === 'fa' ? data.title : data.en;
  $('#machineFamily').textContent = data.family;
  $('#machineDescription').textContent = currentLanguage === 'fa' ? data.desc : data.enDesc;
  nodes.forEach((node, index) => node.classList.toggle('active', index === number - 1));
}
$('#machinePrev')?.addEventListener('click', () => selectMachine(selectedMachineIndex - 1 < 1 ? 50 : selectedMachineIndex - 1));
$('#machineNext')?.addEventListener('click', () => selectMachine(selectedMachineIndex + 1 > 50 ? 1 : selectedMachineIndex + 1));
selectMachine(1);

// GITI WEB CORE: browser AudioWorklet preview, aligned to native GITI APVTS parameter IDs.
// This does not load or execute the JUCE/VST3 binary. The bridge is intentionally labelled as a web preview.
let audioContext = null;
let workletNode = null;
let analyser = null;
let audioPlaying = false;
let engineLoading = null;
let currentNote = 60;
const scope = $('#scopeCanvas');
const scopeCtx = scope?.getContext('2d');
const peakReadout = $('#peakReadout');
const engineLed = $('#engineLed');
const engineState = $('#engineState');
const defaultSequence = [true,false,false,true,false,true,false,false,true,false,false,true,false,true,false,false];
let sequenceSteps = [...defaultSequence];

function formatParam(input, value) {
  const format = input.dataset.format;
  if (format === 'hz') return value >= 1000 ? `${(value/1000).toFixed(1)} kHz` : `${Math.round(value)} Hz`;
  if (format === 'ms') return `${Math.round(value)} ms`;
  if (format === 'seconds') return value < 1 ? `${Math.round(value*1000)} ms` : `${value.toFixed(2)} s`;
  if (input.dataset.param === 'unison_voices' || input.dataset.param === 'seq_length' || input.dataset.param === 'arp_rate' || input.dataset.param === 'arp_octaves') return String(Math.round(value));
  if (input.dataset.param === 'seq_swing' || input.dataset.param === 'arp_swing') return `${Math.round(value*100)}%`;
  return value.toFixed(2);
}
function readParam(input) {
  return input.type === 'checkbox' ? (input.checked ? 1 : 0) : (input.tagName === 'SELECT' ? Number(input.value) : Number(input.value));
}
function syncParamControl(input) {
  const output = input.parentElement?.querySelector('output');
  const value = readParam(input);
  if (output) output.textContent = input.type === 'checkbox' ? (value ? 'ON' : 'OFF') : formatParam(input, value);
}
function collectGitiParams() {
  const values = {};
  $$('[data-param]').forEach((input) => { values[input.dataset.param] = readParam(input); });
  return values;
}
async function ensureAudio() {
  if (workletNode) return workletNode;
  if (engineLoading) return engineLoading;
  engineLoading = (async () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.');
    audioContext = new AudioContextClass({ latencyHint: 'interactive' });
    await audioContext.audioWorklet.addModule(new URL('./giti-worklet.js', import.meta.url));
    workletNode = new AudioWorkletNode(audioContext, 'giti-web-core', {
      numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
    });
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.78;
    workletNode.connect(analyser);
    analyser.connect(audioContext.destination);
    workletNode.port.onmessage = (event) => {
      const message = event.data || {};
      if (message.type === 'meter') {
        universe?.setEnergy(Math.min(1, (message.rms || 0) * 7));
        const db = message.rms > 0 ? 20 * Math.log10(message.rms) : -72;
        if (peakReadout) peakReadout.textContent = `${db.toFixed(1)} dBFS`;
        document.dispatchEvent(new CustomEvent('giti:telemetry', { detail: message }));
      }
      if (message.type === 'step') {
        $$('.step-cell').forEach((cell, index) => cell.classList.toggle('playhead', index === message.step));
      }
    };
    workletNode.port.postMessage({ type: 'params', values: collectGitiParams() });
    workletNode.port.postMessage({ type: 'sequence', steps: sequenceSteps });
    return workletNode;
  })();
  try { return await engineLoading; }
  catch (error) { engineLoading = null; throw error; }
}
function setEngineState(active, loading = false) {
  if (engineLed) engineLed.classList.toggle('active', active);
  if (engineLed) engineLed.classList.toggle('loading', loading);
  if (engineState) engineState.textContent = loading ? 'INITIALIZING WEB CORE' : (active ? 'WEB CORE ACTIVE' : 'ENGINE STANDBY');
  $('#waveName').textContent = active ? 'GITI WEB CORE / AUDIO LIVE' : 'GITI WEB CORE / STANDBY';
  $('#gitiTheatre')?.classList.toggle('audio-live', active);
}
async function startAudio(note = 60) {
  try {
    setEngineState(false, true);
    await ensureAudio();
    await audioContext.resume();
    audioPlaying = true;
    currentNote = note;
    workletNode.port.postMessage({ type: 'params', values: collectGitiParams() });
    workletNode.port.postMessage({ type: 'start', note });
    setEngineState(true, false);
    signalAudio(true);
  } catch (error) {
    console.error('GITI web core could not start:', error);
    setEngineState(false, false);
    const status = $('#engineState');
    if (status) status.textContent = 'WEB CORE UNAVAILABLE';
    alert('موتور صوتی مرورگر اجرا نشد. در Chrome یا Edge و از طریق localhost یا HTTPS دوباره امتحان کن.');
  }
}
function stopAudio() {
  if (workletNode) workletNode.port.postMessage({ type: 'stop' });
  audioPlaying = false;
  setEngineState(false, false);
  signalAudio(false);
}
async function playNote(note, velocity = 0.82) {
  try {
    await ensureAudio();
    await audioContext.resume();
    if (!audioPlaying) {
      audioPlaying = true;
      workletNode.port.postMessage({ type: 'start', note });
      setEngineState(true, false);
    }
    currentNote = note;
    workletNode.port.postMessage({ type: 'noteOn', note, velocity });
    signalAudio(true);
  } catch (error) { console.error(error); }
}
function releaseNote(note) {
  if (workletNode) workletNode.port.postMessage({ type: 'noteOff', note });
}
$('#playTone')?.addEventListener('click', () => startAudio(currentNote));
$('#stopTone')?.addEventListener('click', stopAudio);
$('#audioHint')?.addEventListener('click', () => audioPlaying ? stopAudio() : startAudio(currentNote));

// All interactive controls use the real APVTS IDs from GITI's current processor source.
$$('[data-param]').forEach((input) => {
  syncParamControl(input);
  const eventName = input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'input';
  input.addEventListener(eventName, () => {
    syncParamControl(input);
    if (workletNode) workletNode.port.postMessage({ type: 'params', values: { [input.dataset.param]: readParam(input) } });
  });
});
$$('.engine-tab').forEach((button) => button.addEventListener('click', () => {
  const target = button.dataset.tab;
  $$('.engine-tab').forEach((tab) => tab.classList.toggle('active', tab === button));
  $$('.engine-panel').forEach((panel) => panel.classList.toggle('active', panel.dataset.panel === target));
}));

// Tempo is a host-side transport value; the C++ plugin has the same musical rate controls but obtains host BPM from the DAW.
$('#tempoControl')?.addEventListener('input', (event) => {
  const bpm = Number(event.currentTarget.value);
  $('#tempoValue').textContent = `${bpm} BPM`;
  if (workletNode) workletNode.port.postMessage({ type: 'params', values: { _tempo: bpm } });
});

// Editable 16-step pattern.
const stepGrid = $('#stepGrid');
if (stepGrid) {
  sequenceSteps.forEach((on, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = `step-cell${on ? ' enabled' : ''}`;
    button.textContent = String(index + 1).padStart(2, '0');
    button.setAttribute('aria-pressed', String(on));
    button.addEventListener('click', () => {
      sequenceSteps[index] = !sequenceSteps[index];
      button.classList.toggle('enabled', sequenceSteps[index]);
      button.setAttribute('aria-pressed', String(sequenceSteps[index]));
      if (workletNode) workletNode.port.postMessage({ type: 'sequence', steps: sequenceSteps });
    });
    stepGrid.appendChild(button);
  });
}

// Touch keyboard: note-on / note-off are sent to the same Worklet engine.
$$('.piano-keys [data-note]').forEach((key) => {
  const note = Number(key.dataset.note);
  const down = (event) => { event.preventDefault(); key.classList.add('pressed'); playNote(note, 0.84); };
  const up = () => { key.classList.remove('pressed'); releaseNote(note); };
  key.addEventListener('pointerdown', down);
  key.addEventListener('pointerup', up);
  key.addEventListener('pointerleave', up);
  key.addEventListener('pointercancel', up);
});
const computerKeys = {a:60,w:61,s:62,e:63,d:64,f:65,t:66,g:67,y:68,h:69,u:70,j:71,k:72};
const pressedComputerKeys = new Set();
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.target?.matches('input,select,textarea,button')) return;
  const note = computerKeys[event.key.toLowerCase()];
  if (note != null) { pressedComputerKeys.add(event.key.toLowerCase()); playNote(note, 0.78); }
});
document.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  const note = computerKeys[key];
  if (note != null && pressedComputerKeys.has(key)) { pressedComputerKeys.delete(key); releaseNote(note); }
});

let scopeVisible = !('IntersectionObserver' in window);
let scopeRaf = 0;
let scopeLastFrame = 0;
const scopeFrameInterval = 1000 / 24;
function startScopeLoop() {
  if (scopeRaf || !scopeVisible || document.hidden || !scopeCtx || !scope) return;
  scopeRaf = requestAnimationFrame(animateScope);
}
function animateScope(timestamp = 0) {
  scopeRaf = 0;
  if (!scopeCtx || !scope || !scopeVisible || document.hidden) return;
  if (timestamp - scopeLastFrame >= scopeFrameInterval) {
    scopeLastFrame = timestamp;
    const w = scope.width, h = scope.height;
    scopeCtx.clearRect(0, 0, w, h);
    const bg = scopeCtx.createLinearGradient(0,0,0,h); bg.addColorStop(0,'rgba(8,12,31,.94)'); bg.addColorStop(1,'rgba(4,5,15,.98)');
    scopeCtx.fillStyle=bg; scopeCtx.fillRect(0,0,w,h);
    scopeCtx.strokeStyle='rgba(157,180,214,.085)'; scopeCtx.lineWidth=1;
    for(let x=0;x<w;x+=60){scopeCtx.beginPath();scopeCtx.moveTo(x,0);scopeCtx.lineTo(x,h);scopeCtx.stroke();}
    for(let y=0;y<h;y+=36){scopeCtx.beginPath();scopeCtx.moveTo(0,y);scopeCtx.lineTo(w,y);scopeCtx.stroke();}
    scopeCtx.strokeStyle='rgba(105,217,211,.16)'; scopeCtx.beginPath(); scopeCtx.moveTo(0,h/2); scopeCtx.lineTo(w,h/2); scopeCtx.stroke();
    const data = (audioPlaying && analyser) ? new Uint8Array(analyser.fftSize) : null;
    if(data) analyser.getByteTimeDomainData(data);
    const phase=timestamp*.001;
    scopeCtx.beginPath(); scopeCtx.lineWidth=2; scopeCtx.strokeStyle='#69d9d3'; scopeCtx.shadowBlur=10; scopeCtx.shadowColor='#69d9d3';
    for(let x=0;x<w;x++){
      const t=x/Math.max(1,w-1);
      let v;
      if(data){const i=Math.floor(t*(data.length-1));v=(data[i]-128)/128;}
      else v=Math.sin(t*Math.PI*18+phase)*.07+Math.sin(t*Math.PI*5-phase*.7)*.03;
      const y=h*.5-v*h*(audioPlaying?.34:.17);
      if(x===0)scopeCtx.moveTo(x,y);else scopeCtx.lineTo(x,y);
    }
    scopeCtx.stroke(); scopeCtx.shadowBlur=0;
    if(audioPlaying && analyser){
      const freq=new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(freq);
      const count=48, gap=4, bw=(w-(count-1)*gap)/count;
      for(let i=0;i<count;i++){
        const idx=Math.floor(Math.pow(i/count,2)*freq.length);
        const value=freq[idx]/255;
        const bh=Math.max(1,value*32);
        const mix=i/count;
        scopeCtx.fillStyle=mix<.34?'rgba(105,217,211,.72)':(mix<.68?'rgba(154,134,223,.62)':'rgba(217,189,137,.68)');
        scopeCtx.fillRect(i*(bw+gap),h-bh-5,bw,bh);
      }
    }
  }
  startScopeLoop();
}
const scopeObserver = scope && 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      scopeVisible = Boolean(entries[0]?.isIntersecting);
      if (scopeVisible) startScopeLoop();
      else { cancelAnimationFrame(scopeRaf); scopeRaf = 0; }
    }, { rootMargin: '120px 0px' })
  : null;
if (scopeObserver) scopeObserver.observe(scope);
else startScopeLoop();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(scopeRaf); scopeRaf = 0; }
  else startScopeLoop();
});
$('#machineListen')?.addEventListener('click', () => {
  const note = 48 + (selectedMachineIndex % 12);
  playNote(note, 0.72);
  window.setTimeout(() => releaseNote(note), 460);
});

// Motion controller demo: pointer/touch is immediate; sensors require permission.
const motionScreen = $('.motion-screen');
const motionCursor = $('#motionCursor');
function updateMotion(clientX, clientY) {
  if (!motionScreen) return;
  const rect = motionScreen.getBoundingClientRect();
  const x = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width - 0.5) * 2));
  const y = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height - 0.5) * 2));
  if (motionCursor) {
    motionCursor.style.left = `${50 + x * 34}%`;
    motionCursor.style.top = `${50 + y * 34}%`;
  }
  $('#rollValue').textContent = x.toFixed(2);
  $('#pitchValue').textContent = (-y).toFixed(2);
  $('#rotationValue').textContent = Math.atan2(y, x).toFixed(2);
  universe?.setMotion(x, y);
}
motionScreen?.addEventListener('pointermove', (event) => updateMotion(event.clientX, event.clientY));
motionScreen?.addEventListener('pointerdown', (event) => updateMotion(event.clientX, event.clientY));
$('#enableMotion')?.addEventListener('click', async (event) => {
  const button = event.currentTarget;
  try {
    if (typeof DeviceOrientationEvent === 'undefined') throw new Error('Device orientation is not available.');
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== 'granted') throw new Error('Permission was not granted.');
    }
    window.addEventListener('deviceorientation', (event) => {
      const x = Math.max(-1, Math.min(1, (event.gamma || 0) / 45));
      const y = Math.max(-1, Math.min(1, (event.beta || 0) / 60));
      if (motionCursor) {
        motionCursor.style.left = `${50 + x * 34}%`;
        motionCursor.style.top = `${50 + y * 34}%`;
      }
      $('#rollValue').textContent = x.toFixed(2);
      $('#pitchValue').textContent = y.toFixed(2);
      $('#rotationValue').textContent = ((event.alpha || 0) / 180 - 1).toFixed(2);
      universe?.setMotion(x, y);
    }, { passive: true });
    button.textContent = currentLanguage === 'fa' ? 'حسگر فعال است' : 'SENSOR ACTIVE';
    button.classList.add('sensor-active');
  } catch (error) {
    button.textContent = currentLanguage === 'fa' ? 'حسگر در دسترس نیست' : 'SENSOR UNAVAILABLE';
    console.info(error.message);
  }
});

$('#yearNow').textContent = String(new Date().getFullYear());

// Hyper menu: full-screen spatial navigation for the universe.
const hyperMenu = $('#hyperMenu');
const hyperTrigger = $('#hyperTrigger');
const hyperClose = $('#hyperClose');
const hyperSelection = $('#hyperMenuSelection');
function setHyperMenu(open) {
  if (!hyperMenu) return;
  hyperMenu.classList.toggle('open', open);
  hyperMenu.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('menu-open', open);
  hyperTrigger?.setAttribute('aria-expanded', String(open));
  menuToggle?.setAttribute('aria-expanded', String(open));
  if (open) hyperClose?.focus({ preventScroll: true });
  else (window.matchMedia('(min-width: 761px)').matches ? hyperTrigger : menuToggle)?.focus({ preventScroll: true });
}
hyperTrigger?.addEventListener('click', () => setHyperMenu(!hyperMenu.classList.contains('open')));
menuToggle?.addEventListener('click', () => setHyperMenu(!hyperMenu.classList.contains('open')));
hyperClose?.addEventListener('click', () => setHyperMenu(false));
$('.hyper-menu__backdrop')?.addEventListener('click', () => setHyperMenu(false));
$$('.hyper-menu__links a').forEach((link) => {
  const select = () => {
    if (hyperSelection) hyperSelection.textContent = `${link.dataset.index} / ${link.dataset.label}`;
  };
  link.addEventListener('pointerenter', select);
  link.addEventListener('focus', select);
  link.addEventListener('click', () => setHyperMenu(false));
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && hyperMenu?.classList.contains('open')) setHyperMenu(false);
});

// Section colour stations: the world changes its accent as the visitor travels.
const themeObserver = new IntersectionObserver((entries) => {
  const active = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (!active) return;
  const theme = active.target.dataset.scene || 'cyan';
  document.body.dataset.sceneTheme = theme;
  universe?.setTheme(theme);
  document.dispatchEvent(new CustomEvent('isalek:scene-change', { detail: { theme } }));
}, { threshold: [0.18, 0.35, 0.55], rootMargin: '-22% 0px -38% 0px' });
$$('main [data-scene]').forEach((section) => themeObserver.observe(section));

// Kinetic text: a concise changing signal line, with reduced-motion support.
const heroRotator = $('#heroRotator');
const rotatingSignals = ['SOUND / FORM / MOTION', 'OSCILLATE / MODULATE / EVOLVE', 'CREATE / CONNECT / GROW', 'GITI / SHAE / GENESIS'];
let signalIndex = 0;
if (heroRotator && !reducedMotion) {
  window.setInterval(() => {
    signalIndex = (signalIndex + 1) % rotatingSignals.length;
    heroRotator.classList.add('changing');
    window.setTimeout(() => {
      heroRotator.textContent = rotatingSignals[signalIndex];
      heroRotator.classList.remove('changing');
    }, 220);
  }, 3100);
}

// The instrument stage is a procedural 3D view of GITI modules; its audio preview is a separate Worklet core, not the native VST3.
const gitiTheatre = $('#gitiTheatre');
const gitiStage = $('#gitiStage');
const theatreActivate = $('#theatreActivate');
const stageMode = $('#stageMode');
const gitiDevice = $('#gitiDevice');
theatreActivate?.addEventListener('click', () => {
  const active = gitiTheatre?.classList.toggle('is-active') ?? false;
  if (gitiStage) gitiStage.dataset.energy = active ? 'high' : 'low';
  if (stageMode) stageMode.textContent = active ? 'VISUAL FIELD / ACTIVE' : 'VISUAL CORE / STANDBY';
  const label = theatreActivate.querySelector('span');
  if (label) label.textContent = currentLanguage === 'fa'
    ? (active ? 'غیرفعال‌سازی موتور بصری' : 'فعال‌سازی موتور بصری')
    : (active ? 'Deactivate visual engine' : 'Activate visual engine');
  universe?.setEnergy(active ? 0.68 : 0.05);
});
// Instrument-stage camera parallax and audio-reactive geometry are handled in scene.js.

// Audio energy is reflected by the visual world while the browser demo is audible.
function signalAudio(active) {
  universe?.setEnergy(active ? 1 : (gitiTheatre?.classList.contains('is-active') ? 0.68 : 0.05));
  if (gitiTheatre) gitiTheatre.classList.toggle('audio-live', active);
}
$('#playTone')?.addEventListener('click', () => window.setTimeout(() => signalAudio(audioPlaying), 60));
$('#stopTone')?.addEventListener('click', () => window.setTimeout(() => signalAudio(false), 60));
$('#audioHint')?.addEventListener('click', () => window.setTimeout(() => signalAudio(audioPlaying), 60));

// Selecting a GITI changes the orbital energy and gives the interface an active pulse.
const originalSelectMachine = selectMachine;
selectMachine = function (number) {
  originalSelectMachine(number);
  const familyTheme = ['cyan', 'violet', 'amber', 'teal', 'violet'][Math.floor((selectedMachineIndex - 1) / 10)];
  if (machineOrbit && machineOrbit.closest('section')?.matches(':hover')) universe?.setTheme(familyTheme);
  universe?.setEnergy(0.22 + ((selectedMachineIndex - 1) % 10) / 16);
};
