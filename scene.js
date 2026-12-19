import * as THREE from 'three';

// GITI's actual visual DNA: Genesis 001 colours and the JUCE editor's lotus / crystal / signal language.
const PALETTES = {
  cyan:   { primary:0x22e6ff, secondary:0xff3df2, warm:0xe8b84a, violet:0x7b3cff, bg:0x04050f },
  violet: { primary:0x9c6cff, secondary:0xff3d92, warm:0x9dff64, violet:0x4722a8, bg:0x060412 },
  amber:  { primary:0xffc42d, secondary:0x2dffff, warm:0xffffdf, violet:0xff6b2d, bg:0x100b05 },
  teal:   { primary:0x32ffb5, secondary:0x2d81ff, warm:0xff38af, violet:0x168f80, bg:0x03100f },
  isatis: { primary:0x43d4c7, secondary:0xd17ca6, warm:0xe3b96e, violet:0x6b3e6c, bg:0x10070b },
  persia: { primary:0x5c91cb, secondary:0xb96b8e, warm:0xe5b76e, violet:0x5549a6, bg:0x080c1a },
  forest: { primary:0x82c99a, secondary:0xb98cc9, warm:0xd6c17c, violet:0x446f62, bg:0x07120f },
  noir:   { primary:0x9bb2c5, secondary:0x64758e, warm:0xd9d3c1, violet:0x3b465d, bg:0x05070d }
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function makePetalGeometry(length=1.42,width=.24,depth=.035){
  const shape=new THREE.Shape();
  shape.moveTo(0,0);
  shape.bezierCurveTo(width*1.15,length*.23,width*.92,length*.72,0,length);
  shape.bezierCurveTo(-width*.92,length*.72,-width*1.15,length*.23,0,0);
  return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.018,curveSegments:18});
}
function addLotus(parent,palette){
  const lotus=new THREE.Group(); parent.add(lotus);
  const layers=[
    {count:16,r:.2,l:1.55,w:.235,z:-.05,color:palette.primary,opacity:.66},
    {count:12,r:.12,l:1.17,w:.205,z:.045,color:palette.secondary,opacity:.56},
    {count:8,r:.04,l:.78,w:.17,z:.14,color:palette.warm,opacity:.64}
  ];
  for(const layer of layers){
    const geo=makePetalGeometry(layer.l,layer.w);
    for(let i=0;i<layer.count;i++){
      const m=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:layer.color,metalness:.6,roughness:.2,clearcoat:1,clearcoatRoughness:.1,transparent:true,opacity:layer.opacity,side:THREE.DoubleSide,emissive:layer.color,emissiveIntensity:.13}));
      m.rotation.z=i*Math.PI*2/layer.count;
      m.position.set(Math.cos(i*Math.PI*2/layer.count)*layer.r,Math.sin(i*Math.PI*2/layer.count)*layer.r,layer.z+(i%2)*.012);
      m.userData={phase:i/layer.count*Math.PI*2,layer:layers.indexOf(layer)};
      lotus.add(m);
    }
  }
  const heart=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,1),new THREE.MeshPhysicalMaterial({color:0xeafaff,metalness:.78,roughness:.08,clearcoat:1,emissive:palette.primary,emissiveIntensity:.75}));
  lotus.add(heart);
  const heartWire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.48,1)),new THREE.LineBasicMaterial({color:palette.warm,transparent:true,opacity:.72}));
  lotus.add(heartWire);
  return {group:lotus,heart,heartWire};
}

export function createUniverse(canvas){
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile=window.matchMedia('(max-width:760px)').matches;
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,reduced?1:(mobile?1:1.25)));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.setClearColor(0x000000,0);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,innerWidth/Math.max(1,innerHeight),.1,100);
  camera.position.set(0,.1,9.3);
  scene.add(new THREE.HemisphereLight(0xc9f0ff,0x10091d,1.35));
  const key=new THREE.PointLight(PALETTES.cyan.primary,42,24,2);key.position.set(3.5,3.8,4.2);scene.add(key);
  const fill=new THREE.PointLight(PALETTES.cyan.secondary,28,25,2);fill.position.set(-4,-2,1);scene.add(fill);
  const rim=new THREE.PointLight(PALETTES.cyan.warm,16,20,2);rim.position.set(1,-4,-1);scene.add(rim);

  const world=new THREE.Group();scene.add(world);
  const lotus=addLotus(world,PALETTES.cyan);
  const coreGroup=new THREE.Group();world.add(coreGroup);
  const core=new THREE.Mesh(new THREE.DodecahedronGeometry(.5,1),new THREE.MeshPhysicalMaterial({color:0x0b2637,metalness:.85,roughness:.12,clearcoat:1,clearcoatRoughness:.08,emissive:0x063e4a,emissiveIntensity:.65,flatShading:true}));
  coreGroup.add(core);
  const coreWire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.72,1)),new THREE.LineBasicMaterial({color:PALETTES.cyan.primary,transparent:true,opacity:.72}));coreGroup.add(coreWire);

  // Five orbital bands stand for the five GITI families; 50 crystal signals retain the product's Genesis index.
  const orbit=new THREE.Group();world.add(orbit);
  const ringMaterials=[];
  const radii=[1.82,2.18,2.56,2.95,3.28];
  const colors=[PALETTES.cyan.primary,PALETTES.cyan.secondary,PALETTES.cyan.warm,PALETTES.cyan.violet,0x9dff64];
  radii.forEach((r,i)=>{
    const mat=new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.3-i*.027});ringMaterials.push(mat);
    const torus=new THREE.Mesh(new THREE.TorusGeometry(r,i===0?.014:.008,8,240),mat);
    torus.rotation.set(.85+i*.19,.22+i*.34,i*.42);orbit.add(torus);
  });
  const nodeGroup=new THREE.Group();world.add(nodeGroup);
  const nodeMeshes=[],nodeMaterials=[];
  for(let family=0;family<5;family++){
    const pts=[];
    for(let j=0;j<10;j++){
      const a=j/10*Math.PI*2+family*.19;
      const r=2.23+family*.13;
      const pos=new THREE.Vector3(Math.cos(a)*r,Math.sin(a*2+family)*(.37+family*.035),Math.sin(a)*r*.58);
      pts.push(pos);
      const size=(j%5===0?.072:.042+(j%3)*.008);
      const col=[PALETTES.cyan.primary,PALETTES.cyan.secondary,PALETTES.cyan.warm,PALETTES.cyan.violet,0x9dff64][family];
      const geom=j%3===0?new THREE.OctahedronGeometry(size,1):new THREE.TetrahedronGeometry(size,1);
      const mat=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:j%5===0?.9:.34,metalness:.62,roughness:.19,flatShading:true});nodeMaterials.push(mat);
      const node=new THREE.Mesh(geom,mat);node.position.copy(pos);node.userData={index:family*10+j,family,phase:(family*10+j)*.47};nodeGroup.add(node);nodeMeshes.push(node);
    }
    const path=new THREE.CatmullRomCurve3([...pts,pts[0]],true,'centripetal');
    const tube=new THREE.Mesh(new THREE.TubeGeometry(path,140,.0045,5,true),new THREE.MeshBasicMaterial({color:colors[family],transparent:true,opacity:.23}));
    tube.rotation.set(family*.13,.2+family*.21,-family*.09);nodeGroup.add(tube);
  }

  // Three living modulation curves, updated in-place so the scene follows the LFO concept rather than generic particle noise.
  const lfoLines=[];
  for(let k=0;k<3;k++){
    const positions=new Float32Array(180*3);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:[PALETTES.cyan.primary,PALETTES.cyan.secondary,PALETTES.cyan.warm][k],transparent:true,opacity:.7}));
    line.position.z=.42-k*.2;world.add(line);lfoLines.push({line,positions,k});
  }

  // Sixteen sequencer beads encircle the centre. The active step is fed by AudioWorklet telemetry.
  const stepGroup=new THREE.Group();world.add(stepGroup);const stepMeshes=[];
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2;const bead=new THREE.Mesh(new THREE.OctahedronGeometry(i%4===0?.07:.048,1),new THREE.MeshStandardMaterial({color:PALETTES.cyan.primary,emissive:PALETTES.cyan.primary,emissiveIntensity:.35,metalness:.4,roughness:.28}));
    bead.position.set(Math.cos(a)*3.58,Math.sin(a)*3.58,.1);stepGroup.add(bead);stepMeshes.push(bead);
  }

  // A subtle Rub el Hizb / eight-point geometric star lattice, not a full-screen sci-fi texture.
  const starGroup=new THREE.Group();scene.add(starGroup);
  const starMat=new THREE.LineBasicMaterial({color:0x5b7f9e,transparent:true,opacity:.14});
  for(let i=0;i<28;i++){
    const x=(i%7-3)*2.15,y=(Math.floor(i/7)-1.5)*1.72;
    const shape=new THREE.Shape();
    const r=.18;
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,rr=j%2===0?r:r*.48;
      const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;
      if(j===0)shape.moveTo(px,py);else shape.lineTo(px,py);
    }
    shape.closePath();
    const points=shape.getPoints(32);const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,p.y,-8)));
    starGroup.add(new THREE.LineLoop(geo,starMat));
  }

  const count=mobile?230:520;const pos=new Float32Array(count*3);const col=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    pos[i*3]=(Math.random()-.5)*34;pos[i*3+1]=(Math.random()-.5)*24;pos[i*3+2]=-Math.random()*26-3;
    const q=Math.random();col[i*3]=q<.66?.13:.55;col[i*3+1]=q<.66?.72:.25;col[i*3+2]=q<.66?.89:.72;
  }
  const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));dustGeo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({size:mobile?.024:.03,vertexColors:true,transparent:true,opacity:.42,sizeAttenuation:true}));scene.add(dust);

  const target={x:0,y:0,motionX:0,motionY:0,scroll:0,energy:0,step:-1,lfo:[0,0,0]};
  const current={x:0,y:0};const clock=new THREE.Clock();let raf=0,running=true,themeName='cyan';let activePalette=PALETTES.cyan;
  const pPrimary=new THREE.Color(PALETTES.cyan.primary),pSecondary=new THREE.Color(PALETTES.cyan.secondary),pWarm=new THREE.Color(PALETTES.cyan.warm),pViolet=new THREE.Color(PALETTES.cyan.violet);
  const nodePalette=[new THREE.Color(PALETTES.cyan.primary),new THREE.Color(PALETTES.cyan.secondary),new THREE.Color(PALETTES.cyan.warm),new THREE.Color(PALETTES.cyan.violet),new THREE.Color(0x9dff64)];
  const ringPalette=[new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color()];
  const frameInterval=reduced?1000/20:(mobile?1000/30:1000/45);let lastFrame=0;
  const onPointer=e=>{target.x=(e.clientX/Math.max(1,innerWidth)-.5)*2;target.y=(e.clientY/Math.max(1,innerHeight)-.5)*2;};
  const onScroll=()=>target.scroll=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const onResize=()=>{camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,reduced?1:(innerWidth<760?1:1.25)));renderer.setSize(innerWidth,innerHeight,false);};
  const onTelemetry=e=>{const d=e.detail||{};target.energy=clamp((d.rms||0)*7,0,1);if(Number.isFinite(d.step))target.step=d.step;if(Array.isArray(d.lfo))target.lfo=d.lfo;};
  function setTheme(name='cyan'){
    activePalette=PALETTES[name]||PALETTES.cyan;themeName=name;
    pPrimary.setHex(activePalette.primary);pSecondary.setHex(activePalette.secondary);pWarm.setHex(activePalette.warm);pViolet.setHex(activePalette.violet);
    [activePalette.primary,activePalette.secondary,activePalette.warm,activePalette.violet,0x9dff64].forEach((c,i)=>nodePalette[i].setHex(c));
    [activePalette.primary,activePalette.secondary,activePalette.warm,activePalette.violet,activePalette.primary].forEach((c,i)=>ringPalette[i].setHex(c));
    if(scene.fog)scene.fog.color.setHex(activePalette.bg);
  }
  window.addEventListener('pointermove',onPointer,{passive:true});window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onResize,{passive:true});document.addEventListener('giti:telemetry',onTelemetry);document.addEventListener('visibilitychange',onVisibility);onScroll();
  function onVisibility(){if(document.hidden)cancelAnimationFrame(raf);else if(running){lastFrame=0;raf=requestAnimationFrame(animate);}}
  function animate(timestamp=0){if(!running||document.hidden)return;raf=requestAnimationFrame(animate);if(timestamp-lastFrame<frameInterval)return;lastFrame=timestamp;const t=clock.getElapsedTime(),m= reduced? .18:1;
    current.x+=(target.x-current.x)*(reduced?.018:.035);current.y+=(target.y-current.y)*(reduced?.018:.035);
    camera.position.x+=((current.x*.36+target.motionX*.2)-camera.position.x)*.018;
    camera.position.y+=((-current.y*.24-target.motionY*.18)-camera.position.y)*.018;
    camera.position.z+=(9.3-target.scroll*.44-camera.position.z)*.016;camera.lookAt(0,0,0);
    const heroFocus=Math.max(0,1-target.scroll*1.8);world.position.x+=( (mobile?0:-1.18+current.x*.12+target.motionX*.14)-world.position.x)*.012;
    world.position.y+=(Math.sin(t*.21)*.04+(target.scroll-.2)*.92-world.position.y)*.012;
    world.scale.setScalar(.91+heroFocus*.07+Math.sin(t*.6)*.003+target.energy*.025);
    world.rotation.y=t*.024*m+target.scroll*1.1+current.x*.06;world.rotation.x=-.08+Math.sin(t*.12)*.025*m+current.y*.03;
    lotus.group.rotation.z=t*.035*m;lotus.group.rotation.x=Math.sin(t*.18)*.06;lotus.heart.rotation.set(t*.17,t*.23,-t*.11);lotus.heart.scale.setScalar(1+target.energy*.18+Math.sin(t*1.4)*.025);
    coreGroup.rotation.set(t*.16*m,t*-.22*m,t*.08*m);core.rotation.x=t*.12*m;core.rotation.z=t*.19*m;
    orbit.rotation.y=-t*.018*m;orbit.rotation.z=Math.sin(t*.12)*.05;
    nodeGroup.rotation.y=t*.028*m;nodeGroup.rotation.x=Math.sin(t*.11)*.04;
    nodeMeshes.forEach(n=>{const s=1+Math.sin(t*1.15+n.userData.phase)*.045+target.energy*.16;n.scale.setScalar(s);n.rotation.x+=.0015*m;n.rotation.y+=.002*m;});
    stepGroup.rotation.z=-t*.045*m;
    stepMeshes.forEach((b,i)=>{const active=i===target.step;b.scale.setScalar(active?1.7:1+Math.sin(t*1.1+i*.7)*.07);b.material.emissiveIntensity=active?1.4:.35+target.energy*.6;});
    lfoLines.forEach(({line,positions,k})=>{const rate=[.85,1.13,.53][k],amp=.16+k*.07;for(let i=0;i<180;i++){const u=i/179;let v;if(k===0)v=Math.sin(u*Math.PI*6+t*rate);else if(k===1)v=Math.sin(u*Math.PI*2.7+t*rate)*Math.sin(u*Math.PI*8+t*.8);else v=Math.tanh(Math.sin(u*Math.PI*4+t*rate)*2.2);positions[i*3]=(u-.5)*5.1;positions[i*3+1]=v*(amp+target.energy*.23+Math.abs(target.lfo[k]||0)*.2);positions[i*3+2]=.04-k*.12;}line.geometry.attributes.position.needsUpdate=true;});
    const p=activePalette;key.color.lerp(pPrimary,.025);fill.color.lerp(pSecondary,.025);rim.color.lerp(pWarm,.025);
    key.intensity+=(34+target.energy*38-key.intensity)*.025;fill.intensity+=(24+target.energy*18-fill.intensity)*.025;rim.intensity+=(14+target.energy*10-rim.intensity)*.025;
    core.material.emissive.lerp(pPrimary,.025);coreWire.material.color.lerp(pPrimary,.025);
    lotus.group.children.forEach(o=>{if(o.material?.emissive)o.material.emissive.lerp(pPrimary,.025);});
    ringMaterials.forEach((mat,i)=>mat.color.lerp(ringPalette[i],.025));
    nodeMaterials.forEach((mat,i)=>{const c=nodePalette[Math.floor(i/10)];mat.color.lerp(c,.025);mat.emissive.lerp(c,.025);});
    lfoLines.forEach(o=>o.line.material.color.lerp([pPrimary,pSecondary,pWarm][o.k],.025));stepMeshes.forEach(mat=>{mat.material.color.lerp(pPrimary,.025);mat.material.emissive.lerp(pPrimary,.025);});
    dust.rotation.y=-t*.001*m+target.scroll*.1;
    renderer.render(scene,camera);
  }
  raf=requestAnimationFrame(animate);
  return {setMotion(x,y){target.motionX=clamp(x,-1,1);target.motionY=clamp(y,-1,1);},setScroll(v){target.scroll=clamp(v,0,1);},setTheme,setEnergy(v){target.energy=clamp(v,0,1);},getTheme(){return themeName;},dispose(){running=false;cancelAnimationFrame(raf);window.removeEventListener('pointermove',onPointer);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onResize);document.removeEventListener('giti:telemetry',onTelemetry);document.removeEventListener('visibilitychange',onVisibility);renderer.dispose();}};
}

export function createInstrumentStage(canvas){
  if(!canvas)return null;
  const mobile=matchMedia('(max-width:760px)').matches;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,reduced?1:(mobile?1:1.25)));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xdefaff,0x15102a,1.25));
  const cam=new THREE.PerspectiveCamera(34,1,.1,60);cam.position.set(0,.15,7.8);
  const k=new THREE.PointLight(0x22e6ff,36,16,2);k.position.set(3,3,3);scene.add(k);const f=new THREE.PointLight(0xff3df2,26,18,2);f.position.set(-3,-1,2);scene.add(f);const g=new THREE.PointLight(0xe8b84a,15,12,2);g.position.set(0,-3,-1);scene.add(g);
  const root=new THREE.Group();scene.add(root);
  const centre=new THREE.Group();root.add(centre);
  const nucleus=new THREE.Mesh(new THREE.IcosahedronGeometry(.53,2),new THREE.MeshPhysicalMaterial({color:0x132d3d,metalness:.82,roughness:.12,clearcoat:1,emissive:0x0c4858,emissiveIntensity:.9}));centre.add(nucleus);
  const nucleusEdges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.7,1)),new THREE.LineBasicMaterial({color:0x22e6ff,transparent:true,opacity:.8}));centre.add(nucleusEdges);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.92,.009,8,160),new THREE.MeshBasicMaterial({color:0xff3df2,transparent:true,opacity:.8}));halo.rotation.x=Math.PI/2.5;centre.add(halo);
  const sourceColors=[0x22e6ff,0xff3df2,0xe8b84a];const oscillators=[];
  for(let i=0;i<3;i++){
    const angle=i*Math.PI*2/3-Math.PI/2;const group=new THREE.Group();group.position.set(Math.cos(angle)*2.15,Math.sin(angle)*1.38,0);root.add(group);
    const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,1),new THREE.MeshPhysicalMaterial({color:0x122338,metalness:.85,roughness:.13,clearcoat:1,emissive:sourceColors[i],emissiveIntensity:.18}));group.add(shell);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.012,8,96),new THREE.MeshBasicMaterial({color:sourceColors[i],transparent:true,opacity:.75}));ring.rotation.x=.8+i*.35;ring.rotation.y=i*.55;group.add(ring);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.11,24,16),new THREE.MeshBasicMaterial({color:sourceColors[i]}));group.add(core);
    const curve=new THREE.QuadraticBezierCurve3(group.position.clone(),new THREE.Vector3(0,0,.2),new THREE.Vector3(0,0,0));
    const connector=new THREE.Mesh(new THREE.TubeGeometry(curve,64,.009,5,false),new THREE.MeshBasicMaterial({color:sourceColors[i],transparent:true,opacity:.35}));root.add(connector);
    oscillators.push({group,shell,ring,core,connector});
  }
  const steps=new THREE.Group();root.add(steps);const beads=[];
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const bead=new THREE.Mesh(new THREE.OctahedronGeometry(i%4===0?.075:.052,1),new THREE.MeshStandardMaterial({color:0x22e6ff,emissive:0x22e6ff,emissiveIntensity:.24,metalness:.4,roughness:.24}));bead.position.set(Math.cos(a)*2.95,Math.sin(a)*2.95,-.2);steps.add(bead);beads.push(bead);}
  const lfoCurves=[];
  for(let i=0;i<3;i++){const pts=[];for(let j=0;j<130;j++){const u=j/129;pts.push(new THREE.Vector3((u-.5)*4.3,Math.sin(u*Math.PI*(4+i*2))*[.35,.49,.28][i],-.55-i*.12));}const c=new THREE.CatmullRomCurve3(pts);const line=new THREE.Mesh(new THREE.TubeGeometry(c,150,.006,4,false),new THREE.MeshBasicMaterial({color:sourceColors[i],transparent:true,opacity:.72}));root.add(line);lfoCurves.push(line);}
  let energy=0,activeStep=-1,lfo=[0,0,0],time=0,raf=0,running=true,pointer={x:0,y:0};
  const frameInterval=reduced?1000/18:(mobile?1000/24:1000/40);let lastFrame=0;let stageVisible=!('IntersectionObserver' in window);
  const onTelemetry=e=>{const d=e.detail||{};energy=clamp((d.rms||0)*8,0,1);activeStep=Number.isFinite(d.step)?d.step:activeStep;if(Array.isArray(d.lfo))lfo=d.lfo;};
  const onPointer=e=>{const r=canvas.getBoundingClientRect();pointer.x=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);pointer.y=clamp((e.clientY-r.top)/r.height-.5,-.5,.5);};
  const onResize=()=>{const r=canvas.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();};
  document.addEventListener('giti:telemetry',onTelemetry);canvas.addEventListener('pointermove',onPointer);window.addEventListener('resize',onResize,{passive:true});
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(onResize):null;if(ro)ro.observe(canvas);onResize();
  const stageObserver=typeof IntersectionObserver!=='undefined'?new IntersectionObserver((entries)=>{stageVisible=Boolean(entries[0]?.isIntersecting);if(stageVisible&&!document.hidden){lastFrame=0;if(!raf)raf=requestAnimationFrame(animate);}else{cancelAnimationFrame(raf);raf=0;}},{rootMargin:'140px 0px'}):null;
  if(stageObserver)stageObserver.observe(canvas);
  function animate(timestamp=0){raf=0;if(!running||document.hidden||!stageVisible)return;if(timestamp-lastFrame>=frameInterval){lastFrame=timestamp;time+=reduced?.006:.012;
    root.rotation.y+=(pointer.x*.18-root.rotation.y)*.018;root.rotation.x+=(-pointer.y*.14-root.rotation.x)*.018;
    centre.rotation.x=time*.6;centre.rotation.y=-time*.8;nucleus.scale.setScalar(1+energy*.14+Math.sin(time*1.7)*.02);halo.rotation.z=time*.38;
    oscillators.forEach((o,i)=>{o.group.rotation.y=time*(.18+i*.06);o.shell.rotation.x=time*(.4+i*.1);o.ring.rotation.z=-time*(.3+i*.08);o.core.scale.setScalar(1+Math.abs(lfo[i]||0)*.2+energy*.35);o.shell.material.emissiveIntensity=.16+energy*.65+Math.abs(lfo[i]||0)*.15;});
    steps.rotation.z=time*-.06;beads.forEach((b,i)=>{const active=i===activeStep;b.scale.setScalar(active?1.8:1);b.material.emissiveIntensity=active?1.5:.22+energy*.38;});
    lfoCurves.forEach((line,i)=>{line.rotation.y=Math.sin(time*.7+i)*.08+(lfo[i]||0)*.1;line.scale.y=1+Math.abs(lfo[i]||0)*.5+energy*.2;});
    k.intensity=32+energy*48;f.intensity=22+energy*24;renderer.render(scene,cam);
    }
    if(running&&stageVisible&&!document.hidden)raf=requestAnimationFrame(animate);
  }
  const visibility=()=>{if(document.hidden||!stageVisible){cancelAnimationFrame(raf);raf=0;}else if(running){lastFrame=0;if(!raf)raf=requestAnimationFrame(animate);}};document.addEventListener('visibilitychange',visibility);if(stageVisible)raf=requestAnimationFrame(animate);
  return {dispose(){running=false;cancelAnimationFrame(raf);document.removeEventListener('giti:telemetry',onTelemetry);document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('pointermove',onPointer);window.removeEventListener('resize',onResize);ro?.disconnect();stageObserver?.disconnect();renderer.dispose();}};
}

// ISATIS / SALEK digital relic — an original procedural 3D collectible, not a static image.
export function createRelicScene(canvas) {
  if (!canvas) return null;
  const mobile = matchMedia('(max-width:760px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1 : 1.25));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080814, 0.035);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  camera.position.set(0, 0.25, 8.3);
  const hemi = new THREE.HemisphereLight(0xe2f5ff, 0x1b1020, 1.45); scene.add(hemi);
  const key = new THREE.PointLight(0x41d8cf, 48, 22, 2); key.position.set(3, 3, 4); scene.add(key);
  const fill = new THREE.PointLight(0xe86f9f, 28, 22, 2); fill.position.set(-3, -1, 2); scene.add(fill);
  const warm = new THREE.PointLight(0xe7bd76, 22, 20, 2); warm.position.set(0, -3, -1); scene.add(warm);

  const root = new THREE.Group(); scene.add(root);
  const caseGroup = new THREE.Group(); root.add(caseGroup);
  const panels = [];
  const panelMat = new THREE.MeshPhysicalMaterial({ color: 0x13202d, metalness: .88, roughness: .2, clearcoat: 1, clearcoatRoughness: .12, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x51d6c7, metalness: .8, roughness: .18, emissive: 0x124e50, emissiveIntensity: .55 });
  const panelDefs = [
    { p:[0,0,1.04], r:[0,0,0], o:[0,0,1.9] },
    { p:[0,0,-1.04], r:[0,Math.PI,0], o:[0,0,-1.9] },
    { p:[1.04,0,0], r:[0,Math.PI/2,0], o:[1.9,0,0] },
    { p:[-1.04,0,0], r:[0,-Math.PI/2,0], o:[-1.9,0,0] },
    { p:[0,1.04,0], r:[-Math.PI/2,0,0], o:[0,1.9,0] },
    { p:[0,-1.04,0], r:[Math.PI/2,0,0], o:[0,-1.9,0] }
  ];
  panelDefs.forEach((def, i) => {
    const group = new THREE.Group(); group.position.set(...def.p); group.rotation.set(...def.r); caseGroup.add(group);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.02, .12), panelMat.clone()); group.add(plate);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.06, 2.06, .14)), new THREE.LineBasicMaterial({ color: i % 2 ? 0xe2b86d : 0x45d5cb, transparent:true, opacity:.78 })); group.add(edge);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x9d689f : 0x4ccfc2, metalness:.6, roughness:.25, emissive:i % 2 ? 0x44214d : 0x104c4a, emissiveIntensity:.45 })); emblem.position.z = .085; group.add(emblem);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(.69,.008,5,64), new THREE.MeshBasicMaterial({ color: i%2 ? 0xe2b86d : 0x45d5cb, transparent:true, opacity:.32 })); seam.position.z=.09; group.add(seam);
    panels.push({ group, closed: new THREE.Vector3(...def.p), open: new THREE.Vector3(...def.o), baseRot: new THREE.Euler(...def.r), index:i });
  });

  // Eight-point Persian geometry, layered like a contemporary enamel / metal artifact.
  function starShape(outer = 1, inner = .59, points = 8) {
    const shape = new THREE.Shape();
    for (let i=0;i<points*2;i++) {
      const a = -Math.PI/2 + i*Math.PI/points;
      const r = i%2===0 ? outer : inner;
      const x=Math.cos(a)*r, y=Math.sin(a)*r;
      if (i===0) shape.moveTo(x,y); else shape.lineTo(x,y);
    }
    shape.closePath(); return shape;
  }
  const art = new THREE.Group(); root.add(art); art.position.z = .08;
  const starGold = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.96,.57), { depth:.16, bevelEnabled:true, bevelSegments:3, steps:1, bevelSize:.045, bevelThickness:.04, curveSegments:3 }), new THREE.MeshPhysicalMaterial({ color:0xd5a85f, metalness:.82, roughness:.2, clearcoat:1, emissive:0x4f2c18, emissiveIntensity:.3 }));
  starGold.rotation.z=Math.PI/8; art.add(starGold);
  const starTurq = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.72,.48), { depth:.12, bevelEnabled:true, bevelSegments:2, steps:1, bevelSize:.025, bevelThickness:.025 }), new THREE.MeshPhysicalMaterial({ color:0x3bc7b9, metalness:.72, roughness:.17, clearcoat:1, emissive:0x0b5757, emissiveIntensity:.55 }));
  starTurq.position.z=.2; starTurq.rotation.z=-Math.PI/8; art.add(starTurq);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.28,2), new THREE.MeshPhysicalMaterial({ color:0xf3d7a0, metalness:.6, roughness:.08, transmission:.12, clearcoat:1, emissive:0x86502a, emissiveIntensity:.7 }));
  core.position.z=.42; art.add(core);
  const coreWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.46,1)), new THREE.LineBasicMaterial({ color:0xffdca0, transparent:true, opacity:.82 })); coreWire.position.z=.42; art.add(coreWire);
  // Cypress-like vertical spine: the silhouette gives this drop its Iranian identity.
  const cypress = new THREE.Group(); art.add(cypress); cypress.position.set(0,.5,.38);
  [[.34,.82,0],[.25,.62,.55],[.17,.44,1.0]].forEach(([r,h,y],i)=>{
    const segment = new THREE.Mesh(new THREE.ConeGeometry(r,h,7,2), new THREE.MeshPhysicalMaterial({color:i===1?0x4bc9bb:0xd1a766,metalness:.66,roughness:.19,clearcoat:1,emissive:i===1?0x12534c:0x5c3215,emissiveIntensity:.46}));
    segment.position.y=y; cypress.add(segment);
  });
  const cypressTip=new THREE.Mesh(new THREE.OctahedronGeometry(.13,1),new THREE.MeshPhysicalMaterial({color:0xf1d8a0,metalness:.72,roughness:.13,emissive:0x704c20,emissiveIntensity:.65}));cypressTip.position.y=1.28;cypress.add(cypressTip);
  const haloGroup = new THREE.Group(); art.add(haloGroup);
  const haloMats=[];
  [1.35,1.65,1.98].forEach((r,i)=>{const mat=new THREE.MeshBasicMaterial({color:[0x42d7c8,0xd38caa,0xe4b96c][i],transparent:true,opacity:.5-i*.08});haloMats.push(mat);const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.009,6,180),mat);ring.rotation.set(i*.48,.45+i*.42,i*.35);haloGroup.add(ring);});
  const glyphGroup=new THREE.Group(); art.add(glyphGroup);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.035,.78,8),new THREE.MeshStandardMaterial({color:i%2?0xd18ca6:0x4ed2c4,metalness:.75,roughness:.2,emissive:i%2?0x532038:0x0d4540,emissiveIntensity:.42}));
    stem.position.set(Math.cos(a)*1.05,Math.sin(a)*1.05,.12); stem.rotation.z=a-Math.PI/2; glyphGroup.add(stem);
    const tip=new THREE.Mesh(new THREE.OctahedronGeometry(.09,1),new THREE.MeshStandardMaterial({color:0xf0c77f,metalness:.7,roughness:.16,emissive:0x6f3c18,emissiveIntensity:.48})); tip.position.set(Math.cos(a)*1.48,Math.sin(a)*1.48,.16); glyphGroup.add(tip);
  }
  const lockGroup = new THREE.Group(); root.add(lockGroup); lockGroup.position.set(0,-.06,1.35);
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(.48,.42,.18),new THREE.MeshPhysicalMaterial({color:0xe0b96d,metalness:.8,roughness:.22,clearcoat:1})); lockGroup.add(lockBody);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(.17,.045,10,32,Math.PI),new THREE.MeshStandardMaterial({color:0xd8e1e3,metalness:.86,roughness:.18})); shackle.rotation.z=Math.PI; shackle.position.y=.2; lockGroup.add(shackle);
  const keyHole = new THREE.Mesh(new THREE.CircleGeometry(.055,20),new THREE.MeshBasicMaterial({color:0x402a23})); keyHole.position.set(0,-.04,.096); lockGroup.add(keyHole);

  const particleCount = mobile ? 300 : 600;
  const particlePositions = new Float32Array(particleCount*3);
  for(let i=0;i<particleCount;i++){const r=2.3+Math.random()*3.8,a=Math.random()*Math.PI*2;particlePositions[i*3]=Math.cos(a)*r;particlePositions[i*3+1]=(Math.random()-.5)*6;particlePositions[i*3+2]=(Math.random()-.5)*3;}
  const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));
  const particles=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0x77d9d0,size:mobile?.025:.035,transparent:true,opacity:.48,sizeAttenuation:true}));scene.add(particles);

  let open=0, targetOpen=0, dragging=false, pointer={x:0,y:0}, rotation={x:0,y:0}, last={x:0,y:0}, visible=!('IntersectionObserver' in window), running=true, raf=0, lastFrame=0, time=0;
  const frameInterval=reduced?1000/18:(mobile?1000/28:1000/40);
  const paletteTargets={primary:new THREE.Color(0x43d4c7),secondary:new THREE.Color(0xd17ca6),warm:new THREE.Color(0xe3b96e)};
  function setTheme(name='isatis'){
    const map={cyan:[0x22e6ff,0xff3df2,0xe8b84a],violet:[0x9c6cff,0xff3d92,0x9dff64],amber:[0xffc42d,0x2dffff,0xffffdf],teal:[0x32ffb5,0x2d81ff,0xff38af],isatis:[0x43d4c7,0xd17ca6,0xe3b96e],persia:[0x5c91cb,0xb96b8e,0xe5b76e],forest:[0x82c99a,0xb98cc9,0xd6c17c],noir:[0x9bb2c5,0x64758e,0xd9d3c1]};
    const p=map[name]||map.isatis;paletteTargets.primary.setHex(p[0]);paletteTargets.secondary.setHex(p[1]);paletteTargets.warm.setHex(p[2]);
  }
  function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;if(ro)ro.observe(canvas);resize();
  const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=!!entries[0]?.isIntersecting;if(visible&&!document.hidden&&!raf){lastFrame=0;raf=requestAnimationFrame(animate);}else{cancelAnimationFrame(raf);raf=0;}},{rootMargin:'180px 0px'}):null;if(io)io.observe(canvas);
  canvas.addEventListener('pointerdown',e=>{dragging=true;last.x=e.clientX;last.y=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;rotation.y+=(e.clientX-last.x)*.008;rotation.x+=(e.clientY-last.y)*.006;last.x=e.clientX;last.y=e.clientY;});
  const stopDrag=()=>{dragging=false;};canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);canvas.addEventListener('lostpointercapture',stopDrag);
  function animate(ts=0){raf=0;if(!running||document.hidden||!visible)return;if(ts-lastFrame>=frameInterval){lastFrame=ts;time+=reduced?.006:.012;open+=(targetOpen-open)*.045;
    root.rotation.x+=(rotation.x-root.rotation.x)*.04;root.rotation.y+=(rotation.y-root.rotation.y)*.04;if(!dragging)rotation.y+=.0012;
    caseGroup.scale.setScalar(1-open*.12);caseGroup.rotation.y=Math.sin(time*.4)*.045;
    panels.forEach(p=>{p.group.position.lerpVectors(p.closed,p.open,open);const i=p.index;p.group.rotation.x=p.baseRot.x+(i===4?-1:0)*open*.45+(i===5?1:0)*open*.45;p.group.rotation.y=p.baseRot.y+(i===2?-1:0)*open*.45+(i===3?1:0)*open*.45;p.group.rotation.z=p.baseRot.z+(i===0?.32:i===1?-.32:0)*open;});
    lockGroup.position.y=-.06-open*.8;lockGroup.scale.setScalar(Math.max(.001,1-open*1.8));lockGroup.rotation.y=time*.28;
    art.scale.setScalar(.12+open*.88);art.position.y=-.05+open*.08;art.rotation.y=time*.12;starGold.rotation.z=Math.PI/8+time*.05;starTurq.rotation.z=-Math.PI/8-time*.08;core.rotation.x=time*.6;core.rotation.y=-time*.8;coreWire.rotation.set(time*.22,time*.34,0);haloGroup.rotation.z=time*.12;glyphGroup.rotation.z=-time*.04;
    key.color.lerp(paletteTargets.primary,.025);fill.color.lerp(paletteTargets.secondary,.025);warm.color.lerp(paletteTargets.warm,.025);
    key.intensity+=(46+open*22-key.intensity)*.025;fill.intensity+=(28+open*18-fill.intensity)*.025;warm.intensity+=(20+open*14-warm.intensity)*.025;
    haloMats.forEach((m,i)=>{m.color.lerp([paletteTargets.primary,paletteTargets.secondary,paletteTargets.warm][i]);m.opacity=.32+open*.22;});particles.rotation.y=time*.008;particles.rotation.x=Math.sin(time*.4)*.05;
    renderer.render(scene,camera);
  }if(running&&visible&&!document.hidden)raf=requestAnimationFrame(animate);}
  if(visible)raf=requestAnimationFrame(animate);
  return {setUnlocked(value){targetOpen=value?1:0;},setTheme,dispose(){running=false;cancelAnimationFrame(raf);ro?.disconnect();io?.disconnect();renderer.dispose();}};
}
