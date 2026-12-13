import * as THREE from 'three';
import './style.css';

const $ = (id) => document.getElementById(id);
const ui = { loading:$('loading'), menu:$('menu'), hud:$('hud'), pause:$('pause-panel'), message:$('message-panel'), hint:$('interaction-hint'), error:$('error-panel') };
let scene, camera, renderer, clock, player, yaw=0, pitch=0, running=false, paused=false, messageShown=false, nearBeacon=false;
const keys = new Set();
const moveInput = new THREE.Vector2();
const lookInput = {active:false,x:0,y:0};
let beacon;
function material(color, roughness=1, emissive=null, intensity=0){return new THREE.MeshStandardMaterial({color,roughness,metalness:0,emissive:emissive||0x000000,emissiveIntensity:intensity});}
function addBox(w,h,d,mat,x,y,z,cast=true){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;scene.add(mesh);return mesh;}
function makeCity(){
 scene.background=new THREE.Color(0x080f18);scene.fog=new THREE.FogExp2(0x111d27,.018);
 scene.add(new THREE.HemisphereLight(0x9bb5c6,0x10131a,1.15));
 const moon=new THREE.DirectionalLight(0x9eb9c9,1.1);moon.position.set(-25,45,20);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-45;moon.shadow.camera.right=45;moon.shadow.camera.top=45;moon.shadow.camera.bottom=-45;scene.add(moon);
 addBox(180,1,180,material(0x18242a),0,-.55,0,false);
 const roadMat=material(0x10191f),windowMat=new THREE.MeshStandardMaterial({color:0x7c9b9b,emissive:0x4b7778,emissiveIntensity:.45,roughness:.6});
 addBox(12,.08,150,roadMat,0,.02,0,false);addBox(150,.08,12,roadMat,0,.025,0,false);
 for(let i=-5;i<=5;i++){addBox(.09,.02,2,material(0x899391),0,.08,i*9,false);addBox(2,.02,.09,material(0x899391),i*9,.08,0,false);}
 const buildingGeo=new THREE.BoxGeometry(1,1,1),buildingMat=material(0x202d35),buildings=new THREE.InstancedMesh(buildingGeo,buildingMat,150);let n=0;const dummy=new THREE.Object3D();
 for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){if(Math.abs(x)<1&&Math.abs(z)<1)continue;const h=8+((x*17+z*29+1000)%19+19)%19,w=3.5+((x+z+50)%3);dummy.position.set(x*13,h/2,z*13);dummy.scale.set(w,h,w);dummy.updateMatrix();buildings.setMatrixAt(n++,dummy.matrix);}
 buildings.count=n;buildings.instanceMatrix.needsUpdate=true;buildings.castShadow=true;buildings.receiveShadow=true;scene.add(buildings);
 for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){if(Math.abs(x)<1&&Math.abs(z)<1)continue;const h=8+((x*17+z*29+1000)%19+19)%19;for(let y=2;y<h-1;y+=2.8){if(((x*3+z*7+y*2)%4)<2){const side=x===0?z*13+4.8:x*13+4.8,wx=x===0?x*13+((z%2)*.3):side,wz=x===0?side:z*13+((x%2)*.3);addBox(.13,.22,.035,windowMat,wx,y,wz,false);}}}
 const lampMat=new THREE.MeshStandardMaterial({color:0xd2b58a,emissive:0xf2b56d,emissiveIntensity:2});
 for(let i=-4;i<=4;i+=2){addBox(.12,4,.12,material(0x34444a),5.7,2,i*13,false);addBox(.65,.12,.12,lampMat,5.4,4,i*13,false);const light=new THREE.PointLight(0xe5b77e,13,12,2);light.position.set(5.3,3.8,i*13);scene.add(light);}
 addBox(7,38,7,material(0x27343b),-22,18,-43);addBox(8,.5,8,material(0x3e5157),-22,38,-43);
 for(let y=5;y<36;y+=5)addBox(7.2,.12,7.2,material(0x53656a),-22,y,-43,false);
 const beaconMat=new THREE.MeshStandardMaterial({color:0x9be4d4,emissive:0x43d9c0,emissiveIntensity:3});beacon=new THREE.Mesh(new THREE.OctahedronGeometry(1.05,1),beaconMat);beacon.position.set(-22,41,-43);scene.add(beacon);
 const beam=new THREE.PointLight(0x63d8c6,45,42,1.7);beam.position.set(-22,39,-43);scene.add(beam);
 const rust=material(0x4b3930);addBox(3,.7,5,rust,3,.4,-8);addBox(1.8,.55,2.4,material(0x667176),3.2,1,-8);
 for(let i=0;i<9;i++){const x=-9+i*2.2;addBox(.14,.7,.14,material(0x263238),x,.35,-3-(i%3)*1.1,false);}
 const stars=new THREE.BufferGeometry(),positions=[];for(let i=0;i<260;i++)positions.push((Math.random()-.5)*150,25+Math.random()*65,(Math.random()-.5)*150);stars.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0x9fb9c0,size:.12,transparent:true,opacity:.5})));
}
function init(){
 try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power',alpha:false});}catch(e){ui.error.classList.remove('hidden');return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.getElementById('app').prepend(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,220);camera.position.set(0,1.65,10);player=new THREE.Vector3(0,0,10);clock=new THREE.Clock();makeCity();window.addEventListener('resize',resize);renderer.setAnimationLoop(animate);setTimeout(()=>ui.loading.classList.add('done'),1450);
}
function resize(){if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));}
function startGame(){ui.menu.classList.add('leaving');ui.hud.classList.remove('hidden');running=true;paused=false;clock.getDelta();if(matchMedia('(pointer:fine)').matches&&innerWidth>800)renderer.domElement.requestPointerLock?.();}
function pauseGame(){paused=true;ui.pause.classList.remove('hidden');document.exitPointerLock?.();}
function resumeGame(){paused=false;ui.pause.classList.add('hidden');if(matchMedia('(pointer:fine)').matches&&innerWidth>800)renderer.domElement.requestPointerLock?.();}
function restart(){location.reload();}
function showMessage(){if(messageShown)return;messageShown=true;paused=true;ui.message.classList.remove('hidden');ui.hint.classList.remove('visible');}
function closeMessage(){ui.message.classList.add('hidden');paused=false;}
function updatePlayer(dt){
 if(!running||paused)return;
 const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-moveInput.y;
 const strafe=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+moveInput.x;
 const v=new THREE.Vector3(strafe,0,forward);if(v.lengthSq()>1)v.normalize();const speed=5.2;
 const dx=(Math.sin(yaw)*v.z+Math.cos(yaw)*v.x)*speed*dt,dz=(Math.cos(yaw)*v.z-Math.sin(yaw)*v.x)*speed*dt;
 player.x=THREE.MathUtils.clamp(player.x+dx,-72,72);player.z=THREE.MathUtils.clamp(player.z+dz,-72,72);camera.position.set(player.x,1.65,player.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 if(beacon){beacon.rotation.y+=dt*.55;beacon.position.y=41+Math.sin(performance.now()*.001)*.45;}
 nearBeacon=player.distanceTo(new THREE.Vector3(-22,0,-43))<5.8;ui.hint.classList.toggle('visible',nearBeacon&&!messageShown);
}
function animate(){const dt=Math.min(clock.getDelta(),.04);if(beacon)beacon.rotation.y+=dt*.25;updatePlayer(dt);if(renderer&&scene&&camera)renderer.render(scene,camera);}
function interact(){if(nearBeacon&&!messageShown)showMessage();}
$('start-button').addEventListener('click',startGame);$('pause-button').addEventListener('click',pauseGame);$('resume-button').addEventListener('click',resumeGame);$('restart-button').addEventListener('click',restart);$('interact-button').addEventListener('click',interact);$('close-message').addEventListener('click',closeMessage);
window.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyE')interact();if(e.code==='Escape'&&running&&!paused)pauseGame();});window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer?.domElement){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0018,-1.15,1.15);}});
const joy=$('joystick'),knob=$('joystick-knob');let joyPointer=null;
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveJoy(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoy(e);});
function moveJoy(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=(e.clientX-cx)/42,y=(e.clientY-cy)/42;const len=Math.hypot(x,y);if(len>1){x/=len;y/=len;}moveInput.set(x,-y);knob.style.transform=`translate(${x*25}px,${-y*25}px)`;}
function resetJoy(){joyPointer=null;moveInput.set(0,0);knob.style.transform='translate(0,0)';}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientX>innerWidth*.42&&!e.target.closest('#joystick,button')){lookInput.active=true;lookInput.x=e.clientX;lookInput.y=e.clientY;}});
document.addEventListener('pointermove',e=>{if(lookInput.active&&e.pointerType==='touch'){const dx=e.clientX-lookInput.x,dy=e.clientY-lookInput.y;lookInput.x=e.clientX;lookInput.y=e.clientY;yaw-=dx*.006;pitch=THREE.MathUtils.clamp(pitch-dy*.004,-1.15,1.15);}});
document.addEventListener('pointerup',()=>lookInput.active=false);document.addEventListener('pointercancel',()=>lookInput.active=false);
init();
