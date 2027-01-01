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
LAND.mat=()=>{const g=AS.image('ggd.webp',{keep:1024}),gn=AS.image('ggn.webp',{srgb:false}),r=AS.image('rkd.webp',{keep:1024}),rn=AS.image('rkn.webp',{srgb:false}),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.62});
  m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);Object.assign(s.uniforms,{gT:{value:g},gN:{value:gn},rT:{value:r},rN:{value:rn}});
    s.vertexShader='attribute vec4 gw;varying vec3 dP,dN;varying vec4 vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndP=(modelMatrix*vec4(position,1.)).xyz;dN=normal;vG=gw;');
    s.fragmentShader='varying vec3 dP,dN;varying vec4 vG;uniform sampler2D gT,gN,rT,rN;uniform float cover,wet;float skK,rkK;vec2 rkU;float rkS;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec2 w=dP.xz;vec3 nn=normalize(dN);
  vec3 a=texture2D(gT,w*.23).rgb,b=texture2D(gT,mat2(.8,.6,-.6,.8)*w*.029).rgb;float la=dot(a,vec3(.3,.59,.11))*4.05,lb=dot(b,vec3(.3,.59,.11))*4.05;
  vec3 alb=mix(vec3(la),a*vec3(3.13,4.24,8.2),.6)*(.45+.55*lb)*vColor;alb=mix(alb,vec3(la*(.5+.5*lb))*vec3(.155,.108,.066),smoothstep(.34,.66,vG.z+(lb-1.)*.45));
  rkS=smoothstep(.45,.72,max(abs(nn.x),abs(nn.z)));rkU=rkS>.5?(abs(nn.x)>abs(nn.z)?dP.zy:dP.xy):w;vec2 r2u=mat2(.6,.8,-.8,.6)*rkU;vec3 r=mix(texture2D(rT,rkU*.0173).rgb,texture2D(rT,r2u*.071).rgb,.42)*(.6+.42*lb);r=mix(vec3(dot(r,vec3(.36,.36,.3))),r,.42)*vec3(1.62,1.62,1.72);
  rkK=smoothstep(.3,.6,vG.y+(lb-1.)*.28+(la-1.)*.1);alb=mix(alb,r,rkK);
  skK=smoothstep(.38,.56,vG.x+((lb-1.)*.42+(la-1.)*.13)*smoothstep(.06,.4,vG.x)-rkK*(1.-nn.y)*.5);skK=max(skK,cover*smoothstep(.6,.85,nn.y)*smoothstep(.0,.3,cover+la*.2-.2));alb=mix(alb,vec3(.76,.81,.88)*(.93+.07*la),skK);diffuseColor.rgb=alb;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.72,skK);')
    .replace('#include <normal_fragment_maps>',`{vec3 t=texture2D(gN,w*.23).xyz*2.-1.,q=texture2D(rN,rkU*.0345).xyz*2.-1.;t.xy*=.85*(1.-skK*.75)*(1.-rkK);q.xy*=1.3*rkK*(1.-skK*.6);vec3 n=nn+vec3(t.x,0.,t.y)+(rkS>.5?(abs(nn.x)>abs(nn.z)?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.)):vec3(q.x,0.,q.y));normal=normalize(mat3(viewMatrix)*n);}`)};
  m.customProgramCacheKey=()=>'land';return m};

/* ---------- mountains beyond the streamed ground ---------- */
// One coarse sheet for the whole map and a belt outside it. It sinks away under the detailed tiles near the player.
LAND.out=(x,z)=>{const M=Math.max(Math.abs(x),Math.abs(z))-HALF;if(M<=0){const q=26;return Math.min(sample(HG,x,z),(sample(HG,x-q,z)+sample(HG,x+q,z)+sample(HG,x,z-q)+sample(HG,x,z+q))/4)}const e=sample(HG,clamp(x,-HALF,HALF),clamp(z,-HALF,HALF)),r=1-Math.abs(noise(x/760+5,z/760)),s=1-Math.abs(noise(x/260,z/260+4)),k=sstep(0,700,M);return e*(1-k)+(90+r*r*r*330+s*s*60)*k};
LAND.far=sc=>{const ST=80,E=Math.ceil((HALF+1680)/ST)*ST,n=E*2/ST,w=n+1,H=new Float32Array(w*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++)H[j*w+i]=LAND.out(i*ST-E,j*ST-E);const at=(i,j)=>H[clamp(j,0,n)*w+clamp(i,0,n)];
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.62}),t=AS.image('rkd.webp',{keep:1024}),R={value:STREAM.R};LAND.fR=R;m.onBeforeCompile=s=>{s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s);s.uniforms.rT={value:t};s.uniforms.fR=R;s.vertexShader='uniform float fR;varying vec2 fW;varying float fD;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;{float d=distance(position.xz,cameraPosition.xz);fW=position.xz;fD=d;transformed.y-=90.*(1.-smoothstep(fR-330.,fR-20.,d))+3.;}');
    s.fragmentShader='uniform float fR;varying vec2 fW;varying float fD;uniform sampler2D rT;\n'+s.fragmentShader.replace('#include <color_fragment>','if(fD<fR-300.)discard;float q=dot(texture2D(rT,fW*.0061).rgb,vec3(.33))*9.;diffuseColor.rgb*=vColor*(.62+.38*q);')};m.customProgramCacheKey=()=>'farland';
  const K=33,cc=[0,0,0],ww=[0,0,0,0];for(let cj=0;cj<n;cj+=K)for(let ci=0;ci<n;ci+=K){const a=Math.min(K,n-ci),b=Math.min(K,n-cj),p=[],nr=[],c=[],ix=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const I=ci+i,J=cj+j,x=I*ST-E,z=J*ST-E,dx=(at(I+1,J)-at(I-1,J))/(2*ST),dz=(at(I,J+1)-at(I,J-1))/(2*ST),l=Math.hypot(dx,1,dz),h=at(I,J);p.push(x,h,z);nr.push(-dx/l,1/l,-dz/l);LAND.cover(x,z,h,dx*1.5,dz*1.5,99,cc,0,ww,0);const sk=sstep(.2,.7,ww[0]/255),rk=sstep(.25,.7,ww[1]/255);c.push(...[[.2,.78],[.165,.82],[.115,.88]].map(([r,s],k)=>lerp(lerp(cc[k],[.175,.165,.145][k],rk),s,sk)))}
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){const q=j*(a+1)+i;ix.push(q,q+a+1,q+1,q+1,q+a+1,q+a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeBoundingSphere();const o=new THREE.Mesh(g,m);sc.add(o);W.small.push(o);if(W.still)W.still(o);(LAND.sheets||(LAND.sheets=[])).push(o)}};

/* ---------- open water ---------- */
LAND.water=(sc,nm)=>{const o=nm.clone();o.needsUpdate=true;o.repeat.set(1,1);const m=LAND.wm=new THREE.MeshStandardMaterial({color:0x123a40,roughness:.07,metalness:0,normalMap:o,normalScale:new THREE.Vector2(.16,.16),envMapIntensity:1.5,transparent:true,opacity:.93});for(const L of LAKES){if(!L.w)continue;const g=new THREE.CircleGeometry(L.r+12,72);g.rotateX(-Math.PI/2);const u=g.attributes.uv,k=L.r/7;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*k,u.getY(i)*k);const q=new THREE.Mesh(g,m);q.position.set(L.x,L.y,L.z);q.receiveShadow=true;sc.add(q);W.chunks.push({o:q,x:L.x,z:L.z,far:1500+L.r})}};
// depth of open water, 0 on land
const deepAt=(x,z)=>{for(const L of LAKES)if(L.w&&Math.abs(x-L.x)<L.r&&Math.abs(z-L.z)<L.r&&Math.hypot(x-L.x,z-L.z)<L.r)return Math.max(0,L.y-sample(HG,x,z));return 0};
