const obstacle = [];
const blockers = [];
const groundY = -1.52;
const loader = new T.TextureLoader();
const citySheet = loader.load(fronts);
const materialSheet = loader.load(surfaces);
function tile(sheet, column, row) {
  const map = sheet.clone();
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.set(.49,.49);
  map.offset.set(.005+column*.5,.505-row*.5);
  map.anisotropy=4;
  return map;
}
function finish(column,row,roughness,metalness=0) {
  const map=tile(materialSheet,column,row);
  return new T.MeshStandardMaterial({map,roughness,metalness,bumpMap:map,bumpScale:.003});
}
const timber=finish(0,0,.44);
const steel=finish(1,0,.48,.36);
const cement=finish(0,1,.88);
const ceramic=finish(1,1,.32);
const lit=color=>new T.MeshBasicMaterial({color});
const cyan=lit(0x84faff), rose=lit(0xff357e), gold=lit(0xffcd87);
const black=lit(0x0a1117);
const shop=[0,1,2,3].map(i=>new T.MeshBasicMaterial({map:tile(citySheet,i%2,Math.floor(i/2))}));
scene.background=new T.Color(0x17314a);
scene.fog=new T.FogExp2(0x183442,.037);
scene.add(new T.HemisphereLight(0xc0edff,0x846276,1.42));
const moon=new T.DirectionalLight(0x8ad5ed,1.05);
moon.position.set(-6,11,4);
scene.add(moon);
function light(x,y,z,color,power,radius){
  const lamp=new T.PointLight(color,power,radius);
  lamp.position.set(x,y,z);
  scene.add(lamp);
}
light(-.6,.88,-1.3,0x91edff,5,5);
light(2.4,.7,-2.7,0xff694f,5,5);
light(2,1.4,-9.2,0xff9652,30,8);
light(-6,1,-9.7,0x34d7ff,26,8);
light(5,1,6,0xff2685,26,9);
function barrier(x,z,w,d){
  const box=new T.Box3().setFromCenterAndSize(new T.Vector3(x,0,z),new T.Vector3(w,4,d));
  obstacle.push(box.expandByScalar(.22));
}
function pipe(a,b,r,mat=steel){
  const delta=b.clone().sub(a);
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),12),mat);
  mesh.position.copy(a).lerp(b,.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  scene.add(mesh);
  return mesh;
}
const point=(x,y,z)=>new T.Vector3(x,y,z);
function label(text,color,bg,vertical=false){
  const c=document.createElement('canvas');
  c.width=vertical?192:768;
  c.height=vertical?768:144;
  const g=c.getContext('2d');
  g.fillStyle=bg;
  g.fillRect(0,0,c.width,c.height);
  g.fillStyle=color;
  g.shadowColor=color;
  g.shadowBlur=14;
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='700 '+(vertical?119:80)+'px sans-serif';
  if(vertical) [...text].forEach((ch,i)=>g.fillText(ch,96,96+i*192));
  else g.fillText(text,384,74,730);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}

// Ground-floor recesses, columns and cantilevered upper floors share a local facade axis.
function building(x,z,angle,type,width,levels){
  const group=new T.Group();
  group.position.set(x,groundY,z);
  group.rotation.y=angle;
  scene.add(group);
  function box(px,y,pz,w,h,d,mat){
    const m=new T.Mesh(cube,mat);
    m.position.set(px,y,pz);
    m.scale.set(w,h,d);
    group.add(m);
    return m;
  }
  const home=type===0;
  const accent=home?gold:type===1?cyan:rose;
  box(0,1.92,-2.06,width,3.84,4,cement);
  box(0,1.85,0,width-.34,3.69,.08,shop[type]);
  for(const side of [-1,1]){
    const edge=side*(width/2-.15);
    box(edge,2,.15,.32,4,.63,home?ceramic:steel);
    box(edge,1.78,.48,.04,3.35,.04,trim);
    box(edge,.23,.16,.46,.46,.7,cement);
  }
  box(0,3.73,.55,width,.22,1.58,steel);
  box(0,3.58,1.26,width-.28,.04,.045,accent);
  if(home){
    box(0,3.34,.18,width-.18,.67,.38,steel);
    box(0,3.34,.38,3.55,.5,.04,label('雨 港 公 寓','#ffdb91','#171717'));
    box(width*.36,1.75,.07,.84,.64,.1,ceramic);
    for(const side of [-1,1]){
      box(side*1.35,1.59,.12,.1,3.16,.25,steel);
      box(side*.12,1.6,.16,.045,.65,.14,trim);
    }
    for(let i=0;i<3;i++){
      box(0,.06+i*.12,.55-i*.17,4.5,.12,1.5-i*.34,cement);
      box(0,.107+i*.12,1.307-i*.34,4.5,.011,.02,gold);
    }
    box(-width*.5,2.82,1.55,.75,3,.22,label('雨港公寓','#ffdcaf','#581934',true));
  }
  for(let i=0;i<levels;i++){
    const y=3.9+i*7.5;
    box(0,y+3.75,-1.91,width,7.5,4.7,cement);
    box(0,y+3.75,.46,width-.09,7.5,.06,shop[2]);
    for(let floor=0;floor<3;floor++){
      const base=y+floor*2.5;
      box(0,base,.6,width,.14,.52,steel);
      if((floor+i)%2===0){
        box(0,base+.14,.88,width*.8,.14,.94,cement);
        for(const offset of [-.39,0,.39])box(width*offset,base+.57,1.3,.046,.88,.046,steel);
        box(0,base+1,1.3,width*.8,.05,.05,trim);
      }
    }
    box(width*.46,y+3.75,.62,.12,7.5,.14,trim);
  }
  if(type===3){
    box(-width*.32,3.8,1.56,.69,2.76,.2,label('夜間維修','#ff5385','#30091c',true));
  }
}
for(const [x,w,t,l] of [[-14,8,3,3],[-6,8,1,2],[1,6,0,3],[8,8,3,2],[16,8,1,3]]){
  building(x,-12,0,t,w,l);
}
for(const [x,t] of [[-14,1],[-6,3],[2,1],[10,3],[18,1]])building(x,x===2?14:10,Math.PI,t,8,2);
for(const x of [-2,6]){
  beam(x,1.7,12,.32,6.5,4.15,cement);
  beam(x,1.28,11.8,.37,.04,3.8,rose);
  barrier(x,12,.32,4.15);
  barrier(x,9.8,.82,1.2);
}
for(const x of [-10,14])barrier(x,10,16,1.2);
barrier(2,13.9,8,1.1);
for(const side of [-1,1]){
  for(const z of [-9,0,9]) building(side*17,z,-side*Math.PI/2,z===0?1:3,9,3);
}
barrier(0,-11.76,34,1);

barrier(1,-11.3,4.6,1.3);
// Loose service wires and a row of lit utility poles above the road.
for(let k=0;k<4;k++){
  const path=new T.CatmullRomCurve3([point(-17,6+k*.31,-8),point(-4,3.8+k*.32,-7.4),point(16,6+k*.5,-5)]);
  scene.add(new T.Mesh(new T.TubeGeometry(path,32,.017,5,false),black));
}
for(const x of [-11,-4,7,13]){
  pipe(point(x,groundY,-8.8),point(x,3.75,-8.8),.075);
  pipe(point(x,3.7,-8.8),point(x,3.7,-7.4),.055);
  beam(x,3.65,-7.4,.55,.15,.86,steel);
  beam(x,3.56,-7.4,.5,.04,.78,gold);
  barrier(x,-8.8,.17,.17);
}
// Batch the repeated architecture by material, keeping the actual 3D transforms.
scene.updateMatrixWorld(true);
const batches=new Map();
for(const group of scene.children.filter(child=>child.isGroup)){
  for(const m of group.children){
    if(!batches.has(m.material))batches.set(m.material,[]);
    batches.get(m.material).push(m.matrixWorld);
  }
  scene.remove(group);
}
for(const [mat,matrices] of batches){
  const batch=new T.InstancedMesh(cube,mat,matrices.length);
  matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
  scene.add(batch);
}

// Rounded edges catch the cold overhead light on the sign case and slats.
function rounded(x,y,z,w,h,d,r,material){
  const geo=new T.BoxGeometry(w,h,d,6,6,6);
  const pos=geo.attributes.position;
  const normals=geo.attributes.normal;
  const limit=point(w/2-r,h/2-r,d/2-r);
  const lower=limit.clone().negate();
  for(let i=0;i<pos.count;i++){
    const v=new T.Vector3().fromBufferAttribute(pos,i);
    const inner=v.clone().clamp(lower,limit);
    const n=v.sub(inner).normalize();
    inner.addScaledVector(n,r);
    pos.setXYZ(i,inner.x,inner.y,inner.z);
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  const mesh=new T.Mesh(geo,material);
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}
for(const x of [-.94,2.48]){
  pipe(point(x,groundY,-1.68),point(x,1.13,-1.68),.064);
  pipe(point(x,groundY,-1.68),point(x,-1.32,-1.68),.118,trim);
  beam(x,.99,-1.62,.11,.11,2.94,steel);
  barrier(x,-1.68,.19,.21);
}
beam(.69,1.12,-1.65,4.15,.14,3.08,steel);
for(const z of [-.39,-2.88]){
  beam(.69,1.03,z,3.83,.045,.082,cyan);
}
const sx=-.94;
blockers.push(rounded(sx,.04,-1.56,.43,.88,.12,.025,steel));
barrier(sx,-1.56,.44,.15);
rounded(sx,.04,-1.493,.389,.828,.025,.011,trim);
const sign=document.createElement('canvas');
sign.width=512;
sign.height=1080;
const ctx=sign.getContext('2d');
ctx.fillStyle='#06161b';
ctx.fillRect(0,0,512,1080);
ctx.fillStyle='#86f3ec';
ctx.fillRect(0,0,512,183);
ctx.textAlign='center';
ctx.font='bold 140px sans-serif';
ctx.fillStyle='#10292e';
ctx.fillText('N17',256,142);
ctx.fillStyle='#d9f3ed';
ctx.font='600 148px sans-serif';
[...'雨港站'].forEach((ch,i)=>ctx.fillText(ch,256,373+i*164));
ctx.font='40px sans-serif';
ctx.fillText('Y U G A N G',256,803);
ctx.fillStyle='#ffa453';
ctx.font='bold 65px sans-serif';
ctx.fillText('末班已過',256,986);
for(let y=0;y<1080;y+=5){
  ctx.fillStyle='rgba(0,0,0,.18)';
  ctx.fillRect(0,y,512,1);
}
const signMap=new T.CanvasTexture(sign);
signMap.colorSpace=T.SRGBColorSpace;
beam(sx,.04,-1.477,.365,.795,.009,new T.MeshBasicMaterial({map:signMap}));
for(const x of [sx-.195,sx+.195]){
  for(const y of [-.37,.45])pipe(point(x,y,-1.507),point(x,y,-1.48),.009,trim);
}
for(let i=0;i<6;i++){
  const z=-2.52+i*.085;
  const slat=rounded(.89,-1.02,z,1.88,.06,.079,.012,timber);
  const uv=slat.geometry.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setY(j,.08+i*.14+uv.getY(j)*.065);
  blockers.push(slat);
  for(const x of [.12,1.66]){
    pipe(point(x,-.993,z),point(x,-.987,z),.009,trim);
  }
}
for(const x of [.12,1.66]){
  for(const z of [-2.5,-2.12]){
    pipe(point(x,-1.52,z),point(x,-1.05,z),.034);
    rounded(x,-1.50,z,.125,.04,.125,.012,steel);
  }
  pipe(point(x,-1.075,-2.55),point(x,-1.075,-2.07),.038,trim);
}
pipe(point(.12,-1.28,-2.5),point(1.66,-1.28,-2.5),.031);
barrier(.89,-2.31,1.88,.51);
// The back of the route board is powder-coated metal with two mounting collars.
for(const y of [-.26,.33])rounded(sx,y,-1.72,.24,.057,.09,.009,trim);
const reflection=new T.WebGLRenderTarget(768,432);
const reflectedCamera=new T.PerspectiveCamera();
const asphalt=loader.load(pavementImage);
asphalt.colorSpace=T.SRGBColorSpace;
asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;
asphalt.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const wet=new T.ShaderMaterial({
  uniforms:{asphalt:{value:asphalt},mirror:{value:reflection.texture},clock:time},
  vertexShader:`
    varying vec3 world;
    varying vec4 clip;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      clip=projectionMatrix*viewMatrix*vec4(world,1.);
      gl_Position=clip;
    }`,
  fragmentShader:`
    uniform sampler2D asphalt,mirror;
    uniform float clock;
    varying vec3 world;
    varying vec4 clip;
    void main(){
      vec2 p=world.xz;
      vec3 rock=texture2D(asphalt,p/3.2).rgb;
      float grain=dot(rock,vec3(.3,.55,.15));
      vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
      float wave=sin(p.y*97.+clock*2.+sin(p.x*17.));
      uv+=vec2(.022,.16)*(grain-.055)+vec2(.001,.005)*wave;
      vec3 light=texture2D(mirror,uv).rgb;
      float edge=1.-abs(normalize(world-cameraPosition).y);
      float wetness=.22+.78*smoothstep(.008,.14,grain);
      vec3 col=rock*.63+light*wetness*(.14+.85*edge);
      float lane=1.-smoothstep(.035,.05,abs(abs(p.y+6.1)-.085));
      if(p.y< -3.5 && p.y> -8.8 && abs(p.x-.5)<1.6){
        float stripe=1.-smoothstep(.15,.17,abs(fract(p.y*1.6)-.5));
        col+=vec3(.18,.19,.18)*stripe*wetness;
      }else col+=vec3(.49,.24,.025)*lane*wetness;
      vec2 bench=max(abs(p-vec2(.89,-2.31))-vec2(.79,.18),0.);
      float shade=.29+.71*smoothstep(0.,.49,length(bench));
      shade*=.24+.76*smoothstep(.06,.42,length(p-vec2(-.94,-1.68)));
      gl_FragColor=vec4(col*shade,1.);
      #include <colorspace_fragment>
    }`
});
const road=beam(0,groundY-.06,0,40,.12,30,wet);
for(const z of [-3.5,-8.8]){
  beam(0,groundY+.005,z,34,.018,.14,steel);
  for(let x=-14;x<=14;x+=4)beam(x,groundY+.017,z,1.15,.01,.024,cyan);
}
function drawDistrict(){
  reflectedCamera.copy(camera);
  reflectedCamera.position.y=2*groundY-camera.position.y;
  reflectedCamera.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ');
  road.visible=rain.visible=false;
  renderer.setRenderTarget(reflection);
  renderer.render(scene,reflectedCamera);
  renderer.setRenderTarget(null);
  road.visible=rain.visible=true;
  renderer.render(scene,camera);
}
