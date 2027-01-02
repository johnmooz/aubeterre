// Données, outils et matières communes
import * as THREE from 'three';
export {THREE};
export const borne=(x,a,b)=>x<a?a:x>b?b:x,mel=(a,b,t)=>a+(b-a)*t,lisse=(a,b,x)=>{x=borne((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const vers=(a,b,l,dt)=>mel(b,a,Math.exp(-l*dt)),dAng=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const alea=g=>{let s=g>>>0||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export const bruit=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mel(mel(h2(i,j),h2(i+1,j),u),mel(h2(i,j+1),h2(i+1,j+1),u),v)*2-1};
const Q=new URLSearchParams(location.search);
export const PF={vr:Q.get('app')==='quest'||/OculusBrowser/.test(navigator.userAgent),mobile:/Android|iPhone|iPad|Mobile/.test(navigator.userAgent)||(navigator.maxTouchPoints>2&&/Mac/.test(navigator.platform)),app:Q.get('app')||'',q:Q};
// qualité 0 légère, 1 moyenne, 2 haute, 3 ultra
export const NIV=[{tex:256,ombre:0,herbe:.3,rh:34,arbre:32,loin:620,post:0,dpr:.8,tri:0,lod:.6},{tex:256,ombre:1024,herbe:.55,rh:46,arbre:45,loin:900,post:PF.vr?0:1,dpr:PF.vr?1.1:1.35,tri:0,lod:.8},{tex:512,ombre:2048,herbe:1.15,rh:74,arbre:70,loin:1500,post:2,dpr:1.25,tri:1,lod:1,pbr:1},{tex:1024,ombre:4096,herbe:2,rh:96,arbre:95,loin:2200,post:3,dpr:1.6,tri:1,lod:1.35,pbr:1}];
// valeurs partagées par toutes les matières
export const G={t:{value:0},sol:{value:new THREE.Vector3(.4,.8,.4)},solC:{value:new THREE.Color(0,0,0)},brume:{value:new THREE.Vector4(.0009,.0022,0,0)},heros:{value:new THREE.Vector3()},vent:{value:1},sousEau:{value:0},coul:{value:null},rel:{value:null},lueur:{value:new THREE.Color('#ffb060')},fen:{value:1},mouille:{value:0},pbr:{value:null},mem:{value:null},mvp:{value:new THREE.Matrix4()},ssr:{value:0}};
const SC=THREE.ShaderChunk;
// reflet du ciel ou de la salle : seulement la part brillante, la lumière douce est déjà faite par l'hémisphère
SC.lights_fragment_maps=SC.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','');
// reflets dans l'image précédente : on suit le rayon dans la profondeur (w = distance à la caméra)
export const SSR=`uniform highp sampler2D gMem;uniform mat4 gMVP;uniform float gSsr;
float zMem(vec2 q){return texelFetch(gMem,ivec2(q*vec2(textureSize(gMem,0))),0).a;}
vec4 ssr(vec3 P,vec3 R,float al){if(gSsr<.5)return vec4(0.);float pa=.22,t=pa*(.35+al),t0=0.;for(int i=0;i<26;i++){vec4 c=gMVP*vec4(P+R*t,1.);if(c.w<.1)break;vec2 q=c.xy/c.w*.5+.5;if(q.x<.002||q.y<.002||q.x>.998||q.y>.998)break;float d=c.w-zMem(q);
if(d>0.&&d<pa*1.5+.25+c.w*.012&&cameraPosition.y+(P.y+R.y*t-cameraPosition.y)*(1.-d/c.w)>P.y+.06){float a=t0,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;vec4 e=gMVP*vec4(P+R*m,1.);vec2 w=e.xy/e.w*.5+.5;if(e.w-zMem(w)>0.){b=m;q=w;}else a=m;}vec2 f=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(0.),vec2(.09),1.-q);return vec4(min(textureLod(gMem,q,0.).rgb,vec3(6.)),f.x*f.y*smoothstep(26.,19.,float(i)));}
t0=t;pa*=1.24;t+=pa;}return vec4(0.);}
`;
SC.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFP;\n#endif';SC.fog_vertex='#ifdef USE_FOG\nvFP=mvPosition.xyz;\n#endif';
SC.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;uniform float fogNear;uniform float fogFar;uniform float fogDensity;varying vec3 vFP;uniform vec3 gSol,gSolC;uniform vec4 gBr;
vec3 brumise(vec3 c,float a){float d=length(vFP);vec3 r=normalize((vec4(vFP,0.)*viewMatrix).xyz);float y0=cameraPosition.y;float ht=exp(-max(y0-gBr.w,0.)*.012);float dy=r.y*d*.012;float q=abs(dy)<.001?1.:(1.-exp(-dy))/dy;
float f=1.-exp(-(d*gBr.x+pow(d*gBr.x*.9,2.)*.6+d*gBr.y*ht*clamp(q,0.,6.)));float s=pow(max(dot(r,gSol),0.),6.);vec3 fc=fogColor+gSolC*(s*.75+pow(s,6.)*.6);return mix(c,fc*a,clamp(f,0.,1.));}
#endif`;
SC.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=brumise(gl_FragColor.rgb,gl_FragColor.a>.0?1.:1.);\n#endif';
export const BR=`float hb(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hb(i),hb(i+vec2(1,0)),f.x),mix(hb(i+vec2(0,1)),hb(i+vec2(1,1)),f.x),f.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export function lie(s){Object.assign(s.uniforms,{gSol:G.sol,gSolC:G.solC,gBr:G.brume,gT:G.t,gH:G.heros,gV:G.vent,gMem:G.mem,gMVP:G.mvp,gSsr:G.ssr,gP:G.pbr,gW:G.mouille})}
const rep=(s,a,b)=>{if(!s.includes(a))console.warn('shader : absent',a);return s.replace(a,b)};
export {rep};
// ---- chargement
export async function binaire(u){const r=await fetch(u);if(!r.ok)throw Error(u);const b=await r.arrayBuffer(),v=new Uint8Array(b);if(v[0]!==31||v[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
export const image=u=>new Promise((f,x)=>{const i=new Image();i.onload=()=>f(i);i.onerror=()=>x(Error(u));i.src=u});
export function pixels(i,w=i.width,h=i.height){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,w,h);return g.getImageData(0,0,w,h).data}
export async function texture(u,o={}){const i=await image(u),t=new THREE.Texture(i);t.flipY=false;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=o.mip!==false;t.minFilter=o.mip===false?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;t.needsUpdate=true;return t}
export async function couches(n,aniso){const faire=async(u,srgb)=>{const im=await image(u),gr=im.width===im.height,k=gr?im.width/4:im.width,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true}),D=new Uint8Array(n*n*4*16);for(let i=0;i<16;i++){gr?g.drawImage(im,i%4*k,(i>>2)*k,k,k,0,0,n,n):g.drawImage(im,0,i*k,k,k,0,0,n,n);D.set(g.getImageData(0,0,n,n).data,i*n*n*4)}
    const t=new THREE.DataArrayTexture(D,n,n,16);t.format=THREE.RGBAFormat;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
  const hd=n>512?'-hd':'';[G.coul.value,G.rel.value,G.pbr.value]=await Promise.all([faire(`don/couleurs${hd}.webp`,true),faire(`don/reliefs${hd}.webp`,false),n>=512?faire('don/pbr.webp',false):null])}
export const ML={herbe:0,terre:1,roche:2,sable:3,neige:4,cendre:5,sousbois:6,paves:7,pierre:8,bois:9,ecorce:10,tuile:11,crepi:12,chaume:13,metal:14,glace:15};
// ---- décor : couche par sommet (attribut lay), teinte par sommet, projection sur 3 axes
export function matDecor(o={}){const m=new THREE.MeshStandardMaterial({roughness:.9,metalness:0,vertexColors:true,side:o.side||THREE.FrontSide,fog:true});
  m.onBeforeCompile=s=>{lie(s);s.uniforms.gC=G.coul;s.uniforms.gR=G.rel;s.uniforms.gFen=G.fen;s.uniforms.gCoiffe={value:o.coiffe||0};
    s.vertexShader='attribute float lay;varying float vL;varying vec3 vP;varying vec3 vNo;varying float vE;\n'+(o.coiffe!==undefined?'attribute vec4 iCo;varying vec4 vCo;\n':'')+rep(s.vertexShader,'#include <begin_vertex>',`#include <begin_vertex>
      vL=lay;vNo=normal;vP=position*${(o.ech||1).toFixed(3)};
      #ifdef USE_INSTANCING
      ${o.inst==='objet'?'vP*=length(instanceMatrix[0].xyz);':'vP=(instanceMatrix*vec4(position,1.)).xyz;'}vNo=normalize(mat3(instanceMatrix)*normal);
      #endif
      ${o.coiffe!==undefined?'vCo=iCo;':''}`);
    s.fragmentShader=`precision highp sampler2DArray;uniform float gFen;uniform sampler2DArray gC,gR;${o.tri?'uniform sampler2DArray gP;uniform float gW;float wDec;':''}varying float vL,vE;varying vec3 vP;varying vec3 vNo;${o.coiffe!==undefined?'varying vec4 vCo;':''}\nvec3 nDec,pDec;float hDec;\n`+BR+(o.tri?SSR:'')+s.fragmentShader;
    let f=rep(s.fragmentShader,'#include <color_fragment>',`
      vec3 an=abs(normalize(vNo));vec3 w3=pow(an,vec3(6.));w3/=w3.x+w3.y+w3.z;float L=floor(vL+.5);bool lum=L>19.5;float K=L==9.||L==11.||L==13.?.42:L==14.?.7:L==2.?.17:L==10.?.45:L==7.?.27:.3;vec3 q=vP*K;
      vec2 ux=vec2(q.z,-q.y),uy=q.xz,uz=vec2(q.x,-q.y);vec3 col=vec3(0.),nr=vec3(0.);nDec=normalize(vNo);hDec=.5;pDec=vec3(1.,.9,0.);
      if(!lum){${o.tri===0?`vec2 uu=an.y>an.x&&an.y>an.z?uy:an.x>an.z?ux:uz;col=texture(gC,vec3(uu,L)).rgb;nr=texture(gR,vec3(uu,L)).rgb;vec3 t=an.y>an.x&&an.y>an.z?vec3(nr.x*2.-1.,0.,nr.y*2.-1.):an.x>an.z?vec3(0.,-(nr.y*2.-1.),nr.x*2.-1.):vec3(nr.x*2.-1.,-(nr.y*2.-1.),0.);`:`
        vec3 gx=dFdx(q),gy=dFdy(q);vec3 t=vec3(0.);
        if(w3.x>.02){col+=w3.x*textureGrad(gC,vec3(ux,L),vec2(gx.z,-gx.y),vec2(gy.z,-gy.y)).rgb;vec3 n=textureGrad(gR,vec3(ux,L),vec2(gx.z,-gx.y),vec2(gy.z,-gy.y)).rgb;nr+=w3.x*n;t+=w3.x*vec3(0.,-(n.y*2.-1.),n.x*2.-1.);}
        if(w3.y>.02){col+=w3.y*textureGrad(gC,vec3(uy,L),gx.xz,gy.xz).rgb;vec3 n=textureGrad(gR,vec3(uy,L),gx.xz,gy.xz).rgb;nr+=w3.y*n;t+=w3.y*vec3(n.x*2.-1.,0.,n.y*2.-1.);}
        if(w3.z>.02){col+=w3.z*textureGrad(gC,vec3(uz,L),vec2(gx.x,-gx.y),vec2(gy.x,-gy.y)).rgb;vec3 n=textureGrad(gR,vec3(uz,L),vec2(gx.x,-gx.y),vec2(gy.x,-gy.y)).rgb;nr+=w3.z*n;t+=w3.z*vec3(n.x*2.-1.,-(n.y*2.-1.),0.);}`}
        ${o.tri?'pDec=textureGrad(gP,vec3(an.y>an.x&&an.y>an.z?uy:an.x>an.z?ux:uz,L),an.y>an.x&&an.y>an.z?gx.xz:an.x>an.z?vec2(gx.z,-gx.y):vec2(gx.x,-gx.y),an.y>an.x&&an.y>an.z?gy.xz:an.x>an.z?vec2(gy.z,-gy.y):vec2(gy.x,-gy.y)).rgb;':''}hDec=nr.b;nDec=normalize(nDec+t*${o.tri?'1.1':'.85'});col*=.82+.36*n3(vP*.33);
        ${o.coiffe!==undefined?`float cf=smoothstep(.45,.8,nDec.y+(hDec-.5)*.5+(vCo.a-.5));col=mix(col,vCo.rgb*(.7+.5*hDec),cf*step(.01,vCo.a));`:''}
        diffuseColor.rgb*=col*2.05*vColor${o.tri?'*mix(.55,1.06,pDec.r)':''};${o.tri?'wDec=gW*smoothstep(.45,.9,nDec.y);diffuseColor.rgb*=1.-.38*wDec;nDec=normalize(mix(nDec,normalize(vNo),wDec*.55));':''}}else diffuseColor.rgb=L>21.5?mix(vec3(.1,.16,.22),vColor,gFen):vColor;`);
    f=rep(f,'#include <roughnessmap_fragment>',o.tri?'float roughnessFactor=lum?.6:mix(clamp(pDec.g,.05,1.),.1,wDec*.85);':'float roughnessFactor=L==14.?.42:L==15.?.18:mix(.98,.78,hDec);');f=rep(f,'#include <metalnessmap_fragment>',o.tri?'float metalnessFactor=lum?0.:pDec.b;':'float metalnessFactor=L==14.?.75:0.;');
    f=rep(f,'#include <normal_fragment_maps>','if(!lum)normal=normalize((viewMatrix*vec4(nDec*(gl_FrontFacing?1.:1.),0.)).xyz);');
    f=rep(f,'#include <emissivemap_fragment>',`if(lum)totalEmissiveRadiance+=vColor*(L>21.5?2.1*gFen:L>20.5?3.4:1.9);${o.tri?`if(!lum&&gSsr>.5&&roughnessFactor<.72&&nDec.y>.35&&length(vFP)<38.){vec3 vw=normalize((vec4(vFP,0.)*viewMatrix).xyz);vec3 wn=normalize(mix(vec3(0.,1.,0.),nDec,L==15.?.5:.3));vec3 wp=(vec4(vFP,0.)*viewMatrix).xyz+cameraPosition;vec4 rf=ssr(wp+wn*.03,reflect(vw,wn),hb(gl_FragCoord.xy*.017));float fr=.07+.93*pow(1.-max(dot(-vw,wn),0.),2.6);totalEmissiveRadiance+=rf.rgb*rf.a*fr*smoothstep(.72,.3,roughnessFactor)*mix(vec3(1.),diffuseColor.rgb*2.,metalnessFactor)*1.1;}`:''}${o.emi||''}`);
    s.fragmentShader=f};m.customProgramCacheKey=()=>'decor'+JSON.stringify(o);return m}
// ---- personnages et créatures
export function matPerso(o={}){const m=new THREE.MeshStandardMaterial({roughness:.8,metalness:0,fog:true,transparent:!!o.transp});m.userData.u={eclat:{value:new THREE.Color(0,0,0)},teinte:{value:new THREE.Color(1,1,1)},disp:{value:0},lum:{value:1}};
  m.onBeforeCompile=s=>{lie(s);Object.assign(s.uniforms,{uEc:m.userData.u.eclat,uTe:m.userData.u.teinte,uDi:m.userData.u.disp,uLu:m.userData.u.lum});
    s.vertexShader='attribute vec4 mat,cou;flat varying float vM;varying float vAO;varying vec3 vR,vCou;\n'+rep(s.vertexShader,'#include <begin_vertex>','vec3 transformed=position;vM=mat.x;vR=position;vCou=cou.rgb;vAO=cou.a;');
    let f='flat varying float vM;varying float vAO;varying vec3 vR,vCou;uniform vec3 uEc,uTe;uniform float uDi,uLu;\n'+BR+s.fragmentShader;
    f=rep(f,'#include <color_fragment>',`float M=floor(vM+.5);if(uDi>0.){float k=n3(vR*14.);if(k<uDi)discard;}
      vec3 cc=pow(vCou,vec3(2.2))*uTe;float dt=0.,rg=.85,mt=0.;vec3 dn=vec3(0.);
      if(M<.5){rg=.58;}else if(M<1.5){float fa=smoothstep(7.,1.5,length(vFP));vec3 w=vR*520.;dt=sin(w.x+w.z)*sin(w.y)*.22*fa+n3(vR*24.)*.8;cc*=.8+.32*dt;rg=.95;}else if(M<2.5){dt=n3(vR*70.);cc*=.8+.4*dt;rg=.62;}else if(M<3.5){dt=n3(vR*26.);cc*=.8+.3*dt;rg=.26+.22*dt;mt=.72;}
      else if(M<4.5){dt=n3(vR*vec3(110.,24.,110.));cc*=.62+.7*dt;rg=1.;}else if(M<5.5){dt=n3(vR*vec3(150.,14.,150.));cc*=.6+.75*dt;rg=.5;}else if(M<6.5){dt=n3(vR*34.);cc*=.75+.45*dt;rg=.5;}
      else if(M<7.5){dt=n3(vR*20.)*.6+n3(vR*60.)*.4;cc*=.6+.75*dt;rg=.95;}else if(M<8.5){rg=.4;}else if(M<9.5){vec3 w=vR*46.;dt=abs(sin(w.x+w.z))*abs(sin(w.y+floor((w.x+w.z)/3.14159)*1.57));cc*=.7+.5*dt;rg=.36;}else{dt=n3(vR*30.);cc*=.75+.45*dt;rg=.75;}
      diffuseColor.rgb=cc*mix(.28,1.,vAO)*1.06;`);
    f=rep(f,'#include <roughnessmap_fragment>','float roughnessFactor=rg;');f=rep(f,'#include <metalnessmap_fragment>','float metalnessFactor=mt;');
    f=rep(f,'#include <normal_fragment_maps>',`if(length(vFP)<14.){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(dt),hy=dFdy(dt);vec3 r1=cross(py,normal),r2=cross(normal,px);float de=dot(px,r1);vec3 g=sign(de)*(hx*r1+hy*r2);normal=normalize(abs(de)*normal-g*.0018);}`);
    f=rep(f,'#include <emissivemap_fragment>',`if(M>7.5&&M<8.5)totalEmissiveRadiance+=cc*2.6*uLu;totalEmissiveRadiance+=uEc;float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);totalEmissiveRadiance+=cc*rim*.55*(vec3(.35)+gSolC);if(M<.5)totalEmissiveRadiance+=cc*vec3(.12,.035,.02);`);
    s.fragmentShader=f};m.customProgramCacheKey=()=>'perso'+(o.transp?1:0);return m}
// ---- modèles sculptés
export const MOD={};
export async function modeles(){const b=await binaire('don/modeles.dat'),n=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;
  for(const e of J){const g=new THREE.BufferGeometry(),P=new Int16Array(b,o0+e.P,e.n*4),pos=new Float32Array(e.n*3),mat=new Float32Array(e.n*4);let y0=1e9,y1=-1e9;for(let i=0;i<e.n;i++){for(let k=0;k<3;k++)pos[i*3+k]=P[i*4+k]/32767*e.e;mat[i*4]=P[i*4+3]}
    g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o0+e.N,e.n*4),4,true));const N4=g.attributes.normal,N3=new Float32Array(e.n*3);for(let i=0;i<e.n;i++){N3[i*3]=N4.getX(i);N3[i*3+1]=N4.getY(i);N3[i*3+2]=N4.getZ(i)}g.setAttribute('normal',new THREE.BufferAttribute(N3,3));
    g.setAttribute('cou',new THREE.BufferAttribute(new Uint8Array(b,o0+e.C,e.n*4),4,true));g.setAttribute('mat',new THREE.BufferAttribute(mat,4));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o0+e.ix,e.nx),1));
    if(e.os){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(b,o0+e.A,e.n*4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(b,o0+e.W,e.n*4),4,true))}g.computeBoundingSphere();g.computeBoundingBox();
    const l=g.clone();l.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o0+e.ix2,e.nx2),1));for(const k in g.attributes)l.setAttribute(k,g.attributes[k]);l.boundingSphere=g.boundingSphere;MOD[e.nom]={g,l,os:e.os}}}
const partage={};
export function objet(nom,o={}){const m=new THREE.Mesh(MOD[nom].g,o.mat||(partage.obj??=matPerso()));m.castShadow=true;m.receiveShadow=true;return m}
