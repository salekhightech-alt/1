(()=>{'use strict';document.body.classList.add('motion-ready');const root=document.documentElement;const coarse=matchMedia('(pointer:coarse)').matches;let raf=0;
function move(e){root.style.setProperty('--site-x',e.clientX+'px');root.style.setProperty('--site-y',e.clientY+'px');}
if(!coarse)addEventListener('pointermove',move,{passive:true});
const glow=document.createElement('div');glow.className='site-motion-cursor';document.body.appendChild(glow);
const nodes=[...document.querySelectorAll('.card,.feature,.panel,.game-card,.partner-card,.roadmap-item,.product-card')];
let io=null;
if('IntersectionObserver' in window){io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('site-in');io.unobserve(e.target)}}),{threshold:.08});}
nodes.forEach(n=>{n.classList.add('site-reveal');if(io)io.observe(n);else n.classList.add('site-in');if(!coarse&&!matchMedia('(prefers-reduced-motion:reduce)').matches){n.addEventListener('pointermove',e=>{const r=n.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;n.style.transform=`perspective(900px) rotateX(${-y*3.5}deg) rotateY(${x*4.5}deg) translateY(-2px)`});n.addEventListener('pointerleave',()=>n.style.transform='')}}); 
addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{const p=scrollY/(document.documentElement.scrollHeight-innerHeight||1);root.style.setProperty('--site-scroll',String(p));raf=0})},{passive:true});
})();