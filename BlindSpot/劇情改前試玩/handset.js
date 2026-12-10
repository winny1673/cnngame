const dialogue=document.querySelector('#dialogue');
const lab=document.querySelector('#lab');
const photo=new Image();
const screenFace=document.createElement('canvas');
screenFace.width=540;
screenFace.height=1080;
const ink=screenFace.getContext('2d');
const glass=new T.CanvasTexture(screenFace);
glass.colorSpace=T.SRGBColorSpace;
glass.anisotropy=4;
function casing(w,h,d,r,x,y,z,mat){
  const path=new T.Shape();
  path.moveTo(r,0);
  path.lineTo(w-r,0);
  path.quadraticCurveTo(w,0,w,r);
  path.lineTo(w,h-r);
  path.quadraticCurveTo(w,h,w-r,h);
  path.lineTo(r,h);
  path.quadraticCurveTo(0,h,0,h-r);
  path.lineTo(0,r);
  path.quadraticCurveTo(0,0,r,0);
  const mesh=new T.Mesh(new T.ExtrudeGeometry(path,{depth:d,bevelSegments:3,bevelSize:.0007,bevelThickness:.00065}),mat);
  mesh.position.set(x-w/2,y-h/2,z-d/2);
  phone.add(mesh);
}
const graphite=new T.MeshStandardMaterial({color:0x172630,metalness:.32,roughness:.28});
const phoneTrim=new T.MeshStandardMaterial({color:0x90adb8,metalness:.5,roughness:.26});
casing(.111,.221,.01,.014,0,0,0,phoneTrim);
casing(.109,.219,.003,.013,0,0,.005,black);
casing(.108,.218,.002,.013,0,0,-.0055,graphite);
casing(.046,.046,.004,.01,-.025,.077,-.009,trim);
for(const [x,y] of [[-.034,.086],[-.016,.068]]){
  for(const [radius,mat,z] of [[.009,phoneTrim,-.012],[.007,black,-.013],[.004,metal,-.014]]){
    const piece=new T.Mesh(new T.CylinderGeometry(radius,radius,.0017,32),mat);
    piece.rotation.x=Math.PI/2;
    piece.position.set(x,y,z);
    phone.add(piece);
  }
}
for(const y of [.024,.047])casing(.002,.017,.004,.0008,-.056,y,0,phoneTrim);
casing(.002,.032,.004,.0008,.056,.033,0,phoneTrim);
const touchscreen=new T.Mesh(new T.PlaneGeometry(.104,.208),new T.MeshBasicMaterial({map:glass,transparent:true}));
touchscreen.position.z=.0076;
phone.add(touchscreen);
let phoneDisabled=false,returnCall=false,identityKnown=false;
const speakerName=()=>identityKnown?'017':'沈硯';
const lines=[
  ['林沅','沈硯？聽得到嗎？應個聲。'],
  ['我','聽得到。十七通……妳從幾點開始找我的？'],
  ['林沅','你先聽我說。雨港公寓有人墜樓了。出事前，有人報警說自己有危險。'],
  ['我','報案的人住幾樓？'],
  ['林沅','他只傳了一張門牌照。我轉給你了。你用晶片讀讀看。'],
  ['我','好。妳先別掛……林沅？']
];
let callState='incoming';
let line=0;
let solved=false;
let audioCtx;
function tone(hz,duration,delay=0){
  if(!window.AudioContext)return;
  audioCtx??=new AudioContext();
  const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
  const at=audioCtx.currentTime+delay;
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.045,at);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(at);
  osc.stop(at+duration);
}
function drawPhone(){
  const c=ink;
  c.clearRect(0,0,540,1080);
  c.save();
  c.beginPath();
  c.roundRect(0,0,540,1080,51);
  c.clip();
  const bg=c.createLinearGradient(0,0,480,1080);
  bg.addColorStop(0,'#17414d');
  bg.addColorStop(.55,'#0c212f');
  bg.addColorStop(1,'#07151b');
  c.fillStyle=bg;
  c.fillRect(0,0,540,1080);
  function text(value,y,size,color='#e5f7f7',x=270){
    c.fillStyle=color;
    c.textAlign='center';
    c.font='500 '+size+'px "PingFang TC", sans-serif';
    c.fillText(value,x,y);
  }
  function rect(x,y,w,h,r,color){
    c.fillStyle=color;
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }
  text('22:43',55,25,'white',78);
  rect(194,20,152,40,21,'#04080b');
  text('▂▄▆  82%',54,21,'white',448);
  rect(183,1050,174,7,4,'#d9e4eb');
  if(callState==='book'){
    text('案件簿',146,47);
    text('可解組數  ／  點選證物重測權重',202,25,'#95d9ce');
    Object.keys(cases).forEach((key,i)=>{
      const top=234+i*151,r=records[key],tested=!!r?.previous;
      rect(28,top,484,136,20,tested?'#214651':'#152f39');
      text(tested?cases[key][0]:'證物 0'+(i+1),top+54,32,tested?'#eefafa':'#90a8af',137);
      text(tested?solutionCount(key)+'  ›':'—',top+54,31,tested?'#8cf5cf':'#789699',400);
      text(tested?(r.done?'已解開':'未解開')+'   ·   上次預測  '+r.previous.guess:'完成首次分析後開放',top+105,24,'#bbd0d4');
    });
    rect(28,856,484,82,18,'#85e4cc');text('調查筆記',909,32,'#082628');
    text('‹  返回附件',1006,29,'#bde0e3');
  }else if(callState==='notes'){
    text('調查筆記',147,43);
    text('調查人　'+speakerName(),204,26,'#8adccf');
    let y=276;
    for(const entry of (evidenceSummary()||'還沒有確認的線索。').split('\n')){
      let line='';
      for(const ch of entry){
        c.font='500 25px "PingFang TC", sans-serif';
        if(c.measureText(line+ch).width>461){text(line,y,25);y+=37;line=''}
        line+=ch;
      }
      text(line,y,25);y+=67;
    }
    rect(38,919,464,91,18,'#85e4cc');text('返回案件簿',978,32,'#082628');
  }else if(callState==='dial'){
    text('緊急通話',240,37,'#a1dfd0');text('110',440,106);
    text('警察局　／　報案',530,34);
    rect(72,812,396,114,57,'#7cf3c4');text('撥出',886,44,'#092d2a');
  }else if(callState==='disabled'){
    c.fillStyle='#020304';c.fillRect(0,0,540,1080);
  }else if(callState==='incoming'||callState==='talk'){
    text(callState==='incoming'?'加密來電':'通話中',189,33,'#8ae3dc');
    text('林沅',295,68);
    text(callState==='incoming'?(returnCall?'助手　／　行動電話':'17 通未接來電'):'通話中',358,30,'#b1c8d0');
    for(let k=0;k<55;k++){
      const h=10+Math.abs(Math.sin(k*.68)*Math.cos(k*.15))*115;
      rect(52+k*8,539-h/2,4,h,2,'#75dace');
    }
    if(callState==='incoming'){
      rect(72,812,396,114,57,'#7cf3c4');
      text('接聽來電',886,44,'#092d2a');
    }else text('點擊下方對話繼續',760,32);
  }else if(callState==='note'){
    rect(26,134,488,638,12,'#e9e3cf');
    text('鑑識組　／　交班單',227,37,'#243e44');
    const note=['門牌上的是數字。','選 SVHN，再按開始分析。','第一次先用 10 輪。','照實測提示，一次調一項。','比較兩次的預測結果。'];
    note.forEach((value,i)=>text(value,337+i*72,30,'#233238'));
    rect(54,813,432,116,24,'#88f3d5');
    text('返回附件',887,42,'#072723');
  }else{
    text('林沅　／　附件 01',148,34,'#a4c3cb');
    rect(54,949,432,78,20,'#295460');text('案件簿  ·  重測權重  ›',1000,30,'#99f8dc');
    text('雨港公寓',249,58);
    if(photo.naturalWidth){
      c.save();
      c.beginPath();c.rect(30,305,480,241);c.clip();
      c.filter=solved?'none':'blur(16px)';
      c.drawImage(photo,18,298,504,255);
      c.restore();
    }
    text(solved?'門牌 307　已記入案件簿':'門牌影像　讀取不清',618,33);
    rect(54,667,432,95,19,'#264751');
    text('閱讀交班單　›',728,34);
    rect(54,813,432,116,24,'#88f3d5');
    text(solved?'重新鑑識':'開啟影像鑑識',887,42,'#072723');
  }
  c.strokeStyle='#dbffff55';
  c.lineWidth=1.8;
  c.beginPath();c.moveTo(540,74);c.lineTo(475,120);c.lineTo(460,160);c.lineTo(408,198);
  c.moveTo(475,120);c.lineTo(491,159);c.lineTo(487,180);c.stroke();
  c.restore();
  glass.needsUpdate=true;
}
photo.onload=drawPhone;
photo.src=doorPhoto;
drawPhone();
function resumePhone(){
  dialogue.hidden=callState!=='talk';
  if(callState==='incoming'){tone(660,.28);tone(880,.35,.21)}
}
function suspendPhone(){dialogue.hidden=true}
function nextLine(){
  const script=returnCall?lastCall:lines;
  if(line>=script.length){
    if(returnCall){
      returnCall=false;line=lines.length;callState='attachment';dialogue.hidden=true;
      pocket.textContent='手機　P';drawPhone();inspect(false);chooseEnding();return;
    }
    callState='attachment';
    dialogue.hidden=true;
    tone(960,.25);
  }else{
    dialogue.hidden=false;
    dialogue.querySelector('b').textContent=script[line][0]==='我'?speakerName():script[line][0];
    dialogue.querySelector('div').textContent=script[line][1];
  }
  drawPhone();
}
dialogue.onclick=()=>{

  line++;
  nextLine();
};
function touchPhone(){
  pick.setFromCamera(pointer,lensCamera);
  const hit=pick.intersectObject(phone,true)[0];
  if(hit?.object!==touchscreen)return;
  const x=hit.uv.x*540,y=(1-hit.uv.y)*1080;
  if(phoneDisabled)return;
  if(callState==='book'){
    if(x<28||x>512)return;
    const i=Math.floor((y-234)/151),key=Object.keys(cases)[i];
    if(key&&y-234-i*151<136&&records[key]?.previous){openLab(key);return}
    if(y>=856&&y<=938)callState='notes';
    else if(y>=950&&y<1040)callState='attachment';
    drawPhone();return;
  }
  if(callState==='notes'){if(y>918&&y<1011){callState='book';drawPhone()}return}
  if(callState==='attachment'&&x>54&&x<486&&y>949&&y<1027){toggleCasebook();return}
  if(callState==='dial'&&x>72&&x<468&&y>812&&y<926){cutLine();return}
  if(callState==='incoming' && x>72 && x<468 && y>812 && y<926){
    callState='talk';
    tone(530,.16);
    nextLine();
  }else if(callState==='attachment' && x>54 && x<486 && y>667 && y<762){
    callState='note';
    drawPhone();
  }else if(callState==='note' && x>54 && x<486 && y>813 && y<929){
    callState='attachment';
    drawPhone();
  }else if(callState==='attachment' && x>30 && x<510 &&
           ((y>305 && y<546)||(y>813 && y<929))){
    openLab();
  }
}

const lastCall=[
  ['林沅','沈硯？聽得到嗎？應個聲。'],
  ['我','妳剛才也這樣叫我。錄影裡，答話的是站在門口的那個人。'],
  ['林沅','……你看到哪裡了？'],
  ['我','看到沈硯死了。可我連他家茶葉放在哪裡都記得。'],
  ['林沅','他把記憶給了你。你醒來的第一天，還問我怎麼沒去接你下班。'],
  ['我','我也記得他掉下去以前，我想拉他一把。那十一秒，誰在動我的手？'],
  ['林沅','我。是我讓你鬆手的。'],
  ['我','妳打了十七通，非要我回來查自己的案子。妳到底要我做什麼？'],
  ['林沅','那份錄影只有你能刪。刪掉它，今晚的事你也會一起忘掉。']
];
function cutLine(){
  if(endingPath!=='dial'||phoneDisabled)return;
  phoneDisabled=true;callState='disabled';endingPath='keep';
  publicPhone.text='拿起紅電話報案';
  tone(440,.19);tone(155,.26,.29);drawPhone();
  phone.rotation.set(0,0,0);zoom=1;
  renderer.render(detail,lensCamera);
  say([['手機　／　通話未接通','林沅已遠端停用這支手機。'],['我','她把手機關了。……三樓那支紅電話，沈硯說她管不到。']],()=>inspect(false));
}
function ringBack(){
  storyBox.close();returnCall=true;line=0;callState='incoming';
  pocket.textContent='林沅來電　P';drawPhone();inspect(true);
}

function toggleCasebook(){
  if(!carrying||phoneDisabled||heldObject||shot)return;
  if(!inspecting)inspect(true);
  if(callState==='book'||callState==='notes'){inspect(false);return}
  if(callState!=='attachment'&&callState!=='note')return;
  callState='book';
  phone.rotation.set(0,0,0);zoom=1;
  drawPhone();
}
