let heldObject=null;
const observation=document.querySelector('#observation');
const heldTitle=document.querySelector('#heldTitle');
function describeObject(){observation.hidden=true}
const spot=new T.Vector3();
function detailMarker(){
  const {where,title}=heldObject.userData;
  const normal=new T.Vector3(0,0,-1).applyQuaternion(heldObject.quaternion);
  const model=heldObject.children[0];
  spot.fromArray(where);model.localToWorld(spot);
  if(normal.z<.45||!observation.hidden){pin.hidden=hint.hidden=true;return false}
  markAt(spot,lensCamera,title);
  return !hint.hidden;
}
function checkDetail(x,y){
  if(!detailMarker())return;
  if(Math.hypot(x-(projected.x+1)*innerWidth/2,y-(1-projected.y)*innerHeight/2)>39)return;
  revealObjectClue();
}
function revealObjectClue(){
  observation.textContent=heldObject.userData.words[1];
  observation.hidden=false;hint.hidden=pin.hidden=true;
}
function takeObject(model){
  playSound(model.userData.pickupSound);
  startDetail();
  keys.clear();drag=null;zoom=1;inspecting=true;
  heldObject=new T.Group();
  const copy=model.clone();
  copy.position.set(0,0,0);copy.rotation.set(0,0,0);
  const box=new T.Box3().setFromObject(copy);
  copy.position.sub(box.getCenter(new T.Vector3()));
  heldObject.add(copy);
  heldObject.scale.setScalar(.204/Math.max(...box.getSize(new T.Vector3()).toArray()));
  heldObject.userData=model.userData;
  detail.add(heldObject);
  controls.hidden=false;
  controls.querySelector('small').textContent='拖曳翻面　找到 ◇ 後點擊細節　雙指縮放';
  footer.hidden=hint.hidden=pin.hidden=true;
  heldTitle.textContent=model.name;
  controls.querySelector('button').textContent='放回原處　Esc';
  describeObject();
}
function putAway(){
  detail.remove(heldObject);heldObject=null;
  keys.clear();drag=null;inspecting=false;zoom=1;
  controls.hidden=observation.hidden=hint.hidden=pin.hidden=true;
  controls.querySelector('small').textContent='拖曳旋轉　雙指捲動縮放　雙擊回正';footer.hidden=false;
  controls.querySelector('button').textContent='收起手機　Esc';
  heldTitle.textContent='現場物件　／　手機';
  showControls();
}
{
// Local geometry is shared by the world and inspection copies.
function display(name,x,y,z,yaw,words,radius){
  const g=new T.Group();g.name=name;g.userData.words=words;
  const [where,title]=name.includes('外套')?[[.369,.02,-.1],'檢查袖口補丁']:name.includes('茶葉')?[[0,0,-.125],'讀背面留言']:[[0,.063,-.049],'查看車票'];
  const pickupSound=name.includes('外套')?'coat':name.includes('茶葉')?'jar':'paper';
  Object.assign(g.userData,{where,title,pickupSound});
  g.position.set(x,groundY+y,z);g.rotation.y=yaw;flat.world.add(g);
  interact(flat,x,groundY+y,z,'拿起'+name,()=>takeObject(g),2.35,radius);
  return g;
}
function add(g,geo,m,x,y,z){
  const part=new T.Mesh(geo,m);part.position.set(x,y,z);g.add(part);return part;
}
function box(g,m,x,y,z,w,h,d){
  const p=add(g,cube,m,x,y,z);p.scale.set(w,h,d);return p;
}
function inkLayer(bg,fg,title,sub,kind){
  const c=document.createElement('canvas');c.width=512;c.height=640;
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,640);
  ctx.fillStyle=ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(21,21,470,598);
  ctx.strokeRect(30,30,452,580);ctx.textAlign='center';
  ctx.font='bold 76px serif';ctx.fillText(title,256,167,418);
  ctx.font='32px serif';ctx.fillText(sub,256,559,405);
  for(let i=0;i<12;i++){
    ctx.beginPath();
    for(let x=56;x<459;x+=3){
      const y=kind==='tea'?391+i*6-129*Math.exp(-((x-198)**2)/5400)-71*Math.exp(-((x-340)**2)/3100):333+i*9+Math.sin(x*.027+i*.11)*21;
      ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  let seed=37;
  for(let i=0;i<5400;i++){
    seed=seed*16807%2147483647;
    ctx.fillStyle=i%2?'#ffffff18':'#190a0722';
    ctx.fillRect(seed%512,Math.floor(seed/512)%640,1+i%3,1);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.8});
}
function face(g,m,z,w,h,y=0){
  const p=add(g,new T.PlaneGeometry(w,h),m,0,y,z);
  if(z<0)p.rotation.y=Math.PI;
  return p;
}
const paper=new T.MeshStandardMaterial({color:0xe2d2aa});
const cover=new T.MeshStandardMaterial({color:0x52291e,roughness:.72,bumpMap:indoor.wool.map,bumpScale:.0015});
const book=display('《末班車》',-2.94,1.46,-4.125,0,['我看過這本。看到第三頁，我就猜到誰是兇手了。','封底夾著我今晚的車票。九點半在雨港站上車。背面蓋著「公寓前」的下車章。'],.46);
box(book,paper,0,0,0,.286,.416,.063);
for(const s of [-1,1])box(book,cover,0,0,s*.036,.31,.44,.01);
face(book,inkLayer('#44261e','#dab87b','末班車','港 都 推 理 選 集'),.042,.302,.432);
box(book,cover,-.151,0,0,.021,.44,.084);
for(const y of [-.19,-.16,.16,.19])box(book,brass,-.152,y,0,.023,.006,.087);
for(let j=0;j<7;j++)box(book,linen,.144,0,-.024+j*.008,.001,.414,.001);
face(book,inkLayer('#e5ce9d','#32291e','雨港站','21:30　／　單程票'),-.044,.2,.119,.063).rotation.z=-.09;
box(book,wine,.037,0,-.048,.016,.44,.004);
// Continuous collision envelope includes projecting shelf lips.
block(flat,-4.66,1,1.8,.49,2,2.06,timber,true);
for(const y of [.79,1.29,1.8])block(flat,-4.29,y,1.8,.38,.052,2.06,timber,true);
for(const z of [.8,2.8])block(flat,-4.29,1.31,z,.38,1.05,.05,timber,true);
for(const z of [1.09,1.53,1.97,2.41])prop(new T.CylinderGeometry(.107,.1,.22,32),ceramic,-4.26,.93,z);
const jar=display('第二格的茶葉罐',-4.25,1.478,1.8,Math.PI/2,['我怎麼一伸手就知道，第二格放的是烏龍？','「給沈硯，三十秒就好。」連這個都要寫下來提醒我？'],.45);
const enamel=new T.MeshStandardMaterial({color:0x19443c,roughness:.4,roughnessMap:indoor.plaster.map,bumpMap:indoor.plaster.map,bumpScale:.001});
for(const [y,r,h,m] of [[0,.123,.31,enamel],[-.152,.126,.015,brass],[.15,.127,.034,brass],[.177,.122,.021,enamel],[.197,.034,.021,brass]])
  add(jar,new T.CylinderGeometry(r,r,h,64),m,0,y,0);
for(const s of [-1,1]){
  const mat=s===1?inkLayer('#ebe0bb','#294b40','烏龍','雨 港 茶 行','tea'):inkLayer('#e8d8a8','#523d24','給沈硯','只泡三十秒','tea');
  add(jar,new T.CylinderGeometry(.124,.124,.198,40,1,true,-.83,1.66),mat,0,-.007,0).rotation.y=s===1?0:Math.PI;
}
// A suspended coat with folded cloth, separate sleeves, collar, seams and a repaired elbow.
const twill=indoor.wool.map;
const cloth=new T.MeshStandardMaterial({map:twill,roughness:.93,bumpMap:twill,bumpScale:.0008,side:T.DoubleSide});
const cuff=new T.MeshStandardMaterial({color:0x233140,roughness:.95});
const coat=display('外套',2.01,1.31,4.48,Math.PI,['我那件外套的左手肘破過一次。這件也補過嗎？','五針，最後一針歪了。那天公車突然煞車，我還扎到了手。'],.68);
block(flat,2.01,1.91,4.71,.9,.085,.16,timber);
block(flat,2.01,1,4.65,.06,1.86,.07,metal,true);
block(flat,2.01,.053,4.5,.94,.09,.45,timber,true);
add(coat,new T.TorusGeometry(.064,.008,8,32),brass,0,.59,0);
function drape(rows){
  const pos=[],idx=[],uv=[];
  rows.forEach(([y,x,w,d],i)=>{
    for(let j=0;j<=48;j++){
      const a=j*Math.PI/24,k=i*49+j;
      pos.push(x+w*Math.sin(a),y,d*Math.cos(a)+.009*Math.sin(9*a+i*.29));
      uv.push(j/48,1-i/(rows.length-1));
      if(i&&j)idx.push(k-50,k-1,k,k-50,k,k-49);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();add(coat,geo,cloth,0,0,0);
}
drape([[.53,0,.119,.094],[.442,0,.301,.136],[.28,0,.292,.137],[-.04,0,.241,.124],[-.33,0,.282,.15],[-.56,0,.323,.171]]);
for(const s of [-1,1]){
  drape([[.45,s*.239,.044,.065],[.378,s*.298,.089,.101],[.055,s*.363,.078,.087],[-.25,s*.403,.07,.074]]);
  add(coat,new T.CylinderGeometry(.075,.073,.072,24),cuff,s*.404,-.267,0);
  box(coat,cuff,s*.087,.335,.136,.097,.407,.024).rotation.z=-s*.41;
  box(coat,cuff,s*.183,-.161,.111,.134,.033,.032).rotation.z=s*.24;
  box(coat,cloth,s*.098,.477,.073,.166,.121,.062).rotation.z=-s*.51;
}
for(let i=0;i<4;i++)add(coat,new T.CylinderGeometry(.018,.018,.017,20),brass,0,.113-i*.134,.148).rotation.x=Math.PI/2;
box(coat,cover,.369,.007,-.089,.123,.155,.014).rotation.z=.1;
for(let i=0;i<5;i++)box(coat,paper,.323+i*.022,.02,-.098,.005,.036,.006).rotation.z=i===4?.6:.14;
}
