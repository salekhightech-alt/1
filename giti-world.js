/*
 * GITI UNIVERSE — immersive, dependency-free WebGL portal drive.
 * Controls: WASD / arrows, Shift boost, Space hop, E enter nearby portal,
 * click portal labels, drag to look. Touch controls and optional device orientation on mobile.
 */
(()=>{
 'use strict';
 const canvas=document.getElementById('gitiDriveCanvas');
 if(!canvas) return;
 const stage=document.getElementById('heroStage');
 const $=s=>document.querySelector(s);
 const $$=s=>Array.from(document.querySelectorAll(s));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const palettes={
  home:{sky:[.018,.026,.095],a:[.12,.78,1],b:[.68,.32,1],c:[1,.55,.82],ground:[.035,.07,.17]},
  about:{sky:[.025,.018,.105],a:[.37,.72,1],b:[.74,.38,1],c:[1,.65,.83],ground:[.035,.055,.16]},
  ecosystem:{sky:[.018,.035,.095],a:[.12,.95,.82],b:[.36,.55,1],c:[1,.72,.38],ground:[.025,.085,.15]},
  products:{sky:[.045,.018,.09],a:[1,.25,.78],b:[.12,.88,1],c:[.75,.55,1],ground:[.07,.025,.13]},
  music:{sky:[.045,.014,.105],a:[.73,.35,1],b:[1,.22,.65],c:[.18,.86,1],ground:[.05,.02,.14]},
  games:{sky:[.045,.02,.09],a:[1,.3,.63],b:[1,.69,.23],c:[.35,.88,1],ground:[.085,.025,.11]},
  technology:{sky:[.012,.04,.09],a:[.1,.92,1],b:[.18,1,.67],c:[.42,.6,1],ground:[.02,.08,.12]},
  roadmap:{sky:[.025,.025,.10],a:[.45,.63,1],b:[.9,.55,1],c:[1,.76,.4],ground:[.035,.045,.15]},
  investors:{sky:[.025,.035,.095],a:[.45,.72,1],b:[.55,.46,1],c:[1,.78,.39],ground:[.035,.06,.13]},
  community:{sky:[.015,.045,.085],a:[.22,1,.75],b:[.2,.74,1],c:[1,.5,.78],ground:[.02,.075,.12]},
  contact:{sky:[.012,.02,.07],a:[.22,.8,1],b:[.65,.45,1],c:[1,.68,.45],ground:[.025,.035,.10]}
 };
 let palette='home';
 const portals=[
  {id:'audio',name:'GITI AUDIO',sub:'VST · SOUND DESIGN',x:-7,z:24,color:[.24,.9,1],href:'#products',glyph:'♫'},
  {id:'games',name:'GITI GAMES',sub:'PLAY FREE · WORLDS',x:8,z:42,color:[1,.28,.68],href:'#games',glyph:'✦'},
  {id:'motion',name:'MOTION LAB',sub:'SENSORS · SPARK · AI',x:-9,z:61,color:[.18,1,.72],href:'#technology',glyph:'⌖'},
  {id:'music',name:'ORBITAL TEHRAN',sub:'MUSIC · VISUALS',x:9,z:80,color:[.68,.38,1],href:'music/',glyph:'◉'},
  {id:'partners',name:'GLOBAL PARTNERS',sub:'SAMSUNG · XIAOMI · MORE',x:-7,z:99,color:[1,.72,.34],href:'partners/',glyph:'◇'},
  {id:'community',name:'ISATIS / COMMUNITY',sub:'ART · PEOPLE · IDEAS',x:8,z:118,color:[.33,.83,1],href:'#community',glyph:'✺'}
 ];
 const player={x:0,z:0,vx:0,vz:0,hop:0,hopV:0,boost:false};
 const input={forward:false,back:false,left:false,right:false,boost:false,gamepadBoost:false};
 let selectedVehicle='jet',autoCruise=false,mouseSteerOn=false,mouseSteer=0,warpBusy=false,craftChange=0,wasBoosting=false;
 const craftProfiles={jet:{accel:15.5,turn:15.5,maxSpeed:27,boost:1.92,bank:.035,bob:.055},ufo:{accel:10.5,turn:18.5,maxSpeed:17,boost:1.55,bank:.022,bob:.18},glider:{accel:12.5,turn:12.5,maxSpeed:21,boost:1.68,bank:.03,bob:.11}};
 let lookX=0,lookY=0,targetLookX=0,targetLookY=0,dragging=false,lastPointer=null,nearPortal=null,raf=0,last=0,gl=null,program=null,uniforms={},buffers=[],portalTags=new Map(),orientationOn=false,gyroX=0,gyroY=0;
 const statusWorld=$('#driveWorldName'),speedEl=$('#driveSpeed'),coordsEl=$('#driveCoords'),prompt=$('#driveEnterPrompt'),toast=$('#toast');
 const rail=$$('.drive-rail [data-drive-target]');
 const mobileButtons=$$('.drive-mobile-controls [data-drive-key]');

 // ---------- Matrix helpers (column-major) ----------
 const mat4={
  identity(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
  perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far),o=new Float32Array(16);o[0]=f/aspect;o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf;return o;},
  lookAt(eye,center,up){let zx=eye[0]-center[0],zy=eye[1]-center[1],zz=eye[2]-center[2],n=Math.hypot(zx,zy,zz)||1;zx/=n;zy/=n;zz/=n;let xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx;n=Math.hypot(xx,xy,xz)||1;xx/=n;xy/=n;xz/=n;let yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;const o=new Float32Array(16);o[0]=xx;o[1]=yx;o[2]=zx;o[4]=xy;o[5]=yy;o[6]=zy;o[8]=xz;o[9]=yz;o[10]=zz;o[12]=-(xx*eye[0]+xy*eye[1]+xz*eye[2]);o[13]=-(yx*eye[0]+yy*eye[1]+yz*eye[2]);o[14]=-(zx*eye[0]+zy*eye[1]+zz*eye[2]);o[15]=1;return o;},
  model(x=0,y=0,z=0,ry=0,sx=1,sy=1,sz=1){const c=Math.cos(ry),s=Math.sin(ry);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1]);}
 };
 const toRGBA=(rgb,a=1)=>[rgb[0],rgb[1],rgb[2],a];
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const lerpColor=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 function flightModel(x,y,z,yaw,pitch,roll,scale=1){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  const t=mat4.identity();t[12]=x;t[13]=y;t[14]=z;
  const ry=new Float32Array([cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1]);
  const rx=new Float32Array([1,0,0,0,0,cx,sx,0,0,-sx,cx,0,0,0,0,1]);
  const rz=new Float32Array([cz,sz,0,0,-sz,cz,0,0,0,0,1,0,0,0,0,1]);
  const sc=mat4.model(0,0,0,0,scale,scale,scale);
  return mat4.mul(t,mat4.mul(ry,mat4.mul(rx,mat4.mul(rz,sc))));
 }

 // ---------- Geometry factories ----------
 function geom(){return {tri:[],lines:[],points:[]};}
 function pushV(arr,p,c){if(arr&&!Array.isArray(arr)&&Array.isArray(arr.lines))arr=arr.lines;if(!Array.isArray(arr))throw new TypeError('GITI geometry target must be an array or geometry object');arr.push(p[0],p[1],p[2],c[0],c[1],c[2],c[3]??1);}
 function line(g,a,b,c1,c2=c1){const arr=Array.isArray(g)?g:g?.lines;pushV(arr,a,c1);pushV(arr,b,c2);}
 function tri(g,a,b,c,color){pushV(g.tri,a,color);pushV(g.tri,b,color);pushV(g.tri,c,color);}
 function quad(g,a,b,c,d,col){tri(g,a,b,c,col);tri(g,a,c,d,col);}
 function box(g,x,y,z,w,h,d,col){
  const x0=x-w/2,x1=x+w/2,y0=y,y1=y+h,z0=z-d/2,z1=z+d/2;
  const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  const faces=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
  faces.forEach((f,i)=>{const c=col.map((n)=>n*(i===4?1.22:i===5?.66:.82));quad(g,v[f[0]],v[f[1]],v[f[2]],v[f[3]],[...c,1]);});
  const edge=[0,1,2,3,0,4,5,1,5,6,2,6,7,3,7,4];for(let i=0;i<edge.length-1;i++)line(g.lines,v[edge[i]],v[edge[i+1]],[col[0]*1.35,col[1]*1.35,col[2]*1.35,.85]);
 }
 function sphere(g,cx,cy,cz,r,color,lat=9,lon=16){
  for(let i=0;i<lat;i++){const a1=-Math.PI/2+i*Math.PI/lat,a2=-Math.PI/2+(i+1)*Math.PI/lat;for(let j=0;j<lon;j++){const b1=j*2*Math.PI/lon,b2=(j+1)*2*Math.PI/lon;const p=(a,b)=>[cx+r*Math.cos(a)*Math.cos(b),cy+r*Math.sin(a),cz+r*Math.cos(a)*Math.sin(b)];const p1=p(a1,b1),p2=p(a1,b2),p3=p(a2,b2),p4=p(a2,b1);const shade=.65+.35*Math.max(0,Math.cos((b1+b2)/2));const c=color.map(v=>v*shade);quad(g,p1,p2,p3,p4,[...c,1]);}}
 }
 function torusLines(g,cx,cy,cz,r,minor,color,segments=72){
  for(let j=0;j<segments;j++){const a=j/segments*Math.PI*2,b=(j+1)/segments*Math.PI*2;const p=[cx+(r+minor*Math.cos(a))*Math.cos(a),cy+minor*Math.sin(a),cz+(r+minor*Math.cos(a))*Math.sin(a)];const q=[cx+(r+minor*Math.cos(b))*Math.cos(b),cy+minor*Math.sin(b),cz+(r+minor*Math.cos(b))*Math.sin(b)];line(g.lines,p,q,[...color,1]);}
 }
 function ringXY(g,r,color,y=0,z=0,steps=100){for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2,b=(i+1)/steps*Math.PI*2;line(g.lines,[Math.cos(a)*r,y+Math.sin(a)*r,z],[Math.cos(b)*r,y+Math.sin(b)*r,z],[...color,1]);}}
 function meshFrom(g,gl){
  const result={};
  for(const key of ['tri','lines','points']){const arr=g[key];if(!arr.length)continue;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);result[key]={buffer:b,count:arr.length/7};buffers.push(b);}
  return result;
 }
 const city=geom(),grid=geom(),stars=geom(),planet=geom(),ship=geom(),portalsGeo=[];
 // Grid floor with density and brightness fading into the distance.
 for(let x=-72;x<=72;x+=4){line(grid.lines,[x,.015,-8],[x,.015,220],[.06,.24,.4,.7],[.05,.16,.32,.03]);}
 for(let z=-8;z<=220;z+=4){const fade=Math.max(.02,1-z/240);line(grid.lines,[-72,.014,z],[72,.014,z],[.055,.2,.34,.02],[.08,.34,.52,.32*fade]);}
 // Architectural skyline: layered towers, domes, minarets, and a stylized Azadi-inspired landmark.
 let seed=921;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<75;i++){
  const side=i%2===0?-1:1,z=88+rand()*88,x=side*(18+rand()*42),w=2.5+rand()*6,h=5+rand()*22,d=2.5+rand()*7;
  const c=rand()<.5?[.08,.12,.28]:[.11,.08,.25];box(city,x,0,z,w,h,d,c);
  if(rand()>.54){sphere(city,x,h+.3,z,.9+rand()*1.5,[.19,.29,.52],5,9);}
  if(rand()>.72){line(city.lines,[x,0,z],[x,h+5,z],[.14,.4,.65,.5]);}
 }
 // Landmark arch in the middle distance.
 const archZ=154;line(city.lines,[-7,0,archZ],[ -4,15,archZ],[.24,.48,.8,.95]);line(city.lines,[-4,15,archZ],[4,15,archZ],[.24,.48,.8,.95]);line(city.lines,[4,15,archZ],[7,0,archZ],[.24,.48,.8,.95]);line(city.lines,[-5.8,2,archZ+.2],[5.8,2,archZ+.2],[.18,.35,.65,.8]);
 for(let j=0;j<7;j++){const x=-3.5+j*1.16;line(city.lines,[x,2,archZ],[x,7+Math.sin(j/6*Math.PI)*3,archZ],[.18,.42,.68,.6]);}
 // Planet and orbit.
 sphere(planet,0,0,0,5,[.17,.34,.78],12,24);
 for(let i=0;i<3;i++)torusLines(planet,0,0,0,6.6+i*.75,.025,[.28+i*.13,.45,.95],100);
 // Stars in world coordinates.
 for(let i=0;i<260;i++){const x=(rand()-.5)*190,y=9+rand()*90,z=12+rand()*190;pushV(stars.points,[x,y,z],[.46+rand()*.48,.52+rand()*.42,1,0.55+rand()*.4]);}
 // Ship: low-poly glider with luminous wings.
 const body=[[-.9,.45,-1.6],[.9,.45,-1.6],[.55,.62,1.2],[-.55,.62,1.2],[0,.85,1.55],[0,.35,-1.8]];
 tri(ship,body[0],body[1],body[4],[.15,.7,1,1]);tri(ship,body[0],body[4],body[3],[.08,.33,.75,1]);tri(ship,body[1],body[2],body[4],[.55,.22,.92,1]);tri(ship,body[3],body[4],body[2],[.11,.78,.9,1]);tri(ship,body[0],body[5],body[1],[.03,.08,.2,1]);
 const wings=[[0,.55,1.1],[-4,.18,-.6],[-3.3,.16,-1.25],[-.4,.42,-.6],[0,.55,1.1],[4,.18,-.6],[3.3,.16,-1.25],[.4,.42,-.6]];
 for(let i=0;i<wings.length-1;i++)line(ship.lines,wings[i],wings[i+1],[.28,.9,1,1]);
 line(ship.lines,[-.9,.45,-1.6],[0,.85,1.55],[.55,.85,1,1]);line(ship.lines,[.9,.45,-1.6],[0,.85,1.55],[.55,.85,1,1]);
 // Engine trails.
 line(ship.lines,[-.62,.25,-1.35],[-.85,.05,-3.7],[.2,.95,1,.8]);line(ship.lines,[.62,.25,-1.35],[.85,.05,-3.7],[.9,.3,1,.8]);
 // A sleek jet: long fuselage, swept wings, twin nacelles, canopy and stabilisers.
 const jet=geom();
 tri(jet,[0,.55,2.35],[-.48,.38,-1.7],[.48,.38,-1.7],[.2,.78,1,1]);
 tri(jet,[0,.55,2.35],[-.48,.38,-1.7],[-.22,.3,-2.15],[.08,.34,.82,1]);
 tri(jet,[0,.55,2.35],[.48,.38,-1.7],[.22,.3,-2.15],[.62,.24,.96,1]);
 quad(jet,[0,.46,.55],[-5.1,.17,-.9],[-3.9,.12,-1.7],[-.15,.3,-1.2],[.12,.58,.92,1]);
 quad(jet,[0,.46,.55],[5.1,.17,-.9],[3.9,.12,-1.7],[.15,.3,-1.2],[.12,.58,.92,1]);
 quad(jet,[-.25,.38,-1.1],[-1.8,.1,-2.15],[-1.2,.14,-2.55],[-.12,.3,-1.75],[.72,.24,.94,1]);
 quad(jet,[.25,.38,-1.1],[1.8,.1,-2.15],[1.2,.14,-2.55],[.12,.3,-1.75],[.72,.24,.94,1]);
 sphere(jet,0,.58,.72,.43,[.22,.9,1],7,12);
 for(const side of [-1,1]){box(jet,side*1.35,.18,-1.12,.46,.38,1.25,[.12,.16,.38]);ringXZ(jet,.29,[.24,.92,1],.28,-1.65,28,side*1.35);line(jet,[side*1.34,.18,-1.65],[side*1.34,.08,-3.1],[.25,.96,1,.9]);}
 line(jet,[0,.55,2.25],[0,.68,2.7],[.75,.9,1,1]);line(jet,[-.18,.54,1.8],[0,.78,2.55],[.35,.86,1,1]);line(jet,[.18,.54,1.8],[0,.78,2.55],[.35,.86,1,1]);
 // UFO: flattened saucer hull, glass dome, luminous rim and radial running lights.
 const ufo=geom();
 function ringXZ(g,r,color,y=0,z=0,steps=84,cx=0){for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2,b=(i+1)/steps*Math.PI*2;line(g.lines,[cx+Math.cos(a)*r,y,z+Math.sin(a)*r],[cx+Math.cos(b)*r,y,z+Math.sin(b)*r],[...color,1]);}}
 function saucer(g,rx,rz,yTop,yBottom,color,steps=64){
   const top=[0,yTop,0],bottom=[0,yBottom,0];
   for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2,b=(i+1)/steps*Math.PI*2;const p=[Math.cos(a)*rx,yTop*.92,Math.sin(a)*rz],q=[Math.cos(b)*rx,yTop*.92,Math.sin(b)*rz],r=[Math.cos(b)*rx*.72,yBottom+.03,Math.sin(b)*rz*.72],s=[Math.cos(a)*rx*.72,yBottom+.03,Math.sin(a)*rz*.72];tri(g,top,p,q,[...color,1]);tri(g,bottom,r,s,[color[0]*.48,color[1]*.48,color[2]*.62,1]);quad(g,p,q,r,s,[color[0]*.72,color[1]*.78,color[2],1]);}
 }
 saucer(ufo,2.25,1.65,.55,.2,[.13,.42,.82]);
 sphere(ufo,0,.83,0,.88,[.28,.83,1],9,18);
 ringXZ(ufo,2.24,[.17,.88,1],.37,0,100);ringXZ(ufo,1.55,[.86,.32,1],.62,0,84);
 for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*1.82,z=Math.sin(a)*1.34;sphere(ufo,x,.42,z,.13,i%3===0?[1,.35,.78]:[.2,.95,1],4,7);line(ufo.lines,[x,.4,z],[x*1.12,.13,z*1.12],[.4,.85,1,.65]);}
 ringXZ(ufo,.72,[.65,.48,1],1.22,0,64);
 // SKY GLIDER: fully volumetric swept-wing craft, with a central fuselage,
 // twin wing spars, tailplane, canopy and two emissive engine pods.
 const glider=geom();
 const boostFlare=geom();
 line(boostFlare.lines,[-.9,.2,-1.8],[-1.0,.13,-4.8],[.15,.86,1,.82]);
 line(boostFlare.lines,[.9,.2,-1.8],[1.0,.13,-4.8],[.78,.32,1,.82]);
 const gBodyTop=[0,.58,2.0],gBodyBottom=[0,.12,-1.85];
 tri(glider,gBodyTop,[-.42,.3,-1.55],[.42,.3,-1.55],[.34,.74,.98,1]);
 tri(glider,gBodyTop,[-.42,.3,-1.55],[-.18,.18,-2.05],[.16,.38,.72,1]);
 tri(glider,gBodyTop,[.42,.3,-1.55],[.18,.18,-2.05],[.62,.3,.92,1]);
 quad(glider,[0,.48,.65],[-5.7,.12,-.9],[-4.5,.1,-1.65],[-.18,.3,-1.1],[.14,.66,.82,1]);
 quad(glider,[0,.48,.65],[5.7,.12,-.9],[4.5,.1,-1.65],[.18,.3,-1.1],[.14,.66,.82,1]);
 quad(glider,[0,.35,-1.1],[-1.85,.08,-2.0],[-1.15,.12,-2.55],[0,.2,-1.85],[.38,.36,.78,1]);
 quad(glider,[0,.35,-1.1],[1.85,.08,-2.0],[1.15,.12,-2.55],[0,.2,-1.85],[.38,.36,.78,1]);
 sphere(glider,0,.62,.48,.36,[.36,.94,1],8,14);
 for(const side of [-1,1]){
  const wingRoot=[side*.62,.28,-.45],wingTip=[side*5.2,.13,-1.15];
  line(glider.lines,wingRoot,wingTip,[.28,.92,1,.95]);
  line(glider.lines,[side*1.1,.3,-.55],[side*4.4,.15,-1.28],[.72,.44,1,.82]);
  box(glider,side*1.35,.16,-1.18,.38,.25,.9,[.12,.18,.42]);
  ringXZ(glider,.22,[.32,.96,1],.2,-1.58,28,side*1.35);
  line(glider.lines,[side*1.35,.16,-1.55],[side*1.35,.08,-2.65],[.25,.95,1,.9]);
 }
 line(glider.lines,[0,.55,1.9],[0,.82,2.28],[.7,.94,1,1]);

 // Dimension-specific architecture: every major world gets its own 3D language.
 function makeDimensionGeo(key){
  const g=geom(),p=palettes[key]||palettes.home,a=p.a,b=p.b,c=p.c;
  const edge=(x,y,z,rx,ry,col)=>{for(let i=0;i<64;i++){const t=i/64*Math.PI*2,u=(i+1)/64*Math.PI*2;line(g.lines,[x+Math.cos(t)*rx,y+Math.sin(t)*ry,z],[x+Math.cos(u)*rx,y+Math.sin(u)*ry,z],[...col,.9]);}};
  const crystal=(x,z,h,col)=>{const top=[x,h,z],base=[[x-1,0,z-1],[x+1,0,z-1],[x+1,0,z+1],[x-1,0,z+1]];for(let i=0;i<4;i++){tri(g,top,base[i],base[(i+1)%4],[...col,.72]);line(g.lines,top,base[i],[...col,1]);}line(g.lines,base[0],base[2],[...col,.55]);};
  if(key==='products'){
   for(let i=0;i<5;i++){const x=(i-2)*7,z=12+i*13,y=3+(i%2)*2;torusLines(g,x,y,z,2.2+i*.23,.08,a,60);sphere(g,x,y,z,.72,b,8,14);box(g,x,0,z+3.4,1.15,3.8+(i%3)*1.6,.8,c.map(v=>v*.48));}
   for(let i=0;i<38;i++){const x=-18+i*.96,z=75+Math.sin(i*.22)*2,y=2.3+Math.sin(i*.52)*1.25;line(g.lines,[x,y,z],[x,y+1.1+Math.abs(Math.cos(i*.47))*3,z],[...a,.7]);}
  }else if(key==='music'){
   sphere(g,0,8,35,3.1,b,12,22);torusLines(g,0,8,35,6.3,.12,a,110);torusLines(g,0,8,35,8.1,.06,c,110);
   edge(0,8,35,10,5,a);edge(0,8,35,12,7,b);
   for(let i=0;i<16;i++){const t=i*Math.PI*2/16,x=Math.cos(t)*14,z=35+Math.sin(t)*14,y=2.5+Math.sin(i*1.7)*3;sphere(g,x,y,z,.42,i%2?a:c,6,10);line(g.lines,[0,8,35],[x,y,z],[...b,.43]);}
  }else if(key==='games'){
   for(let i=0;i<13;i++){const side=i%2?-1:1,x=side*(8+(i%4)*3.1),z=5+i*7,h=7+(i%5)*3.2;crystal(x,z,h,i%3===0?c:(i%3===1?a:b));}
   for(let i=0;i<7;i++){const z=15+i*11;torusLines(g,(i%2?1:-1)*10,2.4,z,2.0,.07,c,54);}
  }else if(key==='technology'){
   for(let i=0;i<7;i++){const x=(i-3)*5.5,z=10+(i%3)*18,h=8+(i%4)*3;box(g,x,0,z,1.8,h,1.8,a.map(v=>v*.55));sphere(g,x,h+1,z,.8,b,7,12);torusLines(g,x,h*.55,z,2.2,.045,c,52);}
   for(let i=0;i<6;i++){const z=8+i*12;line(g.lines,[-20,1.5,z],[20,1.5,z],[...a,.42]);line(g.lines,[-20,1.5,z],[0,9,z+5],[...b,.54]);line(g.lines,[20,1.5,z],[0,9,z+5],[...c,.54]);}
  }else if(key==='roadmap'){
   for(let i=0;i<6;i++){const z=8+i*13,w=5+i*.7,h=8+i*.8;edge(0,h,z,w,h*.62,i%2?a:b);box(g,-w,0,z,.35,h,1.0,a.map(v=>v*.45));box(g,w,0,z,.35,h,1.0,b.map(v=>v*.45));sphere(g,0,h,z,.56,c,7,12);}
  }else if(key==='investors'){
   for(let i=0;i<6;i++){const x=(i-2.5)*7,z=18+(i%2)*24,h=12+(i%3)*4;box(g,x,0,z,2.5,h,2.5,a.map(v=>v*.58));edge(x,h+1,z,2.2,2.2,b);}
   torusLines(g,0,13,48,13,.1,c,120);sphere(g,0,13,48,1.3,b,10,18);
  }else if(key==='community'){
   for(let i=0;i<5;i++){const x=(i-2)*7,z=14+i*10,h=8+(i%2)*3;edge(x,h*.6,z,3,h*.6,a);sphere(g,x,h*.6,z,.82,b,8,14);line(g.lines,[x-3,0,z],[x-3,h*.6,z],[...c,.8]);line(g.lines,[x+3,0,z],[x+3,h*.6,z],[...c,.8]);}
   for(let i=0;i<16;i++){const t=i*Math.PI*2/16,x=Math.cos(t)*16,y=7+Math.sin(t)*4,z=48+Math.sin(t*2)*4;sphere(g,x,y,z,.34,i%2?a:c,6,9);}
  }
  return g;
 }

 // Small escort drones and crystalline debris animate around the flight corridor.
 const drone=geom();
 sphere(drone,0,.1,0,.42,[.12,.35,.7],6,10);
 for(const side of [-1,1]){line(drone,[0,.1,0],[side*1.7,.08,-.2],[.25,.92,1,1]);sphere(drone,side*1.8,.08,-.2,.24,[.25,.8,1],5,8);ringXZ(drone,.3,[.25,.9,1],.08,-.2,22,side*1.8);}
 line(drone,[-.34,.12,0],[0,.42,.18],[.8,.45,1,1]);line(drone,[.34,.12,0],[0,.42,.18],[.8,.45,1,1]);

 let fallback=false,glCanvas2d=null,ctx2d=null;
 function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'Shader compile failed');return s;}
 function initGL(){
  try{
   gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'});
   if(!gl)throw new Error('WebGL unavailable');
   const vs=`attribute vec3 aPosition;attribute vec4 aColor;uniform mat4 uMVP;uniform float uPointSize;varying vec4 vColor;void main(){gl_Position=uMVP*vec4(aPosition,1.0);gl_PointSize=uPointSize;vColor=aColor;}`;
   const fs=`precision mediump float;varying vec4 vColor;uniform float uPulse;uniform float uAlpha;void main(){vec4 c=vColor;float glow=.78+.22*uPulse;gl_FragColor=vec4(c.rgb*glow,c.a*uAlpha);}`;
   program=gl.createProgram();gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);uniforms={pos:gl.getAttribLocation(program,'aPosition'),color:gl.getAttribLocation(program,'aColor'),mvp:gl.getUniformLocation(program,'uMVP'),point:gl.getUniformLocation(program,'uPointSize'),pulse:gl.getUniformLocation(program,'uPulse'),alpha:gl.getUniformLocation(program,'uAlpha')};
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   return true;
  }catch(e){console.warn('GITI WebGL fallback:',e);fallback=true;return initFallback();}
 }
 function initFallback(){canvas.style.display='none';$('#driveCraftVisual')?.classList.add('fallback');glCanvas2d=document.createElement('canvas');glCanvas2d.id='gitiDriveFallbackCanvas';glCanvas2d.width=1280;glCanvas2d.height=720;glCanvas2d.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;display:block';stage.appendChild(glCanvas2d);ctx2d=glCanvas2d.getContext('2d');return !!ctx2d;}
 function bindMesh(mesh,mode,mvp,alpha=1,pulse=.5,pointSize=2){if(!mesh)return;gl.uniformMatrix4fv(uniforms.mvp,false,mvp);gl.uniform1f(uniforms.alpha,alpha);gl.uniform1f(uniforms.pulse,pulse);gl.uniform1f(uniforms.point,pointSize);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.enableVertexAttribArray(uniforms.pos);gl.vertexAttribPointer(uniforms.pos,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(uniforms.color);gl.vertexAttribPointer(uniforms.color,4,gl.FLOAT,false,28,12);gl.drawArrays(mode,0,mesh.count);}
 let mGrid,mCity,mStars,mPlanet,mShip,mJet,mUfo,mGlider,mDrone,mBoostFlare,portalMeshes=[],dimensionMeshes={};
 function buildMeshes(){
  mGrid=meshFrom(grid,gl);mCity=meshFrom(city,gl);mStars=meshFrom(stars,gl);mPlanet=meshFrom(planet,gl);mShip=meshFrom(ship,gl);mJet=meshFrom(jet,gl);mUfo=meshFrom(ufo,gl);mGlider=meshFrom(glider,gl);mDrone=meshFrom(drone,gl);mBoostFlare=meshFrom(boostFlare,gl);
  ['products','music','games','technology','roadmap','investors','community'].forEach(key=>{dimensionMeshes[key]=meshFrom(makeDimensionGeo(key),gl);});
  portals.forEach((p,i)=>{const g=geom(),core=geom(),spark=geom(),c=p.color;ringXY(g,4.15,c,3.3,0,110);ringXY(g,3.65,c.map(v=>v*.72),3.3,0,100);ringXY(g,2.75,c.map(v=>v*1.2),3.3,0,86);for(let k=0;k<12;k++){const a=k*Math.PI/6;line(g.lines,[Math.cos(a)*4.2,3.3+Math.sin(a)*4.2,0],[Math.cos(a)*4.78,3.3+Math.sin(a)*4.78,0],[...c,1]);const sx=Math.cos(a)*2.25,sy=3.3+Math.sin(a)*2.25;pushV(spark.points,[sx,sy,.16],[c[0],c[1],c[2],.9]);}
   sphere(core,0,3.3,.15,.78,c,8,14);ringXY(core,1.05,c.map(v=>Math.min(1,v*1.25)),3.3,.2,72);
   line(g.lines,[-5,0,0],[5,0,0],[...c,.6]);portalMeshes[i]={frame:meshFrom(g,gl),core:meshFrom(core,gl),spark:meshFrom(spark,gl)};
  });
 }
 function createTag(p){const btn=document.createElement('button');btn.type='button';btn.className='portal-tag';btn.style.setProperty('--portal-color',`rgb(${p.color.map(v=>Math.round(v*255)).join(',')})`);btn.innerHTML=`${p.name}<small>${p.sub}</small>`;btn.addEventListener('click',()=>enterPortal(p));$('.drive-portal-tags')?.appendChild(btn);portalTags.set(p.id,btn);}
 portals.forEach(createTag);

 // ---------- Camera and draw ----------
 let width=1,height=1,dpr=1,projection=mat4.identity(),view=mat4.identity(),vp=mat4.identity(),elapsed=0;
 const visualPalette={sky:[...palettes.home.sky],a:[...palettes.home.a],b:[...palettes.home.b],c:[...palettes.home.c],ground:[...palettes.home.ground]};
 let activeDimension='home',previousDimension='home',dimensionBlend=1;
 function updateDimension(dt){const next=dimensionMeshes[palette]?palette:'home';if(next!==activeDimension){previousDimension=activeDimension;activeDimension=next;dimensionBlend=0;}dimensionBlend=Math.min(1,dimensionBlend+dt*1.05);}
 function transitionPalette(dt){const target=palettes[palette]||palettes.home,k=1-Math.exp(-dt*1.65);for(const key of ['sky','a','b','c','ground'])for(let i=0;i<3;i++)visualPalette[key][i]=mix(visualPalette[key][i],target[key][i],k);return visualPalette;}
 function resize(){const r=stage.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);canvas.style.width='100%';canvas.style.height='100%';if(gl){gl.viewport(0,0,canvas.width,canvas.height);}projection=mat4.perspective(Math.PI/3.05,width/height,.12,340);}
 addEventListener('resize',resize,{passive:true});
 function getVP(){const eye=[player.x*.72,3.2+lookY*.65,player.z-8],target=[player.x+lookX*8,1.2+lookY*1.2,player.z+22];view=mat4.lookAt(eye,target,[0,1,0]);vp=mat4.mul(projection,view);return vp;}
 function project(x,y,z){const m=vp,px=m[0]*x+m[4]*y+m[8]*z+m[12],py=m[1]*x+m[5]*y+m[9]*z+m[13],pz=m[2]*x+m[6]*y+m[10]*z+m[14],pw=m[3]*x+m[7]*y+m[11]*z+m[15];if(pw<=.05)return null;const nx=px/pw,ny=py/pw;return {x:(nx*.5+.5)*width,y:(1-(ny*.5+.5))*height,depth:pz/pw,w:pw,visible:Math.abs(nx)<1.5&&Math.abs(ny)<1.5};}
 function renderGL(dt){
  const pal=transitionPalette(dt),seconds=elapsed,craft=craftProfiles[selectedVehicle]||craftProfiles.jet;updateDimension(dt);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(pal.sky[0],pal.sky[1],pal.sky[2],.24);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const v=getVP(),identity=mat4.identity();
  bindMesh(mStars.points,gl.POINTS,v,.88,.5,Math.max(1.1,1.9*dpr));
  bindMesh(mGrid.lines,gl.LINES,v,.78,.65,1);
  bindMesh(mCity.tri,gl.TRIANGLES,v,.85,.4,1);bindMesh(mCity.lines,gl.LINES,v,.72,.55,1);
  // Cross-fade between distinct volumetric dimension architectures, not only colour palettes.
  const drawDimension=(key,alpha,rotation)=>{const mesh=dimensionMeshes[key];if(!mesh||alpha<=.005)return;const world=mat4.model(0,0,player.z+31,rotation,1,1,1),m=mat4.mul(v,world);bindMesh(mesh.tri,gl.TRIANGLES,m,alpha*.58,.78,1);bindMesh(mesh.lines,gl.LINES,m,alpha*.9,.92,1.55*dpr);};
  if(previousDimension!==activeDimension)drawDimension(previousDimension,1-dimensionBlend,-seconds*.018);
  drawDimension(activeDimension,dimensionBlend,seconds*.024);
  // Distant planet with rotating orbital rings.
  const planetModel=mat4.model(0,18,142,seconds*.06,3.5,3.5,3.5),pm=mat4.mul(v,planetModel);bindMesh(mPlanet.tri,gl.TRIANGLES,pm,.78,.65,1);bindMesh(mPlanet.lines,gl.LINES,pm,.85,.65,1);
  // The player's vehicle is a genuine 3D mesh in the world, not a 2D image overlay.
  const activeCraft=selectedVehicle==='ufo'?mUfo:(selectedVehicle==='glider'?mGlider:mJet);
  const craftYaw=clamp(-player.vx*.026+lookX*.12,-.5,.5);
  const craftPitch=clamp(-player.vz*.008,-.22,.16);
  const craftRoll=clamp(-player.vx*.038,-.5,.5);
  const craftScale=selectedVehicle==='ufo'?.78:(selectedVehicle==='glider'?.63:.66);
  const craftWorld=flightModel(player.x,1.05+player.hop*.45,player.z+3.1,craftYaw,craftPitch,craftRoll,craftScale);
  const craftMVP=mat4.mul(v,craftWorld);
  bindMesh(activeCraft?.tri,gl.TRIANGLES,craftMVP,.98,.85,1);
  bindMesh(activeCraft?.lines,gl.LINES,craftMVP,1,.95,1.7*dpr);
  // A short animated ion exhaust gives thrust a readable 3D direction.
  if(input.boost||input.gamepadBoost){
   const flareScale=mat4.model(0,0,0,0,1,1,1.05+Math.sin(seconds*29)*.19);
   bindMesh(mBoostFlare?.lines,gl.LINES,mat4.mul(craftMVP,flareScale),.88,.98,2.8*dpr);
  }

  // Portals: breathing frames, rotating inner cores, spark points and vertical energy shimmer.
  portals.forEach((p,i)=>{const pulse=.5+.5*Math.sin(seconds*2.1+i*.88),rot=Math.sin(seconds*.42+i)*.1+seconds*(i%2?.045:-.035),bob=Math.sin(seconds*1.6+i)*.22;const model=mat4.model(p.x,bob,p.z,rot,1+pulse*.045,1+pulse*.035,1),m=mat4.mul(v,model);const coreModel=mat4.model(p.x,bob+0.05,p.z, -rot*1.7+seconds*.18, .7+pulse*.18,.7+pulse*.18,.7+pulse*.18),cm=mat4.mul(v,coreModel);bindMesh(portalMeshes[i].frame.lines,gl.LINES,m,.58+pulse*.38,pulse,1.5*dpr);bindMesh(portalMeshes[i].core.tri,gl.TRIANGLES,cm,.48+pulse*.42,pulse,1);bindMesh(portalMeshes[i].core.lines,gl.LINES,cm,.9,pulse,1.3*dpr);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);bindMesh(portalMeshes[i].spark.points,gl.POINTS,m,.65+pulse*.3,pulse,3.2*dpr);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);});
  // Animated escort drones sweep around the flight corridor at different depths.
  for(let i=0;i<7;i++){const side=i%2?1:-1,z=player.z+18+i*15,x=side*(10+Math.sin(seconds*.72+i*1.4)*4),y=5.8+Math.sin(seconds*1.35+i)*1.25,ry=Math.sin(seconds*.72+i)*.18,sc=.38+(i%3)*.09,dm=mat4.model(x,y,z,ry,sc,sc,sc),dv=mat4.mul(v,dm);bindMesh(mDrone.tri,gl.TRIANGLES,dv,.72,.7,1);bindMesh(mDrone.lines,gl.LINES,dv,.95,.95,1.7*dpr);}
  // Moving beacons and debris create a stronger sense of depth and speed.
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  for(let i=0;i<15;i++){const z=player.z+12+i*10,x=Math.sin(seconds*.32+i*1.7)*(17+(i%3)*5),y=9+Math.cos(seconds*.8+i)*2.8,r=.18+(i%4)*.07;const beacon=mat4.model(x,y,z,seconds*.22+i,r,r*1.8,r),bm=mat4.mul(v,beacon);bindMesh(mPlanet.lines,gl.LINES,bm,.18,.8,1.4*dpr);}
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  // Vehicle is rendered by the dedicated animated SVG craft layer in the DOM.
  // This keeps the aircraft visible even when WebGL is blocked by browser/GPU settings.
  craftChange=Math.max(0,craftChange-dt*1.5);
  // Update floating DOM portal nameplates from exact 3D projection.
  portals.forEach(p=>{const tag=portalTags.get(p.id),pt=project(p.x,6.4,p.z);if(!tag)return;const d=Math.hypot(p.x-player.x,p.z-player.z);tag.classList.toggle('near',nearPortal===p);if(pt&&pt.visible&&pt.depth<1){tag.style.left=pt.x+'px';tag.style.top=pt.y+'px';tag.classList.add('visible');}else tag.classList.remove('visible');});
 }
 function renderFallback(dt){
  const w=1280,h=720,c=ctx2d,pal=transitionPalette(dt);c.clearRect(0,0,w,h);const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,`rgb(${pal.sky.map(v=>Math.round(v*255)).join(',')})`);sky.addColorStop(.65,'#0b0a28');sky.addColorStop(1,'#02040e');c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=0;i<100;i++){const x=(i*139+Math.sin(elapsed+i)*24)%w,y=(i*67)%330;c.fillStyle=`rgba(160,220,255,${.2+.6*((i%7)/7)})`;c.fillRect(x,y,2,2);}
  const horizon=340;for(let i=0;i<18;i++){const z=1+i/18*2.7,y=horizon+(i*i)*8;c.strokeStyle=`rgba(70,190,255,${.04+i*.006})`;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}for(let i=0;i<32;i++){const x=w/2+(i-16)*70;c.strokeStyle='rgba(60,180,255,.15)';c.beginPath();c.moveTo(w/2+(i-16)*2,horizon);c.lineTo(x,h);c.stroke();}
  portals.forEach((p,i)=>{const z=p.z-player.z+18,x=w/2+(p.x-player.x)*500/Math.max(8,z),y=horizon+1500/Math.max(8,z),r=300/Math.max(7,z);if(z<0||r<3)return;const col=`rgb(${p.color.map(v=>Math.round(v*255)).join(',')})`;c.strokeStyle=col;c.shadowBlur=24;c.shadowColor=col;c.lineWidth=3;c.beginPath();c.ellipse(x,y,r,r*1.5,0,0,Math.PI*2);c.stroke();c.shadowBlur=0;c.fillStyle='#eaffff';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(p.name,x,y-r*1.7);});
  // GPU fallback keeps navigation visible; detailed 3D craft is rendered whenever WebGL is available.
 }
 function getNearestPortal(){let best=null,bd=Infinity;for(const p of portals){const d=Math.hypot((p.x-player.x)*.9,(p.z-player.z));if(d<bd){bd=d;best=p;}}return bd<13?best:null;}
 function emitSfx(type){try{document.dispatchEvent(new CustomEvent('giti:sfx',{detail:{type}}));}catch(_){}}
 function enterPortal(p){
  if(!p||warpBusy)return;emitSfx('portal');warpBusy=true;
  const warp=$('#gitiWarpScreen'),dest=$('#warpDestination');if(dest)dest.textContent='ENTERING / '+p.name;
  if(warp){warp.style.setProperty('--warp-color',`rgb(${p.color.map(v=>Math.round(v*255)).join(',')})`);warp.classList.add('active');warp.setAttribute('aria-hidden','false');}
  stage.classList.add('portal-departure');
  setTimeout(()=>{try{const href=p.href;if(href.startsWith('#')){const target=document.querySelector(href);if(target){target.classList.add('portal-arrival');target.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});setTimeout(()=>target.classList.remove('portal-arrival'),1500);}setTimeout(()=>{if(warp){warp.classList.remove('active');warp.setAttribute('aria-hidden','true');}stage.classList.remove('portal-departure');warpBusy=false;},reduced?80:520);}else{location.href=href;}}catch(e){location.href=p.href;}},reduced?120:760);
 }
 function updateRail(){rail.forEach(btn=>btn.classList.toggle('active',btn.dataset.driveTarget===nearPortal?.id));}
 // Every in-site navigation can use the same cinematic portal transition, not only the 3D labels.
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href]');if(!link||link.target==='_blank'||e.defaultPrevented)return;
  const href=link.getAttribute('href');if(!href||href==='#'||href.startsWith('mailto:')||href.startsWith('tel:'))return;
  const inPage=href.startsWith('#'),hyper=link.matches('[data-hyper]');if(!inPage&&!hyper)return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const label=(link.querySelector('b')?.textContent||link.getAttribute('aria-label')||link.textContent||'NEW WORLD').trim().replace(/\s+/g,' ').slice(0,36).toUpperCase();
  const color=link.classList.contains('hyper-play')?[1,.28,.68]:link.classList.contains('hyper-audio')?[.24,.9,1]:link.classList.contains('hyper-motion')?[.18,1,.72]:link.classList.contains('hyper-partners')?[1,.72,.34]:[.55,.42,1];
  enterPortal({name:label,href,color});
 },true);
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.04,(now-last)/1000||.016);last=now;elapsed+=dt;
  // Keyboard/touch movement.
  let accel=(input.forward?1:0)-(input.back?1:0),steer=(input.right?1:0)-(input.left?1:0);
  if(autoCruise&&accel===0)accel=.34;
  if(mouseSteerOn)steer+=mouseSteer*.9;
  const craft=craftProfiles[selectedVehicle]||craftProfiles.jet;
  // Gamepad support (left stick, A / B, triggers).
  try{const pads=navigator.getGamepads?.();const gp=pads&&Array.from(pads).find(p=>p&&p.connected);if(gp){steer+=Math.abs(gp.axes?.[0]||0)>.18?gp.axes[0]:0;accel+=Math.abs(gp.axes?.[1]||0)>.18?-gp.axes[1]:0;if(gp.buttons?.[0]?.pressed)enterNearest();input.gamepadBoost=!!gp.buttons?.[1]?.pressed;}else{input.gamepadBoost=false;}}catch(_){input.gamepadBoost=false;}
  const boostingNow=!!(input.boost||input.gamepadBoost);if(boostingNow&&!wasBoosting)emitSfx('boost');if(!boostingNow&&wasBoosting)emitSfx('boostEnd');wasBoosting=boostingNow;
  const boost=boostingNow?craft.boost:1;
  player.vz+=accel*craft.accel*dt;player.vz=clamp(player.vz,-6,craft.maxSpeed*boost);player.vx+=steer*craft.turn*dt;player.vx*=Math.pow(selectedVehicle==='ufo'?.88:.82,dt*60);player.vz*=Math.pow((accel===0&&!autoCruise)?.92:.994,dt*60);player.vx=clamp(player.vx,-(selectedVehicle==='ufo'?12:10),selectedVehicle==='ufo'?12:10);
  player.x=clamp(player.x+player.vx*dt,-27,27);player.z=Math.max(-5,player.z+player.vz*dt);
  if(player.hop>0||player.hopV>0){player.hop+=player.hopV*dt;player.hopV-=20*dt;if(player.hop<0){player.hop=0;player.hopV=0;}}
  if(orientationOn){targetLookX=gyroX*.16;targetLookY=gyroY*.08;}
  if(!mouseSteerOn)targetLookX+=player.vx*.006;lookX=mix(lookX,targetLookX,.055);lookY=mix(lookY,targetLookY,.045);
  const previousNear=nearPortal;nearPortal=getNearestPortal();if(nearPortal&&nearPortal!==previousNear)emitSfx('near');if(prompt){prompt.classList.toggle('show',!!nearPortal);prompt.textContent=nearPortal?`PRESS E OR TAP · ENTER ${nearPortal.name}`:'PICK A CRAFT · W / ↑ TO FLY · TAP A PORTAL';}
  const craftVisual=$('#driveCraftVisual');if(craftVisual){craftVisual.style.setProperty('--craft-drift-x',(player.x*3.1).toFixed(1)+'px');craftVisual.style.setProperty('--craft-lift',(-Math.max(0,player.hop)*3.1).toFixed(1)+'px');craftVisual.style.setProperty('--craft-bank',clamp(-player.vx*1.15+lookX*9,-16,16).toFixed(1)+'deg');craftVisual.style.setProperty('--craft-pitch',clamp(-player.vz*.28,-9,5).toFixed(1)+'deg');craftVisual.classList.toggle('boosting',!!(input.boost||input.gamepadBoost));}
  updateRail();if(speedEl)speedEl.textContent=Math.round(Math.abs(player.vz)*3.6)+' KM/H';if(coordsEl)coordsEl.textContent=`X ${player.x.toFixed(1)} · Z ${player.z.toFixed(0)}`;
  if(gl&&!fallback)renderGL(dt);else if(ctx2d)renderFallback(dt);
 }
 function enterNearest(){if(nearPortal)enterPortal(nearPortal);else if(toast){toast.textContent='MOVE CLOSER TO A PORTAL';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1200);}}

 // ---------- Input ----------
 const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'boost',ShiftRight:'boost'};
 addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(keyMap[e.code]&&stage.contains(document.activeElement)||keyMap[e.code]&&stage.matches(':hover')){input[keyMap[e.code]]=true;e.preventDefault();}if(e.code==='Space'&&(stage.matches(':hover')||stage.contains(document.activeElement))){player.hopV=8.6;e.preventDefault();}if(e.code==='KeyE'&&(stage.matches(':hover')||stage.contains(document.activeElement))){enterNearest();e.preventDefault();}if(e.code==='KeyM'&&(stage.matches(':hover')||stage.contains(document.activeElement))){$('#hyperMenuOpen')?.click();e.preventDefault();}});
 addEventListener('keyup',e=>{if(keyMap[e.code])input[keyMap[e.code]]=false;});
 addEventListener('blur',()=>Object.keys(input).forEach(k=>input[k]=false));
 canvas.addEventListener('pointerdown',e=>{canvas.focus?.();dragging=true;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;if(dragging&&lastPointer){const dx=e.clientX-lastPointer.x;targetLookX=clamp(targetLookX+dx/r.width*.65,-.45,.45);lastPointer={x:e.clientX,y:e.clientY};}else if(mouseSteerOn){mouseSteer=clamp(nx*2,-1,1);targetLookY=ny*.09;}else if(!orientationOn){targetLookX=nx*.22;targetLookY=ny*.12;}});
 canvas.addEventListener('pointerleave',()=>{if(mouseSteerOn)mouseSteer=0;});
 canvas.addEventListener('pointerup',()=>{dragging=false;lastPointer=null;});canvas.addEventListener('pointercancel',()=>{dragging=false;lastPointer=null;});
 // Click on the 3D projection of a portal to enter; use the projected portal centre.
 canvas.addEventListener('click',e=>{if(!gl||fallback)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=Infinity;portals.forEach(p=>{const pt=project(p.x,3.3,p.z);if(!pt)return;const d=Math.hypot(pt.x-mx,pt.y-my);if(d<bd){bd=d;best=p;}});if(best&&bd<Math.max(48,width*.055))enterPortal(best);});
 mobileButtons.forEach(btn=>{const k=btn.dataset.driveKey;const down=e=>{e.preventDefault();if(k==='enter')enterNearest();else if(k==='boost')input.boost=true;else input[k]=true;btn.classList.add('active');};const up=e=>{e.preventDefault();if(k==='boost')input.boost=false;else if(k!=='enter')input[k]=false;btn.classList.remove('active');};btn.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(n=>btn.addEventListener(n,up));});
 rail.forEach(btn=>btn.addEventListener('click',()=>{const p=portals.find(v=>v.id===btn.dataset.driveTarget);if(p)enterPortal(p);}));
 document.querySelectorAll('[data-world-beacon]').forEach(btn=>btn.addEventListener('click',()=>{const p=portals.find(v=>v.id===btn.dataset.worldBeacon);if(p)enterPortal(p);}));
 $('#driveEnter')?.addEventListener('click',enterNearest);$('#driveReset')?.addEventListener('click',()=>{player.x=0;player.z=0;player.vx=0;player.vz=0;targetLookX=targetLookY=0;input.boost=false;autoCruise=false;const b=$('#driveAutoCruise');if(b){b.classList.remove('active');b.setAttribute('aria-pressed','false');b.textContent='▶ AUTO FLY';}});$('#driveHyper')?.addEventListener('click',()=>$('#hyperMenuOpen')?.click());$('#driveSound')?.addEventListener('click',()=>$('#ambientToggle')?.click());
 // Aircraft / UFO / glider switcher.
 $$('[data-vehicle]').forEach(btn=>btn.addEventListener('click',()=>{
  selectedVehicle=btn.dataset.vehicle;craftChange=1;player.vx*=.55;emitSfx('craft');
  $$('[data-vehicle]').forEach(b=>{const on=b===btn;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  document.querySelectorAll('[data-craft-model]').forEach(model=>model.classList.toggle('active',model.dataset.craftModel===selectedVehicle));
  const names={jet:['NEBULA JET','HIGH SPEED / VECTOR DRIVE'],ufo:['AETHER UFO','ANTI-GRAVITY / HOVER DRIVE'],glider:['SKY GLIDER','SMOOTH / THERMAL FLIGHT']};
  const pair=names[selectedVehicle]||names.jet;const nameLabel=$('#craftNameLabel'),modeLabel=$('#craftModeLabel');if(nameLabel)nameLabel.textContent=pair[0];if(modeLabel)modeLabel.textContent=pair[1];
  if(statusWorld)statusWorld.textContent=pair[0]+' / READY';
  if(toast){toast.textContent='CRAFT DEPLOYED · '+pair[0];toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1300);}
 }));
 $('#driveAutoCruise')?.addEventListener('click',e=>{autoCruise=!autoCruise;e.currentTarget.classList.toggle('active',autoCruise);e.currentTarget.setAttribute('aria-pressed',String(autoCruise));e.currentTarget.textContent=autoCruise?'Ⅱ AUTO FLY ON':'▶ AUTO FLY';});
 $('#driveMouseSteer')?.addEventListener('click',e=>{mouseSteerOn=!mouseSteerOn;e.currentTarget.classList.toggle('active',mouseSteerOn);e.currentTarget.setAttribute('aria-pressed',String(mouseSteerOn));e.currentTarget.textContent=mouseSteerOn?'⌖ MOUSE PILOT ON':'⌖ MOUSE PILOT';});
 $('#driveMotionEnable')?.addEventListener('click',async()=>{try{if(typeof DeviceOrientationEvent==='undefined')throw new Error('Motion sensors are not available.');if(typeof DeviceOrientationEvent.requestPermission==='function'){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted')throw new Error('Permission was not granted.');}addEventListener('deviceorientation',e=>{if(e.gamma==null||e.beta==null)return;gyroX=clamp(e.gamma/35,-1,1);gyroY=clamp((e.beta-45)/35,-1,1);},{passive:true});orientationOn=true;$('#driveMotionEnable').textContent='TILT ACTIVE';}catch(e){$('#driveMotionEnable').textContent='MOTION UNAVAILABLE';}});
 // Section palette follows the current chapter as the visitor scrolls through the website.
 const sectionPalette={home:'home',about:'about',ecosystem:'ecosystem',products:'products',music:'music',games:'games',technology:'technology',roadmap:'roadmap',investors:'investors',community:'community',contact:'contact'};
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{const top=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(top){palette=sectionPalette[top.target.id]||'home';document.documentElement.style.setProperty('--world-accent',`rgb(${(palettes[palette].a).map(v=>Math.round(v*255)).join(',')})`);if(statusWorld)statusWorld.textContent=nearPortal?('APPROACH / '+nearPortal.name):(palette.toUpperCase()+' / ACTIVE');}}, {threshold:[.12,.25,.4,.55],rootMargin:'-18% 0px -25% 0px'});$$('main>section[id]').forEach(s=>observer.observe(s));}
 // Initialise WebGL and scene meshes. All local: no external 3D engine or CDN dependency.
 initGL();if(gl&&!fallback)buildMeshes();
 resize();if(statusWorld)statusWorld.textContent='HOME / ORIGIN';
 canvas.setAttribute('tabindex','0');canvas.setAttribute('aria-label','Interactive 3D GITI world. Choose a jet, UFO or glider. Use WASD or arrow keys to fly, E to enter nearby portals, click portals to travel, or enable mouse pilot.');
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);}else{last=performance.now();raf=requestAnimationFrame(frame);}});
 raf=requestAnimationFrame(frame);
})();
