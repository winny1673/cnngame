const clamp = T.MathUtils.clamp;
const hint = document.querySelector('#hint');
const pin = document.querySelector('#pin');
const controls = document.querySelector('#controls');
const keys = new Set();
const player = new T.Vector3();

const pick = new T.Raycaster();
const pointer = new T.Vector2();
const projected = new T.Vector3();
let inspecting = false,carrying=false;
const pocket=document.querySelector('#pocket');
pocket.onclick=()=>{if(carrying&&!inspecting)inspect(true)};
let zoom = 1;


const phone = new T.Group();
function placePhone(){
  phone.position.set(.48,-.979,-2.32);
  phone.rotation.set(-Math.PI/2,0,-.35);
  scene.add(phone);
}
placePhone();
const detail = new T.Scene();
detail.background=new T.Color(0x08151c);
const lensCamera=new T.PerspectiveCamera(35,camera.aspect,.01,3);
detail.add(new T.HemisphereLight(0xffffff,0x779eb4,2));
const keyLight=new T.DirectionalLight(0xffedcd,3);
keyLight.position.set(1,2,3);
detail.add(keyLight);

function reachable(){
  if(carrying)return false;
  const distance=player.distanceTo(phone.position);
  if(distance>2.85)return false;
  pick.set(player,projected.copy(phone.position).sub(player).normalize());
  const first=pick.intersectObjects(blockers,false)[0];
  return !first || first.distance>=distance-.015;
}
function inspect(on){
  if(heldObject){putAway();return}
  if(on&&phoneDisabled)return;
  keys.clear();
  drag=null;
  inspecting=on;
  controls.hidden=!on;
  footer.hidden=on;
  hint.hidden=pin.hidden=on;
  if(on){
    shot=null;
    startDetail();
    carrying=true;
    stopRinging();
    resumePhone();
    detail.add(phone);
    phone.position.set(0,0,0);
    phone.rotation.set(0,0,0);
    zoom=1;
  }else{
    if(['book','notes','attachment','note'].includes(callState)){callState='home';drawPhone()}
    suspendPhone();
    phone.removeFromParent();
    showControls();
  }
}
controls.querySelector('button').onclick=()=>inspect(false);
hint.onclick=()=>{
  if(heldObject){if(detailMarker())revealObjectClue();return}
  if(inspecting)return;
  const action=nearby();
  if(action)useSceneAction(action);
  else if(area===outside && reachable())pickUpPhone();
};
function markAt(world,view,text,ready=true){
  projected.copy(world).project(view);
  pin.hidden=hint.hidden=Math.abs(projected.x)>.98||Math.abs(projected.y)>.96||Math.abs(projected.z)>1;
  if(hint.hidden)return;
  const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2;
  pin.style.left=x+'px';pin.style.top=y+'px';
  hint.style.left=x+'px';hint.style.top=y+'px';
  hint.classList.toggle('ready',ready);
  hint.disabled=!ready;
  hint.title=text;
  hint.setAttribute('aria-label',text);
}
function updateHint(){
  if(area===liftRoom){
    const dest=liftKeys.find(b=>b.userData.floor!==floorNumber);
    dest.updateWorldMatrix(true,false);
    markAt(dest.position,camera,pressed?'再按一次 3':floorNumber===1?'按 3 上樓':'按 1 下樓',false);
    if(!hint.hidden)return;
  }
  const action=nearby();
  if(action || area!==outside){
    if(action)markAt(action.at,camera,action.text);
    else pin.hidden=hint.hidden=true;
    return;
  }
  if(carrying){pin.hidden=hint.hidden=true;return}
  const near=reachable();
  markAt(phone.position,camera,near?'拿起手機':'靠近長椅上的手機',near);
}
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
addEventListener('keydown',e=>{
  if(solutions.open)return;
  if(filmActive){if(e.code==='Escape')finishFall(false);return}
  if(shot&&!lab.open&&!storyBox.open&&!item.open){if(e.code==="Escape")shot.elapsed=1;return}
  if(storyBox.open||opening.hidden===false || lab.open || item.open)return;
  if(e.code==='Tab' && !e.altKey && !e.ctrlKey && !e.metaKey){
    e.preventDefault();
    if(e.repeat)return;
    keys.clear();
    drag=null;
    toggleCasebook();
    return;
  }
  if(e.code==='KeyP'&&carrying&&!heldObject&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    if(!e.repeat)inspect(!inspecting);
    return;
  }
  if(e.code==='Escape' && inspecting){
    if(!heldObject&&['attachment','book'].includes(callState)){callState='home';drawPhone()}
    else if(!heldObject && callState==='notes'){callState='book';drawPhone()}
    else if(!heldObject && callState==='note'){callState='attachment';drawPhone()}
    else inspect(false);
    return;
  }
  if(inspecting && !dialogue.hidden && ['Space','Enter'].includes(e.code)){
    e.preventDefault();
    if(!e.repeat)dialogue.click();
    return;
  }
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){keys.add(e.code);return}
  if(!movement.includes(e.code)||e.metaKey||e.ctrlKey)return;
  e.preventDefault();
  if(!inspecting)keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();drag=null});
function held(a,b){return Number(keys.has(a)||keys.has(b))}
function walk(dt){
  const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
  const z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
  if(!x&&!z)return;
  const previousX=player.x,previousZ=player.z;
  const step=new T.Vector3(x,0,z).normalize().applyAxisAngle(camera.up,target.x).multiplyScalar(dt*(chasing()?(keys.has('ShiftLeft')||keys.has('ShiftRight')?6.3:4.15):2.95));
  for(const axis of ['x','z']){
    const old=player[axis];
    player[axis]=clamp(old+step[axis],...area.bounds[axis]);
    if(area.blocks.some(box=>player.x>=box.min.x && player.x<=box.max.x &&
      player.z>=box.min.z && player.z<=box.max.z))player[axis]=old;
  }
  return player.x!==previousX||player.z!==previousZ;
}
canvas.onpointerdown=e=>{
  if(shot||filmActive||!opening.hidden)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,moved:false};
};
canvas.onlostpointercapture=()=>{drag=null};
canvas.onpointermove=e=>{
  if(!inspecting)showControls();
  if(!drag)return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(!drag.moved && Math.hypot(dx,dy)<3)return;
  drag={x:e.clientX,y:e.clientY,moved:true};
  if(inspecting){
    const object=heldObject||phone;
    object.rotation.y+=dx*.012;
    object.rotation.x+=dy*.012;
    if(heldObject)describeObject();
  }else{
    target.x+=dx*.0024;
    target.y=clamp(target.y+dy*.00082,-1.35,1.2);
  }
};
canvas.onpointerup=e=>{
  if(drag && !drag.moved && inspecting){
    pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    if(heldObject)checkDetail(e.clientX,e.clientY);
    else touchPhone();
  }else if(drag&&!drag.moved&&area===liftRoom){
    pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    pick.setFromCamera(pointer,camera);
    const hit=pick.intersectObjects(liftKeys,false)[0];
    if(hit)pressFloor(hit.object.userData.floor);
    else{
      const back=nearby();
      if(back&&pick.ray.distanceToPoint(back.at)<back.radius)back.use();
    }
  }else if(drag && !drag.moved && nearby()){
    pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    pick.setFromCamera(pointer,camera);
    const hit=area.actions.filter(a=>allowedAction(a)&&player.distanceTo(a.at)<=a.range &&
      pick.ray.distanceToPoint(a.at)<a.radius).sort((a,b)=>
      pick.ray.distanceToPoint(a.at)-pick.ray.distanceToPoint(b.at))[0];
    if(hit)useSceneAction(hit);
  }else if(drag && !drag.moved && area===outside && reachable()){
    pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    pick.setFromCamera(pointer,camera);
    if(pick.intersectObject(phone,true).length)pickUpPhone();
  }
  drag=null;
};
canvas.ondblclick=()=>{
  if(inspecting){(heldObject||phone).rotation.set(0,0,0);zoom=1;if(heldObject)describeObject()}
  else target.set(0,initialPitch);
};
canvas.onwheel=e=>{
  if(!inspecting)return;
  e.preventDefault();
  zoom=clamp(zoom*Math.exp(-e.deltaY*.002),.65,heldObject?2.2:1.65);
};
let last=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min((now-last)/1000,.05);
  last=now;
  updateGameSound();
  if(filmActive){playFilm(now);return}
  if(solutions.open)return;
  if(chasing()&&tickOverride(now))return;
  pocket.hidden=phoneDisabled||!carrying||inspecting||storyBox.open||lab.open||item.open;
  if(storyBox.open || lab.open || item.open)return;
  if(shot&&!inspecting){pocket.hidden=true;renderShot(dt);return}
  if(inspecting){
    lensCamera.aspect=camera.aspect;
    const lift=lowMotion.matches?1:easeShot(clamp((now-detailStart)/460,0,1));
    lensCamera.position.z=(.52+.19*(1-lift))/zoom/Math.min(1,camera.aspect*1.4);
    if(!heldObject)phone.position.y=dialogue.hidden?0:.026/zoom;
    lensCamera.updateProjectionMatrix();
    renderer.render(detail,lensCamera);
    if(heldObject)detailMarker();
    return;
  }
  if(!paused)time.value+=dt;
  if(!opening.hidden){
    const t=openingStep<0?0:lowMotion.matches?1:easeShot(clamp((now-introStart)/introDuration,0,1));
    camera.position.set(1.6,0,1.45).lerp(player,t);
    camera.rotation.set(T.MathUtils.lerp(-.055,target.y,t),T.MathUtils.lerp(.19,target.x,t),0,'YXZ');
    drawDistrict();
    return;
  }
  updateFootsteps(walk(dt));
  camera.position.copy(player);
  camera.rotation.set(target.y,target.x,0,'YXZ');
  camera.updateMatrixWorld();
  updateHint();
  if(area.road)drawDistrict(area);
  else renderer.render(area.world,camera);
}
