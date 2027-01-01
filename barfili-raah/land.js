// Spring in the mountains: meadows, earth, rock and the last snow of winter, blended per pixel from photographs.
const SNOWL=110,LAND={f:1};
// How much snow still lies here, 0..1. dx, dz: slope of the ground, d: distance to the nearest road.
// Peaks are white, shaded slopes and hollows keep patches, sunny meadows and road sides are clear.
function snowAt(x,z,h,dx,dz,d){const gr=green(x,z);if(gr>.9)return 0;const l=Math.hypot(dx,1,dz),ny=1/l,sd=dz/l,p=noise(x/33+40,z/33)*.65+noise(x/12,z/12+9)*.3,big=noise(x/190+3,z/190+11);
  const cap=sstep(-26,34,h-SNOWL+big*30+sd*60+p*34)*sstep(.48,.7,ny),low=h<14?0:sstep(.34,.54,p+big*.42+sd*.9-.14+(h-30)*.0024)*.9*sstep(.7,.86,ny)*sstep(8,15,d);return Math.max(cap,low)*(1-clamp(gr*1.4,0,1))}
const slopeAt=(x,z)=>[(sample(HG,x+4,z)-sample(HG,x-4,z))/8,(sample(HG,x,z+4)-sample(HG,x,z-4))/8];
const snowHere=(x,z)=>{const[a,b]=slopeAt(x,z);return snowAt(x,z,sample(HG,x,z),a,b,sample(DG,x,z))};
// Ground colour and what covers it: writes linear colour to c and snow, rock, bare earth to w
const LC={a:[.105,.155,.042],b:[.215,.2,.078],m:[.16,.145,.066]};
LAND.cover=(x,z,h,dx,dz,d,c,co,w,wo)=>{const l=Math.hypot(dx,1,dz),ny=1/l,q=noise(x/17,z/17),n1=noise(x/105,z/105+20),gr=green(x,z),t=clamp(.34+n1*.75+h*.0035-forest(x,z)*.15,0,1),u=clamp(q*.7+.35,0,1);for(let k=0;k<3;k++)c[co+k]=lerp(lerp(LC.a[k],LC.b[k],t),LC.m[k],u*.55)*(1+q*.14);
  let e=sstep(.38,.62,noise(x/46+9,z/46)+q*.25)*.75;if(d<12)e=Math.max(e,.66*(1-sstep(6.5,12,d)));if(gr>.01){const f=fieldCol(x,z),k=sstep(.25,.7,gr+q*.3);for(let i=0;i<3;i++)c[co+i]=lerp(c[co+i],f[i]*(.86+q*.3)*1.1,k);e*=1-k}
  const rock=Math.max(sstep(.86,.71,ny+q*.09),sstep(.3,.6,noise(x/58+7,z/58)+q*.2)*sstep(45,120,h)*.75);w[wo]=snowAt(x,z,h,dx,dz,d)*255;w[wo+1]=rock*255;w[wo+2]=e*255;w[wo+3]=gr*255};
LAND.mat=()=>{const g=AS.image('ggd.webp',{keep:1024}),gn=AS.image('ggn.webp',{srgb:false}),r=AS.image('rkd.webp',{keep:1024}),rn=AS.image('rkn.webp',{srgb:false}),sn=AS.image('snn.webp',{srgb:false}),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.62});
  m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);Object.assign(s.uniforms,{gT:{value:g},gN:{value:gn},rT:{value:r},rN:{value:rn},sN:{value:sn},ice:W.ice});RUT.uni(s);
    s.vertexShader='attribute vec4 gw;varying vec3 dP,dN;varying vec4 vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndP=(modelMatrix*vec4(position,1.)).xyz;dN=normal;vG=gw;');
    s.fragmentShader='varying vec3 dP,dN;varying vec4 vG;uniform sampler2D gT,gN,rT,rN,sN;uniform float cover,wet,ice;float skK,rkK,icK,ruK;vec3 rkN;vec2 rkU;float rkS;\n'+PBR.GRIME+'\n'+RUT.glsl+'\n'+s.fragmentShader.replace('#include <color_fragment>',`vec2 w=dP.xz;vec3 nn=normalize(dN);
  vec3 a=texture2D(gT,w*.23).rgb,b=texture2D(gT,mat2(.8,.6,-.6,.8)*w*.029).rgb;float la=dot(a,vec3(.3,.59,.11))*4.05,lb=dot(b,vec3(.3,.59,.11))*4.05;
  vec3 alb=mix(vec3(la),a*vec3(3.13,4.24,8.2),.6)*(.45+.55*lb)*vColor;alb=mix(alb,vec3(la*(.5+.5*lb))*vec3(.155,.108,.066),smoothstep(.34,.66,vG.z+(lb-1.)*.45));
  rkS=smoothstep(.45,.72,max(abs(nn.x),abs(nn.z)));rkU=rkS>.5?(abs(nn.x)>abs(nn.z)?dP.zy:dP.xy):w;rkN=vec3(0.,0.,1.);
  rkK=smoothstep(.3,.6,vG.y+(lb-1.)*.28+(la-1.)*.1);
  // bare rock: laid on from three sides, in two placements that take turns, so it neither stretches nor repeats
  vec3 gx=dFdx(dP),gy=dFdy(dP);if(rkK>.01){vec3 t3=pow(abs(nn),vec3(5.));t3/=t3.x+t3.y+t3.z;vec3 r=vec3(0.);float tw=0.;const float A=.0173;
   if(t3.x>.08){r+=t3.x*textureGrad(rT,dP.zy*A,gx.zy*A,gy.zy*A).rgb;tw+=t3.x;}if(t3.z>.08){r+=t3.z*textureGrad(rT,dP.xy*A+.41,gx.xy*A,gy.xy*A).rgb;tw+=t3.z;}if(t3.y>.08){r+=t3.y*textureGrad(rT,dP.xz*A+.73,gx.xz*A,gy.xz*A).rgb;tw+=t3.y;}r/=tw;
   vec2 u=rkU,ux=rkS>.5?(abs(nn.x)>abs(nn.z)?gx.zy:gx.xy):gx.xz,uy=rkS>.5?(abs(nn.x)>abs(nn.z)?gy.zy:gy.xy):gy.xz;mat2 q=mat2(.6,.8,-.8,.6);
   r=mix(r,textureGrad(rT,q*u*.0269+.19,q*ux*.0269,q*uy*.0269).rgb,smoothstep(.3,.7,n3(dP*.021)));r=mix(r,textureGrad(rT,q*u*.071,q*ux*.071,q*uy*.071).rgb,.38)*(.6+.42*lb);
   rkN=textureGrad(rN,u*.0345,ux*.0345,uy*.0345).xyz*2.-1.;r=mix(vec3(dot(r,vec3(.36,.36,.3))),r,.42)*vec3(1.62,1.62,1.72);alb=mix(alb,r,rkK);}
  skK=smoothstep(.38,.56,vG.x+((lb-1.)*.42+(la-1.)*.13)*smoothstep(.06,.4,vG.x)-rkK*(1.-nn.y)*.5);skK=max(skK,cover*smoothstep(.6,.85,nn.y)*smoothstep(.0,.3,cover+la*.2-.2));// rain soaks into grass and earth
  alb*=1.-wet*.36*(1.-skK);
  // old snow freezes into a glassy crust in places; wheels press it down to a dull blue-grey
  ruK=skK>.02?rut(w)*skK:0.;icK=skK*smoothstep(.5,.72,n3(vec3(w*.09,3.))*.62+n3(vec3(w*.6,8.))*.3+.1*la)*(.45+.55*ice)*(1.-cover*.6)*(1.-ruK);
  vec3 sc=vec3(.76,.81,.88)*(.9+.1*la)*(.86+.2*n3(vec3(w.x*.045,1.,w.y*.13))+.1*n3(vec3(w*.9,4.))-.05);sc=mix(sc,vec3(.5,.62,.74)*(.8+.25*la),icK*.7);sc=mix(sc,vec3(.47,.52,.6),ruK*.85);alb=mix(alb,sc,skK*(1.-ruK*.12));diffuseColor.rgb=alb;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness,.62,wet*(.5+.5*rkK)),.74,skK);roughnessFactor=mix(roughnessFactor,.24,icK);')
    .replace('#include <normal_fragment_maps>',`{vec3 t=texture2D(gN,w*.23).xyz*2.-1.,q=rkN;t.xy*=.85*(1.-skK*.75)*(1.-rkK);q.xy*=1.3*rkK*(1.-skK*.6);vec3 n=nn+vec3(t.x,0.,t.y)+(rkS>.5?(abs(nn.x)>abs(nn.z)?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.)):vec3(q.x,0.,q.y));if(skK>.02){vec3 k=texture2D(sN,w*.31).xyz*2.-1.;n+=vec3(k.x,0.,-k.y)*.95*skK*(1.-icK*.6);{vec2 k2=texture2D(sN,w*.047+.3).xy*2.-1.;n+=vec3(k2.x,0.,-k2.y)*.5*skK;}if(ruK>.004||cover>.01){float a=rut(w),e=.12;n+=vec3(rut(w+vec2(e,0.))-a,0.,rut(w+vec2(0.,e))-a)*2.1*skK;}}
   normal=normalize(mat3(viewMatrix)*n);}
  // single grains that catch the sun
  float spK=0.;if(skK>.3){float dd=length(vViewPosition);if(dd<26.){vec3 g=floor(dP*38.);float h=h3(g+.5);vec3 a=normalize(vec3(h3(g+1.7),h3(g+4.1)+.35,h3(g+9.3))-vec3(.5,0.,.5)),v=normalize(cameraPosition-dP);spK=step(.86,h)*smoothstep(.978,.995,dot(a,normalize(v+normalize(vec3(sunD.x,max(sunD.y,.1),sunD.z)))))*skK*(1.-smoothstep(8.,26.,dd));}}`)
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.97,.9)*spK*2.4*sunK*(1.-cover*.5);')};
  m.customProgramCacheKey=()=>'land';return m};

/* ---------- mountains beyond the streamed ground ---------- */
// One coarse sheet for the whole map and a belt outside it. It sinks away under the detailed tiles near the player.
LAND.out=(x,z)=>{const M=Math.max(Math.abs(x),Math.abs(z))-HALF;if(M<=0){const q=26;return Math.min(sample(HG,x,z),(sample(HG,x-q,z)+sample(HG,x+q,z)+sample(HG,x,z-q)+sample(HG,x,z+q))/4)}const e=sample(HG,clamp(x,-HALF,HALF),clamp(z,-HALF,HALF)),r=1-Math.abs(noise(x/760+5,z/760)),s=1-Math.abs(noise(x/260,z/260+4)),k=sstep(0,700,M);return e*(1-k)+(90+r*r*r*330+s*s*60)*k};
LAND.far=sc=>{const ST=80,E=Math.ceil((HALF+1680)/ST)*ST,n=E*2/ST,w=n+1,H=new Float32Array(w*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++)H[j*w+i]=LAND.out(i*ST-E,j*ST-E);const at=(i,j)=>H[clamp(j,0,n)*w+clamp(i,0,n)];
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.62}),t=AS.image('rkd.webp',{keep:1024}),R={value:STREAM.R};LAND.fR=R;m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.rT={value:t};s.uniforms.fR=R;s.vertexShader='uniform float fR;varying vec2 fW;varying float fD;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;{float d=distance(position.xz,cameraPosition.xz);fW=position.xz;fD=d;transformed.y-=90.*(1.-smoothstep(fR-330.,fR-20.,d))+3.;}');
    s.fragmentShader='uniform float fR,cover;varying vec2 fW;varying float fD;uniform sampler2D rT;\n'+s.fragmentShader.replace('#include <color_fragment>','if(fD<fR-300.)discard;float q=dot(texture2D(rT,fW*.0061).rgb,vec3(.33))*9.;diffuseColor.rgb*=vColor*(.62+.38*q);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.81,.88)*(.7+.3*q),cover*smoothstep(.15,.5,cover+q*.25-.2)*.92);')};m.customProgramCacheKey=()=>'farland';
  const K=33,cc=[0,0,0],ww=[0,0,0,0];for(let cj=0;cj<n;cj+=K)for(let ci=0;ci<n;ci+=K){const a=Math.min(K,n-ci),b=Math.min(K,n-cj),p=[],nr=[],c=[],ix=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const I=ci+i,J=cj+j,x=I*ST-E,z=J*ST-E,dx=(at(I+1,J)-at(I-1,J))/(2*ST),dz=(at(I,J+1)-at(I,J-1))/(2*ST),l=Math.hypot(dx,1,dz),h=at(I,J);p.push(x,h,z);nr.push(-dx/l,1/l,-dz/l);LAND.cover(x,z,h,dx*1.5,dz*1.5,99,cc,0,ww,0);const sk=sstep(.2,.7,ww[0]/255),rk=sstep(.25,.7,ww[1]/255);c.push(...[[.2,.78],[.165,.82],[.115,.88]].map(([r,s],k)=>lerp(lerp(cc[k],[.175,.165,.145][k],rk),s,sk)))}
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){const q=j*(a+1)+i;ix.push(q,q+a+1,q+1,q+1,q+a+1,q+a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeBoundingSphere();const o=new THREE.Mesh(g,m);sc.add(o);W.small.push(o);if(W.still)W.still(o);(LAND.sheets||(LAND.sheets=[])).push(o)}};

/* ---------- open water ---------- */
// Lakes mirror the scene above them (a second camera under the surface), broken by two crossing trains of ripples and by rain.
LAND.water=(sc,nm)=>{const m=LAND.wm=new THREE.MeshStandardMaterial({color:0x0d2c33,roughness:.05,metalness:0,envMapIntensity:1.35,transparent:true,opacity:.95});m.defines={...m.defines,WET:1,WATER:1};
  m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.wN={value:nm};s.uniforms.gust=W.gust;s.vertexShader='varying vec3 dW;varying float sh;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndW=(modelMatrix*vec4(position,1.)).xyz;sh=uv.x;');
    s.fragmentShader='varying vec3 dW;varying float sh;uniform sampler2D wN;uniform float rain,wt,gust;\n'+PBR.GRIME+'\n'+PBR.RING+'\n'+s.fragmentShader.replace('#include <map_fragment>',`// shallow water at the shore lets the bed through
      diffuseColor.rgb=mix(vec3(.02,.1,.1),diffuseColor.rgb,smoothstep(.0,.5,sh));diffuseColor.a=mix(.55,opacity,smoothstep(0.,.35,sh));`)
    .replace('#include <normal_fragment_maps>',`{vec2 p=dW.xz;float d=length(vViewPosition),f=1.-smoothstep(30.,420.,d)*.8;vec2 a=texture2D(wN,p*.041+vec2(wt*.011,wt*.007)).xy-.5,b=texture2D(wN,p*.097+vec2(-wt*.017,wt*.012)).xy-.5,c=texture2D(wN,p*.013+vec2(wt*.003,-wt*.004)).xy-.5;
      vec2 n=(a*.9+b*.7+c*.8)*(.05+.11*gust+.12*rain)*f;if(rain>.02&&d<46.)n+=rings(p)*.4*(1.-smoothstep(16.,46.,d));normal=normalize(mat3(viewMatrix)*normalize(vec3(n.x,1.,n.y)));}`)};m.customProgramCacheKey=()=>'water';
  for(const L of LAKES){if(!L.w)continue;const g=new THREE.RingGeometry(.01,1,72,10);g.rotateX(-Math.PI/2);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++){const q=Math.hypot(p.getX(i),p.getZ(i));p.setXYZ(i,p.getX(i)*(L.r+12),0,p.getZ(i)*(L.r+12));u.setXY(i,clamp((L.y-sample(HG,L.x+p.getX(i),L.z+p.getZ(i)))/3.2,0,1),q)}g.computeBoundingSphere();const q=new THREE.Mesh(g,m);q.position.set(L.x,L.y,L.z);q.receiveShadow=true;sc.add(q);L.o=q;W.chunks.push({o:q,x:L.x,z:L.z,far:1500+L.r})}};
// The frozen lake: clear black ice with cracks that lie below the surface, frost on top and hard-frozen snow along the shore.
LAND.ice=()=>{const C=AS.image('icd.webp',{keep:1024}),H=AS.image('ich.jpg',{srgb:false}),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.08,metalness:0,envMapIntensity:1.2});m.defines={...m.defines,WET:1,WATER:1};
  m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);RUT.uni(s);Object.assign(s.uniforms,{iC:{value:C},iH:{value:H}});s.vertexShader='varying vec3 dW;varying float sh;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndW=(modelMatrix*vec4(position,1.)).xyz;sh=uv.y;');
    s.fragmentShader='varying vec3 dW;varying float sh;uniform sampler2D iC,iH;uniform float cover,rain,wt;float frK;vec3 iF;\n'+PBR.GRIME+'\n'+PBR.RING+'\n'+RUT.glsl+'\n'+s.fragmentShader.replace('#include <map_fragment>',`{vec2 p=dW.xz;vec3 V=normalize(cameraPosition-dW);
      // the view bends into the ice and meets cracks 10 and 45 cm down
      vec2 o=-V.xz/max(V.y,.12)*.75;o*=min(1.,2.2/max(length(o),.01));iF=texture2D(iH,p*.105).rgb;vec3 c0=texture2D(iC,p*.105).rgb,c1=texture2D(iC,(p+o*.1)*.19+.37).rgb,c2=texture2D(iC,(p+o*.45)*.061+.71).rgb;
      vec3 c=vec3(.012,.045,.06)+c2*vec3(.35,.55,.62)*.5+c1*vec3(.55,.75,.85)*.42;c=mix(c,c0*1.25+.03,.3+.4*iF.g);
      float n=n3(vec3(p*.05,2.))*.55+n3(vec3(p*.21,6.))*.3+n3(vec3(p*1.3,4.))*.15;frK=smoothstep(.52,.74,n+cover*.75+smoothstep(.72,1.,sh)*.55);float r=rut(p);frK*=1.-r*.55;
      c=mix(c,vec3(.72,.8,.88)*(.85+.15*iF.b),frK*.92);diffuseColor.rgb=c;}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.045+.3*iF.g*iF.g,.82,frK);')
    .replace('#include <normal_fragment_maps>',`{vec2 p=dW.xz;vec2 a=vec2(texture2D(iH,p*.105+vec2(.004,0.)).r,texture2D(iH,p*.105+vec2(0.,.004)).r)-iF.r;vec2 n=-a*.22*(1.-smoothstep(14.,60.,length(vViewPosition)));if(frK>.05)n+=(vec2(h3(vec3(floor(p*26.),1.)),h3(vec3(floor(p*26.),2.)))-.5)*.16*frK;if(rain>.02)n+=rings(p)*.25*(1.-smoothstep(8.,30.,length(vViewPosition)));normal=normalize(mat3(viewMatrix)*normalize(vec3(n.x,1.,n.y)));}`)};m.customProgramCacheKey=()=>'ice';return m};
// depth of open water, 0 on land
const deepAt=(x,z)=>{for(const L of LAKES)if(L.w&&Math.abs(x-L.x)<L.r&&Math.abs(z-L.z)<L.r&&Math.hypot(x-L.x,z-L.z)<L.r)return Math.max(0,L.y-sample(HG,x,z));return 0};
