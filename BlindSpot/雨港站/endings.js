const warningBox=document.querySelector('#override');
const subtitle=document.querySelector('#caption');
const dispatchVoice=new Audio('dispatch.wav');
let deadline=0,filmActive=false,filmStart=0,filmScene,voicePlayed=false;
const chasing=()=>endingPath==='keep'&&deadline>0;
function startOverride(){
  inspect(false);
  endingPath='keep';deadline=performance.now()+30000;
  warningBox.hidden=false;
  keys.clear();drag=null;shot=null;
  // Face the study doorway when control returns.
  target.set(Math.atan2(player.x,player.z+.54),initialPitch);
}
function clearOverride(){deadline=0;warningBox.hidden=true}
function tickOverride(now){
  const left=Math.ceil((deadline-now)/1000);
  if(left>0){
    const text='林沅正在接管　'+left+' 秒　／　Shift 奔跑';
    if(warningBox.textContent!==text){
      warningBox.textContent=text;
      if(left<=8)tone(320,.09);
    }
    return false;
  }
  clearOverride();shot=null;keys.clear();camera.zoom=1;camera.updateProjectionMatrix();
  if(heldObject)putAway();
  for(const modal of [item,lab,storyBox])if(modal.open)modal.close();
  renderer.setClearColor(0x000000);renderer.clear();
  finishCase('接管完成　／　017 已關機');
  return true;
}
function eraseTape(){
  endingPath='window';
  screenInk.fillStyle='black';screenInk.fillRect(0,0,900,504);monitorMap.needsUpdate=true;
  shot=null;storyBox.close();
  say([['監視器','錄影已刪除。'],['我','客廳那扇窗……有人在敲玻璃。']],()=>{tone(165,.08);tone(140,.1,.32)});
  interact(flat,3.1,-.05,4.64,'拉開客廳窗簾',startFall,2.65,1.44);
}
function startFall(){
  keys.clear();drag=null;shot=null;
  filmScene=buildFallScene();
  filmStart=performance.now();filmActive=true;
  hint.hidden=pin.hidden=footer.hidden=pocket.hidden=true;
  subtitle.hidden=false;
}
function buildFallScene(){
  const world=new T.Scene();
  world.background=new T.Color(0x081724);
  world.fog=new T.FogExp2(0x102332,.038);
  world.add(new T.HemisphereLight(0xd8eeff,0x41291d,1.5));
  const light=new T.PointLight(0xe7bc8e,22,12);
  light.position.set(1.6,1,-1.6);world.add(light);
  const pool=new T.SpotLight(0x99eaff,105,15,.45,.5);
  pool.position.set(-1,-3,3);pool.target.position.set(0,-9,2.7);world.add(pool,pool.target);
  const box=(x,y,z,w,h,d,m)=>{
    const mesh=new T.Mesh(cube,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);world.add(mesh);return mesh;
  };
  const asphalt=indoor.stone.clone();
  asphalt.map=indoor.stone.map.clone();
  asphalt.map.wrapS=asphalt.map.wrapT=T.RepeatWrapping;
  asphalt.map.repeat.set(14,9);asphalt.map.needsUpdate=true;
  box(0,-9.12,4,38,.2,24,asphalt);
  for(let i=-4;i<=4;i++){
    box(i*1.45,-8.99,1,1.42,.07,1.83,indoor.plaster);
    box(i*1.45,-8.94,1.88,1.42,.12,.14,trim);
    box(i*2,-8.99,4.74,1.11,.015,.045,brass);
  }
  for(const x of [-2.88,2.88]){
    box(x,-8.71,2.22,.12,.64,.12,metal);
    box(x,-8.48,2.22,.14,.07,.14,gold);
  }
  box(0,-9,5.5,30,.05,.12,linen);
  box(0,-5.05,-.53,15,8,1,indoor.plaster);
  box(0,-.99,-.21,6,.15,.63,indoor.wood);
  box(0,-1.58,-3.3,9,.14,6,indoor.wood);
  for(const side of [-1,1]){
    box(side*2.48,.45,-.27,2.23,3.3,.4,indoor.panels);
    box(side*1.37,.14,-.05,.14,2.37,.23,brass);
    box(side*1.8,.3,-5,2.45,4,.2,indoor.plaster);
  }
  box(0,1.38,-.2,5,.32,.32,indoor.wood);
  for(let i=-6;i<=6;i++){
    box(i*2.6,-2,10,2.55,19,1,metal);
    for(let j=-4;j<3;j++)box(i*2.6,j*2.4,9.46,1.6,1.12,.05,(i+j)%4===0?gold:trim);
  }
  const body=witness();
  body.rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ');
  body.children[6].rotation.z=-.23;
  body.children[6].position.x=-.21;
  body.children[7].position.x=-.31;
  body.children[8].rotation.z=-1;
  body.children[8].position.x=-.48;
  body.children[9].position.set(-.76,.97,0);
  body.children[13].rotation.z=.64;
  body.children[13].position.x=.38;
  body.children[14].position.set(.57,.83,0);
  body.position.set(.91,-8.81,2.91);world.add(body);
  box(0,1.59,-2.5,8,.2,5.1,indoor.ceiling);
  box(0,1.38,-2.1,2.1,.08,.3,gold);
  box(0,.08,-4.98,6,3.12,.2,indoor.plaster);
  for(let i=0;i<7;i++)box(i*.17-.52,.28,-4.82,.035,2.25,.06,timber);
  const other=witness();other.position.set(0,-1.5,-.83);world.add(other);
  const arm=new T.Group();world.add(arm);arm.position.set(.31,-.8,.1);
  const sleeve=box(0,0,0,.14,.61,.15,metal);arm.add(sleeve);sleeve.position.y=-.33;
  const palm=box(0,0,0,.16,.14,.24,linen);arm.add(palm);palm.position.z=-.1;
  for(let i=0;i<4;i++){
    const finger=box(0,0,0,.031,.07,.16,linen);arm.add(finger);finger.position.set(i*.039-.059,-.02,-.24);
  }
  const grip=box(.29,-.41,-.33,.14,.16,.91,black);grip.rotation.x=.76;
  return {world,other,arm,grip,origin:player.clone(),rotation:camera.quaternion.clone()};
}
function playFilm(now){
  const t=(now-filmStart)/1000;
  const progress=(a,b)=>easeShot(clamp((t-a)/(b-a),0,1));
  const {world,other,arm,grip,origin,rotation}=filmScene;
  const cam=camera;
  cam.zoom=1+.45*progress(1.65,2.7)*(1-progress(4.4,5.4));cam.updateProjectionMatrix();
  if(t<1.65){
    const open=progress(.32,1.6);
    for(const {mesh,side} of livingCurtains){
      mesh.scale.x=1-.87*open;
      mesh.position.x=3.1+side*1.23*open;
    }
    cam.position.copy(origin).lerp(point(3.1,.06,4.51),progress(0,1.65));
    cam.lookAt(3.1,-.24,5.2);cam.quaternion.slerp(rotation,1-progress(0,1.2));
    renderer.render(flat.world,cam);return;
  }
  const turn=progress(5.45,6.27),snap=progress(8.1,8.45);
  const fall=Math.pow(clamp((t-8.6)/1.28,0,1),2);
  const push=progress(4.85,5.56);
  cam.position.set(0,.22-push*1.26-fall*6.95,.12+push*.91+fall*1.2);
  cam.rotation.set(-1.26*(1-turn)+turn*(.48+fall*.86),Math.PI*(1-turn),lowMotion.matches?0:push*.055+fall*.37,'YXZ');
  other.visible=t>=5.5;other.rotation.x=progress(5.65,7.6)*.41;
  grip.visible=t>7.25&&t<8.54;arm.visible=t>5.83&&t<9.1;
  grip.position.z=-.7+.38*progress(7.25,8.03);
  arm.rotation.z=snap*1.42;arm.position.y=-.8-fall*7;
  if(t<9.85)renderer.render(world,cam);
  else{renderer.setClearColor(0x000000);renderer.clear()}
  subtitle.textContent=t<4.85?'那是沈硯。樓下躺著的人……跟我長得一模一樣。':
    t<6.2?'有人從背後推了我。我抓住了窗沿。':
    t<8.1?'我回過頭。窗裡站著另一個我。':
    t<9.85?'他掰斷了我的手。':t<10.35?'':'林沅：「再拿一個仿生人出來。」';
  if(t>=8.1&&!filmScene.snapped){filmScene.snapped=true;tone(109,.09);tone(68,.2,.06)}
  if(t>=10.35&&!voicePlayed){
    voicePlayed=true;
    dispatchVoice.play().catch(()=>{
      if('speechSynthesis' in window){
        const line=new SpeechSynthesisUtterance('再拿一個仿生人出來。');line.lang='zh-TW';speechSynthesis.speak(line);
      }
    });
  }
  if(t>13.5){
    filmActive=false;subtitle.hidden=true;
    try{sessionStorage.setItem('blindspot.missed',String(missedCalls+1))}catch{}
    finishCase('第'+(missedCalls+1)+'通未接來電');
    const restart=document.querySelector('#responses button');
    restart.textContent='回到封面';
    setTimeout(()=>location.reload(),2400);
  }
}

function allowedAction(action){
  if(chasing())return area===flat?action.text==='返回三樓走廊':action===publicPhone;
  if(endingPath==='window')return action.text==='拉開客廳窗簾';
  return true;
}
