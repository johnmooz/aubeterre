// Chaîne d'image : occlusion ambiante, halos, rayons de soleil, étalonnage. Une seule passe de scène.
import * as THREE from 'three';import {G} from './base.js';
// courbe de lumière neutre : garde des couleurs vives sans brûler les blancs (sert aussi à l'affichage direct et au casque)
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 Neutre(vec3 c){c*=toneMappingExposure;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}\nvec3 CustomToneMapping( vec3 color ) { return Neutre(color); }`);
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3));geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,2,0,0,2,0],2));
const quad=new THREE.Mesh(geo);quad.frustumCulled=false;
const mat=(uniforms,fragmentShader,o={})=>new THREE.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,...o});
const T=()=>({value:null}),V=()=>({value:new THREE.Vector2()});
export class Image3D{
  constructor(r){this.r=r;this.W=this.H=0;this.n=-1;
    // halo : descente en 13 points puis remontée douce, sur 4 à 6 étages
    this.pre=mat({t:T(),s:V(),p:{value:0}},`varying vec2 u;uniform sampler2D t;uniform vec2 s;uniform float p;vec3 P(vec2 o){vec3 c=min(texture2D(t,u+o*s).rgb,vec3(24.));if(p>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.85,2.2,l)/(1.+l*.12);}return c;}
      vec4 K(vec3 a,vec3 b,vec3 c,vec3 d,float w){vec3 m=(a+b+c+d)*.25;float k=p>.5?w/(1.+max(m.r,max(m.g,m.b))):w;return vec4(m*k,k);}
      void main(){vec3 a=P(vec2(-2.,2.)),b=P(vec2(0.,2.)),c=P(vec2(2.,2.)),d=P(vec2(-2.,0.)),e=P(vec2(0.)),f=P(vec2(2.,0.)),g=P(vec2(-2.,-2.)),h=P(vec2(0.,-2.)),i=P(vec2(2.,-2.)),j=P(vec2(-1.,1.)),k=P(vec2(1.,1.)),l=P(vec2(-1.,-1.)),m=P(vec2(1.,-1.));
      vec4 r=K(j,k,l,m,.5)+K(a,b,d,e,.125)+K(b,c,e,f,.125)+K(d,e,g,h,.125)+K(e,f,h,i,.125);gl_FragColor=vec4(r.rgb/r.a,1.);}`);
    this.mont=mat({t:T(),b:T(),s:V(),k:{value:.8}},`varying vec2 u;uniform sampler2D t,b;uniform vec2 s;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(s.x,0.)).rgb+texture2D(t,u-vec2(s.x,0.)).rgb+texture2D(t,u+vec2(0.,s.y)).rgb+texture2D(t,u-vec2(0.,s.y)).rgb)*2.;c+=texture2D(t,u+s).rgb+texture2D(t,u-s).rgb+texture2D(t,u+vec2(s.x,-s.y)).rgb+texture2D(t,u+vec2(-s.x,s.y)).rgb;gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.);}`);
    // mémoire pour les reflets de l'image suivante : couleur, et distance dans l'alpha
    this.mem=mat({t:T(),z:T(),n:V()},`varying vec2 u;uniform sampler2D t,z;uniform vec2 n;void main(){float d=texture2D(z,u).r;gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(20.)),d>.99999?30000.:n.x*n.y/(n.y-d*(n.y-n.x)));}`);
    // lumière dans l'air : on avance dans le regard, l'ombre du soleil découpe les faisceaux ; chaque lampe a son halo
    this.vol=mat({z:T(),sm:T(),sM:{value:new THREE.Matrix4()},iv:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},sD:{value:new THREE.Vector3()},sC:{value:new THREE.Color()},den:{value:0},y0:{value:0},tp:{value:0},np:{value:16},nl:{value:0},lp:{value:Array.from({length:10},()=>new THREE.Vector4())},lc:{value:Array.from({length:10},()=>new THREE.Color())}},`varying vec2 u;uniform highp sampler2D z;uniform sampler2D sm;uniform mat4 sM,iv;uniform vec3 cp,sD,sC;uniform float den,y0,tp,np;uniform int nl;uniform vec4 lp[10];uniform vec3 lc[10];
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float dep(vec4 v){return dot(v,vec4(.99609375,.00389099,.0000151991,.0000000593));}
      void main(){vec4 w=iv*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);vec3 r=w.xyz/w.w-cp;float l=length(r);r/=l;vec3 c=vec3(0.);float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(den>0.){float L=min(l,78.),dt=L/np,s=0.;for(float i=0.;i<np;i+=1.){vec3 p=cp+r*(i+a)*dt;vec3 q=(sM*vec4(p,1.)).xyz;float o=1.;if(q.x>.005&&q.y>.005&&q.x<.995&&q.y<.995&&q.z<1.)o=step(q.z-.0012,dep(texture2D(sm,q.xy)));s+=o*exp(-max(p.y-y0,0.)*.05)*(.45+1.1*n3(p*vec3(.16,.22,.16)+vec3(tp*.25,0.,tp*.12)));}
        float m=max(dot(r,sD),0.);c=sC*s*dt*den*(.14+.9*pow(m,3.)+1.5*pow(m,12.));}
      for(int i=0;i<nl;i++){vec3 q=cp-lp[i].xyz;float b=dot(r,q),k=inversesqrt(max(dot(q,q)-b*b,.0)+.09);float g=k*(atan((l+b)*k)-atan(b*k));c+=lc[i]*max(g-.16,0.);}
      gl_FragColor=vec4(c,1.);}`);
    this.volf=mat({t:T(),z:T(),d:V()},`varying vec2 u;uniform sampler2D t,z;uniform vec2 d;float L(vec2 q){float c=texture2D(z,q).r;return 1./(1.00012-c);}void main(){float z0=L(u),w=0.;vec3 a=vec3(0.);for(int i=-4;i<=4;i++){vec2 q=u+d*float(i);float k=exp(-abs(L(q)-z0)/(z0*.12+.001))*(1.-abs(float(i))*.17);a+=texture2D(t,q).rgb*k;w+=k;}gl_FragColor=vec4(a/w,1.);}`);
    this.ao=mat({z:T(),s:V(),ip:{value:new THREE.Matrix4()},p:{value:new THREE.Matrix4()}},`varying vec2 u;uniform sampler2D z;uniform vec2 s;uniform mat4 ip,p;
      vec3 P(vec2 q){vec4 c=ip*vec4(vec3(q,texture2D(z,q).r)*2.-1.,1.);return c.xyz/c.w;}
      float h(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
      void main(){float d=texture2D(z,u).r;if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 o=P(u);float far=-o.z;if(far>90.){gl_FragColor=vec4(1.);return;}
      vec3 dx1=P(u+vec2(s.x,0.))-o,dx2=o-P(u-vec2(s.x,0.)),dy1=P(u+vec2(0.,s.y))-o,dy2=o-P(u-vec2(0.,s.y));vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
      float R=.95,a=0.,ph=h(gl_FragCoord.xy)*6.2832,rp=min(R*p[1][1]*.5/far,.22);
      for(int i=0;i<14;i++){float f=(float(i)+.5)/14.;float an=ph+float(i)*2.39996;vec2 q=u+vec2(cos(an)*p[0][0]/p[1][1],sin(an))*rp*f;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=P(q)-o;float l=dot(v,v);a+=max(0.,dot(v,n)-.055-.002*far)/(l+.05)*smoothstep(R*R*1.6,0.,l);}
      a*=smoothstep(0.,.16,u.y);float k=clamp(1.-a*1.05*R/14.*2.2,0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(45.,90.,far)));}`);
    this.aof=mat({t:T(),z:T(),d:V()},`varying vec2 u;uniform sampler2D t,z;uniform vec2 d;float L(vec2 q){float c=texture2D(z,q).r;return 1./(1.0001-c);}void main(){float z0=L(u),a=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=u+d*float(i);float k=exp(-abs(L(q)-z0)/(z0*.04+.001))*(1.-abs(float(i))*.18);a+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(a/w);}`);
    this.ray=mat({t:T(),z:T(),c:V(),k:{value:0}},`varying vec2 u;uniform sampler2D t,z;uniform vec2 c;uniform float k;float h(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}void main(){vec2 d=(c-u)/26.;vec2 q=u+d*h(gl_FragCoord.xy);vec3 s=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec4 p=texture2D(t,q);float m=step(.99999,texture2D(z,q).r);float r=length((q-c)*vec2(1.7,1.));s+=min(p.rgb,vec3(1.5))*m*w*smoothstep(.55,0.,r);w*=.955;q+=d;}gl_FragColor=vec4(s/26.*k,1.);}`);
    this.fin=mat({t:T(),b0:T(),ao:T(),ry:T(),vo:T(),uvo:{value:0},uao:{value:0},ury:{value:0},bl:{value:.7},vit:{value:0},s:V(),toneMappingExposure:{value:1},tp:{value:0},net:{value:.25},ca:{value:0},eo:{value:new THREE.Color()},eh:{value:new THREE.Color()},eg:{value:new THREE.Vector4(1,1,1,1)},sat:{value:1},con:{value:.16}},`varying vec2 u;uniform sampler2D t,b0,ao,ry,vo;uniform float uao,ury,uvo,bl,vit,sat,con,tp,net,ca;uniform vec2 s;uniform vec3 eo,eh;uniform vec4 eg;
      #include <tonemapping_pars_fragment>
      vec4 S(vec2 q){return texture2D(t,q);}
      void main(){vec2 c=u-.5;float r=length(c*vec2(1.25,1.));vec4 q=S(u);
      if(vit>.01){float k=vit*smoothstep(.22,.75,r);vec4 a=q;for(int i=1;i<7;i++)a+=S(u-c*k*.028*float(i));q=a/7.;}
      else if(net>0.){vec4 a=S(u+vec2(s.x,0.))+S(u-vec2(s.x,0.))+S(u+vec2(0.,s.y))+S(u-vec2(0.,s.y));q.rgb=max(q.rgb+clamp((q.rgb-a.rgb*.25)*net,-.12,.12),0.);}
      if(ca>0.){vec2 o=c*r*r*ca;q.r=mix(q.r,S(u+o).r,.8);q.b=mix(q.b,S(u-o).b,.8);}
      vec3 x=q.rgb;if(uao>0.){float a=mix(1.,texture2D(ao,u).r,uao);x*=mix(vec3(a),vec3(1.),(1.-a)*x*.35);}
      if(uvo>0.)x+=texture2D(vo,u).rgb*uvo;
      vec3 m=CustomToneMapping(x+texture2D(b0,u).rgb*bl);
      if(ury>0.)m=1.-(1.-m)*(1.-clamp(texture2D(ry,u).rgb,0.,1.)*ury);
      m=sRGBTransferOETF(vec4(m,1.)).rgb;
      // étalonnage : teinte des ombres et des lumières, gain, saturation, contraste en S
      m*=eg.rgb;float g=dot(m,vec3(.299,.587,.114));m=mix(vec3(g),m,sat+(1.-sat)*.0);float so=1.-smoothstep(0.,.55,g),sh=smoothstep(.42,1.,g);m+=(eo-dot(eo,vec3(.333)))*so*.5+(eh-dot(eh,vec3(.333)))*sh*.5;m=clamp(m,0.,1.);m=pow(m,vec3(eg.w));m=mix(m,m*m*(3.-2.*m),con);m*=1.-smoothstep(.5,1.05,r)*.2;
      m+=(fract(sin(dot(gl_FragCoord.xy+tp,vec2(12.9898,78.233)))*43758.5453)-.5)*(1.5/255.);gl_FragColor=vec4(m,1.);}`);
  }
  cible(w,h,o={}){return new THREE.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o})}
  taille(niv){const v=this.r.getDrawingBufferSize(new THREE.Vector2());if(v.x===this.W&&v.y===this.H&&niv===this.n)return;this.libere();this.W=v.x;this.H=v.y;this.n=niv;const w=v.x,h=v.y;
    this.S=this.cible(w,h,{depthBuffer:true,samples:4});this.S.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
    const nb=niv>1?6:4;this.B=[];for(let i=0;i<nb;i++)this.B.push([this.cible(w>>i+1,h>>i+1),this.cible(w>>i+1,h>>i+1)]);
    this.Vo=[0,1].map(()=>this.cible(w/(niv>1?2:3),h/(niv>1?2:3)));if(niv>1){this.A=[0,1].map(()=>this.cible(w/2,h/2,{type:THREE.UnsignedByteType}));this.Ry=this.cible(w/3,h/3);this.M=this.cible(w/2,h/2);G.mem.value=this.M.texture;this.neuf=1}}
  libere(){for(const t of[this.S,this.Ry,this.M,...(this.A||[]),...(this.Vo||[]),...(this.B||[]).flat()])if(t){t.depthTexture&&t.depthTexture.dispose();t.dispose()}this.S=this.Ry=this.A=this.B=this.Vo=this.M=null;G.mem.value=null;G.ssr.value=0;this.W=0}
  passe(m,cible){quad.material=m;this.r.setRenderTarget(cible);this.r.render(quad,cam)}
  rend(scene,c,{niv=1,soleil=null,vit=0,force=.7,rayons=.5,t=0,ciel=null,lampes=null,brume=0,y0=0,etal=null}={}){const r=this.r;this.taille(niv);const auto=r.shadowMap.autoUpdate;
    G.ssr.value=niv>1&&!this.neuf?1:0;r.setRenderTarget(this.S);r.setClearColor(0,0);r.clear();r.render(scene,c);r.shadowMap.autoUpdate=false;const x=1/this.W,y=1/this.H,z=this.S.depthTexture;
    const p=this.pre.uniforms;let src=this.S,sx=x,sy=y;this.B.forEach(([a],i)=>{p.t.value=src.texture;p.s.value.set(sx,sy);p.p.value=i?0:1;this.passe(this.pre,a);src=a;sx=1/a.width;sy=1/a.height});
    const m=this.mont.uniforms,n=this.B.length;let h=this.B[n-1][0];for(let i=n-2;i>=0;i--){m.t.value=h.texture;m.b.value=this.B[i][0].texture;m.s.value.set(1/h.width,1/h.height);m.k.value=.92;this.passe(this.mont,this.B[i][1]);h=this.B[i][1]}
    const F=this.fin.uniforms;F.uao.value=F.ury.value=F.uvo.value=0;F.ca.value=niv>2?.006:0;
    if(niv>1){const a=this.ao.uniforms,f=this.aof.uniforms;a.z.value=f.z.value=z;a.s.value.set(x*2,y*2);a.p.value.copy(c.projectionMatrix);a.ip.value.copy(c.projectionMatrixInverse);this.passe(this.ao,this.A[0]);f.t.value=this.A[0].texture;f.d.value.set(x*2,0);this.passe(this.aof,this.A[1]);f.t.value=this.A[1].texture;f.d.value.set(0,y*2);this.passe(this.aof,this.A[0]);F.ao.value=this.A[0].texture;F.uao.value=.9}
    {      const v=this.vol.uniforms,s=ciel&&ciel.sol,om=soleil&&s.shadow.map;v.z.value=z;v.iv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse);v.cp.value.copy(c.position);v.tp.value=t;v.np.value=niv>2?26:niv>1?15:9;v.den.value=om?brume:0;v.y0.value=y0;if(om){v.sm.value=s.shadow.map.texture;v.sM.value.copy(s.shadow.matrix);v.sD.value.copy(soleil);v.sC.value.copy(s.color).multiplyScalar(s.intensity)}
      let k=0;if(lampes)for(const l of lampes){const q=l.userData.s;if(l.intensity<.05||k>9||q&&(q.fixe||q.sansHalo||(q.r||16)>17.5))continue;v.lp.value[k].set(l.position.x,l.position.y,l.position.z,l.distance);v.lc.value[k].copy(l.color).multiplyScalar(Math.min(l.intensity,26)*.012);k++}v.nl.value=k;
      if(k||v.den.value){this.passe(this.vol,this.Vo[0]);const g=this.volf.uniforms;g.z.value=z;g.t.value=this.Vo[0].texture;g.d.value.set(1/this.Vo[0].width,0);this.passe(this.volf,this.Vo[1]);g.t.value=this.Vo[1].texture;g.d.value.set(0,1/this.Vo[0].height);this.passe(this.volf,this.Vo[0]);F.vo.value=this.Vo[0].texture;F.uvo.value=1}}
    if(niv>1){if(soleil){const p=soleil.clone().multiplyScalar(500).add(c.position).project(c),dv=new THREE.Vector3();c.getWorldDirection(dv);const f2=dv.dot(soleil);if(f2>.15&&Math.abs(p.x)<1.7&&Math.abs(p.y)<1.7){const q=this.ray.uniforms;q.t.value=this.S.texture;q.z.value=z;q.c.value.set(p.x*.5+.5,p.y*.5+.5);q.k.value=1.5*Math.min(1,(f2-.15)*2);this.passe(this.ray,this.Ry);F.ry.value=this.Ry.texture;F.ury.value=rayons}}
      const e=this.mem.uniforms;e.t.value=this.S.texture;e.z.value=z;e.n.value.set(c.near,c.far);this.passe(this.mem,this.M);G.mvp.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);this.neuf=0}
    if(etal){F.eo.value.copy(etal.o);F.eh.value.copy(etal.h);F.eg.value.copy(etal.g);F.sat.value=etal.s;F.con.value=etal.c}
    F.t.value=this.S.texture;F.b0.value=h.texture;F.bl.value=force;F.vit.value=vit;F.s.value.set(x,y);F.tp.value=t%10;F.toneMappingExposure.value=r.toneMappingExposure;
    this.passe(this.fin,null);r.shadowMap.autoUpdate=auto;r.setRenderTarget(null)}
}
// ---- étalonnage : o ombres, h lumières, g gain (et gamma), s saturation, c contraste
const C=q=>new THREE.Color().setRGB(...q),L_=(o,h,g,s,c)=>({o:C(o),h:C(h),g:new THREE.Vector4(...g),s,c});
const REGL=[L_([0,.03,.06],[.07,.05,0],[1.01,1,.985,1],1.08,.2),L_([0,.06,.05],[.07,.07,0],[.99,1.01,.97,1],1.06,.24),L_([.06,.01,.06],[.1,.05,-.02],[1.03,1,.95,1],1.04,.2),L_([0,.05,.07],[.06,.05,.01],[1,1.01,1.01,1],1.1,.18),L_([0,.03,.09],[.03,.04,.06],[.98,1,1.03,.98],.98,.2),L_([0,.05,.08],[.05,.05,.02],[.99,1.01,1.02,1],1.1,.18),L_([.07,0,.03],[.12,.03,-.02],[1.04,.97,.94,1.03],1.02,.3)];
const SPEC={soir:L_([.0,.02,.12],[.16,.06,-.06],[1.04,.99,.95,1],1.12,.24),nuit:L_([0,.03,.10],[0,.04,.07],[.97,1,1.07,.88],.92,.12),pluie:L_([0,.04,.06],[.02,.04,.05],[.96,.99,1.02,1.02],.84,.14),gouffre:L_([.03,0,.1],[0,.07,.07],[.97,.99,1.05,1.02],1.1,.26),maison:L_([.02,0,.05],[.05,.03,0],[.99,1,1.03,.97],.94,.18),eau:L_([0,.05,.1],[0,.06,.06],[.92,1.01,1.05,1],1.08,.2)};
export class Etalon{constructor(){this.v=L_([0,0,0],[0,0,0],[1,1,1,1],1,.16);this.b=L_([0,0,0],[0,0,0],[1,1,1,1],1,.16)}
  vers(a,b,k){a.o.lerp(b.o,k);a.h.lerp(b.h,k);a.g.lerp(b.g,k);a.s+=(b.s-a.s)*k;a.c+=(b.c-a.c)*k}
  maj(dt,{reg=0,heure=12,nuit=0,pluie=0,lieu='ile',th=null,eau=false}){const b=this.b,m=(q,k)=>k>0&&this.vers(b,q,Math.min(1,k));if(lieu==='ile'){m(REGL[Math.max(0,Math.min(6,reg))]||REGL[0],1);const so=Math.max(0,1-Math.abs(heure-18.7)/1.7,1-Math.abs(heure-6.7)/1.1);m(SPEC.soir,so*.85);m(SPEC.nuit,nuit*.9);m(SPEC.pluie,pluie*.7)}else if(th){m(SPEC.maison,1);const a=new THREE.Color(th.am),f=new THREE.Color(th.fi),z=q=>(q.r+q.g+q.b)/3||1;b.h.setRGB((a.r/z(a)-1)*.07,(a.g/z(a)-1)*.07,(a.b/z(a)-1)*.07);b.o.setRGB((1-a.r/z(a))*.07,(1-a.g/z(a))*.07,(1-a.b/z(a))*.07+.02);b.g.set(1,1,1,1.02);b.s=1.08;b.c=.26}else m(lieu==='maison'?SPEC.maison:SPEC.gouffre,1);if(eau)m(SPEC.eau,.9);this.vers(this.v,b,this.n?1-Math.exp(-dt*1.3):1);this.n=1;return this.v}
}
