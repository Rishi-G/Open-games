// Sky from photographs, sun, moon and the light they give.
// Sky keyframes by sun height; everything in between is blended.
const KEY=[
 {e:-.24,top:[.02,.04,.09],hor:[.1,.14,.21],sun:0x9fbdf0,si:0,hs:0x4b6595,hg:0x3a4560,hi:.9,ex:1.16,den:.0018,lit:1.5,env:.4,k:0,dk:1},
 {e:-.06,top:[.09,.12,.27],hor:[.42,.35,.47],sun:0xff7a48,si:0,hs:0x7584bb,hg:0x5a566a,hi:.8,ex:1,den:.0016,lit:1.4,env:.5,k:1.1,dk:.7},
 {e:.1,top:[.2,.28,.45],hor:[.6,.6,.69],sun:0xffa05e,si:2.6,hs:0xa3b3d2,hg:0x85806c,hi:1.1,ex:.98,den:.0012,lit:.95,env:.8,k:1.15,dk:.35},
 {e:.42,top:[.2,.44,.78],hor:[.74,.85,.95],sun:0xffe9c6,si:3.9,hs:0xb9d2f0,hg:0x8f9272,hi:1.2,ex:.84,den:.00062,lit:.12,env:1,k:.4,dk:0}];
// Three photographed skies (high dynamic range, Poly Haven, CC0): midday with cumulus, low sun, and a closed cloud deck.
// Brightness is packed as x/(1+x), so bright cloud edges keep their energy for exposure, lightning and the light on paint.
const HDRI={d:{value:null},s:{value:null},o:{value:null},w:{value:V3(1,0,0)},az:{value:0},ex:{value:1},gl:{value:0},fl:{value:0},fd:{value:V3(0,.3,1)},cs:{value:1}};
HDRI.load=()=>{const q=f=>{const t=AS.image(f,{keep:4096});t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.anisotropy=1;return t};HDRI.d.value=q('skd.webp');HDRI.s.value=q('sks.webp');HDRI.o.value=q('sko.webp');return Promise.all([HDRI.d,HDRI.s,HDRI.o].map(t=>t.value.ready))};
HDRI.uni=()=>({hd:HDRI.d,hs:HDRI.s,ho:HDRI.o,hw:HDRI.w,haz:HDRI.az,hx:HDRI.ex,gloom:HDRI.gl,fl:HDRI.fl,fd:HDRI.fd});
HDRI.glsl=`uniform sampler2D hd,hs,ho;uniform vec3 hw,fd;uniform float haz,hx,gloom,fl;
    vec3 hdr(sampler2D t,vec2 q){vec3 c=texture2D(t,q).rgb;return c/(1.-min(c,vec3(.955)));}
    // linear light from the sky in direction v
    vec3 hdri(vec3 v){float el=pow(asin(clamp(v.y,0.,1.))*.63662,.7),a=(atan(v.z,v.x)-haz)*.159155;vec3 c=vec3(0.);
      if(hw.x>.004)c+=hdr(hd,vec2(a+.5,el))*vec3(.8,1.02,1.2)*hw.x;if(hw.y>.004)c+=hdr(hs,vec2(a+.5,el))*hw.y;
      if(hw.z>.004){vec3 o=hdr(ho,vec2(a*1.+.31,el))*vec3(.9,.98,1.1);float l=dot(o,vec3(.33));o*=mix(1.,.2+l*.62,gloom);o+=fl*(.05+l)*vec3(.72,.82,1.1)*(.35+3.2*pow(max(dot(v,fd),0.),7.));c+=o*hw.z;}
      return c*hx;}`;
function buildSky(sc){
  const m=W.sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{...HDRI.uni(),top:{value:new THREE.Color()},hor:{value:new THREE.Color()},night:{value:0},fk:W.fk,cloud:W.cloud,up:{value:1},moonD:{value:V3(0,1,0)},sunD:W.sunD,sunK:W.sunK},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:`varying vec3 d;uniform vec3 top,hor;uniform float night,up,cloud,fk;uniform vec3 moonD;${FOGF}
    ${HDRI.glsl}
    float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 hz=fogTint(hor,normalize(vec3(v.x,max(v.y,.02),v.z)));float ov=hw.z;
      // photograph, developed for the screen
      vec3 c=hdri(v)*1.75;c=pow(1.-exp(-c),vec3(.4545));float g=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(g),c,1.22));
      // night: deep blue with stars; the cloud deck stays as a faint veil
      if(night>.001){vec3 n=mix(hz,top,pow(smoothstep(0.,.75,y),.62));n=mix(n,vec3(g)*vec3(.16,.19,.26)+hor*.35,ov*.85)+fl*ov*c*.5;n+=(1.-ov)*step(.9975,h2(floor(v.xy/(abs(v.z)+.4)*170.)))*smoothstep(.15,.5,y)*.6;c=mix(c,n,night);}
      c=mix(hz,c,smoothstep(-.015,.16,y)*.82+.18*smoothstep(.1,.4,y));
      float s=max(dot(v,sunD),0.),mo=max(dot(v,moonD),0.);c+=(vec3(.34,.24,.13)*pow(s,28.)*(.35+sunK*.5)+vec3(.9,.74,.52)*smoothstep(.9988,.9995,s)*.8)*up*(1.-ov*.98);c+=(vec3(.1,.13,.2)*pow(mo,24.)+vec3(.75,.82,.95)*smoothstep(.9990,.9994,mo)*.85)*night*(1.-ov);
      c=mix(c,hz,fk*(1.-.55*smoothstep(.08,.8,y)));gl_FragColor=vec4(c,(1.-fk*.8)*(smoothstep(.9975,.9995,s)*.9+pow(s,220.)*.25)*up*(1.-ov)+smoothstep(.9988,.9994,mo)*.4*night);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=-10;sc.add(o);buildGrass(sc)}
const _a=new THREE.Color(),_b=new THREE.Color();
// ph runs 0..1 through one day; 0 is just after sunrise, .5 sunset.
function setSky(ph,sc,ren,L){const a=ph*Math.PI*2,e=Math.sin(a)*.72+.1,d=W.sunD.value.set(Math.cos(a)*.75,e,.62).normalize(),y=d.y;W.moon.set(-Math.cos(a)*.6,.62,.5).normalize();
  let i=0;while(i<2&&e>KEY[i+1].e)i++;const A=KEY[i],B=KEY[i+1],t=sstep(A.e,B.e,e),n=k=>lerp(A[k],B[k],t),c3=k=>A[k].map((v,j)=>lerp(v,B[k][j],t)),hx=(o,k)=>o.set(A[k]).lerp(_b.set(B[k]),t),top=c3('top'),hor=c3('hor'),U=W.sky.uniforms;
  W.dark=n('dk');W.lit=n('lit');W.sunK.value=n('k');U.top.value.setRGB(...top);U.hor.value.setRGB(...hor);U.night.value=sstep(-.05,-.22,e);U.moonD.value.copy(W.moon);U.up.value=sstep(-.13,.03,e);
  sc.fog.color.setRGB(...hor);sc.fog.density=n('den');
  if(e>-.06){L.sun.intensity=n('si');hx(L.sun.color,'sun');W.light.copy(d);W.light.y=Math.max(.13,y);W.light.normalize()}else{L.sun.intensity=.55*sstep(-.06,-.2,e);L.sun.color.set(0x9fbdf0);W.light.copy(W.moon)}
  const ov=sstep(.35,1,W.cloud.value),G0=HDRI.gl.value=W.gloom||0;{const o=HDRI.solo??sstep(.42,.9,W.cloud.value),lo=1-sstep(.12,.33,e);HDRI.w.value.set((1-o)*(1-lo),(1-o)*lo,o);HDRI.az.value=Math.atan2(d.z,d.x);HDRI.ex.value=lerp(.05,1,sstep(-.16,.16,e))}L.sun.intensity*=1-ov*.86;W.sunK.value*=1-ov*.8;if(W.dark<.6){const g=sc.fog.color,l=(g.r+g.g+g.b)/3*.94;g.lerp(_a.setRGB(l*.97,l,l*1.03),ov*.75)}if(G0>0){const k=1-.52*G0;sc.fog.color.multiplyScalar(k);U.hor.value.multiplyScalar(k)}sc.fog.density=lerp(sc.fog.density,W.fogD||sc.fog.density,W.fogK||0);W.gSun.value.copy(L.sun.color).multiplyScalar(L.sun.intensity*.3*clamp(W.light.y*1.6,.25,1));
  hx(L.hemi.color,'hs');hx(L.hemi.groundColor,'hg');L.hemi.intensity=n('hi')*(1+ov*.12)*(1-.42*G0);W.gAmb.value.copy(L.hemi.color).multiplyScalar(L.hemi.intensity*.5);W.gGnd.value.copy(L.hemi.groundColor).multiplyScalar(L.hemi.intensity*.36);ren.toneMappingExposure=n('ex');
  W.face.forEach(m=>m.emissiveIntensity=W.lit*.8);W.winMat.emissiveIntensity=W.lit*1.1;W.lampMat.emissiveIntensity=W.lit*2.2;W.poolMat.opacity=.42*Math.min(1,W.lit);W.poolMat.visible=W.lit>.3;W.signMat.emissiveIntensity=.16+W.lit*1.45;if(W.bladeMat)W.bladeMat.color.setScalar(1.1+W.lit*1.5);if(W.neon)W.neon.color.setScalar(2.6+W.lit*1.6);if(W.cones){W.cones.visible=W.dark>.2;W.cones.material.uniforms.k.value=W.dark*.2}W.tc=[top,hor,n('env')]}
// Small reflected world: sky, bright cloud gaps, dark treeline and snowy ground. This is what paint and chrome mirror.
function setEnv(sc,ren){
  if(!W.es){W.es=new THREE.Scene();W.em=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{...HDRI.uni(),b:{value:new THREE.Color()},k:{value:1},sd:W.sunD,up:W.sky.uniforms.up},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 b,sd;uniform float k,up;
      ${HDRI.glsl}
      void main(){vec3 v=normalize(d);float an=atan(v.z,v.x);vec3 c=hdri(vec3(v.x,max(v.y,.015),v.z))*mix(1.9,1.9,hw.z)+b*.05;
      float sk=.1+.07*sin(an*7.)+.05*sin(an*17.+2.);c=mix(b*.16,c,smoothstep(sk-.015,sk+.015,v.y));c=mix(vec3(.2,.21,.13)*k*.42,c,smoothstep(-.03,.0,v.y));c=mix(vec3(.1,.11,.13)*k,c,smoothstep(-.75,-.3,v.y));
      c+=vec3(1.,.66,.36)*(pow(max(dot(v,sd),0.),60.)*9.+pow(max(dot(v,sd),0.),8.)*.7)*up*k*(1.-hw.z*.97);gl_FragColor=vec4(c,1.);}`});W.es.add(new THREE.Mesh(new THREE.SphereGeometry(5,48,32),W.em));W.pm=new THREE.PMREMGenerator(ren)}
  W.envU=()=>{const[t,h,q]=W.tc,u=W.em.uniforms;u.b.value.copy(_a.setRGB(...h).convertSRGBToLinear());u.k.value=q};W.envU();const rt=W.pm.fromScene(W.es,0,.1,20),o=W.env;W.env=rt;sc.environment=rt.texture;if(o)o.dispose()}
