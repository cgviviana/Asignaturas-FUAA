import * as T from './lib/three.module.min.js';
export function openRoom(host) {
 const scene=new T.Scene();
 scene.background=new T.Color('#111129');
 scene.fog=new T.FogExp2('#111129',.022);
 const camera=new T.PerspectiveCamera(39,1,.1,55);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.45;
 renderer.domElement.setAttribute('aria-label','Aula tridimensional. Arrastra para mirar alrededor.');
 renderer.domElement.tabIndex=0;
 host.prepend(renderer.domElement);
 const materials=new Map();
 const mat=(color,glow=false)=>{
  const k=color+glow;
  if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,roughness:.77,emissive:glow?color:0,emissiveIntensity:glow?1.5:0}));
  return materials.get(k);
 };
 const sphere=new T.SphereGeometry(1,28,20);
 const cube=new T.BoxGeometry();
 function mesh(parent,geo,color,x,y,z,sx,sy,sz,glow=false){
  const m=new T.Mesh(geo,mat(color,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
 }
 const ball=(p,c,x,y,z,sx,sy,sz)=>mesh(p,sphere,c,x,y,z,sx,sy,sz);
 const box=(p,c,x,y,z,sx,sy,sz,g)=>mesh(p,cube,c,x,y,z,sx,sy,sz,g);
 const group=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 scene.add(new T.HemisphereLight('#c4cbfa','#504076',2.3));
 function light(color,intensity,x,y,z){
  const l=new T.PointLight(color,intensity,22,2);l.position.set(x,y,z);scene.add(l);
 }
 light('#966aff',38,-5,4,0); light('#54cbff',42,5,4,-2);light('#ffe0c0',35,0,5,2);
 box(scene,'#252139',0,-.15,0,17,.28,17);
 box(scene,'#29223d',0,3.15,-5.7,17,6.6,.25);
 box(scene,'#26233c',-8.4,3.15,0,.24,6.4,12);
 box(scene,'#26233c',8.4,3.15,0,.24,6.4,12);
 for(let x=-8;x<=8;x+=1)box(scene,'#3b314d',x,.001,0,.018,.015,16);
 for(let x=-7;x<=7;x+=2)box(scene,'#3f2d53',x,2.3,-5.52,.06,4.7,.06);
 box(scene,'#2e2549',0,.18,-3.9,15,.35,3.4);
 box(scene,'#57c9fb',0,.18,-2.19,15,.035,.035,true);
 for(const x of [-7,7]){
  box(scene,'#514569',x,.77,-4.5,1.1,1.55,1);
  for(let i=0;i<11;i++){
   const a=i*2.4;
   ball(scene,i%2?'#3a885d':'#6fa06a',x+Math.sin(a)*.43,1.86+i*.049,-4.5+Math.cos(a)*.32,.16,.38,.13).rotation.z=Math.sin(a)*.75;
  }
  box(scene,'#9275f4',x,4,-5.49,.04,2.7,.07,true);
 }
 box(scene,'#815eff',0,3.55,-5.42,9.4,3.72,.16,true);
 box(scene,'#10122a',0,3.55,-5.31,9.29,3.61,.15);
 const board=document.createElement('canvas');board.width=1120;board.height=420;
 const bc=board.getContext('2d');
 const texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(9.1,3.43),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 screen.position.set(0,3.55,-5.22);scene.add(screen);
 function character(name,x,y,z,look,skin,hair,shirt,seated,glasses){
  const root=group(scene,x,y,z);root.rotation.y=look;
  const core=group(root,0,0,0);
  const hip=seated?.68:.91;
  for(const side of [-1,1]){
   const leg=ball(core,'#2b2b43',side*.155,hip*.53,seated?.1:0,.139,hip*.52,.15);
   if(seated)leg.rotation.x=-.35;
   ball(core,'#211f2c',side*.154,.09,seated?.27:.11,.157,.10,.24);
  }
  ball(core,shirt,0,hip+.35,0,.34,.46,.21);
  if(glasses)ball(core,'#f1e5df',0,hip+.38,.184,.113,.34,.064);
  ball(core,skin,0,hip+.73,0,.104,.155,.10);
  const arms=[-1,1].map(side=>{
   const a=group(core,side*.3,hip+.59,.005);
   ball(a,shirt,0,-.19,0,.109,.24,.105);
   const elbow=group(a,0,-.355,0);
   ball(elbow,shirt,0,-.13,0,.087,.18,.087);
   ball(elbow,skin,0,-.275,.012,.078,.105,.07);
   return {a,elbow,side};
  });
  const head=group(core,0,hip+1.06,.025);
  ball(head,hair,0,.08,-.08,.47,.48,.39);
  ball(head,skin,0,0,.065,.409,.411,.329);
  for(const side of [-1,1]){
   ball(head,skin,side*.396,-.025,.022,.084,.121,.079);
   ball(head,'#fdf3ee',side*.148,.024,.352,.112,.078,.044);
   ball(head,'#352233',side*.144,.022,.389,.049,.062,.020);
   ball(head,'#ffffff',side*.133,.046,.406,.016,.019,.010);
   const brow=ball(head,hair,side*.15,.158,.354,.106,.024,.027);brow.rotation.z=side*.12;
   ball(head,'#bf786e',side*.237,-.087,.329,.054,.026,.020);
   if(glasses){
    const ring=mesh(head,new T.TorusGeometry(.112,.009,10,30),'#33223b',side*.146,.032,.399,1,.84,1);
    ring.rotation.y=side*-.1;
   }
  }
  if(glasses)box(head,'#33223b',0,.042,.409,.08,.013,.015);
  ball(head,skin,0,-.045,.389,.052,.055,.045);
  const mouth=ball(head,'#8f4960',0,-.157,.352,.085,.027,.015);
  ball(head,'#f4d9cc',0,-.147,.363,.064,.009,.009);
  for(let i=0;i<8;i++){
   const a=(i-3.5)*.37;
   const lock=ball(head,hair,a*.27,.31+.075*Math.cos(a*2),.16,.15,.14,.232);
   lock.rotation.z=-.46+a*.35;
  }
  if(glasses)for(const side of [-1,1])for(let i=0;i<3;i++){
   ball(head,hair,side*(.37+i*.033),.07-i*.16,-.115,.16,.23,.23).rotation.z=side*(.36-i*.2);
  }
  return {name,root,core,head,arms,mouth,look};
 }
 function desk(x,z){
  box(scene,'#4c364c',x,.98,z,2.24,.16,.81);
  for(const off of [-.88,.88])box(scene,'#242137',x+off,.48,z,.09,.95,.57);
  box(scene,'#292745',x,.79,z-.38,2.1,.31,.05);
  const tablet=box(scene,'#37345a',x+.42,1.12,z,.48,.055,.37);
  tablet.rotation.x=.2;
  const display=box(scene,'#6598ed',x+.42,1.142,z,.43,.052,.3,true);display.rotation.x=.2;
  box(scene,'#242741',x,.66,z+.83,.84,1.16,.1);
  box(scene,'#34294b',x,.62,z+.55,.85,.13,.61);
 }
 const actors=[
  character('Vivy',-5.63,.35,-4.22,.21,'#d79576','#342337','#8459c2',false,true),
  character('Luna',-2.38,0,1.16,Math.PI-.23,'#bc805f','#41252d','#b17ca0',true,false),
  character('Mateo',2.76,0,.79,Math.PI+.23,'#dc9d73','#492d34','#536693',true,false),
  character('Ariel',.18,0,2.35,Math.PI+.08,'#985f50','#231e2d','#576092',true,false)
 ];
 desk(-2.38,.65);desk(2.76,.26);desk(.18,1.85);
 let azimuth=0,elevation=0,drag=null,raf=0,started=performance.now();
 const stage=host.querySelector('.scene-3d')||host;
 renderer.domElement.className='scene-3d-canvas';
 const surface=renderer.domElement;
 surface.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];surface.setPointerCapture(e.pointerId);});
 surface.addEventListener('pointermove',e=>{
  if(!drag)return;
  azimuth=T.MathUtils.clamp(azimuth+(drag[0]-e.clientX)*.005,-.68,.68);
  elevation=T.MathUtils.clamp(elevation+(e.clientY-drag[1])*.012,-1.2,2.2);
  drag=[e.clientX,e.clientY];
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,()=>drag=null);
 surface.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Home'){azimuth=0;elevation=0;}
  azimuth=T.MathUtils.clamp(azimuth+({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0),-.68,.68);
  elevation=T.MathUtils.clamp(elevation+({ArrowUp:.23,ArrowDown:-.23}[e.key]||0),-1.2,2.2);
 });
 const resize=new ResizeObserver(()=>{
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 });
 resize.observe(stage);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function render(ms){
  raf=requestAnimationFrame(render);
  const t=reduce.matches?0:(ms-started)/1000;
  const speaking=host.dataset.speaker||'Vivy';
  actors.forEach(({name,head,root,core,look,arms,mouth},i)=>{
   const active=name===speaking;
   core.position.y=.021*Math.sin(t*2.2+i);
   head.rotation.x=.034*Math.sin(t*2+i);
   head.rotation.y=active?.17*Math.sin(t*1.7+i):speaking==='Vivy'?(i===1?.16:-.16):.32*Math.sin(i);
   mouth.scale.y=active?.026+.019*Math.abs(Math.sin(t*14)):.022;
   root.rotation.y=look;
   for(const {a,elbow,side} of arms){
    const raise=active && side===1;
    a.rotation.z=side*(raise?(name==='Vivy'?1.08:2.14)+.12*Math.sin(t*3.7):.22);
    elbow.rotation.x=raise?-.82+.16*Math.sin(t*4):i===0?-.2:-.55;
   }
  });
  bc.fillStyle='#101329';bc.fillRect(0,0,1120,420);
  bc.textAlign='center';bc.fillStyle='#bdabff';bc.font='600 27px system-ui';
  bc.fillText(document.querySelector('#board-module').textContent.toUpperCase(),560,49);
  bc.fillStyle='#eeeafa';bc.font='bold 45px system-ui';
  bc.fillText(document.querySelector('#board-title').textContent,560,106,1060);
  const visual=document.querySelector('#board-canvas');
  if(visual.width&&visual.height)bc.drawImage(visual,120,125,880,237);
  bc.font='22px system-ui';bc.fillStyle='#c9c4e6';
  bc.fillText([...document.querySelector('#board-labels').children].map(el=>el.textContent).join('        ·        '),560,393);
  texture.needsUpdate=true;
  camera.position.set(Math.sin(azimuth)*8.8,3.25+elevation,Math.cos(azimuth)*8.8+.45);
  camera.lookAt(0,2.36,-2.14);
  renderer.render(scene,camera);
 }
 raf=requestAnimationFrame(render);
 return ()=>{cancelAnimationFrame(raf);resize.disconnect();texture.dispose();scene.traverse(o=>{if(o.isMesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());screen.material.dispose();renderer.dispose();surface.remove();};
}
