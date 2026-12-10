// Offline atlas. Crop each quadrant independently to avoid mip bleeding.
const indoor=(()=>{
  const img=new Image(),maps=[];
  function finish(i,u,v,roughness,tint){
    const tileCanvas=document.createElement('canvas');
    tileCanvas.width=tileCanvas.height=600;
    const tex=new T.CanvasTexture(tileCanvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
    tex.repeat.set(u,v);tex.anisotropy=4;
    maps.push({i,tileCanvas,tex});
    return new T.MeshStandardMaterial({color:tint,map:tex,bumpMap:tex,bumpScale:.002,roughness});
  }
  const set={
    plaster:finish(0,3,1,.94,0xeee9e4),wood:finish(1,1,1,.51,0xe8d6c6),
    panels:finish(1,6,1,.54,0xe4d1c4),stone:finish(2,1,6,.35,0xece9e7),
    wool:finish(3,3,2,.9,0xffffff),ceiling:finish(0,3,3,.96,0xcccaca)
  };
  img.onload=()=>{
    const w=img.naturalWidth/2,h=img.naturalHeight/2;
    for(const {i,tileCanvas,tex} of maps){
      tileCanvas.getContext('2d').drawImage(img,(i%2)*w+5,Math.floor(i/2)*h+5,w-10,h-10,0,0,600,600);
      tex.needsUpdate=true;
    }
  };
  img.src=interiorAtlas;
  return set;
})();
function wallDetails(room){
  const glow=new T.MeshStandardMaterial({color:0xffd49c,emissive:0xffac53,emissiveIntensity:1.35});
  for(const side of [-1,1])for(const sideWall of [true,false]){
    const length=sideWall?room.d:room.w;
    const across=(sideWall?room.w:room.d)/2;
    function strip(u,y,depth,w,h,d,m){
      const a=side*(across-depth);
      return sideWall?block(room,a,y,u,d,h,w,m):block(room,u,y,a,w,h,d,m);
    }
    strip(0,1.026,.094,length,.085,.07,indoor.wood);
    strip(0,.959,.108,length,.014,.027,brass);
    strip(0,.123,.096,length,.14,.045,indoor.wood);
    strip(0,3.006,.073,length,.13,.095,indoor.wood);
    const count=Math.ceil(length/1.25);
    for(let i=1;i<count;i++)strip(i*length/count-length/2,.563,.094,.066,.78,.046,indoor.wood);
    if(!sideWall)continue;
    const spots=room.name.includes('1F')?[-2.69,2.55]:room.d===12?[-4.99,-1.24,3.08]:[-2.9,2.74];
    for(const u of spots){
      strip(u,2.09,.094,.23,.64,.065,brass);
      strip(u,2.09,.164,.17,.49,.103,glow);
      for(const s of [-1,1])strip(u,2.09+s*.26,.17,.211,.052,.132,brass);
      for(let k=-2;k<=2;k++)strip(u+k*.038,2.09,.219,.006,.49,.009,brass);
      if(u===spots[side===1?0:1])lampAt(room,side*(across-.47),u,0xffbd79,3.3,2.12);
    }
  }
}
