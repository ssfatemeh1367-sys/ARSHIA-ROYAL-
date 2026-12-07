import * as THREE from './three.module.js';
(()=>{
'use strict';
const canvas=document.getElementById('world3d');if(!canvas)return;
let renderer,scene,camera,raf=0,ready=false;
const troops=new Map(),decor=[],towerMap=new Map(),projectiles=new Map();
const mat=(c,r=.78,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={grass:mat('#4f783d'),grass2:mat('#729b50'),grassDark:mat('#284d31'),soil:mat('#594a38'),water:mat('#167fae',.22,.18),waterHi:mat('#8deaff',.18,.25),stone:mat('#818a8c'),stoneHi:mat('#c4c6b7'),wood:mat('#75482b'),wood2:mat('#b47b43'),gold:mat('#f3cb78',.28,.6),iron:mat('#344657',.32,.7),blue:mat('#327bb9',.4,.28),blueHi:mat('#9bdcff',.32,.25),red:mat('#a73d4c',.4,.25),redHi:mat('#ffaaa0',.32,.2),skin:mat('#e0b28b'),leather:mat('#53382a'),green:mat('#245c34'),leaf:mat('#4c8b3e'),purple:mat('#7542b8',.3,.25),crystal:mat('#7eeaff',.16,.5),white:mat('#f3f6ff',.24,.15),fire:new THREE.MeshBasicMaterial({color:'#ffad3d'})};
function mesh(p,g,m,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function group(p,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
function box(p,m,x,y,z,sx,sy,sz){return mesh(p,new THREE.BoxGeometry(sx,sy,sz),m,x,y,z)}
function cyl(p,m,x,y,z,rt,rb,h,n=8){return mesh(p,new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z)}
function ball(p,m,x,y,z,r,n=12){return mesh(p,new THREE.SphereGeometry(r,n,Math.max(6,n>>1)),m,x,y,z)}
function buildTower(side,type,x,z){
 const g=group(scene,x,0,z),enemy=side==='enemy',base=enemy?M.red:M.blue,trim=enemy?M.redHi:M.blueHi,s=type==='king'?1.22:1,w=2.1*s;
 const dark=mat('#202d3b',.48,.35),glow=new THREE.MeshStandardMaterial({color:enemy?'#ff8b82':'#80dcff',emissive:enemy?'#8f1722':'#075a9a',emissiveIntensity:1.6,roughness:.25});
 box(g,M.stone,0,.2,0,w+1,.4,w+1);box(g,dark,0,.43,0,w+.18,.16,w+.18);
 box(g,base,0,.95,0,w,1.55,w);box(g,trim,0,1.76,0,w+.12,.18,w+.12);
 for(const sx of [-1,1])for(const sz of [-1,1]){
  box(g,trim,sx*(w/2-.16),2.02,sz*(w/2-.16),.34,.72,.34);
  box(g,M.gold,sx*(w/2-.16),2.42,sz*(w/2-.16),.38,.12,.38);
  box(g,dark,sx*(w/2-.16),1.12,sz*(w/2+.012),.22,.62,.045);
 }
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const xx=-w*.34+col*w*.34,zz=-w*.34+row*w*.34;
  if(row===1&&col===1)continue;
  const slit=box(g,glow,xx,1.03,zz+w/2+.035,.12,.34,.035);slit.material=glow;
 }
 box(g,dark,0,1.22,w/2+.05,.86,.92,.13);box(g,M.gold,0,1.22,w/2+.13,.53,.6,.055);
 for(let i=0;i<5;i++){const y=.62+i*.28;box(g,i%2?trim:base,0,y,-w/2-.025,w*.88,.045,.045)}
 const roof=cyl(g,trim,0,2.52,0,0,1.55,.92,6);roof.rotation.y=Math.PI/6;
 cyl(g,M.gold,0,3.18,0,.08,.08,.56,8);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const cren=box(g,trim,Math.cos(a)*w*.48,2.58,Math.sin(a)*w*.48,.25,.35,.25);cren.rotation.y=-a}
 const crown=mesh(g,new THREE.OctahedronGeometry(type==='king'?.34:.24,1),glow,0,3.25,0);crown.scale.y=1.5;
 const flag=mesh(g,new THREE.ConeGeometry(.32,.55,3),enemy?M.redHi:M.blueHi,0,3.58,.2,.9,1,.15);flag.rotation.z=Math.PI/2;
 const bar=box(g,M.green,0,4,0,1.7,.1,.13);g.userData={side,type,bar};
 towerMap.set(side+'-'+type+'-'+(type==='king'?'king':x),g)
}
function makeTroop(u){
 const g=group(scene),enemy=u.side==='enemy',team=enemy?M.red:M.blue,trim=enemy?M.redHi:M.blueHi,kind=u.card.name,giant=kind==='Giant',mage=kind==='Mage',archer=kind==='Archer',s=giant?1.27:1;
 const armor=mat(giant?'#8d634b':mage?'#5e3b91':archer?'#5a776e':'#64788e',.34,.55),dark=mat('#202b36',.52,.25),skin=mat(giant?'#b77d5e':'#e7bd9b',.72),gold=mat('#f3c66e',.27,.72);
 const shadow=mesh(g,new THREE.CircleGeometry(.7*s,28),new THREE.MeshBasicMaterial({color:'#101719',transparent:true,opacity:.38}),0,.026,0);shadow.rotation.x=-Math.PI/2;
 const legs=[],arms=[];
 for(const x of [-.23,.23]){
  const leg=group(g,x,.43*s,0);legs.push(leg);
  box(leg,dark,0,-.17,0,.25,.43,.3);
  box(leg,armor,0,-.34,.07,.29,.16,.37);
  box(leg,M.iron,0,-.43,.13,.32,.12,.43);
 }
 const torso=group(g,0,.91*s,0);
 const body=mesh(torso,new THREE.CapsuleGeometry(.36*s,.55*s,7,14),giant?skin:armor,0,0,0);body.scale.set(1,.95,.78);
 box(torso,team,0,.05,.31,.52*s,.2,.12);
 box(torso,gold,0,-.27,.29,.49*s,.1,.08);
 for(const x of [-1,1]){
  const shoulder=mesh(torso,new THREE.SphereGeometry(.24*s,12,10),armor,x*.39,.25,.02);shoulder.scale.set(1,.82,1);
  ball(torso,gold,x*.39,.25,.19,.075,8);
 }
 const cape=mesh(g,new THREE.ConeGeometry(.42,.95,5),team,0,.68,-.34,1,1,.28);cape.rotation.x=Math.PI/2;
 const head=group(g,0,1.54*s,.025);
 ball(head,skin,0,0,0,.29*s,16);
 ball(head,dark,-.105,.035,.245,.035,8);ball(head,dark,.105,.035,.245,.035,8);
 box(head,skin,0,-.08,.27,.12,.12,.1);
 if(giant){ball(head,skin,-.29,-.06,0,.17,10);ball(head,skin,.29,-.06,0,.17,10);for(let i=0;i<3;i++)box(head,dark,-.18+i*.18,.22,.02,.08,.13,.08)}
 else if(mage){const hood=mesh(head,new THREE.ConeGeometry(.39,.66,9),M.purple,0,.35,-.02);hood.rotation.z=.04;const band=cyl(head,gold,0,.1,0,.3,.3,.09,12);band.rotation.x=Math.PI/2;ball(head,M.crystal,0,.34,.22,.095,10)}
 else{const helmet=mesh(head,new THREE.SphereGeometry(.34,12,9,0,Math.PI*2,0,Math.PI*.62),gold,0,.12,-.015);box(head,M.iron,0,-.1,.27,.43,.11,.08);for(const x of [-.19,.19])box(head,trim,x,.16,.12,.08,.18,.12)}
 const mainArm=group(g,.39,.99*s,.04);arms.push(mainArm);
 const offArm=group(g,-.39,.99*s,.04);arms.push(offArm);
 for(const a of arms){ball(a,skin,0,-.16,.02,.14,10);box(a,armor,0,-.35,.03,.19,.38,.2);ball(a,dark,0,-.54,.06,.13,9)}
 if(archer){
  const bow=mesh(mainArm,new THREE.TorusGeometry(.4,.035,8,24,Math.PI),M.wood,0,-.57,.14);bow.rotation.z=Math.PI/2;
  box(mainArm,M.white,0,-.57,.16,.025,.75,.025);
  const quiver=group(g,-.31,1.05,-.2);cyl(quiver,M.leather,0,0,0,.12,.16,.56,8);for(let i=0;i<3;i++){const arrow=cyl(quiver,M.white,-.09+i*.09,.3,0,.018,.018,.55,5);arrow.rotation.z=.08}
 }else if(mage){
  cyl(mainArm,M.wood,0,-.62,.05,.045,.065,1.12,8);const orb=ball(mainArm,M.crystal,0,-1.2,.05,.2,12);const halo=mesh(mainArm,new THREE.TorusGeometry(.27,.025,7,24),M.gold,0,-1.2,.05);halo.rotation.x=Math.PI/2;
  const aura=mesh(g,new THREE.TorusGeometry(.58,.025,6,32),M.purple,0,.07,0);aura.rotation.x=Math.PI/2;
 }else if(giant){
  cyl(mainArm,M.wood,0,-.62,.04,.13,.18,1.18,10);ball(mainArm,M.stone,0,-1.22,.04,.29,10);for(let i=0;i<5;i++){const stud=ball(mainArm,gold,Math.cos(i*1.25)*.22,-1.2,Math.sin(i*1.25)*.22,.055,7)}
 }else{
  box(mainArm,M.iron,0,-.7,.04,.11,.78,.12);box(mainArm,gold,0,-.42,.04,.34,.09,.16);
  const shield=group(offArm,0,-.57,.14);const plate=mesh(shield,new THREE.CylinderGeometry(.3,.3,.12,10),trim,0,0,0);plate.rotation.x=Math.PI/2;
  const boss=ball(shield,gold,0,0,.08,.11,10);box(shield,gold,0,0,.14,.07,.42,.06);
 }
 const belt=mesh(g, new THREE.TorusGeometry(.29*s,.055,7,20),M.leather,0,.65*s,0);belt.rotation.x=Math.PI/2;
 const slash=mesh(g,new THREE.TorusGeometry(.66,.055,8,28),gold,0,.12,.02);slash.rotation.x=Math.PI/2;slash.visible=false;
 const hpBack=box(g,mat('#111820',.5),0,2.38,0,.9,.12,.12);const hpFill=box(g,mat('#42e58b',.4),0,2.39,.075,.84,.075,.035);
 return Object.assign(g,{userData:{side:u.side,kind,phase:Math.random()*6,slash,body,torso,legs,arms,swing:mainArm,offArm,head,hpFill,hpBack,visualX:null,visualZ:null,lastTargetX:null,lastTargetZ:null,lastSync:0,walkPhase:Math.random()*6,rotationTarget:enemy?0:Math.PI}})
}
const hitEffects=[];
function impactBurst(x,z,side){const color=side==='enemy'?'#ff8b82':'#9ce8ff',g=group(scene,x,.12,z),ring=mesh(g,new THREE.TorusGeometry(.3,.055,7,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}),0,0,0);ring.rotation.x=Math.PI/2;const sparks=[];for(let i=0;i<10;i++){const a=i*Math.PI*.2,sp=mesh(g,new THREE.OctahedronGeometry(.075,0),new THREE.MeshBasicMaterial({color:i%2?'#fff0bd':color,transparent:true}),Math.cos(a)*.12,.04,Math.sin(a)*.12);sparks.push({mesh:sp,vx:Math.cos(a)*(1.8+(i%3)*.5),vz:Math.sin(a)*(1.8+(i%3)*.5)})}hitEffects.push({g,ring,sparks,life:.42,max:.42})}
function makeWorld(){scene=new THREE.Scene();scene.background=new THREE.Color('#9abfce');scene.fog=new THREE.Fog('#9abfce',45,92);camera=new THREE.OrthographicCamera(-12,12,24,-24,.1,150);camera.up.set(0,0,-1);camera.position.set(0,58,0);camera.lookAt(0,0,0);scene.add(new THREE.HemisphereLight('#e9f8ff','#41513a',1.8));const sun=new THREE.DirectionalLight('#fff0d6',3.3);sun.position.set(-18,34,-18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-22;sun.shadow.camera.right=22;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.bias=-.0003;scene.add(sun);const fill=new THREE.DirectionalLight('#8dc8ff',.75);fill.position.set(15,18,18);scene.add(fill);const floor=mesh(scene,new THREE.PlaneGeometry(24,42,50,80),M.grass,0,-.25,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;const bladeGeo=new THREE.ConeGeometry(.035,.24,4),bladeMat=M.grass2.clone(),grass=new THREE.InstancedMesh(bladeGeo,bladeMat,1800),dummy=new THREE.Object3D();for(let i=0;i<1800;i++){const x=(Math.sin(i*81.17)*.5+.5)*22-11,z=(Math.cos(i*31.7)*.5+.5)*40-20;dummy.position.set(x,-.1,z);dummy.rotation.set(0,i*.73,(i%7)*.4);dummy.scale.setScalar(.65+(i%5)*.12);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,new THREE.Color(i%7===0?'#315a32':i%3===0?'#8caf5b':'#6e984c'))}grass.castShadow=true;grass.receiveShadow=true;scene.add(grass);box(scene,M.soil,0,-.08,0,24,.25,4.3);box(scene,M.water,0,.02,0,24,.13,3.45);for(let i=0;i<30;i++){const ripple=mesh(scene,new THREE.TorusGeometry(.22+(i%4)*.08,.018,5,14),M.waterHi,Math.sin(i*4.3)*10,.12,Math.cos(i*2.7)*1.5);ripple.rotation.x=Math.PI/2;decor.push({ripple,phase:i*.37})}for(const z of [-2.18,2.18])box(scene,M.stoneHi,0,.02,z,24,.16,.18);for(const x of [-6,6]){const b=group(scene,x,0,0);box(b,M.stone,0,.02,0,4.15,.42,5.2);box(b,M.wood,0,.31,0,3.45,.2,4.7);for(let i=0;i<13;i++)box(b,i%2?M.wood2:M.wood,0,.43,-2.16+i*.36,3.35,.055,.29);for(const side of [-1,1]){box(b,M.wood2,side*1.67,.82,0,.18,.9,4.8);for(let i=0;i<6;i++){box(b,M.gold,side*1.67,.62,-2.1+i*.84,.2,.13,.14);cyl(b,M.wood,side*1.67,1.12,-2.1+i*.84,.1,.1,.38,7)}}for(const side of [-1,1])for(const z of [-2.4,2.4])cyl(b,M.stoneHi,side*1.95,.12,z,.36,.4,.5,8)}for(const x of [-6,6])for(const side of [-1,1])for(let i=0;i<7;i++){const st=mesh(scene,new THREE.DodecahedronGeometry(.34,0),i%2?M.stone:M.stoneHi,x+(i%2?.42:-.42),-.02,side*(3.3+i*2.2),1,.25,1.25);st.rotation.y=i*.6}for(let i=0;i<44;i++){const side=i%2?1:-1,z=-19+Math.floor(i/2)*1.78,x=side*(10.15+(i%3)*.4),tree=group(scene,x,0,z);cyl(tree,M.wood,0,.8,0,.17,.23,1.6,7);for(let j=0;j<3;j++){const crown=mesh(tree,new THREE.IcosahedronGeometry(.82-j*.12,1),j===1?M.leaf:M.green,0,1.55+j*.48,0,1-j*.12,1,1-j*.12);crown.rotation.y=i*j}for(let j=0;j<3;j++){const root=mesh(tree,new THREE.ConeGeometry(.14,.8,5),M.wood,Math.cos(j*2.1)*.25,.25,Math.sin(j*2.1)*.25);root.rotation.z=Math.cos(j*2.1)*.5;root.rotation.x=Math.sin(j*2.1)*.5}}for(let i=0;i<54;i++){const x=(Math.sin(i*17.3)*.5+.5)*22-11,z=(Math.cos(i*9.7)*.5+.5)*38-19;if(Math.abs(z)<3)continue;const rock=mesh(scene,new THREE.DodecahedronGeometry(.3+(i%4)*.12,1),M.stone,x,-.02,z,1.3,.7,.9);rock.rotation.set(i*.3,i*.7,i*.4)}for(const x of [-6,6])for(const z of [-3.1,3.1]){const torch=group(scene,x,0,z);cyl(torch,M.wood,0,.55,0,.08,.11,1,6);ball(torch,M.fire,0,1.2,0,.17,8);const light=new THREE.PointLight('#ff9b43',2,5);light.position.set(0,1.2,0);torch.add(light)}for(const side of ['enemy','player']){const z=side==='enemy'?-16.6:16.6;buildTower(side,'princess',-6,z);buildTower(side,'princess',6,z);buildTower(side,'king',0,side==='enemy'?-19:19)}}
function project(px,py,w,h){return {x:(px/w-.5)*24,z:(py/h-.5)*42}}
function sync(state,ts){const alive=new Set();for(const u of state.units){if(u.hp<=0)continue;const id=u._id;alive.add(id);let g=troops.get(id);if(!g){g=makeTroop(u);troops.set(id,g);scene.add(g)}const p=project(u.x,u.y,state.W,state.H),ud=g.userData,frameDt=Math.min(.05,Math.max(.001,(ts-(ud.lastSync||ts))/1000));ud.lastSync=ts;if(ud.visualX===null){ud.visualX=p.x;ud.visualZ=p.z;ud.lastTargetX=p.x;ud.lastTargetZ=p.z;g.position.x=p.x;g.position.z=p.z}if(ud.lastHp!==undefined&&u.hp<ud.lastHp)impactBurst(p.x,p.z,u.side);ud.lastHp=u.hp;if(ud.hpFill){ud.hpFill.scale.x=Math.max(.001,.84*Math.max(0,u.hp/u.max));ud.hpFill.material.color.set(u.hp/u.max<.3?'#ff5364':u.hp/u.max<.6?'#ffd166':'#42e58b')}const targetDx=p.x-ud.lastTargetX,targetDz=p.z-ud.lastTargetZ;ud.lastTargetX=p.x;ud.lastTargetZ=p.z;const smoothing=1-Math.exp(-frameDt*18);ud.visualX+=(p.x-ud.visualX)*smoothing;ud.visualZ+=(p.z-ud.visualZ)*smoothing;g.position.x=ud.visualX;g.position.z=ud.visualZ;const vx=targetDx/Math.max(frameDt,.001),vz=targetDz/Math.max(frameDt,.001),moveSpeed=Math.hypot(vx,vz);if(moveSpeed>.25){ud.rotationTarget=Math.atan2(vx,vz);ud.walkPhase+=frameDt*(ud.kind==='Giant'?5.2:ud.kind==='Archer'?9:10)*Math.min(1,moveSpeed/3)}else ud.walkPhase+=frameDt*1.1;let face=ud.rotationTarget;if(Math.hypot(u.faceX||0,u.faceY||0)>1&&((u.attack||0)>.02||moveSpeed<.5))face=Math.atan2(u.faceX||0,u.faceY||0);let angleDiff=((face-g.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;g.rotation.y+=angleDiff*(1-Math.exp(-frameDt*13));const gait=Math.sin(ud.walkPhase),moving=Math.min(1,moveSpeed/2.5),attack= Math.max(0,Math.min(1,(u.attack||0)/.42)),attackWave=Math.sin((1-attack)*Math.PI);g.position.y=Math.abs(Math.sin(ts*.004+ud.phase))*.025+moving*Math.abs(gait)*.045;if(ud.body){ud.body.rotation.z=gait*.035*moving;ud.body.rotation.x=-moving*.055;ud.body.material.emissive.setHex((u.flash||u.hitFlash||0)>.01?0xffffff:0x000000)}const hitReact=Math.max(0,Math.min(1,(u.hitFlash||0)/.22));if(ud.torso){ud.torso.rotation.x=-moving*.06+attackWave*.12*attack+hitReact*.11;ud.torso.rotation.z=gait*.025*moving+hitReact*(u.side==='player'?.12:-.12)}for(let i=0;i<(ud.legs||[]).length;i++){const leg=ud.legs[i];leg.rotation.x=gait*(i===0?1:-1)*(.62*moving);leg.rotation.z=(i===0?-1:1)*.035*moving}if(ud.arms){ud.arms[1].rotation.x=-gait*.2*moving;ud.arms[1].rotation.z=-gait*.18*moving}if(ud.swing){const isArcher=ud.kind==='Archer',isMage=ud.kind==='Mage',isGiant=ud.kind==='Giant';if(isArcher){ud.swing.rotation.z=-.2+gait*.1*moving-attackWave*.22*attack;ud.swing.rotation.x=-.28-.55*attack;ud.swing.rotation.y=-.12+attackWave*.12*attack;if(ud.offArm){ud.offArm.rotation.x=-.38-.22*attack;ud.offArm.rotation.z=.16}}else if(isMage){ud.swing.rotation.z=-.3+gait*.12*moving-.72*attackWave*attack;ud.swing.rotation.x=-.42-.5*attack;ud.swing.rotation.y=.18*Math.sin(ts*.006+ud.phase);if(ud.offArm){ud.offArm.rotation.x=-.5-.3*attackWave*attack;ud.offArm.rotation.z=-.18}}else if(isGiant){ud.swing.rotation.z=.12+gait*.18*moving-attackWave*1.8*attack;ud.swing.rotation.x=-.12-attackWave*.9*attack;ud.swing.rotation.y=attackWave*.42*attack}else{ud.swing.rotation.z=-.08+gait*.22*moving-attackWave*1.55*attack;ud.swing.rotation.x=-.05-attackWave*.7*attack;ud.swing.rotation.y=attackWave*.28*attack}}if(ud.head){ud.head.rotation.z=Math.sin(ts*.0025+ud.phase)*.018;ud.head.rotation.x=attack*.06}if(ud.slash){ud.slash.visible=attack>.04&&ud.kind!=='Archer'&&ud.kind!=='Mage';ud.slash.rotation.z=ts*.018;ud.slash.scale.setScalar(1+attack*1.8)}}for(const [id,g] of troops)if(!alive.has(id)){scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()});troops.delete(id)}syncProjectiles(state);for(const a of state.towers){const x=a.type==='king'?0:Math.round((a.x/state.W-.5)*24),key=a.side+'-'+a.type+'-'+(a.type==='king'?'king':x),g=towerMap.get(key);if(!g)continue;g.visible=a.hp>0;g.userData.bar.scale.x=Math.max(.001,a.hp/a.max);g.userData.bar.material=a.hp/a.max<.3?M.redHi:M.green}}
function syncProjectiles(state){const alive=new Set();for(const p of (state.shots||[])){alive.add(p.id);let g=projectiles.get(p.id);if(!g){g=group(scene);const shaft=cyl(g,mat(p.kind==='tower'?'#f7d36b':p.kind==='orb'?'#9b69ff':'#e7e2c7'),0,0,0,.035,.035,.62,6);shaft.rotation.x=Math.PI/2;const tip=mesh(g,new THREE.ConeGeometry(.075,.2,6),mat('#fff0b0'),0,0,-.36);tip.rotation.x=-Math.PI/2;if(p.kind==='orb')ball(g,mat('#b78cff',.15,.2),0,0,0,.19,12);projectiles.set(p.id,g)}const q=project(p.x,p.y,state.W,state.H),t=project(p.tx,p.ty,state.W,state.H);g.position.set(q.x,.9,q.z);g.rotation.y=Math.atan2(t.x-q.x,t.z-q.z)}for(const [id,g] of projectiles)if(!alive.has(id)){scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});projectiles.delete(id)}}
function resize(){if(!renderer)return;const root=canvas.parentElement,header=document.querySelector('header'),hud=document.getElementById('hud'),w=root.clientWidth||innerWidth,h=Math.max(200,root.clientHeight-header.offsetHeight-hud.offsetHeight);canvas.style.top=header.offsetHeight+'px';canvas.style.bottom=hud.offsetHeight+'px';canvas.style.width=w+'px';canvas.style.height=h+'px';renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);const span=42,aspect=w/h;camera.left=-span*aspect*.5;camera.right=span*aspect*.5;camera.top=span*.5;camera.bottom=-span*.5;camera.updateProjectionMatrix();scene.scale.x=(span*aspect)/24;camera.position.set(0,58,0);camera.lookAt(0,0,0)}
function animate(ts){raf=requestAnimationFrame(animate);if(!ready)return;const state=window.AR_ROYAL_STATE?.();if(state)sync(state,ts);const dt=Math.min(.05,(ts-(animate.last||ts))/1000);animate.last=ts;for(let i=hitEffects.length-1;i>=0;i--){const fx=hitEffects[i];fx.life-=dt;const k=1-fx.life/fx.max;fx.ring.scale.setScalar(.8+k*3.2);fx.ring.material.opacity=Math.max(0,fx.life/fx.max);for(const sp of fx.sparks){sp.mesh.position.x+=sp.vx*dt;sp.mesh.position.z+=sp.vz*dt;sp.mesh.position.y+=dt*1.1;sp.mesh.material.opacity=Math.max(0,fx.life/fx.max);sp.mesh.scale.setScalar(Math.max(.05,1-k))}if(fx.life<=0){scene.remove(fx.g);fx.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});hitEffects.splice(i,1)}}for(const d of decor){d.ripple.position.x=Math.sin(ts*.00045+d.phase)*9;d.ripple.material.opacity=.4+.4*Math.sin(ts*.002+d.phase)}renderer.render(scene,camera)}
function init(){try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;makeWorld();ready=true;window.AR3D_READY=true;resize();window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,180));animate(0)}catch(e){console.error('ARSHIA ROYAL 3D startup failed',e);canvas.style.display='none';document.getElementById('arena').style.opacity='1'}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
})();