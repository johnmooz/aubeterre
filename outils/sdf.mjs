// Sculpte chaque personnage en formes fondues, puis en tire un maillage lisse avec os, couleurs et matières.
import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;
export const MAT={peau:0,tissu:1,cuir:2,metal:3,poil:4,cheveu:5,os:6,pierre:7,lum:8,ecaille:9,vege:10};
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const rotI=(r)=>{const[a,b,c]=r,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);// XYZ, transposée
  const m=[cb*cc,-cb*sc,sb,ca*sc+sa*sb*cc,ca*cc-sa*sb*sc,-sa*cb,sa*sc-ca*sb*cc,sa*cc+ca*sb*sc,ca*cb];return m};
const h3=(x,y,z)=>{let n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
export const vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(h3(i,j,k),h3(i+1,j,k),u),L(h3(i,j+1,k),h3(i+1,j+1,k),u),v),L(L(h3(i,j,k+1),h3(i+1,j,k+1),u),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)*2-1};
export class Mod{
  constructor(nom,o={}){this.nom=nom;this.o={cell:.012,tris:6000,...o};this.os=[];this.P=[];this.k=.02}
  b(n,p,pos){this.os.push({n,p,pos});return this}
  b2(n,p,[x,y,z]){this.b(n+'G',this.os.some(o=>o.n===p+'G')?p+'G':p,[x,y,z]);this.b(n+'D',this.os.some(o=>o.n===p+'D')?p+'D':p,[-x,y,z]);return this}
  add(q){const o=q.o||{};q.c=hex(q.c);q.m=MAT[q.m]??0;q.k=o.k??this.k;q.sub=o.sub;q.paint=o.paint;q.b2=o.b2;q.bruit=o.bruit;q.fb=o.fb||30;
    const bi=n=>{const i=this.os.findIndex(b=>b.n===n);if(i<0)throw Error(this.nom+': os '+n);return i};
    const mir=o.m,mk=(s)=>{const r={...q};const f=n=>n&&(s>0||!mir?(this.os.some(b=>b.n===n)?n:n+'G'):(this.os.some(b=>b.n===n+'D')?n+'D':n));r.b=bi(f(q.b));r.b2=q.b2?bi(f(q.b2)):-1;
      if(s<0){for(const k of['p','a','z'])if(r[k])r[k]=[-r[k][0],r[k][1],r[k][2]];if(o.r)r.R=rotI([o.r[0],-o.r[1],-o.r[2]])}else if(o.r)r.R=rotI(o.r);this.P.push(r)};mk(1);if(mir)mk(-1);return this}
  c(b,a,z,r1,r2,c,m,o){return this.add({t:0,b,a,z,r1,r2,c,m,o})}   // capsule conique
  e(b,p,s,c,m,o){return this.add({t:1,b,p,s,c,m,o})}               // ellipsoïde
  q(b,p,s,r,c,m,o){return this.add({t:2,b,p,s,r,c,m,o})}           // boîte arrondie
  t(b,p,R1,r2,c,m,o){return this.add({t:3,b,p,r1:R1,r2,c,m,o})}    // tore (axe y)
  d1(q,x,y,z){let d;if(q.t===0){const bx=q.z[0]-q.a[0],by=q.z[1]-q.a[1],bz=q.z[2]-q.a[2],px=x-q.a[0],py=y-q.a[1],pz=z-q.a[2];let h=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-12);h=h<0?0:h>1?1:h;d=Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(q.r1+(q.r2-q.r1)*h)}
    else{let px=x-q.p[0],py=y-q.p[1],pz=z-q.p[2];if(q.R){const R=q.R;[px,py,pz]=[R[0]*px+R[3]*py+R[6]*pz,R[1]*px+R[4]*py+R[7]*pz,R[2]*px+R[5]*py+R[8]*pz]}
      if(q.t===1){const s=q.s,k0=Math.hypot(px/s[0],py/s[1],pz/s[2]),k1=Math.hypot(px/(s[0]*s[0]),py/(s[1]*s[1]),pz/(s[2]*s[2]));d=k1<1e-9?-Math.min(...s):k0*(k0-1)/k1}
      else if(q.t===2){const s=q.s,a=Math.abs(px)-s[0]+q.r,b=Math.abs(py)-s[1]+q.r,c=Math.abs(pz)-s[2]+q.r;d=Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-q.r}
      else{const l=Math.hypot(px,pz)-q.r1;d=Math.hypot(l,py)-q.r2}}
    if(q.bruit)d+=q.bruit*(vn(x*q.fb,y*q.fb,z*q.fb)+.5*vn(x*q.fb*2.1,y*q.fb*2.1,z*q.fb*2.1));return d}
  d(x,y,z){let d=1e9;for(const q of this.P){if(q.paint)continue;const e=this.d1(q,x,y,z),k=q.k;if(q.sub){const h=Math.max(k-Math.abs(d+e),0)/(k||1);d=Math.max(d,-e)+h*h*k*.25}else if(k>0&&d<1e8){const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}else d=Math.min(d,e)}
    if(this.o.bruit)d+=this.o.bruit*(vn(x*this.o.fb,y*this.o.fb,z*this.o.fb)+.5*vn(x*this.o.fb*2.3,y*this.o.fb*2.3,z*this.o.fb*2.3));return d}
  maille(cell,lo,hi){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz).fill(1),B=8;
    for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=(B/2)*cell,d=this.d(lo[0]+i*cell+c,lo[1]+j*cell+c,lo[2]+k*cell+c),R=c*1.75*1.5+(this.o.marge||0);const far=Math.abs(d)>R;
      for(let c=k;c<Math.min(k+B,nz);c++)for(let b=j;b<Math.min(j+B,ny);b++)for(let a=i;a<Math.min(i+B,nx);a++)V[a+nx*(b+ny*c)]=far?d:this.d(lo[0]+a*cell,lo[1]+b*cell,lo[2]+c*cell)}
    const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],ix=[];
    for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;const g=[];for(let c=0;c<8;c++){const v=V[i+(c&1)+nx*(j+(c>>1&1)+ny*(k+(c>>2)))];g.push(v);if(v<0)m|=1<<c}if(m===0||m===255)continue;
      let x=0,y=0,z=0,s=0;for(let a=0;a<8;a++)for(const e of[1,2,4]){const b=a|e;if(a===b)continue;if((g[a]<0)!==(g[b]<0)){const t=g[a]/(g[a]-g[b]);x+=(a&1)+(e===1?t:0);y+=(a>>1&1)+(e===2?t:0);z+=(a>>2)+(e===4?t:0);s++}}
      id[i+nx*(j+ny*k)]=pos.length/3;pos.push(lo[0]+(i+x/s)*cell,lo[1]+(j+y/s)*cell,lo[2]+(k+z/s)*cell)}
    const I=(i,j,k)=>id[i+nx*(j+ny*k)],F=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)};
    for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const v=V[i+nx*(j+ny*k)]<0;
      if(v!==V[i+1+nx*(j+ny*k)]<0)F(I(i,j-1,k-1),I(i,j,k-1),I(i,j,k),I(i,j-1,k),v);if(v!==V[i+nx*(j+1+ny*k)]<0)F(I(i-1,j,k-1),I(i-1,j,k),I(i,j,k),I(i,j,k-1),v);if(v!==V[i+nx*(j+ny*(k+1))]<0)F(I(i-1,j-1,k),I(i,j-1,k),I(i,j,k),I(i-1,j,k),v)}
    return{pos,ix}}
  grad(x,y,z,e){const a=this.d(x+e,y-e,z-e),b=this.d(x-e,y-e,z+e),c=this.d(x-e,y+e,z-e),d=this.d(x+e,y+e,z+e);let gx=a-b-c+d,gy=-a-b+c+d,gz=-a+b-c+d;const l=Math.hypot(gx,gy,gz)||1;return[gx/l,gy/l,gz/l]}
  borne(){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],m=(this.o.bruit||0)*2+.03;for(const q of this.P){if(q.sub||q.paint)continue;const pts=q.t===0?[[q.a,q.r1],[q.z,q.r2]]:[[q.p,q.t===3?q.r1+q.r2:q.t===2?Math.hypot(...q.s):Math.max(...q.s)]];for(const[p,r]of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-r-m);hi[i]=Math.max(hi[i],p[i]+r+m)}}return[lo,hi]}
  cuit(){const[lo,hi]=this.borne(),o=this.o,parts=[];
    if(o.tete){const[y,cell,part]=o.tete;const h2=[...hi],l2=[...lo];h2[1]=y+o.cell;l2[1]=y;const lt=[-.3,y,-.32].map((v,i)=>Math.max(v*(o.te||1)*(i===1?1/(o.te||1):1),lo[i])),ht=[.3,hi[1],.32].map((v,i)=>i===1?v:Math.min(v*(o.te||1),hi[i]));parts.push([this.maille(o.cell,lo,h2),o.tris*(1-part)],[this.maille(cell,lt,ht),o.tris*part])}else parts.push([this.maille(o.cell,lo,hi),o.tris]);
    const V=[],I=[[],[]];for(const[g,t]of parts){const P=new Float32Array(g.pos),X=new Uint32Array(g.ix);const cc=o.cell;for(let i=0;i<P.length;i+=3)for(let k=0;k<2;k++){const d=this.d(P[i],P[i+1],P[i+2]),n=this.grad(P[i],P[i+1],P[i+2],cc*.4);const s=Math.max(-cc*.6,Math.min(cc*.6,d))*.8;P[i]-=n[0]*s;P[i+1]-=n[1]*s;P[i+2]-=n[2]*s}
      const base=V.length;const C=new Float32Array(P.length);const T=[];for(let i=0;i<P.length;i+=3){const v=this.som(P[i],P[i+1],P[i+2]);T.push(v);C[i]=v.c[0]/255;C[i+1]=v.c[1]/255;C[i+2]=v.c[2]/255}
      let cur=null;for(let l=0;l<2;l++){const[r]=S.simplifyWithAttributes(X,P,3,C,3,[.35,.35,.35],null,Math.round(t*(l?.22:1)/1)*3,l?.2:.05,l?[]:['LockBorder']);if(!l){const mp=new Map();cur={mp};for(const i of r)if(!mp.has(i)){mp.set(i,V.length);V.push(T[i])}I[0].push(...[...r].map(i=>mp.get(i)))}else{for(const i of r)if(!cur.mp.has(i)){cur.mp.set(i,V.length);V.push(T[i])}I[1].push(...[...r].map(i=>cur.mp.get(i)))}}}
    if(V.length>65535)throw Error('trop');return{V,I,os:this.os}}
  som(x,y,z){const n=this.grad(x,y,z,this.o.cell*.5);let ao=0,s=0;for(let i=1;i<=5;i++){const l=.018*i*(this.o.ech||1)*1.6;ao+=Math.max(0,l-this.d(x+n[0]*l,y+n[1]*l,z+n[2]*l))/l*(1/i);s+=1/i}ao=1-.85*ao/s;
    let best=1e9,mat=0,c=[0,0,0],w=0;const W=new Map(),tau=this.o.tau||.006,tb=this.o.tb||.03;for(const q of this.P){if(q.sub||q.paint)continue;const d=Math.max(this.d1(q,x,y,z),0);if(d<best){best=d;mat=q.m}const k=Math.exp(-d/tau);c[0]+=q.c[0]*k;c[1]+=q.c[1]*k;c[2]+=q.c[2]*k;w+=k;const add=(b,v)=>W.set(b,(W.get(b)||0)+v),kb=Math.exp(-d/tb);if(q.b2>=0&&q.t===0){const bx=q.z[0]-q.a[0],by=q.z[1]-q.a[1],bz=q.z[2]-q.a[2];let h=((x-q.a[0])*bx+(y-q.a[1])*by+(z-q.a[2])*bz)/(bx*bx+by*by+bz*bz);h=Math.max(0,Math.min(1,h));h=h*h*(3-2*h);add(q.b,kb*(1-h));add(q.b2,kb*h)}else add(q.b,kb)}
    c=c.map(v=>v/w);for(const q of this.P)if(q.paint){const d=this.d1(q,x,y,z);const k=Math.max(0,Math.min(1,.5-d/(this.o.cell*1.1)));if(k>0){c=c.map((v,i)=>v+(q.c[i]-v)*k);if(k>.5)mat=q.m}}
    const g=1+(vn(x*38,y*38,z*38)*.05+vn(x*9,y*9,z*9)*.05)*(mat===8?0:1);c=c.map(v=>Math.max(0,Math.min(255,v*g)));const B=[...W].sort((a,b)=>b[1]-a[1]).slice(0,4);const t=B.reduce((a,b)=>a+b[1],0);return{p:[x,y,z],n,c,mat,ao:Math.max(.15,ao),B:B.map(([i,v])=>[i,v/t])}}
}
export function ecrit(M){const T=[],J=[];let off=0;const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;T.push(b);off+=b.length;const p=(4-off%4)%4;if(p){T.push(Buffer.alloc(p));off+=p}return o};
  for(const m of M){const{V,I,os}=m.cuit();let mx=0;for(const v of V)for(const q of v.p)mx=Math.max(mx,Math.abs(q));const n=V.length,P=new Int16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4),A=new Uint8Array(n*4),W=new Uint8Array(n*4);
    V.forEach((v,i)=>{for(let k=0;k<3;k++){P[i*4+k]=Math.round(v.p[k]/mx*32767);N[i*4+k]=Math.round(v.n[k]*127);C[i*4+k]=v.c[k]}P[i*4+3]=v.mat;C[i*4+3]=v.ao*255;let r=255;v.B.forEach(([b,w],k)=>{A[i*4+k]=b;W[i*4+k]=Math.round(w*255);r-=W[i*4+k]});W[i*4]+=r});
    const e={nom:m.nom,n,e:mx,P:put(P),N:put(N),C:put(C),ix:put(new Uint16Array(I[0])),nx:I[0].length,ix2:put(new Uint16Array(I[1])),nx2:I[1].length};if(os.length>1){e.A=put(A);e.W=put(W);e.os=os.map(o=>[o.n,o.p?os.findIndex(b=>b.n===o.p):-1,...o.pos.map(v=>+v.toFixed(4))])}J.push(e);console.log(m.nom,n,I[0].length/3,I[1].length/3)}
  const j=Buffer.from(JSON.stringify(J)),h=Buffer.alloc(4);h.writeUInt32LE(j.length);const pad=Buffer.alloc((4-(4+j.length)%4)%4,32);h.writeUInt32LE(j.length+pad.length);return Buffer.concat([h,j,pad,...T])}
