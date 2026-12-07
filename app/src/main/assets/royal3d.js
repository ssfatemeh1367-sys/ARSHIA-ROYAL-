/* ARSHIA ROYAL — Three.js 3D Arena Renderer
   Bundled locally. Procedural geometry/materials; no runtime network requests. */
(()=>{'use strict';
const canvas=document.getElementById('world3d');
if(!canvas||!window.THREE)return;
const THREE=window.THREE;
let renderer,scene,camera,worldW=24,worldH=36,last=0,raf=0,ready=false;
const troopMeshes=new Map(),towerMeshes=new Map(),decor=[];
const mat=(color,rough=.82,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const M={
 grass:mat('#527c3e'),grass2:mat('#668e48'),grassDark:mat('#365b32'),soil:mat('#594a35'),
 water:mat('#1687b5',.24,.15),waterLight:mat('#69d8ec',.2,.18),stone:mat('#7d8790'),stoneLight:mat('#c1c5bd'),
 wood:mat('#80512d'),woodLight:mat('#b98249'),gold:mat('#f2c76f',.3,.55),iron:mat('#364657',.38,.7),
 blue:mat('#367dbb',.42,.3),blueLight:mat('#85c9f0',.32,.25),red:mat('#a83f4d',.42,.25),redLight:mat('#f18b82',.32,.2),
 skin:mat('#dca77c'),leather:mat('#563a2c'),white:mat('#e7e5d9'),green:mat('#2d6135'),leaf:mat('#4b8c42'),purple:mat('#8455c9',.3,.25),fire: new THREE.MeshBasicMaterial({color:'#ffad3d'})
};
function add(parent,geo,material,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function box(parent,m,x,y,z,sx,sy,sz){return add(parent,new THREE.BoxGeometry(sx,sy,sz),m,x,y,z)}
function cylinder(parent,m,x,y,z,r1,r2,h,n=8){return add(parent,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function sphere(parent,m,x,y,z,r,seg=10){return add(parent,new THREE.SphereGeometry(r,seg,Math.max(6,seg>>1)),m,x,y,z)}
function buildScene(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#9cc5d0');scene.fog=new THREE.Fog('#9cc5d0',48,100);
 camera=new THREE.OrthographicCamera(-worldW/2,worldW/2,worldH/2,-worldH/2,.1,120);
 camera.position.set(0,55,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
 const hemi=new THREE.HemisphereLight('#e7f6ff','#425238',2.1);scene.add(hemi);
 const sun=new THREE.DirectionalLight('#fff0d2',3.1);sun.position.set(-15,30,-18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-19;sun.shadow.camera.right=19;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;sun.shadow.bias=-.0002;scene.add(sun);
 const fill=new THREE.DirectionalLight('#7ab9ff',.65);fill.position.set(12,18,14);scene.add(fill);
 // Sculpted battlefield floor and layered grass patches.
 const ground=add(scene,new THREE.PlaneGeometry(worldW,worldH,36,54),M.grass,0,-.32,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
 for(let i=0;i<190;i++){const x=(Math.sin(i*91.7)*.5+.5)*(worldW-1)-worldW/2,z=(Math.cos(i*37.1)*.5+.5)*(worldH-1)-worldH/2;const patch=add(scene,new THREE.CircleGeometry(.08+(i%5)*.035,5),i%4?M.grass2:M.grassDark,x,-.29,z,1,1,.65);patch.rotation.x=-Math.PI/2;patch.rotation.z=i*1.7}
 // River bed, banks, animated layered water.
 box(scene,M.soil,0,-.18,0,worldW,.25,worldH*.115);
 box(scene,M.water,0,-.04,0,worldW,.12,worldH*.085);
 for(let side of [-1,1])box(scene,M.stoneLight,0,-.02,side*worldH*.052,worldW,.14,.18);
 for(let i=0;i<34;i++){const x=((i*17)%33-16),z=Math.sin(i*3.4)*.95;const ripple=add(scene,new THREE.TorusGeometry(.24+(i%3)*.1,.018,4,12),M.waterLight,x,.045,z);ripple.rotation.x=Math.PI/2;decor.push({kind:'ripple',mesh:ripple,phase:i*.31})}
 // Two sturdy arched bridges with stone abutments, timber deck, rails and rivets.
 for(const x of [-worldW*.25,worldW*.25]){
  const bridge=group(scene,x,0,0);
  box(bridge,M.stone,-.02,-.02,0,3.8,.28,4.7);
  box(bridge,M.wood,0,.15,0,3.15,.22,4.15);
  for(let k=0;k<11;k++)box(bridge,k%2?M.woodLight:M.wood,.0,.27,-1.88+k*.375,3.02,.055,.32);
  for(const side of [-1,1]){
   box(bridge,M.woodLight,side*1.52,.62,0,.16,.78,4.25);
   for(let k=0;k<5;k++){box(bridge,M.gold,side*1.52,.55,-1.8+k*.9,.2,.13,.14);cylinder(bridge,M.wood,side*1.52,.98,-1.8+k*.9,.1,.1,.35,6)}
   for(let k=0;k<2;k++)cylinder(bridge,M.stoneLight,side*1.85,.05,(k?1:-1)*2.1,.3,.38,.55,7);
  }
  for(let k=0;k<3;k++)box(bridge,M.iron,-1.1+k*1.1,.32,0,.06,.025,3.8);
 }
 // Lane paths and decorative stone markers.
 for(const x of [-worldW*.25,worldW*.25])for(let side of [-1,1])for(let k=0;k<5;k++){const z=side*(3.3+k*2.7);const stone=add(scene,new THREE.DodecahedronGeometry(.34,0),k%2?M.stone:M.stoneLight,x+(k%2?-.4:.4),-.02,z,.9,.22,1.25);stone.rotation.y=k*.7}
 // Forest edges: trunks, layered low-poly crowns, roots and scattered boulders.
 for(let i=0;i<38;i++){const side=i%2?1:-1,z=-worldH*.46+Math.floor(i/2)*1.8,x=side*(worldW*.43+(i%3)*.5),tree=group(scene,x,0,z);cylinder(tree,M.wood,0,.7,0,.16,.22,1.4,7);for(let j=0;j<3;j++){const crown=add(tree,new THREE.IcosahedronGeometry(.72-j*.11,1),j===1?M.leaf:M.green,0,1.45+j*.43,0,1-j*.12,1,1-j*.12);crown.rotation.y=i*j}for(let a=0;a<3;a++){const root=add(tree,new THREE.ConeGeometry(.13,.75,5),M.wood,Math.cos(a*2.1)*.24,.22,Math.sin(a*2.1)*.24);root.rotation.z=Math.cos(a*2.1)*.45;root.rotation.x=Math.sin(a*2.1)*.45}}
 for(let i=0;i<24;i++){const x=(Math.sin(i*13.4)*.5+.5)*(worldW-2)-worldW/2,z=(Math.cos(i*7.9)*.5+.5)*(worldH-3)-worldH/2;if(Math.abs(z)<3)continue;const rock=add(scene,new THREE.DodecahedronGeometry(.35+(i%4)*.12,0),M.stone,x,-.02,z,1.2,.65,.9);rock.rotation.set(i*.3,i*.7,i*.4)}
 // Torches along bridge approaches.
 for(const x of [-worldW*.25,worldW*.25])for(const z of [-3.3,3.3]){const torch=group(scene,x,0,z);cylinder(torch,M.wood,0,.55,0,.08,.11,1,6);sphere(torch,M.fire,0,1.18,0,.18,7);const glow=new THREE.PointLight('#ff9b43',1.8,5);glow.position.set(0,1.2,0);torch.add(glow)}
 // Royal fortresses are separate detailed 3D assemblies.
 for(const side of ['enemy','player']){const princessZ=side==='enemy'?-worldH*.37:worldH*.37,kingZ=side==='enemy'?-worldH*.445:worldH*.445;for(const laneX of [-worldW*.25,worldW*.25]){const obj=makeTower(side,'princess',laneX,princessZ);towerMeshes.set(side+'-princess-'+laneX,obj)}const king=makeTower(side,'king',0,kingZ);towerMeshes.set(side+'-king-0',king)}
}
function makeTower(side,type,x,z){const g=group(scene,x,0,z),enemy=side==='enemy',base=enemy?M.red:M.blue,trim=enemy?M.redLight:M.blueLight,scale=type==='king'?1.25:1;const w=2.2*scale;
 box(g,M.stone,-.05,.08,0,w+0.65,.42,w+0.65);box(g,base,0,.85,0,w,1.55,w);box(g,trim,0,1.63,0,w+.12,.18,w+.12);
 for(const sideX of [-1,1])for(const sideZ of [-1,1]){box(g,trim,sideX*(w/2-.16),1.9,sideZ*(w/2-.16),.32,.72,.32)}
 box(g,M.iron,0,1.18,w/2+.015,.8,.82,.08);box(g,M.gold,0,1.18,w/2+.07,.47,.49,.035);
 const roof=cylinder(g,enemy?M.redLight:M.blueLight,0,2.38,0,0,1.5,.9,4);roof.rotation.y=Math.PI/4;
 cylinder(g,M.gold,0,2.95,0,.08,.08,.65,6);
 for(let k=0;k<4;k++){const batt=box(g,trim,-w/2+.35+k*(w-.7)/3,2.08,-w/2-.08,.27,.42,.3);batt.rotation.y=Math.PI/4}
 // Tiny pennant
 const pole=cylinder(g,M.gold,0,3.35,0,.035,.035,.65,6);pole.rotation.z=.05;
 const flag=add(g,new THREE.ConeGeometry(.34,.55,3),enemy?M.red:M.blue,0,3.45,.24,.8,1,.16);flag.rotation.z=Math.PI/2;
 const hp=box(g,M.green,0,3.75,0,1.75,.09,.13);
 g.userData={side,type,hpBar:hp,baseHeight:3.75};return g}
function makeTroop(u){const g=group(scene),enemy=u.side==='enemy',team=enemy?M.red:M.blue,trim=enemy?M.redLight:M.blueLight,kind=u.card.name;
 const giant=kind==='Giant',mage=kind==='Mage',archer=kind==='Archer',s=giant?1.32:1;
 // shadow disc and boots
 const shadow=add(g,new THREE.CircleGeometry(.56*s,16),new THREE.MeshBasicMaterial({color:'#101a1b',transparent:true,opacity:.35}),0,.015,0);shadow.rotation.x=-Math.PI/2;
 for(const x of [-.22,.22]){const boot=box(g,M.leather,x,.16,.02,.28,.25,.42);boot.rotation.x=.12}
 const torso=add(g,new THREE.CapsuleGeometry(.36*s,.55*s,4,8),team,0,.78*s,0);torso.scale.set(1,1,.72);
 box(g,trim,0,.88*s,.29,.48*s,.16,.08);
 const head=sphere(g,M.skin,0,1.42*s,0,.29*s,12);
 if(mage){const robe=cylinder(g,M.purple,0,.63,0,.38,.52,.9,7);robe.position.y=.57;const hat=add(g,new THREE.ConeGeometry(.4,.8,7),M.purple,0,1.85,0);hat.rotation.z=.05}
 else{const helm=sphere(g,M.gold,0,1.58*s,0,.33*s,9);helm.scale.set(1,.55,1);box(g,M.iron,0,1.45*s,.27,.43*s,.12,.08)}
 if(giant){for(let side of [-1,1])sphere(g,M.skin,side*.4,1.12,0,.2,9);const club=cylinder(g,M.wood, .68,.68,0,.1,.16,1.15,7);club.rotation.z=-.42; sphere(g,M.stone,.94,1.2,0,.24,7)}
 if(archer){const bow=add(g,new THREE.TorusGeometry(.37,.035,6,12,Math.PI),M.wood,.48,1.02,.05);bow.rotation.z=Math.PI/2;const string=box(g,M.white,.48,1.02,.08,.018,.72,.018)}
 else if(mage){cylinder(g,M.wood,.55,.88,0,.045,.055,1.6,6);sphere(g,M.purple,.55,1.72,0,.18,8)}
 else{const sword=box(g,M.iron,.52,.78,.05,.1,.9,.12);sword.rotation.z=-.5;const guard=box(g,M.gold,.48,.55,.05,.35,.08,.15)}
 for(let side of [-1,1]){const pauldron=sphere(g,trim,side*.37,1.12*s,.02,.22*s,8);pauldron.scale.set(1,.65,1)}
 g.userData={side:u.side,kind,unitId:u._id,baseY:0,phase:Math.random()*6};return g}
function mapPoint(px,py,W,H){return {x:(px/W-.5)*worldW,z:(py/H-.5)*worldH}}
function sync(state,dt){const {units=[],towers=[],W,H}=state;if(!W||!H)return;const alive=new Set();
 for(const u of units){if(u.hp<=0)continue;const id=u._id||(u._id='unit-'+Math.random().toString(36).slice(2));alive.add(id);let g=troopMeshes.get(id);if(!g){g=makeTroop(u);troopMeshes.set(id,g);scene.add(g)}const p=mapPoint(u.x,u.y,W,H);g.position.x=p.x;g.position.z=p.z;g.rotation.y=u.side==='player'?Math.PI:0;const walk=Math.sin(performance.now()*.012+g.userData.phase)*.045;g.position.y=Math.abs(walk);g.children[1].rotation.x=walk*2;g.children[2].rotation.x=-walk*2;g.traverse(o=>{if(o.isMesh&&o.material===M.gold)o.rotation.z=walk*.2})}
 for(const [id,g] of troopMeshes)if(!alive.has(id)){scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()});troopMeshes.delete(id)}
 for(const a of towers){const laneX=a.type==='king'?0:(a.x<W/2?-worldW*.25:worldW*.25);const key=a.side+'-'+a.type+'-'+laneX;const g=towerMeshes.get(key);if(!g)continue;g.visible=a.hp>0;if(g.userData.hpBar){g.userData.hpBar.scale.x=Math.max(.001,a.hp/a.max);g.userData.hpBar.material=a.hp/a.max<.3?M.redLight:M.green}}
}
function resize(){if(!renderer)return;const r=canvas.parentElement.getBoundingClientRect(),header=document.querySelector('header'),hud=document.getElementById('hud');canvas.style.top=header.offsetHeight+'px';canvas.style.bottom=hud.offsetHeight+'px';const w=Math.max(1,r.width),h=Math.max(1,r.height-header.offsetHeight-hud.offsetHeight);canvas.style.height=h+'px';canvas.style.width=w+'px';const q=window.AR_ROYAL_STATE?.()?.prefs?.quality||'high';renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==='battery'?1:q==='balanced'?1.5:2.25));renderer.shadowMap.enabled=q!=='battery';renderer.setSize(w,h,false);const oldW=worldW;worldH=36;worldW=worldH*w/h;if(scene&&oldW>0)scene.scale.x=worldW/oldW;camera.left=-worldW/2;camera.right=worldW/2;camera.top=worldH/2;camera.bottom=-worldH/2;camera.updateProjectionMatrix();scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.width===24){o.scale.set(1,1,1)}})}
function frame(ts){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!ready)return;const state=window.AR_ROYAL_STATE?.();if(state)sync(state,dt);for(const d of decor){if(d.kind==='ripple'){d.mesh.position.x=Math.sin(ts*.0005+d.phase)*8;d.mesh.scale.setScalar(.7+Math.sin(ts*.002+d.phase)*.35)}}renderer.render(scene,camera)}
function init(){try{const r=canvas.parentElement.getBoundingClientRect(),h=Math.max(1,r.height-document.querySelector('header').offsetHeight-document.getElementById('hud').offsetHeight);worldH=36;worldW=worldH*r.width/h;renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setClearColor('#9cc5d0');buildScene();ready=true;resize();window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,180));frame(0);document.documentElement.classList.add('three-ready')}catch(e){console.error('3D engine init failed',e);window.AR_ROYAL_3D_FAILED=true;canvas.style.display='none'}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
})();