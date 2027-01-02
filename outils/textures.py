# Matières répétables : couleur, relief (normale + hauteur), et PBR (occlusion, rugosité, métal). 16 couches.
# python3 textures.py : 512 px ; python3 textures.py hd : 1024 px pour la qualité Ultra
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt
HD=len(sys.argv)>1;n=1024 if HD else 512;F=n/512;Y,X=np.mgrid[0:n,0:n]/n
def b(per,g,oct=5,gain=.55):
    r=np.random.default_rng(g);o_=np.zeros((n,n));a=1;s=0
    for o in range(oct):
        p=per*2**o
        if p>256*F:break
        A=r.random((p,p))*2*np.pi;gx,gy=np.cos(A),np.sin(A);x=X*p;y=Y*p;i=x.astype(int);j=y.astype(int);u=x-i;v=y-j
        f=lambda di,dj:gx[(j+dj)%p,(i+di)%p]*(u-di)+gy[(j+dj)%p,(i+di)%p]*(v-dj)
        U=u*u*(3-2*u);V=v*v*(3-2*v);o_+=a*1.5*((f(0,0)*(1-U)+f(1,0)*U)*(1-V)+(f(0,1)*(1-U)+f(1,1)*U)*V);s+=a;a*=gain
    return o_/s
def cell(k,g,xy=None):
    r=np.random.default_rng(g);P=r.random((k*k,2)) if xy is None else xy;d1=np.full((n,n),9.);d2=d1.copy();id_=np.zeros((n,n),int)
    for i,(px,py) in enumerate(P):
        dx=np.abs(X-px);dx=np.minimum(dx,1-dx);dy=np.abs(Y-py);dy=np.minimum(dy,1-dy);d=np.hypot(dx,dy)
        m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1);id_[m]=i
    return d1,d2,id_
ss=lambda a,c,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(c-a),0,1))
def no(h,lo=0,hi=1):h=h-h.min();return h/h.max()
def col(*S):
    # dégradé : (position, rouge, vert, bleu)…
    def f(t):
        p=[q[0] for q in S];return np.stack([np.interp(t,p,[q[k] for q in S]) for k in (1,2,3)],-1)/255
    return f
def brins(g,nb,lon,larg,sens=None):
    r=np.random.default_rng(g);h=np.zeros((n,n));t=np.zeros((n,n));lon*=F;larg*=F
    for k in range(nb):
        x,y=r.random(2)*n;a=r.random()*6.28 if sens is None else sens+r.normal()*.25;L=lon*(.6+r.random()*.8);v=r.random();z=.3+.7*k/nb;c=r.normal()*.03
        for s in np.arange(0,L,.8):
            w=larg*(1-s/L)
            for q in np.arange(-w,w+.1,.8):
                i=int(x+np.cos(a)*s-np.sin(a)*q)%n;j=int(y+np.sin(a)*s+np.cos(a)*q)%n;h[j,i]=z*(.6+.4*s/L);t[j,i]=v
            a+=c*.3/F
    return h,t
L={}
h,t=brins(1,5200,26,2.2);L['herbe']=(col((0,38,56,18),(.35,74,102,34),(.7,118,146,58),(1,176,188,92))(np.clip(h*.62+t*.3+b(8,2)*.25,0,1)),h,1.6)
d1,d2,i=cell(13,3);cail=ss(.0,.02,d2-d1)*(np.random.default_rng(4).random(169)[i]>.62);h=no(b(6,5,7))*.55+cail*.35*(1-d1*18).clip(0,1);L['terre']=(col((0,62,44,28),(.5,112,84,55),(.8,146,114,80),(1,176,156,130))(no(h+b(16,6)*.2)),h,2.2)
c=np.abs(b(4,7,6));st=b(3,8,4);h=no(1-c*1.7+b(12,9,5)*.5+np.round((Y*9+st*2.2)%1*2)/2*.18);L['roche']=(col((0,58,54,50),(.45,112,106,98),(.75,146,139,128),(1,182,176,164))(no(h+b(5,10)*.4)),h,3.4)
o=np.sin((Y*22+b(3,11,3)*2.1)*2*np.pi)*.5+.5;h=o**1.4*.6+b(64,12,2)*.12+.2;L['sable']=(col((0,196,152,92),(.5,224,184,122),(1,242,210,154))(no(h*.55+b(5,13)*.35)),h,1.1)
h=no(b(5,14,6)*.7+b(90,15,2)*.18);L['neige']=(col((0,196,212,232),(.5,232,240,248),(1,252,253,255))(h),h,1.0)
d1,d2,i=cell(9,16);h=ss(.0,.03,d2-d1)*.5+no(b(10,17,6))*.5;L['cendre']=(col((0,24,20,22),(.4,58,52,54),(.8,92,84,84),(1,126,116,112))(no(h+b(4,18)*.3)),h,2.4)
h,t=brins(19,2600,15,3.4);L['sousbois']=(col((0,34,30,16),(.3,70,58,30),(.6,96,96,42),(.85,142,108,52),(1,170,136,74))(np.clip(h*.5+t*.45+b(6,20)*.2,0,1)),h,2.0)
def pave(nx,ny,g,j_=.35,dec=True):
    r=np.random.default_rng(g);ro=(Y*ny).astype(int);xs=X*nx+(ro%2)*.5*dec;co=xs.astype(int)%nx;u=xs%1;v=(Y*ny)%1;V=r.random((ny,nx))[ro,co];w=b(16,g+1,3)*.05
    e=np.minimum(np.minimum(u,1-u)/nx,np.minimum(v,1-v)/ny)*512+w*60;return e,V,u,v
e,V,_,_=pave(7,7,21);h=ss(1,11,e+b(9,22)*7)*(.8+V*.2)+b(30,23,3)*.12;L['paves']=(col((0,60,54,46),(.35,112,104,92),(.75,150,142,126),(1,184,176,158))(np.clip(no(h)*.75+V*.28-.05,0,1)),h,3.0)
e,V,_,_=pave(4,8,24);h=ss(1.5,8,e+b(12,25)*4)*(.85+V*.15)+b(20,26,4)*.16;L['pierre']=(col((0,66,60,54),(.4,122,114,102),(.8,158,149,134),(1,190,181,164))(np.clip(no(h)*.7+V*.32-.03,0,1)),h,3.0)
k=6;u=X*k;co=u.astype(int);R=np.random.default_rng(27).random(k)[co];fi=np.sin((X*70+b(3,28,3)*3.5+R*9)*2*np.pi*.9+np.sin(Y*2*np.pi*2+R*20)*1.4)*.5+.5;e=np.minimum(u%1,1-u%1)*512/k;h=ss(.5,5,e)*(.75+.12*fi+.13*b(30,29,3));L['bois']=(col((0,44,28,16),(.4,104,70,42),(.75,146,104,66),(1,182,140,96))(np.clip(no(h)*.62+R*.26+fi*.12,0,1)),h,2.0)
c=np.abs(np.sin((X*11+b(4,30,4)*2.6)*np.pi));h=no(c**.7+b(12,31,4)*.45+np.abs(b(7,32,3))*.5);L['ecorce']=(col((0,62,48,37),(.45,100,80,62),(.8,128,106,84),(1,150,130,106))(h),h,2.6)
ny=9;nx=9;ro=(Y*ny).astype(int);xs=X*nx+(ro%2)*.5;V=np.random.default_rng(33).random((ny,nx))[ro,xs.astype(int)%nx];u=xs%1-.5;v=(Y*ny)%1;h=(1-(u*2)**4)*(.45+v*.55)*ss(0,.1,1-v+.02);h=no(h+b(20,34,3)*.1);L['tuile']=(col((0,60,24,16),(.4,134,62,40),(.75,176,92,60),(1,206,130,92))(np.clip(h*.62+V*.4,0,1)),h,3.0)
h=no(b(7,35,6)*.6+b(50,36,2)*.2);L['crepi']=(col((0,190,172,140),(.5,222,208,178),(1,240,230,206))(h),h,1.0)
h,t=brins(37,4200,44,1.7,np.pi/2);L['chaume']=(col((0,74,56,26),(.4,142,112,58),(.75,186,156,90),(1,222,198,132))(np.clip(h*.55+t*.4,0,1)),h,2.2)
h=no(b(40,38,3)*.4+b(5,39,4)*.4+np.sin(b(3,40,2)*30)*.04);L['metal']=(col((0,118,112,106),(.5,160,156,150),(1,205,202,196))(h),h,.7)
d1,d2,i=cell(5,41);h=no(ss(0,.06,d2-d1)*.6+b(6,42)*.4+np.random.default_rng(43).random(25)[i]*.4);L['glace']=(col((0,86,142,182),(.5,150,198,224),(1,222,242,250))(h),h,1.6)
A=[];N=[];P=[]
# rugosité creux → bosse
RU=dict(herbe=(.95,.68),terre=(1,.78),roche=(.96,.66),sable=(.98,.8),neige=(.74,.42),cendre=(1,.74),sousbois=(.98,.58),paves=(.95,.42),pierre=(.96,.58),bois=(.9,.44),ecorce=(1,.8),tuile=(.86,.42),crepi=(.96,.84),chaume=(1,.74),metal=(.62,.2),glace=(.3,.05))
for k,(c,h,f) in L.items():
    h=no(h)
    if HD:h=no(h+b(170,90+len(A),2)*(.012 if k in('sable','neige','crepi','glace','metal') else .035))
    hs=G(h,(2.2*F if k in('neige','crepi') else .7),mode='wrap');gx=(np.roll(hs,-1,1)-np.roll(hs,1,1))*f*5*F;gy=(np.roll(hs,-1,0)-np.roll(hs,1,0))*f*5*F;l=np.sqrt(gx**2+gy**2+1)
    ao=np.clip(1-(G(h,6*F,mode='wrap')-h)*.9,.45,1.12)[...,None];A.append(np.clip(c*ao,0,1));N.append(np.stack([-gx/l*.5+.5,-gy/l*.5+.5,h],-1))
for k,(c,h,f) in L.items():
    h=no(h);r0,r1=RU[k];us=no(b(5,120+len(P),5));ru=np.clip(r0+(r1-r0)*ss(.2,.95,h)+(us-.5)*.16,.04,1);me=np.zeros((n,n))
    if k=='metal':ro=ss(.62,.8,us+(1-h)*.18);me=1-ro*.85;ru=np.clip(ru+ro*.4,0,1)
    oc=np.clip(1-(G(h,5*F,mode='wrap')-h)*1.7*min(1,f/2.4)-(G(h,16*F,mode='wrap')-h)*.5*min(1,f/2.4),.25,1);P.append(np.stack([oc,ru,me],-1))
im=lambda q:Image.fromarray((np.concatenate(q,0)*255).astype('uint8'))
a=im(A);m=im(N);o=im(P)
if HD:
    def gr(i,f,q):
        v=Image.new('RGB',(4*n,4*n))
        for k in range(16):v.paste(i.crop((0,k*n,n,k*n+n)),(k%4*n,k//4*n))
        v.save('../jeu/don/'+f,quality=q,method=6)
    gr(a,'couleurs-hd.webp',80);gr(m,'reliefs-hd.webp',84);sys.exit()
a.save('../jeu/don/couleurs.webp',quality=84);m.save('../jeu/don/reliefs.webp',quality=90);o.save('../jeu/don/pbr.webp',quality=86)
v=Image.new('RGB',(2048,2048))
for i in range(16):v.paste(a.crop((0,i*512,512,i*512+512)),(i%4*512,i//4*512))
v.resize((1000,1000)).save('/tmp/tex.png');print(list(L))
