// Rendering extras: live reflections, volumetric light, bloom, colour grading, vehicle instancing.
W.rC={value:null};W.rP={value:V3()};W.rK={value:0};
W.pT={value:null};W.pM={value:new THREE.Matrix4()};W.pN={value:new THREE.Vector4(0,1,0,0)};W.pK={value:0};
W.hook=s=>{s.uniforms.wet=W.wet;s.uniforms.cover=W.cover;s.uniforms.rain=W.rain;s.uniforms.wt=W.wt;s.uniforms.pT=W.pT;s.uniforms.pM=W.pM;s.uniforms.pN=W.pN;s.uniforms.pK=W.pK;s.uniforms.rC=W.rC;s.uniforms.rP=W.rP;s.uniforms.rK=W.rK};
// 1. Reflections. Glossy surfaces near the player read a cube map that is re-rendered while driving.
THREE.ShaderChunk.envmap_physical_pars_fragment+=`
uniform samplerCube rC;uniform vec3 rP;uniform float rK;
#ifdef WET
uniform sampler2D pT;uniform mat4 pM;uniform vec4 pN;uniform float pK;
#endif
vec3 liveRefl(vec3 n,float rough,vec3 ibl,vec3 vd){
  #ifdef WET
  // planar mirror: the scene drawn again from below the road, looked up in screen space and stretched by ripples
  {vec3 w=cameraPosition-vViewPosition*mat3(viewMatrix);
   #ifdef WATER
   float k=pK*(1.-smoothstep(.25,.5,rough))*(1.-smoothstep(.1,.4,abs(dot(w,pN.xyz)-pN.w)));
   #else
   float k=pK*(1.-smoothstep(.3,.62,rough))*(1.-smoothstep(.3,1.3,abs(dot(w,pN.xyz)-pN.w)));
   #endif
   
   if(k>.01){vec4 q=pM*vec4(w,1.);vec3 wn=inverseTransformDirection(n,viewMatrix)-pN.xyz;vec2 uv=q.xy/q.w+wn.xz*vec2(.09,.24);float b=.35+rough*9.;vec3 c=(textureLod(pT,uv,b).rgb*2.+textureLod(pT,uv+vec2(0.,.012),b+.6).rgb+textureLod(pT,uv-vec2(0.,.012),b+.6).rgb)*.25;ibl=mix(ibl,c*c*1.45+c*.06,k*.94);}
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
  const T=FX.rt=new THREE.WebGLRenderTarget(4,4,{samples:4,type:half&&!TOUCH?THREE.HalfFloatType:THREE.UnsignedByteType,depthTexture:depth});T.isXRRenderTarget=true;T.texture.colorSpace=THREE.SRGBColorSpace;if(T.texture.type===THREE.UnsignedByteType)T.texture.internalFormat='RGBA8';
  const mk=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,type:half?THREE.HalfFloatType:THREE.UnsignedByteType});FX.vol=mk();FX.dn=[0,1,2,3,4].map(mk);FX.up=[0,1,2,3].map(mk);
  FX.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);FX.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));FX.quad.frustumCulled=false;FX.qs=new THREE.Scene();FX.qs.add(FX.quad);
  const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(uniforms,fs)=>new THREE.ShaderMaterial({uniforms,vertexShader:V,fragmentShader:'varying vec2 u;'+fs,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
  FX.mBright=M({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec4 c=texture2D(t,u+o*p);if(any(isnan(c))||any(isinf(c)))c=vec4(0.);return min(c.rgb*c.a,vec3(1.));}void main(){vec3 c=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25;gl_FragColor=vec4(c,1.);}`);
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
  // Ambient occlusion from the depth buffer: darkens contacts, corners and wheel wells
  FX.ao=mk();FX.mAO=M({d:{value:depth},ip:{value:new THREE.Matrix4()},pj:{value:1},as:{value:1},ds:{value:new THREE.Vector2(1,1)},tx:{value:new THREE.Vector2()}},`uniform vec2 tx;uniform sampler2D d;uniform mat4 ip;uniform float pj,as;uniform vec2 ds;vec3 V(vec2 q){q=(floor(q*ds)+.5)/ds;vec4 a=ip*vec4(q*2.-1.,texture2D(d,q).r*2.-1.,1.);return a.xyz/a.w;}
    void main(){vec3 p=V(u);if(p.z<-140.){gl_FragColor=vec4(1.);return;}vec2 e=tx;vec3 a1=V(u+vec2(e.x,0.))-p,a2=p-V(u-vec2(e.x,0.)),b1=V(u+vec2(0.,e.y))-p,b2=p-V(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(a1.z)<abs(a2.z)?a1:a2,abs(b1.z)<abs(b2.z)?b1:b2));float r=clamp(pj*.62/-p.z,.004,.11),o=0.,h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;const int N=${TOUCH?6:11};
      for(int i=0;i<N;i++){float a=h+float(i)*2.399,q=r*sqrt((float(i)+.6)/float(N));vec3 s=V(u+vec2(cos(a)/as,sin(a))*q)-p;float l=length(s);o+=max(0.,dot(n,s)/(l+.001)-.2-.012*-p.z*.2)*smoothstep(1.7,.15,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o*1.9/float(N),0.,1.)),1.);}`);
  // 3-4. Bloom is added back, then the picture is graded: warm lights, cool shadows, soft contrast curve, vignette
  FX.mOut=M({rp:{value:new THREE.Matrix4()},vi:{value:new THREE.Matrix4()},vh:{value:new THREE.Vector3()},t:{value:T.texture},b:{value:null},v:{value:FX.vol.texture},vp:{value:new THREE.Vector2()},sc:{value:new THREE.Color()},kb:{value:1},kv:{value:1},tm:{value:0},A:{value:FX.ao.texture},ap:{value:new THREE.Vector2()},ka:{value:0},D:{value:depth},mb:{value:new THREE.Vector3()},dof:{value:new THREE.Vector3(0,8,0)},nf:{value:new THREE.Vector2(.25,1700)},gr:{value:new THREE.Vector4(1,1,1,0)},sh:{value:new THREE.Vector3()},as:{value:1}},`const int MBN=${TOUCH?6:12};uniform sampler2D t,b,v,A,D;uniform vec2 ap,nf;uniform vec3 mb,dof,sh;uniform mat4 rp,vi;uniform vec3 vh;uniform vec4 gr;bool inV(vec2 q,float d){vec4 p=vi*vec4(q*2.-1.,d*2.-1.,1.);p.xyz/=p.w;return abs(p.x)<vh.x&&abs(p.z)<vh.z&&p.y>.1&&p.y<vh.y;}uniform float ka,as;float Z(vec2 q){float z=texture2D(D,q).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}uniform vec2 vp;uniform vec3 sc;uniform float kb,kv,tm;
    void main(){vec3 c=texture2D(t,u).rgb;if(any(isnan(c)))c=vec3(.5);
      // edges get back what the smaller picture lost, without bright rims
      if(sh.z>0.){vec3 n=texture2D(t,u+vec2(0.,sh.y)).rgb,s=texture2D(t,u-vec2(0.,sh.y)).rgb,e=texture2D(t,u+vec2(sh.x,0.)).rgb,w=texture2D(t,u-vec2(sh.x,0.)).rgb,lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w))),k=sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(1e-3)),0.,1.))*-sh.z;c=clamp((c+(n+s+e+w)*k)/(1.+4.*k),0.,1.);}
      if(mb.x>0.){float dz=texture2D(D,u).r;vec4 q=vec4(u*2.-1.,dz*2.-1.,1.),h=rp*q;bool me=inV(u,dz);vec2 vel=me?vec2(0.):(u-(h.xy/h.w*.5+.5))*mb.x;float l=length(vel);vel*=min(1.,mb.y/max(l,1e-5));if(l>.0009){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=c;float w=1.,z0=Z(u);for(int i=0;i<MBN;i++){vec2 e=u+vel*((float(i)+n)/float(MBN)-.5);float k=step(z0-.9-z0*.12,Z(e));s+=texture2D(t,e).rgb*k;w+=k;}c=s/w;}}
      if(dof.x>.0){float z=Z(u),k=clamp(abs(z-dof.y)/z*dof.x,0.,1.)*.016;vec3 s=c;float w=1.;for(int i=1;i<22;i++){float a=float(i)*2.399,r=sqrt(float(i)/22.)*k;vec2 q=u+vec2(cos(a),sin(a)*as)*r;float zz=Z(q),kk=clamp(abs(zz-dof.y)/zz*dof.x,0.,1.)*.016;float e=zz<z?smoothstep(r*.6,r,kk+.0001):1.;s+=texture2D(t,q).rgb*e;w+=e;}c=s/w;}
      if(ka>0.){float o=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)o+=texture2D(A,u+ap*vec2(float(i),float(j))*1.6).r;o/=9.;c*=mix(1.,mix(o,1.,smoothstep(.75,1.,dot(c,vec3(.33)))*.35),ka*smoothstep(150.,60.,Z(u)));}
      if(kv>0.){vec2 g=(texture2D(v,u+vp*vec2(-.7,-.7)).rg+texture2D(v,u+vp*vec2(.7,-.7)).rg+texture2D(v,u+vp*vec2(-.7,.7)).rg+texture2D(v,u+vp*vec2(.7,.7)).rg)*.25;vec3 l=sc*(g.x*.85+g.y*.42)*kv;c=1.-(1.-min(c,1.))*(1.-min(l,.9));}
      if(kb>0.){vec3 l=texture2D(b,u).rgb*kb;c=1.-(1.-min(c,1.))*(1.-min(l,.95));}
      float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.16);
      c+=vec3(-.024,.012,.03)*(1.-smoothstep(.02,.42,y))+vec3(.036,.014,-.03)*smoothstep(.2,.5,y)*(1.-smoothstep(.62,1.,y))+vec3(.012,.004,-.012)*smoothstep(.7,1.,y);
      vec3 h=clamp(c,0.,1.);c=mix(h,h*h*(3.-2.*h),.32);c=pow(c,vec3(.985));c*=gr.x;c=(c-.5)*gr.y+.5;{float q=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(q),c,gr.z);if(gr.w>2.5)c=mix(vec3(q)*vec3(1.12,.98,.78),c,.25);else if(gr.w>1.5)c*=vec3(.9,1.,1.12);else if(gr.w>.5)c*=vec3(1.1,1.,.88);}
      vec2 e=u-.5;c*=1.-dot(e,e)*.55;c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+tm,vec2(.06711056,.00583715))))-.5)/200.;gl_FragColor=vec4(c,1.);}`);
  // reflection cubes: one is drawn face by face while the other is being shown
  FX.pl=new THREE.WebGLRenderTarget(4,4,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});FX.pl.isXRRenderTarget=true;FX.pl.texture.colorSpace=THREE.SRGBColorSpace;W.pT.value=FX.pl.texture;FX.pc=new THREE.PerspectiveCamera();FX.pf=0;
  const n=TOUCH?64:128;FX.cubes=[0,1].map(()=>{const c=new THREE.WebGLCubeRenderTarget(n,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});c.isXRRenderTarget=true;c.texture.colorSpace=THREE.SRGBColorSpace;return c});
  FX.cc=new THREE.CubeCamera(.4,260,FX.cubes[0]);FX.cc.coordinateSystem=ren.coordinateSystem;FX.cc.updateCoordinateSystem();sc.add(FX.cc);FX.face=0;FX.n=0;
  sc.traverse(o=>o.material&&[].concat(o.material).forEach(FX.blend));Object.values(MAT).flat().forEach(FX.blend);FX.size()};
// see-through materials must not overwrite the highlight mask in alpha
FX.blend=m=>{if(!m.transparent||m.blending===THREE.CustomBlending)return;const add=m.blending===THREE.AdditiveBlending;m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor};
FX.scale=1;FX.bloom=true;
FX.size=()=>{if(!FX.rt)return;const s=FX.ren.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(2,s.x*FX.scale|0),h=Math.max(2,s.y*FX.scale|0),r=(t,k)=>t.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0));FX.rt.setSize(w,h);FX.mOut.uniforms.sh.value.set(1/w,1/h,w<VW*(devicePixelRatio||1)*.97?.17:.1);r(FX.pl,TOUCH?3.2:2);FX.pf=0;r(FX.vol,TOUCH?4:3);r(FX.ao,TOUCH?2.5:2);const b=TOUCH?4:2;FX.dn.forEach((t,i)=>r(t,b<<i));FX.up.forEach((t,i)=>r(t,b<<i))};
FX.pass=(m,rt)=>{FX.quad.material=m;FX.ren.setRenderTarget(rt);FX.ren.render(FX.qs,FX.cam)};
// live reflections: always in the showroom and in photo mode, while driving from Medium upwards
FX.live=()=>FX.level>0||SR.on||photo.on;
FX.reflect=(p,hide)=>{const ren=FX.ren;if(!FX.live()||!p){W.rK.value=0;return}
  hide=hide.concat(W.small);const steps=FX.ready?(TOUCH?(FX.n++%6?0:1):1):6,vis=hide.map(o=>o.visible),nu=ren.shadowMap.needsUpdate;ren.shadowMap.needsUpdate=false;hide.forEach(o=>o.visible=false);
  for(let i=0;i<steps;i++){if(FX.face===0)FX.cc.position.set(p.x,p.y+1.15,p.z);FX.cc.updateMatrixWorld(true);ren.setRenderTarget(FX.cubes[1],FX.face);ren.clear();ren.render(FX.sc,FX.cc.children[FX.face]);if(++FX.face===6){FX.face=0;FX.cubes.reverse();W.rC.value=FX.cubes[0].texture;W.rP.value.copy(FX.cc.position);W.rK.value=1;FX.ready=true}}
  hide.forEach((o,i)=>o.visible=vis[i]);ren.shadowMap.needsUpdate=nu;ren.setRenderTarget(null)};
// Mirror camera under the road plane at the player's position, with an oblique near plane so nothing below the road leaks in
// The plane that is worth a second look at the scene: a lake in view, or standing water on the road. Dry country needs none.
FX.plane=(cam,p)=>{if(SR.on)return{y:SR.y+.07};if(FX.level<1&&!photo.on&&PACE.cut>1)return null;const c=cam.position,f=cam.getWorldDirection(FX.pv.q||(FX.pv.q=V3())),wet=Math.max(W.pud.value>.12?1:0,W.wet.value>.5?1:0);let b=null,bd=wet?45:520;for(const L of LAKES){const dx=L.x-c.x,dz=L.z-c.z,d=Math.hypot(dx,dz),e=d-L.r;if(e>bd||c.y<L.y+.2||c.y>L.y+170||(e>0&&(dx*f.x+dz*f.z)/d<-.15-.9*L.r/d)||L.o&&!L.o.visible)continue;b=L;bd=e}if(b)return{y:b.y-.03,lake:b};return wet&&c.y<p.y+30?inTown(p.x,p.z)||{}:null};
FX.mirror=(cam,p,hide)=>{const ren=FX.ren,at=FX.plane(cam,p);if(!at){W.pK.value=0;FX.pf=0;return}
  if(TOUCH&&FX.pf++%2&&FX.pa===(at.lake||0))return;FX.pa=at.lake||0;const e=3,nx=ground(p.x-e,p.z)-ground(p.x+e,p.z),nz=ground(p.x,p.z-e)-ground(p.x,p.z+e),flat=at.y!==undefined?at:null,n=flat?V3(0,1,0):V3(nx,2*e,nz).normalize(),o=V3(p.x,flat?flat.y+.03:ground(p.x,p.z),p.z),d=n.dot(o);
  const c=FX.pc,R=v=>v.addScaledVector(n,-2*(v.dot(n)-d));cam.updateMatrixWorld();c.position.copy(R(cam.position.clone()));const t=R(V3(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position));c.up.set(0,1,0).applyQuaternion(cam.quaternion);c.up.addScaledVector(n,-2*c.up.dot(n));c.lookAt(t);
  c.projectionMatrix.copy(cam.projectionMatrix);c.updateMatrixWorld();W.pM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,o).applyMatrix4(c.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),m=c.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1-.003;m[14]=cp.w;
  hide=hide.concat(TOUCH?W.small:PR.thin);const vis=hide.map(x=>x.visible),nu=ren.shadowMap.needsUpdate;ren.shadowMap.needsUpdate=false;hide.forEach(x=>x.visible=false);const k=W.pK.value;W.pK.value=0;const lo=at.lake&&at.lake.o,lv=lo&&lo.visible;if(lo)lo.visible=false;const far=W.chunks.filter(k2=>k2.o.visible&&k2.o.isInstancedMesh&&Math.hypot(k2.x-p.x,k2.z-p.z)>(TOUCH?90:150));far.forEach(k2=>k2.o.visible=false);
  const ro=W.roads,rv=ro.map(x=>x.visible);ro.forEach(x=>x.visible=false);ren.setRenderTarget(FX.pl);ren.clear();ren.render(FX.sc,c);ren.setRenderTarget(null);ro.forEach((x,i)=>x.visible=rv[i]);if(lo)lo.visible=lv;far.forEach(k2=>k2.o.visible=true);
  hide.forEach((x,i)=>x.visible=vis[i]);ren.shadowMap.needsUpdate=nu;W.pN.value.set(n.x,n.y,n.z,d);W.pK.value=1};
// Camera motion since the last picture, as one matrix from this frame's clip space to the previous frame's.
// Positions are kept relative to the camera so nothing jitters far from the map centre.
FX.pv={ok:0,m:new THREE.Matrix4(),p:new THREE.Vector3(),a:new THREE.Matrix4(),b:new THREE.Matrix4(),c:new THREE.Matrix4(),d:new THREE.Vector3()};
FX.motion=(cam,o)=>{const V=FX.pv,R=V.a.copy(cam.matrixWorldInverse).setPosition(0,0,0),pr=V.b.multiplyMatrices(cam.projectionMatrix,R);const d=V.d.copy(cam.position).sub(V.p),still=FX.still;if(still)d.copy(still);const jump=!still&&d.length()>9;
  V.c.copy(pr).invert();const me=FX.me;if(me){o.vh.value.copy(me.h);const w=V.m2||(V.m2=new THREE.Matrix4());w.copy(me.w);w.elements[12]-=cam.position.x;w.elements[13]-=cam.position.y;w.elements[14]-=cam.position.z;o.vi.value.copy(w).invert().multiply(V.c)}else o.vh.value.set(-1,-1,-1);
  if(V.ok&&!jump){o.rp.value.copy(still?pr:V.m).multiply((V.t||(V.t=new THREE.Matrix4())).makeTranslation(d.x,d.y,d.z)).multiply(V.c)}else o.rp.value.identity();
  if(jump||!V.ok)o.rp.value.identity();V.m.copy(pr);V.p.copy(cam.position);V.ok=1};
FX.render=cam=>{const ren=FX.ren,L=FX.L,o=FX.mOut.uniforms;cam.updateMatrixWorld();FX.motion(cam,o);ren.setRenderTarget(FX.rt);ren.render(FX.sc,cam);
  const v=FX.mVol.uniforms,on=FX.level>0&&L.sun.shadow.map;o.kv.value=on&&!FX.noVol?1:0;
  if(on){v.s.value=L.sun.shadow.map.texture;v.sm.value.copy(L.sun.shadow.matrix);v.ipv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);v.cp.value.copy(cam.position);v.sd.value.copy(W.light);v.f.value=Math.min(1,L.sun.intensity/2.6);v.as.value=cam.aspect;
    const s=v.su.value.copy(cam.position).addScaledVector(W.light,500).project(cam),f=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion).dot(W.light),edge=1-sstep(1,1.9,Math.max(Math.abs(s.x),Math.abs(s.y)));s.set(s.x*.5+.5,s.y*.5+.5,f>.05?edge:0);o.sc.value.copy(L.sun.color);FX.pass(FX.mVol,FX.vol);o.vp.value.set(1/FX.vol.width,1/FX.vol.height)}
  o.ka.value=FX.level>1?.9:0;if(FX.level>1){const a=FX.mAO.uniforms;a.ip.value.copy(cam.projectionMatrixInverse);a.pj.value=cam.projectionMatrix.elements[5]*.5;a.as.value=cam.aspect;a.ds.value.set(FX.rt.width,FX.rt.height);a.tx.value.set(1/FX.ao.width,1/FX.ao.height);FX.pass(FX.mAO,FX.ao);o.ap.value.set(1/FX.ao.width,1/FX.ao.height)}o.nf.value.set(cam.near,cam.far);o.as.value=cam.aspect;
  const px=(m,t)=>m.uniforms.p.value.set(1/t.width,1/t.height);o.kb.value=FX.bloom?1:0;if(FX.bloom){
  FX.mBright.uniforms.t.value=FX.rt.texture;px(FX.mBright,FX.rt);FX.pass(FX.mBright,FX.dn[0]);
  for(let i=1;i<5;i++){FX.mDown.uniforms.t.value=FX.dn[i-1].texture;px(FX.mDown,FX.dn[i-1]);FX.pass(FX.mDown,FX.dn[i])}
  for(let i=3;i>=0;i--){const s=i===3?FX.dn[4]:FX.up[i+1];FX.mUp.uniforms.t.value=s.texture;FX.mUp.uniforms.b.value=FX.dn[i].texture;px(FX.mUp,s);FX.pass(FX.mUp,FX.up[i])}}
  o.b.value=FX.up[0].texture;FX.pass(FX.mOut,null)};

// 5. Instancing: every traffic and parked vehicle is drawn from shared batches, one per part, instead of a dozen meshes each.
const FLEET={b:new Map(),fr:new THREE.Frustum(),m:new THREE.Matrix4(),s:new THREE.Sphere(new THREE.Vector3(),5)};
FLEET.draw=(list,cam,sc)=>{const F=FLEET;for(const b of F.b.values())b.n=0;ONE.begin();cam.updateMatrixWorld();const cx=cam.position.x,cz=cam.position.z,FD=(TOUCH?22:34)*46/Math.max(20,cam.fov);F.fr.setFromProjectionMatrix(F.m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));F.cars=0;
  for(const v of list){if(!v.root.visible)continue;F.s.center.set(v.x,v.y+1,v.z);F.s.radius=v.m.L*.7+1;if(Math.hypot(v.x-cam.position.x,v.z-cam.position.z)>46&&!F.fr.intersectsSphere(F.s))continue;F.cars++;
    const dv=Math.hypot(v.x-cx,v.z-cz),far=dv>FD+(v.one?-1.5:1.5);
    // a distant vehicle needs the place of its body only, not of its forty parts
    if(far&&!SR.on&&ONE.g[v.id]){ONE.shade(v);(v.m.bike?v.lean:v.root).updateWorldMatrix(true,false);if(ONE.put(v)){v.one=1;v.moved=true;continue}}v.one=0;
    if(v.moved!==false){v.root.updateMatrixWorld(true);v.moved=false}
    if(!v.meshes){v.meshes=[];v.root.traverse(o=>o.isMesh&&v.meshes.push(o))}
    if(dv>L.sun.shadow.camera.right)ONE.shade(v);for(const o of v.meshes){if(!o.visible||(o.parent&&!o.parent.visible)||(o.parent&&o.parent.parent&&!o.parent.parent.visible))continue;let geo=o.geometry;if(far){let f=geo.userData.far;if(f===0)continue;if(f){geo=f;if(f.userData.far)geo=f.userData.far}}const ud=o.material.userData,pi=ud.ci??-1,mt=pi<0?(o.material===MAT.wblur?MAT.wblurI||(MAT.wblurI=MAT.wblur.clone()):o.material):o.geometry.attributes.ao&&v.m.ms?VM.paint(paintKey(v.m),FLAT[pi]?-2:-1):MAT.ipaint[FLAT[pi]?1:0],key=geo.id+'/'+mt.id;let b=F.b.get(key);
      if(!b||b.n===b.cap){const cap=b?b.cap*2:4,im=new THREE.InstancedMesh(geo,mt,cap);im.frustumCulled=false;im.castShadow=o.castShadow&&!far;im.receiveShadow=o.receiveShadow;im.renderOrder=o.renderOrder;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(pi>=0)im.setColorAt(0,PAINTC[pi]);
        if(b){im.instanceMatrix.array.set(b.im.instanceMatrix.array);if(pi>=0)im.instanceColor.array.set(b.im.instanceColor.array);sc.remove(b.im);b.im.dispose()}sc.add(im);im.matrixAutoUpdate=im.matrixWorldAutoUpdate=false;b={im,cap,n:b?b.n:0,col:pi>=0};F.b.set(key,b)}
      o.matrixWorld.toArray(b.im.instanceMatrix.array,b.n*16);if(pi>=0)b.im.setColorAt(b.n,PAINTC[pi]);b.n++}}
  for(const b of F.b.values()){b.im.count=b.n;b.im.visible=b.n>0;b.im.instanceMatrix.needsUpdate=true;if(b.col)b.im.instanceColor.needsUpdate=true}ONE.end()};

// what the reflection passes can do without: everything but paint for the environment, cabins for the road mirror
FLEET.skip=all=>{const o=[];for(const b of FLEET.b.values())if(b.im.visible&&(all?!b.col:b.im.material===VM.t&&b.im.geometry.index.count>9000))o.push(b.im);return o};
// Graphics presets. ratio caps the drawing resolution, level gates the heavy passes.
FX.PRE={smooth:{level:0,ratio:2,sh:1024,ex:34,st:.7,mb:1},low:{level:0,ratio:.8,sh:512,ex:32,st:.55,mb:0},medium:{level:1,ratio:1,sh:1024,ex:40,st:.8,mb:1},high:{level:2,ratio:1.5,sh:2048,ex:46,st:1,mb:1},ultra:{level:2,ratio:2,sh:4096,ex:60,st:1.35,mb:1},cinematic:{level:2,ratio:2.5,sh:4096,ex:75,st:1.7,mb:1}};
// a phone packs more dots into every point, so it needs a higher ratio for the same sharpness
if(TOUCH)for(const[k,r]of Object.entries({low:1.3,medium:1.8,high:2.2,ultra:2.6,cinematic:3}))FX.PRE[k].ratio=r;
FX.apply=k=>{const p=FX.PRE[k]||FX.PRE.high,L=FX.L;FX.level=FX.lv0=p.level;FX.mbOn=p.mb;FX.sh=p.sh;FX.ex=p.ex;FX.st=p.st;const s=L.sun.shadow;if(s.mapSize.x!==p.sh){s.mapSize.set(p.sh,p.sh);if(s.map){s.map.dispose();s.map=null}}Object.assign(s.camera,{left:-p.ex,right:p.ex,top:p.ex,bottom:-p.ex});s.camera.updateProjectionMatrix();if(STREAM.scale!==p.st){STREAM.scale=p.st;STREAM.redo(FX.sc)}if(p.level<1){W.pK.value=0;W.rK.value=0;FX.ready=false;FX.face=0}return Math.min(devicePixelRatio||1,p.ratio)};
