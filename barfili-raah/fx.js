// Rendering extras: live reflections, volumetric light, bloom, colour grading, vehicle instancing.
W.rC={value:null};W.rP={value:V3()};W.rK={value:0};
W.pT={value:null};W.pM={value:new THREE.Matrix4()};W.pN={value:new THREE.Vector4(0,1,0,0)};W.pK={value:0};
W.hook=s=>{s.uniforms.pT=W.pT;s.uniforms.pM=W.pM;s.uniforms.pN=W.pN;s.uniforms.pK=W.pK;s.uniforms.rC=W.rC;s.uniforms.rP=W.rP;s.uniforms.rK=W.rK};
// 1. Reflections. Glossy surfaces near the player read a cube map that is re-rendered while driving.
THREE.ShaderChunk.envmap_physical_pars_fragment+=`
uniform samplerCube rC;uniform vec3 rP;uniform float rK;
#ifdef WET
uniform sampler2D pT;uniform mat4 pM;uniform vec4 pN;uniform float pK;
#endif
vec3 liveRefl(vec3 n,float rough,vec3 ibl,vec3 vd){
  #ifdef WET
  // planar mirror: the scene drawn again from below the road, looked up in screen space and stretched by ripples
  {vec3 w=cameraPosition-vViewPosition*mat3(viewMatrix);float k=pK*(1.-smoothstep(.3,.62,rough))*(1.-smoothstep(.25,1.1,abs(dot(w,pN.xyz)-pN.w)));
   if(k>.01){vec4 q=pM*vec4(w,1.);vec3 wn=inverseTransformDirection(n,viewMatrix)-pN.xyz;vec2 uv=q.xy/q.w+wn.xz*vec2(.05,.12);float b=rough*5.;vec3 c=(textureLod(pT,uv,b).rgb*2.+textureLod(pT,uv+vec2(0.,.012),b+.6).rgb+textureLod(pT,uv-vec2(0.,.012),b+.6).rgb)*.25;ibl=mix(ibl,c*c*2.6+c*.12,k);}
   return ibl;}
  #endif
  if(rK<.01||rough>.42)return ibl;
  vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);float k=rK*(1.-smoothstep(16.,38.,distance(wp,rP)))*(1.-smoothstep(.24,.42,rough));if(k<.01)return ibl;
  vec3 r=inverseTransformDirection(reflect(-vd,n),viewMatrix);r=normalize(r*22.+(wp-rP));vec3 c=textureLod(rC,r,rough*6.5).rgb;return mix(ibl,c*c*1.25,k);}`;
THREE.ShaderChunk.lights_fragment_maps=THREE.ShaderChunk.lights_fragment_maps
  .replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );','radiance += liveRefl( geometryNormal, material.roughness, getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ), geometryViewDir );')
  .replace('clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );','clearcoatRadiance += liveRefl( geometryClearcoatNormal, material.clearcoatRoughness, getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ), geometryViewDir );');
// Opaque surfaces store how far they exceed white in alpha. Bloom reads that, so bright snow stays crisp and only real highlights glow.
THREE.ShaderChunk.tonemapping_fragment=`#if defined( TONE_MAPPING )
  float hot=max(0.,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*toneMappingExposure-1.2);
  gl_FragColor.rgb=toneMapping(gl_FragColor.rgb);
  #ifdef OPAQUE
  gl_FragColor.a=min(hot*.45,1.);
  #endif
#endif`;

const FX={level:2};
FX.init=(ren,sc,L)=>{
  FX.ren=ren;FX.sc=sc;FX.L=L;const half=(ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'));
  const depth=new THREE.DepthTexture(4,4);depth.type=THREE.UnsignedIntType;
  // the target is flagged so the renderer applies tone mapping and sRGB here, as it does for the screen
  const T=FX.rt=new THREE.WebGLRenderTarget(4,4,{samples:half?(TOUCH?2:4):0,type:half?THREE.HalfFloatType:THREE.UnsignedByteType,depthTexture:depth});T.isXRRenderTarget=true;T.texture.colorSpace=THREE.SRGBColorSpace;
  const mk=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,type:half?THREE.HalfFloatType:THREE.UnsignedByteType});FX.vol=mk();FX.dn=[0,1,2,3,4].map(mk);FX.up=[0,1,2,3].map(mk);
  FX.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);FX.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));FX.quad.frustumCulled=false;FX.qs=new THREE.Scene();FX.qs.add(FX.quad);
  const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(uniforms,fs)=>new THREE.ShaderMaterial({uniforms,vertexShader:V,fragmentShader:'varying vec2 u;'+fs,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
  FX.mBright=M({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec4 c=texture2D(t,u+o*p);return min(c.rgb*c.a,vec3(1.));}void main(){vec3 c=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25;gl_FragColor=vec4(c,1.);}`);
  FX.mDown=M({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.4;c+=(texture2D(t,u+p*vec2(-1.2,-1.2)).rgb+texture2D(t,u+p*vec2(1.2,-1.2)).rgb+texture2D(t,u+p*vec2(-1.2,1.2)).rgb+texture2D(t,u+p*vec2(1.2,1.2)).rgb)*.15;gl_FragColor=vec4(c,1.);}`);
  FX.mUp=M({t:{value:null},b:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t,b;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,u+p*vec2(float(i),float(j))).rgb*w;}gl_FragColor=vec4(c/16.*.95+texture2D(b,u).rgb*.75,1.);}`);
  // 2. Volumetric light: march the view ray through the sun's shadow map, plus long shafts from the open sky
  FX.mVol=M({d:{value:depth},s:{value:null},sm:{value:new THREE.Matrix4()},ipv:{value:new THREE.Matrix4()},cp:{value:V3()},sd:{value:V3()},su:{value:new THREE.Vector3()},f:{value:0},as:{value:1}},`
    #include <packing>
    uniform sampler2D d,s;uniform mat4 sm,ipv;uniform vec3 cp,sd,su;uniform float f,as;
    void main(){float z=texture2D(d,u).r;vec4 w=ipv*vec4(u*2.-1.,z*2.-1.,1.);vec3 r=w.xyz/w.w-cp;float len=length(r),D=min(len,58.);r/=len;
      float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),lit=0.;const int N=${TOUCH?9:16};
      for(int i=0;i<N;i++){vec3 p=cp+r*D*(float(i)+n)/float(N);vec4 q=sm*vec4(p,1.);float a=1.;if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99&&q.z<1.)a=step(q.z-.004,unpackRGBAToDepth(texture2D(s,q.xy)));lit+=a*exp(-max(p.y-cp.y,0.)*.035);}
      lit/=float(N);float c=dot(r,sd),ph=.18+.95*pow(max(c,0.),6.)+.25*pow(max(c,0.),2.);float v=lit*(1.-exp(-D*.013))*ph;
      float g=0.;if(su.z>0.){vec2 st=(su.xy-u)/float(N)*.85,q=u+st*n;float k=1.;for(int i=0;i<N;i++){float o=step(.99999,texture2D(d,clamp(q,.001,.999)).r);g+=o*k;k*=.94;q+=st;}
        vec2 e=(su.xy-u)*vec2(as,1.);g=g/float(N)*exp(-dot(e,e)*2.2)*su.z;}
      gl_FragColor=vec4(v*f,g*f,0.,1.);}`);
  // 3-4. Bloom is added back, then the picture is graded: warm lights, cool shadows, soft contrast curve, vignette
  FX.mOut=M({t:{value:T.texture},b:{value:null},v:{value:FX.vol.texture},vp:{value:new THREE.Vector2()},sc:{value:new THREE.Color()},kb:{value:1},kv:{value:1},tm:{value:0}},`uniform sampler2D t,b,v;uniform vec2 vp;uniform vec3 sc;uniform float kb,kv,tm;
    void main(){vec3 c=texture2D(t,u).rgb;
      if(kv>0.){vec2 g=(texture2D(v,u+vp*vec2(-.7,-.7)).rg+texture2D(v,u+vp*vec2(.7,-.7)).rg+texture2D(v,u+vp*vec2(-.7,.7)).rg+texture2D(v,u+vp*vec2(.7,.7)).rg)*.25;vec3 l=sc*(g.x*.85+g.y*.42)*kv;c=1.-(1.-min(c,1.))*(1.-min(l,.9));}
      if(kb>0.){vec3 l=texture2D(b,u).rgb*kb;c=1.-(1.-min(c,1.))*(1.-min(l,.95));}
      float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.16);
      c+=vec3(-.024,.012,.03)*(1.-smoothstep(.02,.42,y))+vec3(.036,.014,-.03)*smoothstep(.2,.5,y)*(1.-smoothstep(.62,1.,y))+vec3(.012,.004,-.012)*smoothstep(.7,1.,y);
      vec3 h=clamp(c,0.,1.);c=mix(h,h*h*(3.-2.*h),.32);c=pow(c,vec3(.985));
      vec2 e=u-.5;c*=1.-dot(e,e)*.55;c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+tm,vec2(.06711056,.00583715))))-.5)/200.;gl_FragColor=vec4(c,1.);}`);
  // reflection cubes: one is drawn face by face while the other is being shown
  FX.pl=new THREE.WebGLRenderTarget(4,4,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});FX.pl.isXRRenderTarget=true;FX.pl.texture.colorSpace=THREE.SRGBColorSpace;W.pT.value=FX.pl.texture;FX.pc=new THREE.PerspectiveCamera();FX.pf=0;
  const n=TOUCH?64:128;FX.cubes=[0,1].map(()=>{const c=new THREE.WebGLCubeRenderTarget(n,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});c.isXRRenderTarget=true;c.texture.colorSpace=THREE.SRGBColorSpace;return c});
  FX.cc=new THREE.CubeCamera(.4,260,FX.cubes[0]);FX.cc.coordinateSystem=ren.coordinateSystem;FX.cc.updateCoordinateSystem();sc.add(FX.cc);FX.face=0;FX.n=0;
  sc.traverse(o=>o.material&&[].concat(o.material).forEach(FX.blend));Object.values(MAT).flat().forEach(FX.blend);FX.size()};
// see-through materials must not overwrite the highlight mask in alpha
FX.blend=m=>{if(!m.transparent||m.blending===THREE.CustomBlending)return;const add=m.blending===THREE.AdditiveBlending;m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor};
FX.size=()=>{if(!FX.rt)return;const s=FX.ren.getDrawingBufferSize(new THREE.Vector2()),w=s.x,h=s.y,r=(t,k)=>t.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0));FX.rt.setSize(w,h);r(FX.pl,TOUCH?3.2:2);FX.pf=0;r(FX.vol,TOUCH?4:3);const b=TOUCH?4:2;FX.dn.forEach((t,i)=>r(t,b<<i));FX.up.forEach((t,i)=>r(t,b<<i))};
FX.pass=(m,rt)=>{FX.quad.material=m;FX.ren.setRenderTarget(rt);FX.ren.render(FX.qs,FX.cam)};
FX.reflect=(p,hide)=>{const ren=FX.ren;if(FX.level<1||!p){W.rK.value=0;return}
  hide=hide.concat(W.small);const steps=FX.ready?(TOUCH?(FX.n++%6?0:1):1):6,vis=hide.map(o=>o.visible),nu=ren.shadowMap.needsUpdate;ren.shadowMap.needsUpdate=false;hide.forEach(o=>o.visible=false);
  for(let i=0;i<steps;i++){if(FX.face===0)FX.cc.position.set(p.x,p.y+1.15,p.z);FX.cc.updateMatrixWorld(true);ren.setRenderTarget(FX.cubes[1],FX.face);ren.clear();ren.render(FX.sc,FX.cc.children[FX.face]);if(++FX.face===6){FX.face=0;FX.cubes.reverse();W.rC.value=FX.cubes[0].texture;W.rP.value.copy(FX.cc.position);W.rK.value=1;FX.ready=true}}
  hide.forEach((o,i)=>o.visible=vis[i]);ren.shadowMap.needsUpdate=nu;ren.setRenderTarget(null)};
// Mirror camera under the road plane at the player's position, with an oblique near plane so nothing below the road leaks in
FX.mirror=(cam,p,hide)=>{const ren=FX.ren;if(FX.level<1||cam.position.y>p.y+30){W.pK.value=0;return}
  if(TOUCH&&FX.pf++%2)return;const e=3,nx=ground(p.x-e,p.z)-ground(p.x+e,p.z),nz=ground(p.x,p.z-e)-ground(p.x,p.z+e),flat=inTown(p.x,p.z),n=flat?V3(0,1,0):V3(nx,2*e,nz).normalize(),o=V3(p.x,flat?.03:ground(p.x,p.z),p.z),d=n.dot(o);
  const c=FX.pc,R=v=>v.addScaledVector(n,-2*(v.dot(n)-d));cam.updateMatrixWorld();c.position.copy(R(cam.position.clone()));const t=R(V3(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position));c.up.set(0,1,0).applyQuaternion(cam.quaternion);c.up.addScaledVector(n,-2*c.up.dot(n));c.lookAt(t);
  c.projectionMatrix.copy(cam.projectionMatrix);c.updateMatrixWorld();W.pM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,o).applyMatrix4(c.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),m=c.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1-.003;m[14]=cp.w;
  if(TOUCH)hide=hide.concat(W.small);const vis=hide.map(x=>x.visible),nu=ren.shadowMap.needsUpdate;ren.shadowMap.needsUpdate=false;hide.forEach(x=>x.visible=false);const k=W.pK.value;W.pK.value=0;const far=W.chunks.filter(k2=>k2.o.visible&&k2.o.isInstancedMesh&&Math.hypot(k2.x-p.x,k2.z-p.z)>(TOUCH?130:260));far.forEach(k2=>k2.o.visible=false);
  const ro=W.roads,rv=ro.map(x=>x.visible);ro.forEach(x=>x.visible=false);ren.setRenderTarget(FX.pl);ren.clear();ren.render(FX.sc,c);ren.setRenderTarget(null);ro.forEach((x,i)=>x.visible=rv[i]);far.forEach(k2=>k2.o.visible=true);
  hide.forEach((x,i)=>x.visible=vis[i]);ren.shadowMap.needsUpdate=nu;W.pN.value.set(n.x,n.y,n.z,d);W.pK.value=1};
FX.render=cam=>{const ren=FX.ren,L=FX.L,o=FX.mOut.uniforms;ren.setRenderTarget(FX.rt);ren.render(FX.sc,cam);
  const v=FX.mVol.uniforms,on=FX.level>0&&L.sun.shadow.map;o.kv.value=on?1:0;
  if(on){v.s.value=L.sun.shadow.map.texture;v.sm.value.copy(L.sun.shadow.matrix);v.ipv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);v.cp.value.copy(cam.position);v.sd.value.copy(W.light);v.f.value=Math.min(1,L.sun.intensity/2.6);v.as.value=cam.aspect;
    const s=v.su.value.copy(cam.position).addScaledVector(W.light,500).project(cam),f=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion).dot(W.light),edge=1-sstep(1,1.9,Math.max(Math.abs(s.x),Math.abs(s.y)));s.set(s.x*.5+.5,s.y*.5+.5,f>.05?edge:0);o.sc.value.copy(L.sun.color);FX.pass(FX.mVol,FX.vol);o.vp.value.set(1/FX.vol.width,1/FX.vol.height)}
  const px=(m,t)=>m.uniforms.p.value.set(1/t.width,1/t.height);
  FX.mBright.uniforms.t.value=FX.rt.texture;px(FX.mBright,FX.rt);FX.pass(FX.mBright,FX.dn[0]);
  for(let i=1;i<5;i++){FX.mDown.uniforms.t.value=FX.dn[i-1].texture;px(FX.mDown,FX.dn[i-1]);FX.pass(FX.mDown,FX.dn[i])}
  for(let i=3;i>=0;i--){const s=i===3?FX.dn[4]:FX.up[i+1];FX.mUp.uniforms.t.value=s.texture;FX.mUp.uniforms.b.value=FX.dn[i].texture;px(FX.mUp,s);FX.pass(FX.mUp,FX.up[i])}
  o.b.value=FX.up[0].texture;o.tm.value=(o.tm.value+1)%64;FX.pass(FX.mOut,null)};

// 5. Instancing: every traffic and parked vehicle is drawn from shared batches, one per part, instead of a dozen meshes each.
const FLEET={b:new Map(),fr:new THREE.Frustum(),m:new THREE.Matrix4(),s:new THREE.Sphere(new THREE.Vector3(),5)};
FLEET.draw=(list,cam,sc)=>{const F=FLEET;for(const b of F.b.values())b.n=0;cam.updateMatrixWorld();F.fr.setFromProjectionMatrix(F.m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));F.cars=0;
  for(const v of list){if(!v.root.visible)continue;F.s.center.set(v.x,v.y+1,v.z);F.s.radius=v.m.L*.7+1;if(Math.hypot(v.x-cam.position.x,v.z-cam.position.z)>46&&!F.fr.intersectsSphere(F.s))continue;F.cars++;
    if(v.moved!==false){v.root.updateMatrixWorld(true);v.moved=false}
    if(!v.meshes){v.meshes=[];v.root.traverse(o=>o.isMesh&&v.meshes.push(o))}
    for(const o of v.meshes){if(!o.visible||(o.parent&&!o.parent.visible))continue;const pi=MAT.paint.indexOf(o.material),mt=pi<0?o.material:MAT.ipaint[pi===1||pi===7?1:0],key=o.geometry.id+'/'+mt.id;let b=F.b.get(key);
      if(!b||b.n===b.cap){const cap=b?b.cap*2:4,im=new THREE.InstancedMesh(o.geometry,mt,cap);im.frustumCulled=false;im.castShadow=o.castShadow;im.receiveShadow=o.receiveShadow;im.renderOrder=o.renderOrder;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(pi>=0)im.setColorAt(0,PAINTC[pi]);
        if(b){im.instanceMatrix.array.set(b.im.instanceMatrix.array);if(pi>=0)im.instanceColor.array.set(b.im.instanceColor.array);sc.remove(b.im);b.im.dispose()}sc.add(im);b={im,cap,n:b?b.n:0,col:pi>=0};F.b.set(key,b)}
      o.matrixWorld.toArray(b.im.instanceMatrix.array,b.n*16);if(pi>=0)b.im.setColorAt(b.n,PAINTC[pi]);b.n++}}
  for(const b of F.b.values()){b.im.count=b.n;b.im.visible=b.n>0;b.im.instanceMatrix.needsUpdate=true;if(b.col)b.im.instanceColor.needsUpdate=true}};
