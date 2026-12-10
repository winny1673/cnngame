{
// Shared woven cloth, paper and brushed enamel. All dimensions in metres.
function surface(base,grain,roughness=.78){
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
  let n=479;
  const rand=()=>((n=n*16807%2147483647)/2147483647);
  for(let i=0;i<6800;i++){
    g.fillStyle=i%2?'#ffffff13':'#00000019';
    g.fillRect(rand()*256,rand()*256,1+rand()*grain,1);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0015,roughness});
}
const wool=surface('#343f48',4),paper=surface('#dfcba4',16),glaze=surface('#284f4b',8,.36),leather=surface('#783927',6);
const ball=new T.SphereGeometry(1,20,14);
function oval(room,m,x,y,z,a,b,c,angle=0){
  const o=prop(ball,m,x,y,z,room);o.scale.set(a,b,c);o.rotation.z=angle;return o;
}
function wire(room,m,r,points){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return prop(new T.TubeGeometry(path,Math.max(18,points.length*2),r,7,false),m,0,0,0,room);
}
// Rotary telephone, Bakelite case, dial finger holes, bells and curled lead.
const dial=(r,h,y,m)=>prop(new T.CylinderGeometry(r,r,h,48),m,1.43,y,2,hall);
oval(hall,red,1.53,1.22,2,.29,.146,.392);
oval(hall,black,1.53,1.161,2,.295,.04,.392);
dial(.173,.042,1.354,brass);dial(.157,.012,1.38,steel);dial(.079,.018,1.39,paper);
for(let i=0;i<10;i++){
  const a=i*.55+.38;
  prop(new T.CylinderGeometry(.024,.024,.009,18),black,1.43+.122*Math.cos(a),1.391,2+.122*Math.sin(a),hall);
}
wire(hall,red,.048,[[1.72,1.405,1.7],[1.72,1.51,1.79],[1.72,1.53,2],[1.72,1.51,2.21],[1.72,1.405,2.3]]);
for(const z of [1.7,2.3]){
  prop(new T.CylinderGeometry(.068,.104,.098,28),red,1.72,1.414,z,hall);
  prop(new T.CylinderGeometry(.105,.104,.016,28),black,1.72,1.36,z,hall);
  block(hall,1.72,1.31,z,.11,.12,.09,red);
}
wire(hall,black,.008,Array.from({length:181},(_,i)=>{
  const f=i/180;return [1.72-.4*f+.024*Math.cos(i*.7),1.41-.21*f-.62*Math.sin(Math.PI*f),2.33+.45*Math.sin(Math.PI*f)+.023*Math.sin(i*.7)];
}));
// Service counter, mail slots, visitor slip and lift fixtures.
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  block(lobby,-3.226,.972+i*.3,-1+j*.5,.24,.071,.012,label(String(101+i*100+j),'#edd4ae','#263235')).rotation.y=Math.PI/2;
  oval(lobby,brass,-3.23,.97+i*.3,-.83+j*.5,.017,.024,.024);
}
for(let i=0;i<21;i++)block(lobby,2.106,.52,-2.44+i*.144,.05,.97,.063,timber);
block(lobby,2.06,.7,-1,1.26,.23,.034,label('雨 港 管 理 處','#ebd2a2','#193431')).rotation.y=-Math.PI/2;
block(lobby,-2.02,.858,1.48,.31,.009,.39,paper).rotation.y=.16;
for(let i=0;i<6;i++)block(lobby,-2.03,.864,1.49+i*.024,.21,.002,.005,steel);
for(const z of [-1.1,-.55,0,.55,1.1])block(liftRoom,1.43,1.55,z,.016,3,.02,trim);
block(liftRoom,1.17,1.36,-1.21,.39,.79,.065,metal);
for(const n of [1,3]){
  const c=document.createElement('canvas');c.width=c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle='#112226';ctx.fillRect(0,0,192,192);
  ctx.strokeStyle='#d2ab71';ctx.lineWidth=9;ctx.strokeRect(6,6,180,180);
  ctx.textAlign='center';ctx.fillStyle='#e5fff7';ctx.font='bold 126px sans-serif';ctx.fillText(String(n),96,140);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const b=block(liftRoom,1.17,n===3?1.53:1.19,-1.14,.257,.257,.068,new T.MeshBasicMaterial({map}));
  b.userData.floor=n;liftKeys.push(b);
}
block(flat,2.5,.84,-3.48,.55,.04,.33,black);
block(flat,2.45,.847,-2.99,.85,.05,.29,metal);
for(let j=0;j<4;j++)for(let i=0;i<12;i++)block(flat,2.08+i*.067,.882,-3.08+j*.062,.059,.022,.051,trim);
wire(flat,black,.012,[[2.43,.86,-3.1],[2.23,.85,-3.32],[2.36,.87,-3.62],[2.5,1.3,-3.6]]);
}
