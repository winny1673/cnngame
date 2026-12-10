// A fixed seed keeps the same tree line when the story loops.
{
  let seed=1707;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function scatter(geometry,material,items){
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    const pivot=new T.Object3D();
    items.forEach(([x,y,z,w,h,d,yaw,color],i)=>{
      pivot.position.set(x,y,z);
      pivot.rotation.y=yaw;
      pivot.scale.set(w,h,d);
      pivot.updateMatrix();
      mesh.setMatrixAt(i,pivot.matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    scene.add(mesh);
  }
  const bark=[],crowns=[],boulders=[],grass=[];
  const needles=new T.MeshStandardMaterial({roughness:1,flatShading:true,side:T.DoubleSide});
  const surface=new T.MeshStandardMaterial({roughness:.96,flatShading:true});
  // Cut irregular hanging branch fans into each crown.
  const tips=[];
  for(let layer=0;layer<15;layer++){
    const y=.18+layer*.052;
    for(let n=0;n<9;n++){
      const angle=n*.698+layer*2.4;
      const r=(1-y)*(.66+.48*random());
      const edge=y-.087*random();
      const tip=[r*Math.cos(angle),edge,r*Math.sin(angle)];
      for(const sign of [-1,1]){
        const a=angle+sign*.54;
        tips.push(0,y+.13,0,...tip,r*.65*Math.cos(a),edge+.026,r*.65*Math.sin(a));
      }
    }
  }
  const evergreen=new T.BufferGeometry();
  evergreen.setAttribute('position',new T.Float32BufferAttribute(tips,3));
  evergreen.computeVertexNormals();
  for(const side of [-1,1]){
    const edge=side<0?-9.85:2.6;
    for(let i=0;i<245;i++){
      const x=random()*82-41,depth=random()**1.4*27;
      const z=edge+side*depth;
      const h=3.1+random()*6.8+depth*.26;
      const w=h*(.18+random()*.15);
      const y=groundY+Math.max(0,depth-4)*(.16+.12*Math.sin(.28*x));
      bark.push([x,y-1,z,h*.013,h+1,h*.013,0,0x332e28]);
      crowns.push([x,y,z,w,h,w,random()*6.28,[0x102822,0x0b2121,0x182f28,0x1c3630][i%4]]);
    }
    for(let i=0;i<180;i++){
      const x=random()*74-37,z=edge+side*(random()*6-.34);
      const scale=.32+random()*1.45;
      boulders.push([x,groundY-.23,z,scale,scale*(.35+random()*.64),scale*.91,random()*6,0x24332e]);
    }
    for(let i=0;i<1750;i++){
      const x=random()*47-23.5,z=edge+side*(random()*1.9-1.09);
      grass.push([x,groundY,z,.13+random()*.21,.12+random()*.47,.16,random()*6,[0x465130,0x273e30,0x646039][i%3]]);
    }
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute([-.08,0,0,.04,0,0,-.86,.74,.1,0,0,0,.16,0,0,.54,1,.02,-.12,0,0,.09,0,0,.02,.88,.61],3));
  blades.computeVertexNormals();
  scatter(blades,needles,grass);
  scatter(new T.CylinderGeometry(.27,1,1,7).translate(0,.5,0),surface,bark);
  scatter(evergreen,needles,crowns);
  scatter(new T.DodecahedronGeometry(1),surface,boulders);
  // Roadside crash barrier with worn reflective studs.
  const reflector=lit(0xffa65d);
  for(const y of [.48,.62])beam(0,groundY+y,-9.48,78,.118,.075,steel);
  for(let x=-28;x<=28;x+=3.5){
    beam(x,groundY+.36,-9.57,.105,.72,.1,trim);
    beam(x,groundY+.65,-9.43,.087,.077,.021,reflector);
  }
  for(const x of [-16,-5,6,17]){
    pipe(point(x,groundY,-10.3),point(x,4.7,-10.3),.088,timber);
    beam(x,4.32,-10.3,.13,.13,1.62,timber);
    if(x===17)continue;
    for(const dz of [-.64,.64]){
      const path=new T.QuadraticBezierCurve3(point(x,4.44,-10.3+dz),point(x+5.5,3,-10.3+dz),point(x+11,4.44,-10.3+dz));
      scene.add(new T.Mesh(new T.TubeGeometry(path,14,.014,4,false),black));
    }
  }
}
