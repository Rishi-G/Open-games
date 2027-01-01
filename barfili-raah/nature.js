// Needle and leaf card trees, camera-following grass and crops, cloud banks.
// The grid-locked grass and clustered cloud puffs follow ideas from the MIT licensed "open-world-game" skill (AgentPlugins); the code here is this game's own.
W.wet={value:.3};W.fk={value:0};W.cover={value:0};W.rain={value:0};W.cloud={value:.25};
W.dirt={value:.35};W.dirtN={value:.5};W.frost={value:0};W.shopK={value:.8};W.gSun={value:new THREE.Color()};W.gAmb={value:new THREE.Color()};W.gGnd={value:new THREE.Color()};

// Atlas: left half a fir branch carrying snow, right half a spray of leaves; one corner is solid white for bark.
function foliageAtlas(){return AS.image('fol.webp',{keep:1024,clamp:1})}
class Cards{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  quad(P,uv,nr,cl){const k=this.p.length/3;P.forEach((v,i)=>{this.p.push(...v);const q=typeof nr==='function'?nr(v):nr;this.n.push(...q);this.u.push(...uv[i]);const g=cl[i];this.c.push(g[0],g[1],g[2])});this.i.push(k,k+1,k+2,k,k+2,k+3)}
  trunk(h,r0,r1,bend=0){const N=7,W0=[.505,.985];for(let i=0;i<N;i++){const a=i/N*6.2832,b=(i+1)/N*6.2832,f=(q,r,y)=>[Math.cos(q)*r+(y>0?bend:0),y,Math.sin(q)*r];this.quad([f(a,r0,-.4),f(b,r0,-.4),f(b,r1,h),f(a,r1,h)].reverse(),[W0,W0,W0,W0],v=>[Math.cos((a+b)/2),0,Math.sin((a+b)/2)],[[.16,.12,.09],[.16,.12,.09],[.1,.075,.055],[.1,.075,.055]])}}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
function pineCards(kind){const b=new Cards(),r=localRnd(kind?51:23),R1=(a,c)=>a+(c-a)*r(),H=kind?10.5:7.6,Rb=kind?1.95:2.35,L=TOUCH?7:11,M=TOUCH?6:8;b.trunk(H*.9,.2,.04);
  const wh=[0,3,6,1,4,7,2,5];for(let l=0;l<L;l++){for(let i=0;i<M;i++){const t=Math.min(1,(l+wh[i%8]/M*.92+R1(-.12,.12))/(L-.1)),y=H*(.12+.81*t),rad=Rb*Math.pow(1-Math.max(0,t),.82)+.28;const a=l*1.17+i/M*6.2832+R1(-.14,.14),q=rad*R1(.84,1.14),w=q*.68+.16,ca=Math.cos(a),sa=Math.sin(a),roll=R1(-.42,.42),y1=y-q*R1(.24,.5),P=(d,s,yy)=>[ca*d-sa*s,yy+s*roll,sa*d+ca*s],nr=v=>{const x=v[0],z=v[2],m=Math.hypot(x,z)||1,k=1/Math.hypot(1,.75);return[x/m*k,.75*k,z/m*k]},s0=.42+.2*t,s1=1.02;
      b.quad([P(.03,-w*.55,y+.1*q),P(.03,w*.55,y+.1*q),P(q,w,y1),P(q,-w,y1)],[[.005,.01],[.495,.01],[.495,.99],[.005,.99]],nr,[[s0,s0,s0],[s0,s0,s0],[s1,s1,s1],[s1,s1,s1]])}}
  for(const a of[0,1.05,2.1]){const c=Math.cos(a)*.42,s=Math.sin(a)*.42;b.quad([[-c,H*.86,-s],[c,H*.86,s],[c*.3,H*1.05,s*.3],[-c*.3,H*1.05,-s*.3]],[[.1,.3],[.4,.3],[.4,.99],[.1,.99]],[0,.8,.6],[[.9,.9,.9],[.9,.9,.9],[1.1,1.1,1.1],[1.1,1.1,1.1]])}return b.geo()}
function leafCards(big){const b=new Cards(),r=localRnd(big?77:88),R1=(a,c)=>a+(c-a)*r();if(big){b.trunk(3.4,.27,.13,.1);for(let i=0;i<4;i++){const a=i*1.57+.4,x=Math.cos(a)*1.4,z=Math.sin(a)*1.4;b.quad([[.08,2.5,0],[.2,2.5,.05],[x+.05,4.6,z],[x-.05,4.6,z]],[[.505,.985],[.505,.985],[.505,.985],[.505,.985]],[0,.5,.8],[[.12,.09,.06],[.12,.09,.06],[.1,.08,.05],[.1,.08,.05]])}}
  const n=big?(TOUCH?26:46):(TOUCH?6:9),cy=big?4.9:.55,rx=big?2:.75,ry=big?1.75:.5;for(let i=0;i<n;i++){const u=r()*2-1,a=i*2.4,q=Math.sqrt(1-u*u),d=.55+.5*r(),x=Math.cos(a)*q*rx*d,y=cy+u*ry*d,z=Math.sin(a)*q*rx*d,s=big?R1(.95,1.45):R1(.42,.7),yw=r()*6.3,ti=R1(-.7,.7),X=[Math.cos(yw)*s,0,Math.sin(yw)*s],Y=[-Math.sin(yw)*Math.sin(ti)*s,Math.cos(ti)*s,Math.cos(yw)*Math.sin(ti)*s],P=(e,f)=>[x+X[0]*e+Y[0]*f,y+X[1]*e+Y[1]*f,z+X[2]*e+Y[2]*f],sh=clamp(.62+.5*(y-cy)/ry,.4,1.15)*R1(.88,1.1);
    b.quad([P(-1,-1),P(1,-1),P(1,1),P(-1,1)],[[.52,.02],[.98,.02],[.98,.98],[.52,.98]],v=>{const e=[v[0],v[1]-cy+.35,v[2]],m=Math.hypot(...e)||1;return e.map(k=>k/m)},Array(4).fill([sh*(1+(i%3)*.07),sh,sh*.9]))}return b.geo()}

/* ---------- grass and crops ---------- */
// Tufts sit on a grid fixed to the world; the vertex shader reads the ground height, so only the visible patch exists.
function buildGrass(sc){const d=new Float32Array((N+1)*(N+1)*2);for(let k=0;k<HG.length;k++)d[k*2]=HG[k];
  // what grows is worked out for every second point; heights stay exact
  for(let j=0;j<=N;j+=2)for(let i=0;i<=N;i+=2){const k=gi(i,j),x=i*CELL-HALF,z=j*CELL-HALF;const gr=green(x,z);let m=0;if(DG[k]>10.5&&DG[k]<9000){if(gr>.4){const f=fieldCol(x,z);m=f[0]>.27&&DG[k]>13?2.9:.35+.6*sstep(.4,.8,gr)*(f[0]>f[1]?.35:1)}else if(HG[k]<150){const i0=Math.max(0,i-1),i1=Math.min(N,i+1),j0=Math.max(0,j-1),j1=Math.min(N,j+1),a=(HG[gi(i1,j)]-HG[gi(i0,j)])/(2*CELL),b=(HG[gi(i,j1)]-HG[gi(i,j0)])/(2*CELL);if(a*a+b*b<.38){const s=snowAt(x,z,HG[k],a,b,DG[k]);if(s<.3&&deepAt(x,z)<=0){const n=noise(x/105,z/105+20)+HG[k]*.0045;m=(n>.02?-1:1)*(DG[k]<16?.3:.62)*(1-s*2.4)*(1-.5*sstep(.25,.6,noise(x/46+9,z/46)))}}}}d[k*2+1]=m;if(i<N)d[k*2+3]=m;if(j<N){d[(k+N+1)*2+1]=m;if(i<N)d[(k+N+2)*2+1]=m}}
  const T=new THREE.DataTexture(d,N+1,N+1,THREE.RGFormat,THREE.FloatType);T.needsUpdate=true;
  const mk=(st,Rr,wide)=>{const p=[],h=[],ix=[],sd=[],nb=TOUCH?3:5;for(let b=0;b<nb;b++){const a=b*2.4+.3,ca=Math.cos(a),sa=Math.sin(a),k=p.length/3,L=.17+.09*(b%3),tl=1-.16*(b%3),r0=.02+.016*b;[[0,.026],[.45,.021],[1,0]].forEach(([y,w],i)=>{const o=r0+L*y*y;for(const e of i<2?[1,-1]:[0]){p.push(ca*o,y*tl,sa*o);sd.push(-sa*w*wide*e,ca*w*wide*e);h.push(y)}});ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)}
    const g=new THREE.InstancedBufferGeometry(),K=Math.floor(Rr/st),o=[];for(let z=-K;z<=K;z++)for(let x=-K;x<=K;x++)if(x*x+z*z<=K*K)o.push(x,z);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('bh',new THREE.Float32BufferAttribute(h,1));g.setAttribute('sd',new THREE.Float32BufferAttribute(sd,2));g.setIndex(ix);g.setAttribute('o',new THREE.InstancedBufferAttribute(new Float32Array(o),2));g.instanceCount=o.length/2;
    const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),T:{value:T},cc:{value:new THREE.Vector2()},wt:W.wt,gust:W.gust,gSun:W.gSun,gAmb:W.gAmb,gGnd:W.gGnd,cover:W.cover},vertexShader:`
      #include <fog_pars_vertex>
      attribute vec2 o,sd;attribute float bh;uniform sampler2D T;uniform vec2 cc;uniform float wt,gust;varying float vH;varying vec3 vC;
      float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec2 G(vec2 w){vec2 f=clamp((w+${HALF.toFixed(1)})/${CELL.toFixed(1)},0.,${(N-.01).toFixed(2)});ivec2 i=ivec2(f);vec2 t=f-vec2(i);vec2 a=texelFetch(T,i,0).rg,b=texelFetch(T,i+ivec2(1,0),0).rg,c=texelFetch(T,i+ivec2(0,1),0).rg,d=texelFetch(T,i+ivec2(1,1),0).rg;float y=t.x+t.y<1.?a.x+(b.x-a.x)*t.x+(c.x-a.x)*t.y:d.x+(c.x-d.x)*(1.-t.x)+(b.x-d.x)*(1.-t.y);return vec2(y,mix(mix(a.y,b.y,t.x),mix(c.y,d.y,t.x),t.y));}
      void main(){vec2 cell=floor(cc/${st.toFixed(3)})+o;float a=h1(cell),b=h1(cell+17.),c=h1(cell-9.);vec2 w=(cell+vec2(a,b))*${st.toFixed(3)};vec2 g=G(w);float dn=abs(g.y),wheat=step(1.6,g.y),dry=step(g.y,-.01);if(wheat>.5)dn=1.;
        float ds=length(w-cc),f=1.-smoothstep(${(Rr*.6).toFixed(1)},${Rr.toFixed(1)},ds);if(dn<.05||step(c,dn)*f<.02){gl_Position=vec4(0.,0.,2.,1.);return;}
        float H=mix(mix(.2+.32*b*b,.2+.34*b*b,dry),.72+.25*b,wheat)*f,an=a*6.283;vec3 p=position;p.xz*=1.+dry*.7;p.xz+=sd*(1.-.62*dry);p.xz*=(.7+.6*c)*clamp(H*2.1,.45,1.25);p.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*p.xz;p.y*=H;
        float gs=sin(dot(w,vec2(.19,.12))-wt*2.1)*.5+.5;p.xz+=vec2(.85,.4)*(.12+.55*gs*gust+.05*sin(wt*3.+a*20.))*bh*bh*H;
        vH=bh;vec3 gr=mix(vec3(.10,.19,.045),vec3(.24,.33,.09),b);vC=mix(mix(gr,mix(vec3(.34,.25,.12),vec3(.5,.41,.24),b),dry),mix(vec3(.55,.4,.13),vec3(.68,.52,.2),b),wheat)*(.8+.35*gs);
        vec4 mvPosition=viewMatrix*vec4(w.x+p.x,g.x+p.y-.02,w.y+p.z,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 gSun,gAmb,gGnd;uniform float cover;varying float vH;varying vec3 vC;
      void main(){vec3 c=mix(vC,vec3(.8,.85,.9),cover*smoothstep(.0,.5,vH)*.96)*mix(.38,1.12,vH);gl_FragColor=vec4(c*(gSun*(.5+.5*vH)+mix(gGnd,gAmb,vH)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
    m.uniforms.sunD=W.sunD;m.uniforms.sunK=W.sunK;const o2=new THREE.Mesh(g,m);o2.frustumCulled=false;o2.receiveShadow=false;sc.add(o2);return o2};
  W.grass=TOUCH?[mk(.5,17,1.5)]:[mk(.3,24,1.1),mk(.95,62,3.2)]}

/* ---------- clouds ---------- */
function buildClouds(sc){const S=128,t=new THREE.CanvasTexture(cv(S,S,c=>{const d=c.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=(x/S-.5)*2,v=(y/S-.5)*2.15,q=Math.hypot(u,v),n=noise(x*.05,y*.05)*.5+noise(x*.11+7,y*.11)*.27+noise(x*.24,y*.24+3)*.14+.5,a=clamp((1-q)*1.55+(n-.55)*1.5,0,1),k=(y*S+x)*4;d.data[k]=d.data[k+1]=d.data[k+2]=255;d.data[k+3]=Math.pow(a,1.45)*200*clamp((1-q)*5,0,1)}c.putImageData(d,0,0)})),r=localRnd(404),q=[],cn=[];
  for(let k=0;k<(TOUCH?26:46);k++){const a=r()*6.2832,D=900+r()*520,s=95+r()*130,cx=Math.cos(a)*D,cz=Math.sin(a)*D,cy=330+r()*260,n=11+(r()*(TOUCH?6:12)|0),rank=r();for(let i=0;i<n;i++){const u=r()*2-1,v=r(),oy=Math.pow(v,1.5)*s*.8*(1-Math.abs(u)*.6);q.push(cx-Math.sin(a)*u*s*1.5,cy+oy,cz+Math.cos(a)*u*s*1.5,s*(.85+r()*.55)*(1-Math.abs(u)*.35));cn.push(oy/(s*.8),rank)}}
  const b=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);g.setAttribute('q',new THREE.InstancedBufferAttribute(new Float32Array(q),4));g.setAttribute('k',new THREE.InstancedBufferAttribute(new Float32Array(cn),2));g.instanceCount=q.length/4;
  const U=W.sky.uniforms,m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{M:{value:t},top:U.top,hor:U.hor,night:U.night,sunD:W.sunD,sunK:W.sunK,cloud:W.cloud,fk:W.fk,wt:W.wt},vertexShader:`attribute vec4 q;attribute vec2 k;uniform float wt,cloud,fk;uniform vec3 sunD;varying vec2 u;varying float l,a,sg;
    void main(){u=uv;float t=wt*.0016;vec3 c=q.xyz;c.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*c.xz;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),P=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 w=c+(R*position.x*1.25+P*position.y)*q.w;l=clamp(k.x*.95+.12+position.y*.35,0.,1.);a=smoothstep(k.y-.12,k.y+.12,cloud*1.25)*smoothstep(130.,300.,w.y)*(1.-.62*smoothstep(.6,1.,cloud))*(1.-fk);sg=pow(max(dot(normalize(c),sunD),0.),6.);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*w,1.);gl_Position.z=gl_Position.w*.9999;}`,
    fragmentShader:`uniform sampler2D M;uniform vec3 top,hor;uniform float night,cloud,sunK;varying vec2 u;varying float l,a,sg;void main(){float d=texture2D(M,u).a*a;if(d<.006)discard;float dk=smoothstep(.55,1.,cloud);vec3 sh=mix(hor*.72,top*.75+hor*.2,.45)*(1.-.04*dk),lt=mix(vec3(1.),hor,.25+.6*dk)*(1.-night*.86)+hor*.08;vec3 c=mix(sh,lt,l);c+=vec3(.5,.26,.08)*sg*sunK*(1.-night)*(.4+.6*l);gl_FragColor=vec4(c,min(1.,d*1.25));}`});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-9;sc.add(o);W.cloudM=o}
