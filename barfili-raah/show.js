// Showroom: a closed hall high above the map where vehicles are chosen, with its own lights and a polished floor.
const SR={y:640,on:false,cars:[]};
SR.mat=(o,wet)=>{const m=new THREE.MeshStandardMaterial(o);if(wet)m.defines={...m.defines,WET:1};m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s)};m.customProgramCacheKey=()=>'show'+!!wet;return m};
SR.build=()=>{const g=SR.g=new THREE.Group(),H=16,Y=SR.y,V=()=>new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:.8}),b=new Builder(),lit=new Builder();
  // floor: large dark tiles, polished enough to mirror the hall
  const ft=tex(cv(1024,1024,c=>{const r=localRnd(3);c.fillStyle='#fff';c.fillRect(0,0,1024,1024);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=36+r()*9;c.fillStyle=`rgb(${v},${v+1},${v+4})`;c.fillRect(i*256,j*256,256,256)}for(let i=0;i<5200;i++){const v=r();c.fillStyle=`rgba(${v>.5?'255,255,255':'0,0,0'},${.012+.03*r()})`;c.beginPath();c.ellipse(r()*1024,r()*1024,2+r()*34,2+r()*12,r()*3,0,7);c.fill()}c.strokeStyle='#0c0d0f';c.lineWidth=3;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*256,0);c.lineTo(i*256,1024);c.moveTo(0,i*256);c.lineTo(1024,i*256);c.stroke()}}));ft.repeat.set(4,4);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(2*H,2*H).rotateX(-Math.PI/2),SR.mat({map:ft,roughness:.13,metalness:.45,envMapIntensity:1},true));fl.position.y=Y;fl.receiveShadow=true;g.add(fl);W.roads.push(fl);
  // turntable with a lit rim
  const tt=new THREE.Mesh(new THREE.CylinderGeometry(3.7,3.75,.1,96),SR.mat({color:0x202327,roughness:.2,metalness:.5},true));tt.position.y=Y+.05;W.roads.push(tt);tt.receiveShadow=true;g.add(tt);const rg=new THREE.Mesh(new THREE.TorusGeometry(3.79,.028,8,128).rotateX(Math.PI/2),SR.rim=new THREE.MeshStandardMaterial({color:0,emissive:0xffb067,emissiveIntensity:2.4}));rg.position.y=Y+.05;g.add(rg);
  // walls: plastered panels, one side of timber battens
  for(const[x,z,a]of[[0,-H,0],[H,0,-Math.PI/2],[0,H,Math.PI],[-H,0,Math.PI/2]]){const c=Math.cos(a),s=Math.sin(a),B=(k,col,px,py,pz,sx,sy,sz,q=b)=>q.addM(k,Builder.unit,col,new THREE.Matrix4().compose(V3(x+c*px+s*pz,Y+py,z-s*px+c*pz),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),a),V3(sx,sy,sz)));
    B('p',a===0?0x26272a:0x7d8188,0,3.4,-.1,2*H,6.8,.2);B('m',0x24272b,0,.12,.03,2*H,.24,.1);
    if(a===0||a===Math.PI){for(let i=0;i<72;i++){const px=-H+.35+i*(2*H-.7)/71;if(a===0&&Math.abs(px)<5.6)continue;B('w',0x8f8a80,px,3.3,.09,.2,6.2,.16)}if(a===0){B('m',0x17191c,0,3.4,.05,11,6.7,.1);for(const e of[-5.62,5.62])B('l',0xffffff,e,3.3,.12,.07,6,.05,lit)}else for(const e of[-10,0,10])B('l',0xffffff,e,3.3,.2,.08,5.6,.05,lit)}
    else for(let i=-2;i<=2;i++){B('p',0x7e8186,i*6.2,3.3,.05,5.9,5.9,.12);B('l',0xffffff,i*6.2+3.1,3.3,.03,.09,5.8,.05,lit)}}
  // ceiling: steel beams and long light panels
  b.box('c',0x1b1d20,0,Y+6.9,0,2*H,.2,2*H);for(let i=-3;i<=3;i++){b.box('m',0x2b2e33,i*4.9,Y+6.55,0,.16,.5,2*H);b.box('m',0x2b2e33,0,Y+6.45,i*4.9,2*H,.12,.12)}
  for(const e of[-9.8,-4.9,0,4.9,9.8]){lit.box('c',0xffffff,e+(e?0:0),Y+6.2,0,.34,.05,17);b.box('m',0x101214,e,Y+6.26,0,.44,.1,17.1)}
  const M={p:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,envMapIntensity:.8}),w:PBR.world(V(),'wd',1.6,{gain:1.6}),m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.75}),c:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})};
  for(const k in b.m){const m=new THREE.Mesh(b.geo(k,20),M[k]);m.receiveShadow=true;g.add(m)}g.add(new THREE.Mesh(lit.geo('c'),new THREE.MeshStandardMaterial({color:0,emissive:0xf4f8ff,emissiveIntensity:3.4})));g.add(new THREE.Mesh(lit.geo('l'),new THREE.MeshStandardMaterial({color:0,emissive:0xffb878,emissiveIntensity:1.7})));
  // name on the wall
  const nt=tex(cv(1024,160,c=>{c.fillStyle='#000';c.fillRect(0,0,1024,160);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='700 118px Rajdhani,sans-serif';c.letterSpacing='14px';c.fillText('BARFILI RAAH',512,86)}),true,false),nm=new THREE.Mesh(new THREE.PlaneGeometry(9.2,1.44),new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:nt,emissiveIntensity:1.6,roughness:.5}));nm.position.set(0,Y+4.7,-H+.13);g.add(nm);
  // workshop corner and plants
  const put=(k,x,z,yaw,s=1,y=0)=>{const m=new THREE.Mesh(PR.geo(k,1),PR.mat(0));m.position.set(x,Y+y,z);m.rotation.y=yaw;m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;g.add(m)};
  for(let k=0;k<4;k++)for(let j=0;j<4;j++){const m=new THREE.Mesh(PR.geo('tyre',1),PR.mat(0));m.rotation.x=Math.PI/2;m.position.set(H-1-(k>>1)*.75,Y+.09+j*.17,-H+1.4+(k&1)*.75);m.castShadow=true;g.add(m)}
  for(const e of[-1,1]){put('plant',e*7.2,-H+.9,0,1.3);put('bench',e*(H-.9),9,-e*Math.PI/2,1.15)}put('lpg',H-3,-H+.8,1,1);put('crate',H-3.8,-H+.8,.3,1.2);put('carton',-H+1,-H+1,.4,1.5);put('carton',-H+1.8,-H+.9,.1,1.3);put('carton',-H+1.1,-H+1.05,.9,1.1,.5);
  sc.add(g);
  // soft light for the hall, taken from its own lamps
  const es=new THREE.Scene(),bx=(c,k,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);es.add(m)};bx(0x5a5c60,.55,0,1.6,0,32,9.4,32);for(const e of[-9.8,-4.9,0,4.9,9.8])bx(0xf4f8ff,13,e,5,0,.5,.05,17);for(const e of[-15.8,15.8])for(let i=-2;i<=2;i++)bx(0xffb878,4,e,2,i*6.2+3.1,.05,5.6,.14);bx(0x1c1d20,1,0,-1.4,0,31,.05,31);SR.env=new THREE.PMREMGenerator(ren).fromScene(es,.01,.1,60).texture;
  // other vehicles on display along the walls
  [[33,-12.6,-9,.7],[2,-12.8,-1.5,1.2],[39,12.6,-8.6,-.7],[36,12.8,-1,-1.25],[26,-12.4,6,1.5],[29,12.4,5.6,-1.6]].forEach(([id,x,z,yaw],i)=>{const m=MODELS[id]?id:i,v=makeVehicle(m,(i*3+1)%PAINT.length);Object.assign(v,{x,z,yaw,y:Y});poseVehicle(v);v.root.visible=true;sc.remove(v.root);SR.cars.push(v)})};
SR.enter=()=>{const v=P.veh;if(!SR.g)SR.build();SR.on=true;SR.pan=undefined;blend=null;SR.back={x:v.x,z:v.z,yaw:v.yaw};SR.hid=[];const keep=new Set([SR.g,v.root,L.sun.target]);for(const o of sc.children)if(o.visible&&!keep.has(o)&&!o.isLight){o.visible=false;SR.hid.push(o)}SR.g.visible=true;
  SR.place(v);SR.oe=sc.environment;sc.environment=SR.env;setT()};
SR.place=v=>{Object.assign(v,{x:0,z:0,y:SR.y+.1,pitch:0,roll:0,bodyRoll:v.m.bike?-.13:0,bodyPitch:0,steer:.38,sw:undefined});poseVehicle(v)};
SR.exit=()=>{if(SR.me)SR.who(0);const v=P.veh,b=SR.back;cam.clearViewOffset();blend=null;SR.on=false;SR.g.visible=false;for(const o of SR.hid)o.visible=true;v.steer=0;Object.assign(v,{x:b.x,z:b.z,yaw:b.yaw,y:ground(b.x,b.z)});poseVehicle(v);sc.environment=W.env.texture;envT=0;fr=0;setT()};
// overrides the outdoor light every time the sky is updated
SR.light=()=>{W.light.set(.28,1,.42).normalize();W.sunK.value=0;L.sun.intensity=2.7;L.sun.color.set(0xfff4e6);L.hemi.intensity=1.5;L.hemi.color.set(0xe9f0ff);L.hemi.groundColor.set(0x4a4642);ren.toneMappingExposure=1.18;sc.fog.density=0;sc.fog.color.set(0x15171a);W.pN.value.set(0,1,0,SR.y)};
// The person on the turntable: chosen figure, helmet and way of standing
SR.who=on=>{SR.me=on;const v=P.veh;v.root.visible=!on;man.g.visible=!!on;FALL.off();if(on){man.lid=VM.lid(V3(),null,VM.HC[VM.hel().c],VM.hel().s);man.g.add(man.lid);SR.figure()}else VM.mount(v)};
SR.figure=()=>{const h=man.h;h.act=save.pose||null;animate(h,0,0,time,{});man.g.position.set(0,SR.y+.1,0);man.g.rotation.y=(P.veh?P.veh.yaw:0)+.3;man.lid.visible=SR.lidOn!==false;FALL.lid()};
