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
PBR.triplanar=(m,t,scale,str,mask='1.',local=false)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.dT={value:t};
  s.vertexShader='varying vec3 dP,dN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${local?'dP=position;dN=normal;':'dP=(modelMatrix*vec4(position,1.)).xyz;dN=mat3(modelMatrix)*normal;'}`);
  s.fragmentShader='varying vec3 dP,dN;uniform sampler2D dT;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float dk=${mask};if(dk>.02){vec3 w=pow(abs(normalize(dN)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=dP*${scale.toFixed(3)};vec4 a=texture2D(dT,q.zy),b=texture2D(dT,q.xz),c=texture2D(dT,q.xy);
  vec3 u=vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z;normal=normalize(normal+mat3(viewMatrix)*u*${(str*2).toFixed(3)}*dk);
  roughnessFactor=clamp(roughnessFactor*mix(1.,mix(.55,1.25,a.a*w.x+b.a*w.y+c.a*w.z),dk),.04,1.);}}`)};m.customProgramCacheKey=()=>'tri'+scale+str+mask+local;return m};
// Winter road grime: salty grey film, heavy near the sills, broken up by noise. Shared by paint, trim and wheels.
PBR.GRIME=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grime(vec3 p){float n=n3(p*vec3(9.,5.,3.5))*.6+n3(p*vec3(31.,17.,13.))*.4;return clamp((1.-smoothstep(.08,.72,p.y+(n-.5)*.5))*(.2+n*.6),0.,.6);}`;
PBR.local=s=>{s.vertexShader='varying vec3 dP,dN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndP=position;dN=normal;');s.fragmentShader='varying vec3 dP,dN;\n'+PBR.GRIME+'\n'+s.fragmentShader};
// Vehicle trim: the vertex colour decides whether a part is chrome, cast metal, rubber or plate.
PBR.trim=(m,wheel)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  {float l=dot(vColor.rgb,vec3(.3,.59,.11)),k=smoothstep(.07,.3,l)*(1.-smoothstep(.69,.73,l));metalnessFactor=k;roughnessFactor=mix(.62,.16,k);if(l>.71)roughnessFactor=.4;
  ${wheel?`float an=atan(dP.y,dP.z),tr=(1.-smoothstep(.25,.6,abs(normalize(dN).x)))*(1.-k);float bl=smoothstep(.12,.2,abs(fract(an*9.55+abs(dP.x)*9.)-.5))*smoothstep(.004,.012,abs(abs(dP.x)-.045));diffuseColor.rgb*=mix(1.,.35+.75*bl,tr);
  float g=n3(dP*14.)*mix(.18,.42,1.-k);`:`float g=grime(dP)*.55;`}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.165,.16),g);metalnessFactor*=1.-g;roughnessFactor=mix(roughnessFactor,.9,g);}`)};m.customProgramCacheKey=()=>'trim'+!!wheel;return m};
// Car paint: fine flakes under a slightly wavy clear coat, dirt film on top.
PBR.paint=m=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  float gr=grime(dP);diffuseColor.rgb*=mix(.5,1.,smoothstep(.12,.62,dP.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.18),gr);metalnessFactor*=1.-gr;roughnessFactor=mix(roughnessFactor,.88,gr);
  // stone chips turn to rust near the sills; long hairline scratches cut through the lacquer
  float sc=0.,rs=smoothstep(.7,.78,n3(dP*vec3(13.,17.,11.)+3.)*.65+n3(dP*47.)*.35)*(1.-smoothstep(.22,.55,dP.y));
  {vec2 q=abs(dN.y)>.7?dP.xz:vec2(dP.z,dP.y);for(int i=0;i<3;i++){float a=.35+float(i)*1.05;vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q;vec2 g=vec2(r.x*1.7,r.y*24.),id=floor(g);float h=h3(vec3(id,float(i)+2.)),w=abs(fract(g.y)-.5);float on=step(.9,h)*smoothstep(0.,.25,fract(g.x))*smoothstep(1.,.6,fract(g.x));sc=max(sc,on*(1.-smoothstep(.015,.045,w)));}
   sc*=clamp(1.-length(vViewPosition)/14.,0.,1.);}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.63,.64),sc*.55);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.055,.018),vec3(.42,.15,.035),n3(dP*90.)),rs);metalnessFactor*=1.-rs;roughnessFactor=mix(roughnessFactor,.95,max(rs,sc*.4));`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float nr=clamp(1.-length(vViewPosition)/9.,0.,1.);vec3 c=floor(dP*650.);vec3 f=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5)-.5;normal=normalize(normal+f*.13*nr*(1.-gr));}`)
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-gr)*(1.-rs)*(1.-sc*.8);')};m.customProgramCacheKey=()=>'paint';return m};
// Melt-water on asphalt: puddles are smooth and dark, dry parts stay rough.
PBR.wet=m=>{m.defines={...m.defines,WET:1};m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);
  s.vertexShader='varying vec3 dW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  dW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  #else
  dW=(modelMatrix*vec4(position,1.)).xyz;
  #endif`);
  s.fragmentShader='varying vec3 dW;float wetK;\n'+PBR.GRIME+'\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  {float l=dot(diffuseColor.rgb,vec3(.33)),n=n3(vec3(dW.xz*.11,1.))*.6+n3(vec3(dW.xz*.42,7.))*.3+n3(vec3(dW.xz*1.7,3.))*.1;wetK=smoothstep(.36,.6,n)*(1.-smoothstep(.2,.42,l));
  roughnessFactor=mix(min(roughnessFactor,.72),.045,wetK);diffuseColor.rgb*=mix(1.,.5,wetK);}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  normal=normalize(mix(normal,normalize(vNormal),wetK*.93));`)};m.customProgramCacheKey=()=>'wet';return m};
// Lamps: moulded lens ribs and a hot centre instead of one flat glow.
PBR.lens=(m,rib)=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);PBR.local(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float a=abs(fract(dP.x*${rib}.)-.5)*2.,b=abs(fract(dP.y*${rib}.)-.5)*2.;totalEmissiveRadiance*=.35+.85*(1.-a*a)*(1.-b*b*.6);}`)};m.customProgramCacheKey=()=>'lens'+rib;return m};
// Soft wind: trees bend from the trunk up, each with its own phase. W.gust and W.wt are shared uniforms.
PBR.sway=m=>{m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.wt=W.wt;s.uniforms.gust=W.gust;s.vertexShader='uniform float wt,gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  {vec2 o=instanceMatrix[3].xz;float ph=o.x*.045+o.y*.03,h=position.y*.1,b=(gust*.34+.16*sin(wt*1.5+ph*4.)*(.35+gust)+.05*sin(wt*4.1+o.x+position.y*.8)*gust)*h*h;
  mat3 R=mat3(instanceMatrix);transformed+=transpose(R)*vec3(.92,0.,.4)*b/dot(R[0],R[0]);}
  #endif`)};m.customProgramCacheKey=()=>'sway';return m};
PBR.init=()=>{const T=tnoise;
  PBR.rock=PBR.detail(256,(x,y)=>Math.abs(T(x,y,5))+.6*Math.abs(T(x,y,13))+.3*T(x,y,40),(x,y,h)=>.6+h*.4,7);
  PBR.plank=PBR.detail(256,(x,y)=>{const p=y*4%1;return(p<.05||p>.95?-.5:0)+.18*Math.sin((y*4+T(x,y,4)*.25)*60)*.35+.2*T(x,y,60)},(x,y,h)=>.75+h*.4,3);
  PBR.cloth=PBR.detail(128,(x,y)=>.5*Math.sin(x*Math.PI*64)*Math.sin(y*Math.PI*64)+.6*T(x,y,6),()=>.85,1.6)};
