const storyBox=document.querySelector('#storyBox'),feed=document.querySelector('#feed');
const video=feed.querySelector('canvas'),screenInk=video.getContext('2d');
const monitorMap=new T.CanvasTexture(video);
monitorMap.colorSpace=T.SRGBColorSpace;
let endingPath='',pendingScene=null,seenCup=false;
const publicPhone=hall.actions.find(a=>a.text.includes('紅電話'));
function panel(name,body,choices,showFeed=false){
  keys.clear();drag=null;
  feed.hidden=!showFeed;
  storyBox.querySelector('#speaker').textContent=name==='我'?speakerName():name;
  storyBox.querySelector('p').textContent=body;
  const buttons=storyBox.querySelector('#responses');
  buttons.replaceChildren();
  for(const [text,act] of choices){
    const b=document.createElement('button');
    b.textContent=text;b.onclick=act;buttons.append(b);
  }
  if(!storyBox.open)storyBox.showModal();
  buttons.firstElementChild?.focus({preventScroll:true});
}
function say(script,done=()=>{},i=0){
  const [name,body]=script[i];
  if(script[i].ring){tone(720,.35);tone(820,.38,.4)}
  panel(name,body,[[i===script.length-1?'繼續':'下一句　▸',()=>{
    if(i+1<script.length)say(script,done,i+1);
    else{storyBox.close();done()}
  }]]);
}
storyBox.oncancel=e=>{
  if(phoneDisabled&&inspecting&&!heldObject){e.preventDefault();storyBox.close();inspect(false);return}
  if(['erase','call','end'].includes(endingPath))e.preventDefault();
  else if(identityKnown&&!endingPath&&storyBox.querySelector('#speaker').textContent==='身分比對完成'){e.preventDefault();ringBack()}
  else {keys.clear();drag=null}
};
const teaTable=lobby.actions.find(action=>action.text.includes('白瓷杯'));
function useCup(){
  if(!records.cup?.done)return inspectCup();
  if(!records.cup.read)return afterEvidence('cup');
  panel('白瓷杯下的登記單','21:46　沈硯　進入 307\n22:31　沈硯　離開',[
    ['重新鑑識',()=>{storyBox.close();openLab('cup')}],
    ['放回原處',()=>storyBox.close()]
  ]);
}
function useLandline(){
  if(endingPath==='keep')return reportCall();
  if(endingPath==='dial')return inspect(true);
  if(!records.telephone?.done)return openLab('telephone');
  if(!records.telephone.read)return afterEvidence('telephone');
  panel('公用電話','留言 01　／　22:16',[
    ['重播留言',()=>afterEvidence('telephone')],
    ['重新鑑識',()=>{storyBox.close();openLab('telephone')}],
    ['掛回聽筒',()=>storyBox.close()]
  ]);
}
function inspectCup(){
  if(seenCup)return openLab('cup');
  say([['我','管理員不在。這麼晚了，誰還在這裡喝茶？']],()=>{seenCup=true;openLab('cup')});
}
function afterEvidence(k){
  const scenes={
    door:[['我','三〇七。過個馬路就到了。'],['我','三樓那顆鈕得按兩次才會亮。……我怎麼記得這個？']],
    cup:[['我','杯底下壓著張登記單。墨水都暈開了。'],['訪客登記單　／　307 室','21:46　沈硯　進入\n22:31　沈硯　離開'],['我','進門和出門都簽了沈硯。兩個「硯」字，最後那一筆都勾了回來。'],['我','我從小就這麼寫。可我今晚什麼時候來過這裡？'],['我','樓上有電話在響。']],
    telephone:[['公用電話　／　留言回放　22:16','「我是三〇七的沈硯。我剛報了警。林沅能控制我的仿生人，我怕她拿他來對付我。」'],['沈硯的留言','「手機被她關了。我用走廊這支打的。這是獨立的市話，她管不到。」'],['沈硯的留言','「我把證件留在書房桌上。用上面的編號開監視器。要是我出事，把錄影交給警察。」'],['我','……這是我的聲音。']],
    id:[['識別證背面','仿生人識別證　017\n記憶提供者　沈硯　／　私人偵探'],['我','我記得簽過記憶捐贈書。原來他們真的做出來了。']]
  };
  scenes.cup[4].ring=true;
  if(k==='telephone')tone(830,.18);
  say(scenes[k],()=>{
    records[k].read=true;
    if(k==='cup')teaTable.text='查看登記單';
    if(k==='telephone')publicPhone.text='查看紅電話留言';
  });
}
// Capture the actual living room from a fixed security camera. Actors exist only in the recording.
const securityCam=new T.PerspectiveCamera(56,900/504,.05,18);
securityCam.position.set(-.55,groundY+2.87,-.22);
securityCam.lookAt(2.45,groundY+1,2.78);
function witness(){
  const g=new T.Group();
  const silhouette=new T.MeshBasicMaterial({color:0x020303});
  function part(x,y,z,w,h,d,tilt=0){
    const p=new T.Mesh(new T.SphereGeometry(1,16,12),silhouette);
    p.position.set(x,y,z);p.scale.set(w,h,d);p.rotation.z=tilt;g.add(p);
  }
  part(0,1.13,0,.255,.42,.16);
  part(0,1.52,0,.085,.14,.085);
  part(0,1.68,0,.139,.183,.15);
  part(0,1.776,-.026,.15,.113,.164);
  part(0,1.67,.142,.026,.034,.032);
  for(const s of [-1,1]){
    part(.053*s,1.701,.139,.02,.009,.01);
    part(.104*s,.47,0,.1,.485,.119);
    part(.104*s,.067,.046,.105,.067,.17);
    part(.259*s,1.126,0,.078,.336,.086,s*.13);
    part(.30*s,.788,0,.061,.095,.067);
  }

  return g;
}
const original=witness(),copy=original.clone();
function capture(i){
  original.position.set(3.06,groundY,3.64);original.rotation.y=-2.38;
  copy.position.set(i===1?0.48:1.93,groundY,i===1?2.42:3.49);copy.rotation.y=i===1?-2.5:1.04;
  const stamp=['22:16:48','22:16:55','22:16:58','22:17:09','22:17:13'][i];
  screenInk.fillStyle='#050b0a';screenInk.fillRect(0,0,900,504);
  if(i!==3){
    if(i<3)flat.world.add(original);
    if(i>0)flat.world.add(copy);
    try{
      renderer.render(flat.world,securityCam);
      screenInk.filter='grayscale(85%) contrast(118%) brightness(124%)';
      screenInk.drawImage(canvas,0,0,900,504);
      screenInk.filter='none';
    }finally{flat.world.remove(original,copy)}
  }
  screenInk.fillStyle='#062e283b';screenInk.fillRect(0,0,900,504);
  screenInk.fillStyle='#00171945';
  for(let y=0;y<504;y+=4)screenInk.fillRect(0,y,900,1);
  screenInk.fillStyle='#c9fae4';screenInk.font='20px monospace';
  screenInk.fillText('CAM 01   /   '+stamp,29,466);
  feed.querySelector('span').textContent=i===3?'SIGNAL LOST':'● PLAYBACK   /   307';
  monitorMap.needsUpdate=true;
  monitorFace.material.map=monitorMap;monitorFace.material.needsUpdate=true;
  renderer.render(flat.world,camera);
}
function reviewTape(){
  if(!records.id?.done)return readItem('監視器 01','請先辨識桌上的識別證。');
  if(returnCall)return inspect(true);
  if(endingPath==='dial')return inspect(true);
  if(endingPath==='keep')return say([['我','備份還在。用走廊那支電話打出去，她就掛不了我的線。']]);
  if(identityKnown){chooseEnding();return}
  tape(0);
}
function tape(i){
  const frames=[
    ['客廳監視器　／　22:16:48','窗邊的人是 307 的住戶，私人偵探沈硯。剛才電話裡的留言就是他錄的。'],
    ['我','那是我的名字。可我記得，當時我是從門口走進來的。'],
    ['監視器收音　／　22:16:58','林沅「聽得到嗎？應個聲。」\n門口的人「聽得到。」\n那是我。她在跟我說話。'],
    ['訊號中斷　／　控制紀錄','22:16:58　林沅接管門口的仿生人 017。\n22:17:09　沈硯從陽台墜落。現場只剩下 017。'],
    ['身分比對完成','死者　沈硯　／　22:17 墜樓\n目前連線　017　／　沈硯的仿生複製人\n22:31 在樓下簽名離開的人，是你。']
  ];
  capture(i);
  if(i===4){
    identityKnown=true;
    tone(660,.24);tone(880,.26,.28);
  }
  panel(...frames[i],[[i===4?'查看手機來電':'繼續　▸',()=>i===4?ringBack():tape(i+1)]],true);
}
function chooseEnding(){
  const missing=Object.keys(cases).find(k=>!records[k]?.done);
  if(missing)return readItem('尚缺證物',cases[missing][0]);
  panel('案件簿　／　四件證物已核對',evidenceSummary()+'\n\n保留錄影可以報案。清除會連同今晚的記憶一起刪除。',[
    ['保留錄影，用手機報案',()=>{
      endingPath='dial';callState='dial';drawPhone();storyBox.close();inspect(true);
    }],['清除影像與記憶',eraseTape]
  ]);
}
function reportCall(){
  endingPath='call';
  [440,560,380].forEach((hz,i)=>tone(hz,.15,i*.22));
  say([['接線員','「您好，請問事發地點在哪裡？」'],['我','「雨港公寓 307。報案人沈硯留了一段話，就在三樓這支公用電話裡。」'],['我','「他十點十七分墜樓。登記單上十點三十一分那個簽名是我寫的。當時我以為自己就是他。」'],['我','「林沅控制了我的手。書房的錄影和控制紀錄都還在，請派人來。」'],['接線員','「請問您怎麼稱呼？」'],['我','「……先記編號吧。零、一、七。」']],()=>finishCase('報案人 017'));
}
function eraseTape(){
  endingPath='erase';
  screenInk.fillStyle='black';screenInk.fillRect(0,0,900,504);monitorMap.needsUpdate=true;
  feed.querySelector('span').textContent='CAM 01   /   NO RECORDINGS';
  renderer.render(flat.world,camera);
  panel('監視器　／　0 筆紀錄','本次視覺記憶清除中…',[],true);
  setTimeout(()=>{
    feed.hidden=true;storyBox.querySelector('#speech').hidden=true;
    storyBox.classList.add('fading');
    setTimeout(()=>finishCase('盲點'),1800);
  },1350);
}
function finishCase(name){
  endingPath='end';
  storyBox.querySelector('#speech').hidden=false;
  storyBox.classList.remove('fading');storyBox.classList.add('end');
  panel('已觸發結局','〈'+name+'〉',[['重新開始',()=>location.reload()]]);
}
