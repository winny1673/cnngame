// Camera-only push-in. Player collision and heading stay in world coordinates.
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
const easeShot=t=>t*t*t*(10+t*(6*t-15));
let shot=null,detailStart=-Infinity;
function closeUp(at,size,action){
  if(shot)return;
  if(lowMotion.matches){action();return}
  keys.clear();drag=null;
  const view=camera.clone();
  view.lookAt(at);
  shot={at,action,area,from:camera.quaternion.clone(),to:view.quaternion.clone(),
    zoom:clamp(player.distanceTo(at)*Math.tan(T.MathUtils.degToRad(camera.fov/2))*1.16/size,1.08,5.5),
    elapsed:0,back:false};
  hint.hidden=pin.hidden=pocket.hidden=true;
}
function useSceneAction(a){
  if(chasing()||endingPath==='window')return a.use();
  const spec=a===teaTable?[-2.04,groundY+.99,1.32,.38]:
    a===publicPhone?[1.53,groundY+1.34,2,.87]:
    a.text.includes('識別證')?[1.33,groundY+.845,-2.92,.44]:
    a.text.includes('監視器')?[2.5,groundY+1.46,-3.455,1.25]:null;
  if(!spec)return a.use();
  closeUp(new T.Vector3(...spec.slice(0,3)),spec[3],()=>a.use());
}
function pickUpPhone(){closeUp(phone.position,.26,()=>inspect(true))}
function renderShot(dt){
  const s=shot;
  s.elapsed+=dt;
  const f=s.back?1-easeShot(Math.min(1,s.elapsed/.44)):easeShot(Math.min(1,s.elapsed/.66));
  camera.position.copy(player);
  camera.quaternion.slerpQuaternions(s.from,s.to,f);
  camera.zoom=Math.pow(s.zoom,f);camera.updateProjectionMatrix();
  if(area.road)drawDistrict(area);else renderer.render(area.world,camera);
  if(s.back&&f===0){shot=null;return}
  if(!s.back&&s.elapsed>=.91){
    s.back=true;s.elapsed=0;
    camera.zoom=1;camera.updateProjectionMatrix();camera.quaternion.copy(s.from);
    s.action();
    if(inspecting||area!==s.area)shot=null;
  }
}
function startDetail(){
  detailStart=performance.now();
  if(!lowMotion.matches)canvas.animate([{opacity:.45},{opacity:1}],{duration:310,easing:'ease-out'});
}
