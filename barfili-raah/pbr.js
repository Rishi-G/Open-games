// PBR surfaces, generated in the browser: albedo + normal + packed AO/roughness/metalness maps,
// plus triplanar detail for geometry that carries no UVs.
const PBR={};
// Reads an albedo canvas and derives matching maps. f(lum,r,g,b) returns [height, ao, roughness, metalness], all 0..1.
PBR.derive=(canvas,f,str)=>{const w=canvas.width,h=canvas.height,s=canvas.getContext('2d').getImageData(0,0,w,h).data,H=new Float32Array(w*h),mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const oc=mk(),nc=mk(),ox=oc.getContext('2d'),nx=nc.getContext('2d'),o=ox.createImageData(w,h),n=nx.createImageData(w,h);
  for(let i=0;i<w*h;i++){const k=i*4,r=s[k]/255,g=s[k+1]/255,b=s[k+2]/255,q=f(r*.3+g*.59+b*.11,r,g,b);H[i]=q[0];o.data[k]=q[1]*255;o.data[k+1]=q[2]*255;o.data[k+2]=q[3]*255;o.data[k+3]=255}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*str,b=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*str,l=Math.hypot(a,b,1),k=(y*w+x)*4;n.data[k]=(-a/l*.5+.5)*255;n.data[k+1]=(b/l*.5+.5)*255;n.data[k+2]=(1/l*.5+.5)*255;n.data[k+3]=255}
  ox.putImageData(o,0,0);nx.putImageData(n,0,0);const orm=tex(oc,false),normalMap=tex(nc,false);return{normalMap,aoMap:orm,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1}};
// Tiling detail: normal in rgb, roughness in alpha. h(x,y) and r(x,y,h) take 0..1 coordinates.
PBR.detail=(n,h,r,str)=>{const H=new Float32Array(n*n),d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=h(x/n,y/n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*str,b=(H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x])*str,l=Math.hypot(a,b,1),k=(y*n+x)*4;d[k]=(-a/l*.5+.5)*255;d[k+1]=(-b/l*.5+.5)*255;d[k+2]=(1/l*.5+.5)*255;d[k+3]=clamp(r(x/n,y/n,H[y*n+x]),0,1)*255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
// Projects a detail texture along the three axes. mask is GLSL that may read vColor.
PBR.triplanar=(m,t,scale,str,mask='1.',local=false,pre='')=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.dT={value:t};
  s.vertexShader='varying vec3 dP,dN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${local?'dP=position;dN=normal;':'dP=(modelMatrix*vec4(position,1.)).xyz;dN=mat3(modelMatrix)*normal;'}`);
  s.fragmentShader='varying vec3 dP,dN;uniform sampler2D dT;uniform float cover;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  ${local?'':'if(cover>.01){float cu=cover*smoothstep(.45,.8,normalize(dN).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),cu);}'}
  ${pre}
  {float dk=${mask};if(dk>.02){vec3 w=pow(abs(normalize(dN)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=dP*${scale.toFixed(3)};vec4 a=texture2D(dT,q.zy),b=texture2D(dT,q.xz),c=texture2D(dT,q.xy);
  vec3 u=vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z;normal=normalize(normal+mat3(viewMatrix)*u*${(str*2).toFixed(3)}*dk);
  roughnessFactor=clamp(roughnessFactor*mix(1.,mix(.55,1.25,a.a*w.x+b.a*w.y+c.a*w.z),dk),.04,1.);}}`)};m.customProgramCacheKey=()=>'tri'+scale+str+mask+local+pre;return m};
// Winter road grime: salty grey film, heavy near the sills, broken up by noise. Shared by paint, trim and wheels.
PBR.GRIME=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grime(vec3 p){float n=n3(p*vec3(9.,5.,3.5))*.6+n3(p*vec3(31.,17.,13.))*.4;return clamp((1.-smoothstep(.08,.72,p.y+(n-.5)*.5))*(.2+n*.6),0.,.6);}`;
PBR.local=s=>{s.vertexShader='varying vec3 dP,dN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndP=position;dN=normal;');s.fragmentShader='varying vec3 dP,dN;\n'+PBR.GRIME+'\n'+s.fragmentShader};
// A photographed surface laid over geometry without UVs, by world position. scale: metres per repeat.
// o.snow leaves drifts of snow lying on level parts; falling snow (cover) adds to it.
PBR.world=(m,k,scale,o={})=>{const n=AS.image(k+'n.webp',{srgb:false}),d=AS.image(k+'d.webp'),r=AS.image(k+'r.webp',{srgb:false});m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);Object.assign(s.uniforms,{wd:{value:d},wn:{value:n},wr:{value:r}});
  s.vertexShader='varying vec3 vQ,vR;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec4 q=vec4(position,1.);vec3 n0=normal;
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;n0=mat3(instanceMatrix)*n0;
  #endif
  vQ=(modelMatrix*q).xyz;vR=normalize(mat3(modelMatrix)*n0);}`);
  s.fragmentShader='varying vec3 vQ,vR;uniform sampler2D wd,wn,wr;uniform float cover,wet;float snK;\n'+PBR.GRIME+'\n'+s.fragmentShader.replace('#include <map_fragment>',`vec3 wA=abs(vR);vec2 wu=(wA.y>.55?vQ.xz:wA.x>wA.z?vQ.zy:vQ.xy)/${scale.toFixed(3)};diffuseColor.rgb*=texture2D(wd,wu).rgb*${(o.gain||1).toFixed(2)};diffuseColor.rgb*=.86+.28*n3(vQ*.23);
  snK=smoothstep(.6,.9,vR.y)*smoothstep(${(.98-(o.snow||0)*.62).toFixed(3)}-cover*.6,${(1.12-(o.snow||0)*.62).toFixed(3)}-cover*.6,n3(vQ*vec3(.21,.5,.21))*.6+n3(vQ*vec3(1.3,.5,1.3))*.3+n3(vQ*vec3(5.,.5,5.))*.14)*step(.01,${(o.snow||0).toFixed(2)}+cover);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.9),snK);`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness*mix(texture2D(wr,wu).g,.88,snK);roughnessFactor=mix(roughnessFactor,.3,wet*.5*(1.-snK)*smoothstep(.5,.9,vR.y));`)
  .replace('#include <normal_fragment_maps>',`{vec3 t=texture2D(wn,wu).xyz*2.-1.;t.xy*=mix(${(o.nk||1).toFixed(2)},.25,snK);vec3 T=wA.y>.55?vec3(1.,0.,0.):wA.x>wA.z?vec3(0.,0.,1.):vec3(1.,0.,0.),B=wA.y>.55?vec3(0.,0.,1.):vec3(0.,1.,0.);normal=normalize(mat3(viewMatrix)*normalize(vR*t.z+T*t.x+B*t.y));}`)};
  m.customProgramCacheKey=()=>'world'+scale+'_'+(o.snow||0)+'_'+(o.gain||1)+'_'+(o.nk||1);return m};
// Vehicle trim: the vertex colour decides whether a part is chrome, cast metal, rubber or plate.
PBR.trim=(m,wheel)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  {float l=dot(vColor.rgb,vec3(.3,.59,.11)),k=smoothstep(.07,.3,l)*(1.-smoothstep(.69,.73,l));metalnessFactor=k;roughnessFactor=mix(.62,.16,k);if(l>.71)roughnessFactor=.4;
  ${wheel?`float an=atan(dP.y,dP.z),tr=(1.-smoothstep(.25,.6,abs(normalize(dN).x)))*(1.-k);float bl=smoothstep(.12,.2,abs(fract(an*9.55+abs(dP.x)*9.)-.5))*smoothstep(.004,.012,abs(abs(dP.x)-.045));diffuseColor.rgb*=mix(1.,.35+.75*bl,tr);
  float g=n3(dP*14.)*mix(.18,.42,1.-k);`:`float g=grime(dP)*.55;`}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.165,.16),g);metalnessFactor*=1.-g;roughnessFactor=mix(roughnessFactor,.9,g);}`)};m.customProgramCacheKey=()=>'trim'+!!wheel;return m};
// Car paint: fine flakes under a slightly wavy clear coat, dirt film on top.
PBR.paint=(m,own)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.uniforms.dirt=own?W.dirt:W.dirtN;s.uniforms.frost=own?W.frost:W.cover;s.fragmentShader='uniform float dirt,frost;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  float gr=clamp(grime(dP)*mix(.06,1.5,dirt)+dirt*dirt*.3*n3(dP*4.),0.,.85);diffuseColor.rgb*=mix(.5,1.,smoothstep(.12,.62,dP.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.18),gr);metalnessFactor*=1.-gr;roughnessFactor=mix(roughnessFactor,.88,gr);
  // stone chips turn to rust near the sills; long hairline scratches cut through the lacquer
  float sc=0.,rs=smoothstep(.7,.78,n3(dP*vec3(13.,17.,11.)+3.)*.65+n3(dP*47.)*.35)*(1.-smoothstep(.22,.55,dP.y));
  {vec2 q=abs(dN.y)>.7?dP.xz:vec2(dP.z,dP.y);for(int i=0;i<3;i++){float a=.35+float(i)*1.05;vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q;vec2 g=vec2(r.x*1.7,r.y*24.),id=floor(g);float h=h3(vec3(id,float(i)+2.)),w=abs(fract(g.y)-.5);float on=step(.9,h)*smoothstep(0.,.25,fract(g.x))*smoothstep(1.,.6,fract(g.x));sc=max(sc,on*(1.-smoothstep(.015,.045,w)));}
   sc*=clamp(1.-length(vViewPosition)/14.,0.,1.);}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.63,.64),sc*.03);rs*=.12;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.055,.018),vec3(.42,.15,.035),n3(dP*90.)),rs);metalnessFactor*=1.-rs;roughnessFactor=mix(roughnessFactor,.95,max(rs,sc*.4));
  {float fr=frost*smoothstep(.35,.8,normalize(dN).y)*smoothstep(.2,.55,n3(dP*6.)+frost*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),fr);metalnessFactor*=1.-fr;roughnessFactor=mix(roughnessFactor,.9,fr);gr=max(gr,fr);}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float nr=clamp(1.-length(vViewPosition)/9.,0.,1.);vec3 c=floor(dP*650.);vec3 f=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5)-.5;normal=normalize(normal+f*.13*nr*(1.-gr));}`)
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-gr)*(1.-rs)*(1.-sc*.3);')};m.customProgramCacheKey=()=>'paint'+!!own;return m};
// Rings of falling drops: slope of the water surface at p
PBR.RING=`vec2 ring1(vec2 q){vec2 c=floor(q),f=fract(q)-.5;float h=h3(vec3(c,1.)),b=wt*1.5+h,t=fract(b);vec2 e=f-(vec2(h3(vec3(c,2.)),h3(vec3(c,3.)))-.5)*.5;float d=length(e)+1e-4,r=t*.42;return e/d*sin((d-r)*58.)*exp(-abs(d-r)*30.)*(1.-t)*step(h3(vec3(c,floor(b))),rain);}
vec2 rings(vec2 p){return ring1(p*3.1)+ring1(p*4.3+7.7);}`;
// Asphalt, built from photographed surface, normal, roughness and displacement maps (ambientCG, Poly Haven).
// Dry it is rough and hardly reflects. Water darkens it, then fills cracks, wheel ruts and hollows from the lowest point up; only that standing water is a mirror.
PBR.wet=m=>{m.defines={...m.defines,WET:1};const H=AS.image('rah.jpg',{srgb:false}),N=AS.image('ran.jpg',{srgb:false});m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);RUT.uni(s);Object.assign(s.uniforms,{aH:{value:H},aN:{value:N},pud:W.pud,ice:W.ice});
  s.vertexShader='varying vec3 dW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  dW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  #else
  dW=(modelMatrix*vec4(position,1.)).xyz;
  #endif`);
  s.fragmentShader='varying vec3 dW;float wetK,snK,aK;vec3 aF;uniform sampler2D aH,aN;uniform float wet,cover,rain,wt,pud,ice;\n'+PBR.GRIME+'\n'+PBR.RING+'\n'+RUT.glsl+'\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`float metalnessFactor=0.;
  {float dist=length(vViewPosition);aK=1.-smoothstep(9.,38.,dist);vec2 xz=dW.xz;
   // displacement: stones and cracks shift with the line of sight
   vec3 V=normalize(cameraPosition-dW);vec2 q=xz*.55;float h0=texture2D(aN,q).b;q+=V.xz/max(V.y,.22)*(h0-.62)*.022*aK;aF=texture2D(aN,q).rgb;vec3 M=texture2D(aH,xz*.073).rgb;
   float line=smoothstep(.2,.42,dot(diffuseColor.rgb,vec3(.33)));
   float rx=abs(vMapUv.x-.5)*13.,lane=exp(-pow((rx-1.8)/.5,2.))+exp(-pow((rx-3.6)/.5,2.)),edge=smoothstep(4.6,6.,rx);
   float H=mix(.5,aF.b,aK)*.3+M.r*.5+M.g*.2-lane*.13-edge*.07;
   diffuseColor.rgb*=mix(1.,.7+.42*aF.b,aK*(1.-line*.6));
   roughnessFactor=clamp(roughnessFactor*.55+.46+(M.b-.5)*.14,.5,1.);
   float damp=wet*(1.-line*.45);wetK=smoothstep(-.02,.045,pud*.66-.06-H)*(1.-line*.5)*step(.01,pud);
   diffuseColor.rgb*=1.-damp*.5;roughnessFactor=mix(roughnessFactor,.47+.2*M.b,damp);
   // hard frost: puddles turn to milky ice
   float ic=wetK*ice;diffuseColor.rgb*=mix(1.,.62,wetK);roughnessFactor=mix(roughnessFactor,.035,wetK);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.41,.47)*(.6+.5*M.g),ic*.75);roughnessFactor=mix(roughnessFactor,.1+.3*aF.b,ic);
   // snow settles in the hollows first; wheels keep the lanes thinner and press ruts
   float rr=cover>.01?rut(xz):0.;snK=cover>.01?smoothstep(.02,.3,cover*1.28-.06-(H*.55+n3(vec3(xz*.35,5.))*.32)-lane*.2*(1.-smoothstep(.75,1.,cover))):0.;snK*=1.-rr*.74;
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.77,.82,.89),vec3(.5,.55,.63),rr),snK);roughnessFactor=mix(roughnessFactor,.86,snK);wetK*=1.-snK;}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec2 g=(aF.rg-.5)*2.;g.y=-g.y;mat3 vm=mat3(viewMatrix);normal=normalize(normal+vm*vec3(g.x,0.,g.y)*1.15*aK*(1.-snK*.8));
   if(snK>.02){vec2 p=dW.xz;float a=rut(p),e=.11;vec2 d=vec2(rut(p+vec2(e,0.))-a,rut(p+vec2(0.,e))-a);normal=normalize(normal+vm*vec3(d.x,0.,d.y)*1.5*snK);}
   normal=normalize(mix(normal,normalize(vNormal),wetK*.96));if(rain>.02&&wetK>.05){vec2 r=rings(dW.xz)*(1.-smoothstep(10.,30.,length(vViewPosition)));normal=normalize(normal+vm*vec3(r.x,0.,r.y)*.55*wetK*(1.-ice));}}`)};m.customProgramCacheKey=()=>'wet';return m};
// Lamps: moulded lens ribs and a hot centre instead of one flat glow.
PBR.lens=(m,rib)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float a=abs(fract(dP.x*${rib}.)-.5)*2.,b=abs(fract(dP.y*${rib}.)-.5)*2.;totalEmissiveRadiance*=.35+.85*(1.-a*a)*(1.-b*b*.6);}`)};m.customProgramCacheKey=()=>'lens'+rib;return m};
// Shop windows show a furnished room behind the glass, traced per pixel (interior mapping).
PBR.rooms=m=>{const at=AS.image('rooms.webp',{keep:2048,clamp:1});m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.roomT={value:at};s.uniforms.emissiveK=W.shopK;s.vertexShader='varying vec3 rW,rN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrW=(modelMatrix*vec4(position,1.)).xyz;rN=normal;');
  s.fragmentShader='varying vec3 rW,rN;uniform float emissiveK;uniform sampler2D roomT;\n'+PBR.GRIME+'\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`{float msk=smoothstep(.2,.12,roughnessFactor);vec2 rc=vec2(vMapUv.x*2.,vMapUv.y),dx=dFdx(rc),dy=dFdy(rc);if(msk>.01){vec3 N=normalize(rN),V=normalize(rW-cameraPosition),T=normalize(cross(vec3(0.,1.,0.),N));vec3 d=vec3(dot(V,T)/6.,V.y/3.5,-dot(V,N)/5.);
    float kind=floor(vMapUv.x/4.)-1.,id=floor(rc.x);vec3 p=vec3(fract(rc.x),fract(rc.y),0.),t=(step(vec3(0.),d)-p)/d;float k=min(t.x,min(t.y,t.z));vec3 h=p+d*k;
    // the box hit point is projected into a picture taken from 5 m in front of the glass
    vec2 q=clamp(.5+(h.xy-.5)/(1.+h.z),vec2(.006),vec2(.994));float rm=mod(id,2.)<.5&&kind>=0.?kind:floor(h3(vec3(id,floor(dot(rW,abs(N))*.2),7.))*7.99);
    vec3 c=textureGrad(roomT,(vec2(mod(rm,2.),3.-floor(rm*.5))+q)*vec2(.5,.25),dx*vec2(.42,.21),dy*vec2(.42,.21)).rgb;
    diffuseColor.rgb*=1.-msk*.94;totalEmissiveRadiance=c*msk*emissiveK;}else totalEmissiveRadiance*=0.;}`)};m.customProgramCacheKey=()=>'rooms';return m};
// Soft wind: trees bend from the trunk up, each with its own phase. W.gust and W.wt are shared uniforms.
PBR.sway=m=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  {float nd=length(vViewPosition);if(nd<7.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(2.5,7.,nd))discard;}`);s.uniforms.wt=W.wt;s.uniforms.gust=W.gust;s.vertexShader='uniform float wt,gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  {vec2 o=instanceMatrix[3].xz;float ph=o.x*.045+o.y*.03,h=position.y*.1,b=(gust*.34+.16*sin(wt*1.5+ph*4.)*(.35+gust)+.05*sin(wt*4.1+o.x+position.y*.8)*gust)*h*h;
  mat3 R=mat3(instanceMatrix);transformed+=transpose(R)*vec3(.92,0.,.4)*b/dot(R[0],R[0]);}
  #endif`)};m.customProgramCacheKey=()=>'sway';return m};
PBR.init=()=>{const T=tnoise;
  PBR.rock=PBR.detail(256,(x,y)=>Math.abs(T(x,y,5))+.6*Math.abs(T(x,y,13))+.3*T(x,y,40),(x,y,h)=>.6+h*.4,7);
  PBR.plank=PBR.detail(256,(x,y)=>{const p=y*4%1;return(p<.05||p>.95?-.5:0)+.18*Math.sin((y*4+T(x,y,4)*.25)*60)*.35+.2*T(x,y,60)},(x,y,h)=>.75+h*.4,3);
  PBR.cloth=PBR.detail(128,(x,y)=>.5*Math.sin(x*Math.PI*64)*Math.sin(y*Math.PI*64)+.6*T(x,y,6),()=>.85,1.6)};
