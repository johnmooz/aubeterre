import{joue}from'./jeu.mjs';const V={
lacS:()=>{J.ciel.heure=18.4;J.ciel.couv=J.ciel.couvV=.3;const[x,,z]=J.monde.lieux.ilot||[1040,0,-150];va(930,-30,1.9);avance(1)},
aube:()=>{J.ciel.heure=7.3;J.ciel.couv=J.ciel.couvV=.2;va(-1006,190,1.15);J.cam.pitch=.02;avance(1)},
pluie:()=>{J.ciel.heure=11;J.ciel.couv=J.ciel.couvV=1;va(120,200,3.14);J.pluie=1;avance(1);J.G.mouille.value=1;avance(.5);J.G.mouille.value=1},
pluie2:()=>{va(120,186,3.14);J.cam.pitch=.22;J.ciel.couv=J.ciel.couvV=1;avance(.6);J.G.mouille.value=1},
nuit:()=>{J.ciel.couv=J.ciel.couvV=.2;J.G.mouille.value=0;J.pluie=0;J.ciel.heure=20.9;va(120,196,3.14);J.cam.pitch=.1;avance(1)},
d2:()=>{J.porteP=J.J.p.clone();J.retL='ile';J.metDonjon('d2');const s=J.lieu.salles.L;J.J.place(J.J.p.clone().set(s.cx+8,0,s.cz),-1.57);J.cam.yaw=-1.57;J.cam.saut=1;avance(1.2)},
d5:()=>{J.lieu.fin();J.metDonjon('d5');avance(1.2)},
d1:()=>{J.lieu.fin();J.metDonjon('d1');avance(1.2)},
maison:()=>{J.lieu.fin&&J.lieu.fin();J.metLieu(J.ile);J.ciel.heure=12;J.entreMaison(J.ile,J.ile.logis.find(m=>m.H.id==='auberge'));avance(1)},
boss:()=>{J.metDonjon('d4');const s=J.lieu.salles.G,v=s.entree;J.J.place(J.J.p.clone().set(v.x+3,0,v.z),1.57);avance(6.6)},
midi:()=>{J.cine=null;J.boss=null;J.ui.cine(null);J.lieu.fin();J.metLieu(J.ile);J.ciel.heure=13;J.ciel.couv=J.ciel.couvV=.3;va(-46,600,-2.95);avance(1)},
neige:()=>{J.S.tenue='heros-froid';J.J.equipe();J.ciel.heure=9;va(-166,-846,3.0);avance(2)},
sable:()=>{J.ciel.heure=17.4;va(893,842,2.7);avance(1)},
gouffre:()=>{J.metLieu(J.gouf);va(-120,-60,-2.4);avance(1)}};
const q=process.argv[2],Q=+(process.argv[3]||3);await joue(async p=>{p.on('console',m=>{if(/error|warn/.test(m.type()))console.log(m.text().slice(0,900))});p.on('pageerror',e=>console.log('PAGE',e.message));await p.evaluate(async()=>{window.E=(await import('./js/entree.js')).E;J.G=(await import('./js/base.js')).G;debut({armes:['epee2'],arme:'epee2',boucliers:['bouclier2'],bouclier:'bouclier2',pvMax:28,pv:28,flags:{oriane:1,maire:1,epee:1}});J.triche=1});
for(const n in V){if(q&&q!=='tout'&&!n.match(q))continue;await p.evaluate('window.f='+V[n].toString());const e=await p.evaluate(()=>{try{f();J.ui.q.hr.classList.remove('on');J.ui.q.hn.innerHTML=''}catch(e){return e.stack}});if(e)console.log(n,e.slice(0,300));await p.waitForTimeout(900);await p.photo('e-'+n)}},{q:Q,port:8171});
