# Fabrique le relief de l'île et du monde souterrain : hauteurs, matières, teintes, carte peinte, lieux.
import numpy as np, json, gzip
from numba import njit
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt, zoom
from PIL import Image
D='../jeu/don/'
def bruit(n,per,g,oct=5,gain=.5,crete=False):
    out=np.zeros((n,n));a=1;s=0
    y,x=np.mgrid[0:n,0:n]/n
    r=np.random.default_rng(g)
    for o in range(oct):
        p=int(per*2**o);G=r.random((p+1,p+1))*2*np.pi;gx,gy=np.cos(G),np.sin(G)
        X=x*p;Y=y*p;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j
        f=lambda di,dj:gx[j+dj,i+di]*(u-di)+gy[j+dj,i+di]*(v-dj)
        U=u*u*u*(u*(u*6-15)+10);V=v*v*v*(v*(v*6-15)+10)
        q=(f(0,0)*(1-U)+f(1,0)*U)*(1-V)+(f(0,1)*(1-U)+f(1,1)*U)*V
        q=(1-np.abs(q)*2.2)*2-1 if crete else q*1.5
        out+=q*a;s+=a;a*=gain
    return out/s
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
@njit(cache=True)
def erosion(h,nb,graine):
    np.random.seed(graine);n=h.shape[0]
    for k in range(nb):
        x=np.random.random()*(n-3)+1;y=np.random.random()*(n-3)+1;dx=0.;dy=0.;v=1.;w=1.;s=0.
        for it in range(48):
            i=int(x);j=int(y);u=x-i;t=y-j
            a=h[j,i];b=h[j,i+1];c=h[j+1,i];d=h[j+1,i+1]
            gx=(b-a)*(1-t)+(d-c)*t;gy=(c-a)*(1-u)+(d-b)*u;H=(a*(1-u)+b*u)*(1-t)+(c*(1-u)+d*u)*t
            if H<-3:break
            dx=dx*.1-gx*.9;dy=dy*.1-gy*.9;l=(dx*dx+dy*dy)**.5
            if l<1e-6:break
            dx/=l;dy/=l;x2=x+dx;y2=y+dy
            if x2<1 or y2<1 or x2>=n-2 or y2>=n-2:break
            i2=int(x2);j2=int(y2);u2=x2-i2;t2=y2-j2
            H2=(h[j2,i2]*(1-u2)+h[j2,i2+1]*u2)*(1-t2)+(h[j2+1,i2]*(1-u2)+h[j2+1,i2+1]*u2)*t2
            dh=H2-H;cap=max(-dh,.01)*v*w*5.
            if s>cap or dh>0:
                q=min(dh,s) if dh>0 else (s-cap)*.3
                s-=q;h[j,i]+=q*(1-u)*(1-t);h[j,i+1]+=q*u*(1-t);h[j+1,i]+=q*(1-u)*t;h[j+1,i+1]+=q*u*t
            else:
                q=min((cap-s)*.28,-dh);s+=q
                for m in range(-1,3):
                    for o in range(-1,3):
                        d2=(o-u)**2+(m-t)**2;p=max(0.,1.6-d2**.5)/6.9
                        if 0<=j+m<n and 0<=i+o<n:h[j+m,i+o]-=q*p
            v=(max(0.,v*v-dh*.35))**.5;w*=.985;x=x2;y=y2
    return h
N=1025;T=3200.;C=T/(N-1)
Z,X=np.mgrid[0:N,0:N]*C-T/2
def b(per,g,**k):return bruit(N,per,g,**k)
print('bruits')
b4=b(4,1);b8=b(8,2);b20=b(20,3);b60=b(60,4,oct=3);cr6=b(6,5,crete=True,oct=6,gain=.48);cr10=b(10,6,crete=True,oct=5)
wx=X+b(5,7,oct=3)*110;wz=Z+b(5,8,oct=3)*110
dist=lambda x,z:np.hypot(wx-x,wz-z)
# régions : centre, rayon plein, rayon de fondu
R={'foret':(-980,240,330,560),'desert':(960,900,400,640),'lac':(930,-190,250,430),'mont':(-160,-960,300,640),'creux':(-640,1010,240,440),'cendre':(990,-1060,230,440)}
W={k:1-ss(a,f,dist(x,z)) for k,(x,z,a,f) in R.items()}
cote=np.maximum(np.abs(wx)*.97,np.abs(wz)*1.0);cote=(np.abs(wx/1500)**3.2+np.abs(wz/1500)**3.2)**(1/3.2)
ile=1-ss(.84,.97,cote+b8*.13+b4*.12+b20*.03)
h=19+b4*17+b8*15+np.maximum(b20,0)*12+b60*1.1
buttes=ss(.27,.42,b8+b20*.1)*24;h+=buttes*(1-W['desert'])
h=h*(1-W['foret'])+(34+b8*26+b20*10+b60*1.5)*W['foret']
dune=np.abs(np.sin((X*.6+Z*.8)/46+b8*5+b20*1.3));mesa=ss(.2,.27,b8+b20*.12)*(34+b20*5)+ss(.36,.41,b8)*20
h=h*(1-W['desert'])+(10+(1-dune)**1.4*13+b4*6+mesa)*W['desert']
r=np.hypot(X+160,Z+960)/640;pic=np.clip(1-r,0,1);mont=pic**1.35*(330+cr6*150+cr10*55)+np.exp(-((X+160)**2+(Z+1010)**2)/150**2)*70+30
h=h*(1-W['mont'])+np.maximum(mont,h*.7)*W['mont']
h=h*(1-W['creux'])+(30+cr10*30+ss(.05,.3,b20)*16)*W['creux']
rv=np.hypot(X-990,Z+1060);vol=150*np.exp(-(rv/210)**2)+45+cr10*32;vol=np.where(rv<95,np.minimum(vol,118),vol)
h=h*(1-W['cendre'])+vol*W['cendre']
fond=-9-19*ss(.35,1,W['lac'])+b20*6;h=h*(1-ss(.12,.5,W['lac']))+fond*ss(.12,.5,W['lac'])
for x,z,rr,hh in [(930,-190,74,9),(770,-60,34,7),(1080,-60,38,8),(1020,-370,40,10),(790,-330,26,6)]:
    k=np.exp(-((X-x)**2+(Z-z)**2)/rr**2);h=h+k*(hh+20)*.95
h=h*ile+(-32)*(1-ile)
print('érosion');h=erosion(h.copy(),420000,9);h=gaussian_filter(h,.55)
alt=lambda x,z:float(map_coordinates(h,[[(z+T/2)/C],[(x+T/2)/C]],order=1)[0])
# lieux : nom, x, z, rayon du plat, fondu, (altitude)
L={'cabane':(-60,640,16,40),'village':(120,170,92,70),'ferme':(520,430,62,60),'oasis':(900,820,46,50),'ilePecheurs':(930,-190,34,26,5),'campMont':(-300,-470,28,50),'bivouac':(-600,560,18,40),
 'donjon1':(-1060,190,34,60),'donjon2':(1060,975,40,60),'gouffre':(-650,1000,30,26),'donjon4':(1060,-160,30,30,-13),'donjon5':(-160,-880,36,60),'donjon6':(985,-1010,62,60,118),
 'monolithe':(20,-190,22,60),'ruines':(-420,30,34,50),'phareEst':(610,-80,16,40)}
veil=[(-190,470),(330,560),(-330,300),(300,-120),(-120,-330),(420,120),(-720,60),(-900,470),(-1200,330),(-820,-160),(-1240,40),(720,680),(1060,700),(820,1100),(1210,800),(1230,1230),(770,-60),(1020,-370),(790,-330),(-520,-760),(130,-790),(-380,-1090),(-860,900),(-430,1190)]
for i,(x,z) in enumerate(veil):L[f'v{i}']=(x,z,9,22)
def plat(x,z,r,f,y=None):
    global h
    d=np.hypot(X-x,Z-z);y=max(alt(x,z),3.2) if y is None else y;k=1-ss(r,r+f,d);h=h*(1-k)+y*k;return y
niv={}
for k,v in L.items():niv[k]=plat(*v)
def courbe(P,pas=6):
    P=np.array(P,float);Q=[]
    for i in range(len(P)-1):
        p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)];n=max(2,int(np.hypot(*(p2-p1))/pas))
        for t in np.arange(n)/n:Q.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(Q+[P[-1]])
def champ(Q):
    # distance à la courbe et indice du point le plus proche
    m=np.ones((N,N),bool);idx=np.zeros((N,N),int);S=courbe(Q,1.5) if len(Q)<40 else Q
    for i,(x,z) in enumerate(S):
        a=int(round((x+T/2)/C));c=int(round((z+T/2)/C))
        if 0<=a<N and 0<=c<N:m[c,a]=False;idx[c,a]=i
    d,(jj,ii)=distance_transform_edt(m,return_indices=True);return d*C,idx[jj,ii],S
print('rivière et chemins')
riv=courbe([(-250,-560),(-215,-440),(-130,-300),(-70,-120),(-60,30),(-10,130),(5,300),(120,345),(260,300),(330,170),(440,30),(560,-40),(690,-110)],5)
nR=len(riv);y0=alt(-250,-560)-2;t=np.linspace(0,1,nR);pente=np.array([alt(*p) for p in riv])-1.2
nv=np.minimum.accumulate(np.minimum(pente,y0*(1-t)**1.25+0.05));nv=np.maximum(gaussian_filter(nv,4),0.05);nv=np.minimum.accumulate(nv);nv[-14:]=np.linspace(nv[-14],0,14)
d,ix,_=champ(riv);lit=nv[ix];lar=5.5+3.5*ix/nR
k=1-ss(lar*.55,lar*1.25,d);tr=ss(1.5,7,gaussian_filter(h,3));rive=(1-ss(lar*1.2,lar*1.2+46,d))*tr
h=h*(1-rive)+np.minimum(h,lit+1.2+np.maximum(d-lar,0)*.28)*rive*1.0;h=np.maximum(h,np.where((d<lar*2.6)&(d>lar*1.2)&(tr>.6),lit+.9,-99));h=h*(1-k)+(lit-2.6)*k
routes=[[(-60,640),(-40,540),(20,430),(60,300),(110,230),(120,170)],[(120,170),(260,215),(400,330),(520,430)],[(520,430),(640,540),(760,690),(900,820)],[(900,820),(980,900),(1060,975)],
 [(60,300),(-90,250),(-260,170),(-420,30),(-620,80),(-840,170),(-1060,190)],[(-40,540),(-300,560),(-600,560),(-660,780),(-650,1000)],[(120,170),(90,20),(20,-190),(-90,-350),(-300,-470),(-330,-620),(-240,-720),(-160,-880)],[(120,170),(300,60),(470,-60),(610,-80)],[(20,-190),(300,-420),(560,-700),(800,-880),(985,-1010)]]
ch=np.zeros((N,N))
for r_ in routes:
    q=courbe(r_,3);d2,i2,_=champ(q);yy=gaussian_filter(np.array([alt(*p) for p in q]),7,mode='nearest');kk=(1-ss(3,13,d2))*.85*(1-ss(lar*1.0,lar*1.6,-d+lar*2.2)*(d<lar*2.2))
    h=h*(1-kk)+yy[i2]*kk;ch=np.maximum(ch,1-ss(1.6,4.6,d2+b60*3))
k=1-ss(lar*.55,lar*1.25,d);h=h*(1-k)+np.minimum(h,lit-2.6)*k
# gouffre d'entrée du monde souterrain
dg=np.hypot(X+650,Z-1000);h-=(1-ss(12,19,dg))*26
gy,gx=np.gradient(h,C);pt=np.hypot(gx,gy)
# matières
sable=np.clip(W['desert']*1.5-.2,0,1);sable=np.maximum(sable,(1-ss(1.2,3.6,h+b60*1.5))*(1-W['cendre']));neige=ss(150,205,h+b20*34)*(W['mont']>.05)
cendre=np.clip(W['cendre']*1.8-.25+b60*.25,0,1);sous=np.clip(W['foret']*1.4-.2+b20*.35,0,1)
for k_ in ('village','ferme','cabane','campMont'):
    x,z,rr,_=L[k_][:4];ch=np.maximum(ch,(1-ss(rr*.12,rr*.5,np.hypot(X-x,Z-z)+b60*9))*.8)
bois=np.clip(W['foret']*1.25,0,1)*.95+ss(.18,.5,b20+b4*.4)*.35*(1-W['desert'])*(1-W['cendre'])+W['mont']*.32*(1-ss(130,190,h))
bois*=(1-ss(.55,.85,pt))*ss(2.5,5,h)*(1-ss(.2,.6,ch))
for k_,v in L.items():bois*=ss(v[2]*1.0+4,v[2]*1.0+16,np.hypot(X-v[0],Z-v[1]))
bois*=ss(lar+2,lar+9,d)
herbe=ss(1.5,4,h)*(1-ss(.5,.8,pt))*(1-sable)*(1-neige)*(1-cendre)*(1-ch*.95)*(1-(1-ss(lar,lar+3,d)))
def img(n,*c):Image.fromarray((np.clip(np.stack(c,-1),0,1)*255).astype('uint8')).save(D+n,lossless=True,quality=80,method=4)
img('mat1.webp',sable,neige,ch);img('mat2.webp',cendre,sous,herbe);img('mat3.webp',bois,W['desert'],W['mont'])
cree=lambda *c:np.array(c)[None,None]/255.
tein=cree(104,140,52)*(1-ss(-.4,.5,b8)[...,None])+cree(142,158,62)*ss(-.4,.5,b8)[...,None]
tein=tein*(1-W['foret'][...,None])+cree(66,112,50)*W['foret'][...,None];tein=tein*(1-W['mont'][...,None]*.7)+cree(108,134,84)*W['mont'][...,None]*.7
sec=np.clip(W['desert']*1.6+W['creux']*.7,0,1)[...,None];tein=tein*(1-sec)+cree(168,152,78)*sec;tein*=(1+b60*.14+b20*.18)[...,None]
Image.fromarray((np.clip(tein,0,1)*255).astype('uint8')).resize((512,512),3).save(D+'teinte.webp',quality=88)
reg=np.zeros((N,N),'uint8')
for i,k_ in enumerate(['foret','desert','lac','mont','creux','cendre']):reg[W[k_]>.42]=i+1
reg[np.hypot(X-120,Z-170)<125]=7;reg[np.hypot(X-520,Z-430)<105]=8
def bin16(n,H,lo,hi):
    q=np.round((H-lo)/(hi-lo)*65535).astype('int64');e=q.copy();e[:,1:]-=q[:,:-1];e[0]=q[0];e[1:,0]=q[1:,0]-q[:-1,0];e[0,1:]=q[0,1:]-q[0,:-1];e[0,0]-=65536*(e[0,0]>32767);e=((e<<1)^(e>>63))&0x1ffff
    e=e.astype('uint32')&0xffff;open(D+n,'wb').write(gzip.compress((e&255).astype('uint8').tobytes()+(e>>8).astype('uint8').tobytes(),9))
lo,hi=-45.,520.;h=np.clip(h,lo,hi);bin16('relief.bin',h,lo,hi)
# carte peinte
from numpy.linalg import norm
ho=gaussian_filter(h,.8);gy,gx=np.gradient(ho,C);n=np.dstack([-gx,np.ones_like(gx)*.9,-gy]);n/=norm(n,axis=2,keepdims=True);om=np.clip(n@np.array([-.55,.62,-.55]),0,1)
P=cree(214,200,150)*np.ones((N,N,1))
def m(P,c,k):return P*(1-k[...,None])+cree(*c)*k[...,None]
P=m(P,(150,170,96),herbe*.9);P=m(P,(92,128,74),np.clip(bois*1.2,0,1));P=m(P,(226,190,120),sable);P=m(P,(104,88,86),cendre);P=m(P,(240,242,240),neige);P=m(P,(150,134,116),ss(.6,1,pt)*.75);P=P*(.45+.8*om)[...,None];P=m(P,(206,170,110),ch*.85)
eau=(h<0)|(d<lar*.95);prof=ss(0,-26,-(-h)) if 0 else np.clip(-h/28,0,1);P=np.where(eau[...,None],cree(92,146,158)*(1-prof[...,None]*.45),P)
bord=gaussian_filter((h<0).astype(float),1.4);P=m(P,(60,48,36),np.clip(1-abs(bord-.5)*3.4,0,1)*.7);P*=(1+b60*.05)[...,None]
Image.fromarray((np.clip(P,0,1)*255).astype('uint8')).resize((1536,1536),3).save(D+'carte.webp',quality=86)
# monde souterrain
n2=513;T2=900.;C2=T2/(n2-1);Z2,X2=np.mgrid[0:n2,0:n2]*C2-T2/2
B=lambda per,g,**k:bruit(n2,per,g,**k)
s4=B(4,31);s10=B(10,32);s30=B(30,33,oct=3);cr=B(6,34,crete=True)
f=16+s4*22+s10*11+s30*1.6+ss(.25,.6,cr)*9;bordr=ss(330,425,np.hypot(X2,Z2)+s10*90);f=f*(1-bordr)+(120+cr*30)*bordr
lave=courbe([(-330,-60),(-190,-10),(-80,70),(40,60),(150,-20),(300,10)],3);dl=np.full((n2,n2),1e9)
for x,z in lave:dl=np.minimum(dl,np.hypot(X2-x,Z2-z))
f=f*(1-(1-ss(9,34,dl)))+1.*(1-ss(9,34,dl));f=np.minimum(f,1+dl*0+200);f=f-(1-ss(7,14,dl))*4
LS={'arrivee':(0,300,20,30,14),'bourg':(-170,170,34,40),'forge':(40,-260,36,46,22),'s0':(210,190,9,22),'s1':(-250,-190,9,22)}
nivs={}
for k_,v in LS.items():
    x,z,r_,fo=v[:4];i,j=int((x+T2/2)/C2),int((z+T2/2)/C2);y=v[4] if len(v)>4 else float(max(f[j,i],5));kk=1-ss(r_,r_+fo,np.hypot(X2-x,Z2-z));f=f*(1-kk)+y*kk;nivs[k_]=y
c2=np.zeros((n2,n2))
for r_ in [[(0,300),(-60,220),(-170,170),(-140,60),(-60,-60),(-20,-160),(40,-260)],[(-60,220),(90,230),(210,190)],[(-60,-60),(-160,-110),(-250,-190)]]:
    q=courbe(r_,2);dd=np.full((n2,n2),1e9);ii=np.zeros((n2,n2),int)
    for a,(x,z) in enumerate(q):
        e=np.hypot(X2-x,Z2-z);mm=e<dd;dd[mm]=e[mm];ii[mm]=a
    yy=np.array([f[int((z+T2/2)/C2),int((x+T2/2)/C2)] for x,z in q]);yy=np.maximum(gaussian_filter(yy,9,mode='nearest'),3.2)
    kk=(1-ss(3,12,dd))*.95;f=f*(1-kk)+yy[ii]*kk;c2=np.maximum(c2,1-ss(1.6,4,dd))
bin16('gouffre.bin',np.clip(f,-10,180),-10.,180.)
g2,g1=np.gradient(f,C2);p2=np.hypot(g1,g2)
Image.fromarray((np.clip(np.stack([ss(-.1,.3,s10+s30*.3)*(1-ss(.6,.9,p2)),c2,1-ss(6,16,dl)],-1),0,1)*255).astype('uint8')).save(D+'gmat.webp',lossless=True)
n=np.dstack([-g1,np.ones_like(g1),-g2]);n/=norm(n,axis=2,keepdims=True);om=np.clip(n@np.array([-.55,.62,-.55]),0,1);P=cree(92,82,112)*np.ones((n2,n2,1));P=m(P,(74,126,128),ss(0,.5,s10)*.6);P=P*(.35+.9*om)[...,None];P=m(P,(190,160,130),c2*.8);P=m(P,(240,120,40),1-ss(8,13,dl));P=m(P,(28,24,36),bordr*.9)
Image.fromarray((np.clip(P,0,1)*255).astype('uint8')).resize((900,900),3).save(D+'gcarte.webp',quality=86)
Image.fromarray(reg).save(D+'regions.png')
J={'taille':T,'n':N,'lo':lo,'hi':hi,'lieux':{k_:[v[0],round(niv[k_],2),v[1],v[2]] for k_,v in L.items()},'riviere':[[round(float(a),1),round(float(c),1),round(float(e),2),round(float(5.5+3.5*i/nR),1)] for i,((a,c),e) in enumerate(zip(riv,nv)) if i%2==0 or i==nR-1],
 'routes':[[[round(float(a)),round(float(c))] for a,c in courbe(r_,30)] for r_ in routes],'gouffre':{'taille':T2,'n':n2,'lo':-10,'hi':180,'lieux':{k_:[v[0],round(nivs[k_],2),v[1],v[2]] for k_,v in LS.items()},'lave':[[round(float(a)),round(float(c))] for a,c in lave[::5]]}}
json.dump(J,open(D+'monde.json','w'),separators=(',',':'))
print({k_:round(v,1) for k_,v in niv.items()},'max',h.max(),'riv',nv[0]);print(nivs)
