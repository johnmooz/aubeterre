// Icône et images de la page
import{joue}from'./jeu.mjs';import{execSync}from'child_process';const O='/home/claude/aubeterre/';
const etapes=[['menu',()=>{}],
['plaine',()=>{debut(EQ({}));J.ciel.heure=9.5;va(-46,600,-2.95);avance(1.4)}],
['cheval',()=>{const m=J.ile.ents.find(e=>e.nom==='cheval');m.p.set(300,J.ile.base(300,420),420);m.cap=-2.4;m.monte();J.J.p.copy(m.p);J.cam.yaw=-2.0;J.cam.pitch=.16;J.cam.saut=1;J.ciel.heure=17.6;E.mode='tactile';E.jy=-1;avance(2.2);E.jy=0;J.cam.yaw=-1.6}],
['village',()=>{J.J.mont&&J.J.descend();J.ciel.heure=10.5;va(120,206,3.14);J.cam.pitch=.12;avance(1.2)}],
['troupeau',()=>{J.ciel.heure=17.3;const m=J.ile.ents.find(e=>e.id==='t1_1');va(m.p.x+7,m.p.z+5,-2.1);J.cam.pitch=.14;avance(2)}],
['maison',()=>{J.ciel.heure=12;J.entreMaison(J.ile,J.ile.logis.find(m=>m.H.id==='erudit'));avance(1)}],
['soir',()=>{J.sortMaison();J.ciel.heure=20.5;va(120,192,3.14);J.cam.pitch=.1;avance(2)}],
['camp',()=>{const g=J.ile.pop.find(g=>g.id==='k0');va(g.x-1,g.z+6,3.05);J.triche=1;avance(1.5);J.J.garde=true}],
['foret',()=>{J.ciel.heure=8.6;J.ciel.couv=J.ciel.couvV=.2;va(-1006,190,-1.57);avance(1.5)}],
['desert',()=>{J.S.tenue='heros-chaud';J.J.equipe();J.ciel.heure=17.2;va(893,842,2.7);avance(1.5)}],
['montagne',()=>{J.S.tenue='heros-froid';J.J.equipe();J.ciel.heure=9;va(-166,-846,3.0);avance(3)}],
['lac',()=>{J.S.tenue='heros-plongee';J.J.equipe();J.ciel.heure=12;va(1040,-150,2.0);avance(1);E.tac.acc=true;avance(2.2);E.jy=-1;avance(1.2);E.tac={};E.jy=0;J.cam.yaw=2.0;J.cam.pitch=.12}],
['profondeurs',()=>{J.S.tenue='heros';J.J.equipe();J.metLieu(J.gouf);va(-120,-60,-2.4);avance(1.6)}],
['citadelle',()=>{J.metLieu(J.ile);J.S.flags.barriere=1;J.ciel.heure=19;va(985,-958,3.14);J.cam.pitch=-.12;avance(2)}],
['donjon',()=>{J.porteP=J.J.p.clone();J.retL='ile';J.metDonjon('d2');const s=J.lieu.salles.L;J.J.place(J.J.p.clone().set(s.cx+8,0,s.cz),-1.57);J.cam.yaw=-1.57;J.cam.saut=1;avance(1.8)}],
['boss',()=>{J.lieu.fin();J.metDonjon('d5');const s=J.lieu.salles.G,v=s.entree;J.J.place(J.J.p.clone().set(v.x+3,0,v.z),1.57);avance(6.6)}],
['combat',()=>{J.cine=null;J.boss=null;J.ui.cine(null);J.lieu.fin();J.metDonjon('d3');const s=J.lieu.salles.G;J.J.place(J.J.p.clone().set(s.cx,0,s.z1-7),3.14);avance(8.6);const b=J.boss;b.p.set(s.cx,0,s.cz);b.dit('slam');J.J.place(J.J.p.clone().set(s.cx+1,0,s.cz+7),3.14);J.cam.yaw=3.3;J.cam.saut=1;avance(1.4)}],
['carte',()=>{J.boss=null;J.lieu.fin();J.metLieu(J.ile);va(120,225,3.1);const u=J.explo.ile;for(let j=0;j<64;j++)for(let i=0;i<64;i++)if(Math.hypot(i-30,j-34)<19||Math.hypot(i-13,j-36)<8)u[j*64+i]=1;J.S.donj.v0={boss:1};J.S.donj.v5={boss:1};J.ui.carte('ile')}]];
const q=process.argv[2];await joue(async p=>{await p.evaluate(async()=>{window.E=(await import('./js/entree.js')).E;window.EQ=o=>({armes:['epee1','epee2'],arme:'epee2',boucliers:['bouclier2'],bouclier:'bouclier2',tenues:['heros','heros-chaud','heros-froid','heros-plongee'],objets:['arc','bombes','grappin'],objet:'arc',fleches:32,bombes:8,argent:186,eclats:2,pvMax:28,pv:26,end:124,nour:{pomme:4,viande:2,potage:0},flags:{oriane:1,maire:1,epee:1,d1:1,d2:1,gouffre:1,chaud:1,froid:1,plongee:1},...o})});
 for(const[n,f]of etapes){try{await p.evaluate('window.f='+f.toString());await p.evaluate(()=>{f();J.ui.q.hr.classList.remove('on');J.ui.q.hn.innerHTML='';E.mode='clavier'});await p.waitForTimeout(900);if(!q||n.match(q)){await p.photo('c-'+n);execSync(`python3 -c "from PIL import Image;Image.open('/tmp/c-${n}.png').convert('RGB').save('${O}captures/${n}.webp',quality=82)"`)}}catch(e){console.log(n,e.message.slice(0,300))}}},{q:3,port:8170});
