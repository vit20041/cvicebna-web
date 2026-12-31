let CV=[];
{'use strict';
const HORE_NIZE={"tenor":"","bas":"Na basový trombon hraj stejné polohy s větším objemem vzduchu a v pohodlné dynamice. Od Es níž pokračuješ s ventilem. Čísla jsou pro kvartový ventil F; druhým ventilem si můžeš cestu zkrátit podle ladění svého nástroje.","alt":"Altový trombon in Es: čísla poloh zůstávají, zní to o kvartu výš. Polohy jsou kratší než na tenoru, takže intonaci hlídej uchem, ne pamětí ruky. Hraj lehčeji, výška nepotřebuje větší tlak.","barit":"Na baskřídlovku znamenají polohy hmaty: 1. poloha 0, 2. = 2, 3. = 1, 4. = 1-2, 5. = 2-3, 6. = 1-3 (nebo 4), 7. = 1-2-3 (nebo 2-4). Hmaty 1-3 a 1-2-3 jsou vysoko, pomůže čtvrtý ventil nebo vysunutý třetí snižec."};
const $=i=>document.getElementById(i),el=Vstup.el;
const VYCH={cv:'',pub:'',nastroj:'tenor',klic:{},styl:'auto',harm:'klidna',navaz:'takt',polohy:{},verze:'a',cist:false,A:442,odpocet:true,znacky:true,doprovod:false,smycka:false,zoom:100,tempo:{},trans:{},mix:{smycce:80,zeste:80,klavir:85,harfa:65,bas:78,bici:70,vzor:0,metronom:0}};
const klon=()=>JSON.parse(JSON.stringify(VYCH));let s=klon(),PO={},PUB={},SEZ=[];
const nactiProfil=()=>{const x=Vstup.profil.cti();s={...klon(),...x.set,mix:{...VYCH.mix,...(x.set||{}).mix},smycka:false};PO=x.po||{}};
const uloz=()=>Vstup.profil.pis({set:s,po:PO});
const kl=(c=cv())=>s.pub+'/'+c.id,po=c=>PO[kl(c)];
const cv=()=>CV.find(c=>c.id===s.cv),klic=()=>s.klic[s.nastroj]||Hudba.NASTROJE[s.nastroj].klic,styl=()=>s.styl==='auto'?cv().styl:s.styl,polohy=()=>{const R=Hudba.rozsahy(cv(),s.nastroj),p=s.polohy[s.nastroj]||(s.nastroj==='bas'?'V':'7');return R.includes(p)||!R.length?p:'7'},bpm=()=>s.tempo[kl()]||cv().bpm;
let S,ctx,H,tk=null,tkP,k=0,mapa=[],takty=[],nacita=false,posl=0;

/* volby */
const seg=(id,L,get,set)=>{const e=$(id);e.setAttribute('role','group');const kr=()=>{e.textContent='';for(const[v,t]of typeof L==='function'?L():L){const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',get(v));b.onclick=()=>{set(v);uloz();kr()};e.append(b)}};return kr};
const prekresli=[
 seg('styl',[['auto','Podle cvičení'],['smycce','Smyčce'],['zeste','Žesťový chorál'],['klavir','Klavír s kontrabasem'],['orchestr','Orchestr']],v=>s.styl===v,v=>{s.styl=v;zvukZmena()}),
 seg('harm',()=>cv().melodie?[['bohata','Akordy'],['bordun','Bordun']]:[['klidna','Jeden akord'],['bordun','Bordun'],...(cv().bohata?[['bohata','Bohatá']]:[])],v=>v===harm(),v=>{s.harm=v;znovu()}),
 seg('navaz',[['noty','Podle not'],['takt','Takt na nádech'],['ceka','Počká na mě']],v=>s.navaz===v,v=>{s.navaz=v;znovu()}),
 seg('polohy',()=>{const L=Hudba.rozsahy(cv(),s.nastroj),b=s.nastroj==='barit',v=!cv().dal||cv().dal.some(x=>/V|vent/.test(x[1])),N={'6':b?'Bez 1-2-3':'Bez 7. polohy','7':'Jako v sešitu','V':!v?'I nepovinné':b?'Dál se 4. ventilem':'Dál s ventilem'};return L.map(x=>[x,N[x]])},v=>polohy()===v,v=>{s.polohy[s.nastroj]=v;znovu()}),
 seg('verze',()=>['a','b'].map(v=>[v,(cv().cislo)+v+' · '+(cv().verze?Hudba.stav(cv(),{...volby(),verze:v}).U[0].nazev:'')]),v=>(cv().verze?s.verze:'a')===v,v=>{s.verze=v;znovu()}),
 seg('lad',[[false,'Temperované'],[true,'Čisté']],v=>s.cist===v,v=>{s.cist=v;zvukZmena()}),
 seg('zap',[['odpocet','Takt předem'],['metronom','Metronom'],['vzor','Předehrát můj part'],['znacky','Akordové značky'],['doprovod','Doprovod v notách']],v=>v==='metronom'||v==='vzor'?s.mix[v]>0:s[v],v=>{if(v==='metronom'||v==='vzor'){s.mix[v]=s.mix[v]>0?0:75;mix();if(H)H.st.hlas(v);if(v==='vzor')zvuky()}else s[v]=!s[v];if(H)H.set({odpocet:s.odpocet});if(v==='znacky'||v==='doprovod')sazba()})];
const harm=()=>cv().melodie?(s.harm==='bordun'?'bordun':'bohata'):s.harm==='bohata'&&!cv().bohata?'klidna':s.harm;
const trans=()=>(s.trans||{})[kl()]||0;
const volby=()=>({nastroj:s.nastroj,posun:trans(),harm:harm(),navaz:s.navaz,polohy:polohy(),verze:s.verze});
const POP={harm:{bohata:'Akordy se pod tebou mění, tvoje tóny do nich vždycky patří.',klidna:'Celou polohu zní jeden akord. Mění se jen tam, kde to tvoje tóny potřebují.',bordun:'Jen základní tón a kvinta. Nejpřísnější kontrola ladění.'},
 navaz:{noty:'Poloha navazuje hned, nádech je jen v zapsané pomlce.',takt:'Po každé poloze je takt navíc na nádech, ve kterém už slyšíš novou tóninu.',ceka:'Drží se akord nové polohy. Klepni kamkoli (nebo mezerník či pedál) a po jednom taktu jdeš dál.'},
 lad:{true:'Akordy bez rázů: velká tercie o 14 centů níž, malá o 16 výš než na ladičce.',false:'Stejně jako klavír a běžná ladička.'}};
function popisky(){const c=cv();{const N=$('nazev');N.children[0].textContent=c.cislo;const sp=N.children[1];sp.textContent=c.nazev;const sm=document.createElement('small');sm.textContent='Úroveň '+c.uroven+(po(c)?.hod?' · naposledy '+po(c).hod+' z 5':'');sp.append(sm)}$('pub').textContent=PUB.nazev;$('kdo').textContent=Vstup.profil.jmeno||'Host';$('zdroj').textContent=PUB.zdroj||'';$('harmp').textContent=POP.harm[harm()];$('navazp').textContent=POP.navaz[s.navaz];$('ladp').textContent=POP.lad[s.cist];$('navazs').hidden=!!c.melodie;$('polohys').hidden=Hudba.rozsahy(c,s.nastroj).length<2;$('verzes').hidden=!c.verze;$('jak').hidden=Vstup.profil.host();$('postups').hidden=Vstup.profil.host();postup();$('kde').querySelectorAll('button').forEach(b=>b.style.visibility=c.melodie?'hidden':'');
 $('ao').textContent=s.A+' Hz';$('vo').textContent=s.zoom+' %';const R=[...c.rady].filter(r=>s.nastroj==='bas'||!/basový/.test(r[0]));if(trans())R.push(['Transpozice','Cvičení je posunuté o '+Math.abs(trans())+' půltónů '+(trans()>0?'výš':'níž')+' než v sešitu, proto se nezobrazují polohy ani hmaty. Vrátíš ho volbou tóniny bez čísla v závorce.']);if(HORE_NIZE[s.nastroj])R.push([Hudba.NASTROJE[s.nastroj].jm,HORE_NIZE[s.nastroj]]);
 $('rady').textContent='';for(const[a,b]of R){const d=document.createElement('div'),x=document.createElement('dt'),y=document.createElement('dd');x.textContent=a;y.textContent=b;d.append(x,y);$('rady').append(d)}
 prekresli.forEach(f=>f());mix();tempo();vyber();kde();smy()}
function vyber(){const c=cv();$('cast').textContent='';for(const x of PUB.casti){const b=document.createElement('button');b.textContent=x;b.setAttribute('aria-pressed',x===c.cast);b.onclick=()=>x!==cv().cast&&otevri((CV.find(q=>q.cast===x&&!po(q))||CV.find(q=>q.cast===x)).id);$('cast').append(b)}
 const n=$('nastroj'),l=$('klic');if(!n.options.length){for(const i in Hudba.NASTROJE)n.add(new Option(Hudba.NASTROJE[i].jm,i));for(const i in Hudba.KLICE)0}l.textContent='';for(const i in Hudba.KLICE)if(i!=='housleB'||!Hudba.NASTROJE[s.nastroj].psano)l.add(new Option((x=>x[0].toUpperCase()+x.slice(1))(Hudba.KLICE[i][0].replace(/ \(.*/,'')),i));n.value=s.nastroj;l.value=klic();const t=$('tonina');t.textContent='';for(let x=6;x>=-6;x--){const u=Hudba.stav(cv(),{...volby(),posun:x,navaz:'noty'}).U[0];t.add(new Option(u.nazev+(x?(x>0?' (+':' (−')+Math.abs(x)+')':''),x))}t.value=trans()}
function mix(){const M=$('mix');M.textContent='';const jde=new Set([...Zvuk.STYLY[styl()],'vzor','metronom']);for(const i in Zvuk.SKUPINY){if(!jde.has(i))continue;const l=document.createElement('label'),t=document.createElement('span'),r=document.createElement('input'),o=document.createElement('output');t.textContent=Zvuk.SKUPINY[i];r.type='range';r.id='mix-'+i;r.min=0;r.max=100;r.value=s.mix[i];const u=()=>{o.textContent=r.value;r.style.setProperty('--h',r.value+'%')};u();r.oninput=()=>{const b=s.mix[i];s.mix[i]=+r.value;u();uloz();if(H)H.st.hlas(i);if(i==='vzor'&&!b)zvuky();if(i==='vzor'||i==='metronom')prekresli[6]()};l.append(t,r,o);M.append(l)}}
function tempo(d){const c=cv();if(d){const v=Math.max(Math.round(c.bpm*.4),Math.min(Math.round(c.bpm*1.7),bpm()+d));s.tempo[kl()]=v;uloz();if(H)H.set({bpm:v})}$('to').textContent=bpm();const m=document.createElement('small');m.textContent=({.5:'♪',1:'♩',1.5:'♩.',2:'půlka',3:'půlka.'}[c.j]||'♩')+(bpm()===c.bpm?(c.volne?' návrh':' z not'):' / '+c.bpm);$('to').append(m)}
function kde(){const u=S&&S.U[k];if(!u)return;$('kdet').textContent=u.pol<0?cv().cislo+(cv().verze?s.verze:'')+' · '+u.nazev:u.titul.replace(/^h/,'H')}
function smy(){$('smy').setAttribute('aria-pressed',s.smycka);0}

/* stav skladby */
function stav(){S=Hudba.stav(cv(),volby());k=Math.min(k,S.U.length-1)}
function znovu(){const h=H&&H.hraje;if(h)stop();stav();popisky();sazba();if(h)hraj()}
function otevri(id){stop();s.cv=id;k=0;Vstup.posli('otevřel '+PUB.nazev+' '+cv().cast+' '+cv().cislo);uloz();stav();popisky();sazba();scrollTo({top:0});zvuky()}
function zvukZmena(){const h=H&&H.hraje;if(h)stop();ladit(false);popisky();zvuky();if(h)hraj()}

/* noty */
let casS=0,klicS='';
/* dvě kola: nejdřív změřit takty bez zalomení, pak zalomit tak, aby se nic nestlačilo; když se nevejde ani jeden takt, zmenšit */
function vysaz(W,sc,od={}){const O=(sc,z)=>({pageWidth:Math.round(W*100/sc),pageHeight:60000,adjustPageHeight:true,scale:Math.round(sc),breaks:z,header:'none',footer:'none',font:'Bravura',pageMarginTop:70,pageMarginBottom:20,pageMarginLeft:10,pageMarginRight:10,spacingSystem:s.doprovod?10:naSirku()?6:8,spacingStaff:s.doprovod?9:7,spacingLinear:.27,slurMargin:1.6,svgViewBox:true,mnumInterval:cv().melodie?0:64,minLastJustification:0,lyricSize:4,fingeringScale:.85,xmlIdSeed:1,...od});
 const o={klic:klic(),doprovod:s.doprovod,znacky:s.znacky};let x=Hudba.xml(S,{...o,zlomy:new Set});x.xml=x.xml.replace(/<print new-system="yes"\/>/g,'');tk.setOptions({...O(sc,'none'),pageWidth:60000});tk.loadData(x.xml);let p=null;const g=tk.renderToSVG(1);
 for(let i=0;i<2;i++){p=Hudba.rozvrh(g,x.mapa,W*100/sc-20);if(!p||p.nej<=1||i)break;sc=Math.max(sc*.7,sc/p.nej*.995)}
 x=Hudba.xml(S,p?{...o,zlomy:p.zlomy}:{...o,sirka:W*46/sc});tk.setOptions(O(sc,'encoded'));tk.loadData(x.xml);return x}
/* dočištění: oblouk nad posuvky a hlavy, akordová značka nad oblouk */
function uhlad(kor){const sv=kor.querySelector('svg');if(!sv)return;const R=(e)=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,a:r.top,b:r.bottom}},vn=kor.querySelector('svg svg')||sv,kr=1/(vn.getScreenCTM().a||1);
 const mez=(kor.querySelector('.notehead')?R(kor.querySelector('.notehead')):{a:0,b:6}),g=(mez.b-mez.a)||6;
 for(const st of kor.querySelectorAll('g.system')){const P=[...st.querySelectorAll('.staff:first-of-type .accid use,.staff .notehead,.staff .artic use,.staff .ornam use,.staff .trill use')].filter(e=>e.closest('.staff')===e.closest('.measure').querySelector('.staff')).map(R).filter(x=>x.r>x.l);const OB=[];
  for(const o of st.querySelectorAll('g.slur')){const p=o.querySelector('path');if(!p)continue;const b=R(o);const L=p.getTotalLength(),m=p.getScreenCTM(),B=[];for(let i=0;i<=20;i++){const q=p.getPointAtLength(L/2*i/20);B.push([m.a*q.x+m.e,m.d*q.y+m.f])}B.sort((a,b)=>a[0]-b[0]);
   const y=x=>{for(let i=1;i<B.length;i++)if(x<=B[i][0]){const[a,c]=[B[i-1],B[i]];return a[1]+(c[1]-a[1])*(c[0]===a[0]?0:(x-a[0])/(c[0]-a[0]))}return B[B.length-1][1]};
   let zv=0;for(const q of P){const x=(q.l+q.r)/2;if(x<b.l+1||x>b.r-1||q.a>b.b+g*3)continue;const n=y(Math.max(q.l,b.l))-(q.a-g*.18),n2=y(Math.min(q.r,b.r))-(q.a-g*.18);zv=Math.max(zv,Math.min(n,n2)>-g*.1?Math.max(n,n2):Math.max(0,Math.max(n,n2)))}
   zv=Math.min(zv,g*2.4);if(zv>.3)o.setAttribute('transform',`translate(0 ${-zv*kr})`);for(const q of B)OB.push([q[0],q[1]-zv])}
  const F=[...st.querySelectorAll('.fermata use,.artic use,.trill use')].map(R);
  const zk=t=>{const y=t.querySelector('[y]')||t,m=t.getScreenCTM();return m.d*parseFloat(y.getAttribute('y')||0)+m.f+g*.15};let NA=[];
  const volno=(q)=>{let vr=1e9;for(const[x,y]of OB)if(x>q.l-2&&x<q.r+2)vr=Math.min(vr,y);for(let i=0;i+1<OB.length;i++){const[a,c]=[OB[i],OB[i+1]];if(c[0]>=a[0]&&a[0]<=q.l&&c[0]>=q.r&&c[0]-a[0]<400)vr=Math.min(vr,Math.min(a[1],c[1]))}for(const x of[...P,...F,...NA])if(x.r>q.l&&x.l<q.r)vr=Math.min(vr,x.a);return vr-g*.35};
  const hv=[];for(const d of st.querySelectorAll('g.dir')){const t=d.querySelector('text');if(!t)continue;const q=R(t),b=zk(t),z=Math.max(0,b-volno(q));if(z>.3)d.setAttribute('transform',`translate(0 ${-z*kr})`);hv.push({l:q.l,r:q.r,a:b-z-g*1.75})}NA=hv;
  let zh=0;const HA=[];for(const h of st.querySelectorAll('g.harm')){const t=h.querySelector('text');if(!t)continue;zh=Math.max(zh,zk(t)-volno(R(t)));HA.push(h)}
  if(zh>.3)for(const h of HA)h.setAttribute('transform',`translate(0 ${-zh*kr})`);
 }}
function sazba(){const p=[s.pub,s.cv,s.nastroj,klic(),s.navaz,harm(),polohy(),s.verze,trans(),s.znacky,s.doprovod,s.zoom,document.body.className,$('noty').clientWidth].join();if(!tk||p===klicS)return;klicS=p;clearTimeout(casS);casS=setTimeout(()=>{try{const W=$('noty').clientWidth-16,uz=W<560,sc=(uz?38:naSirku()?40:W>700?58:46)*(document.body.classList.contains('pult')&&!uz&&!naSirku()?1.18:1)*s.zoom/100;const x=vysaz(W,sc);
 $('svg').innerHTML=tk.renderToSVG(1);uhlad($('svg'));mapa=x.mapa;takty=[...$('svg').querySelectorAll('g.measure')];$('zpr').hidden=true;pas(prvni(k),true)}catch(e){console.error(e);$('zpr').hidden=false;$('zpr').textContent='Noty se nepodařilo vysázet: '+e.message}},10)}
const railek=()=>matchMedia('(min-width:960px) and (min-height:521px) and (orientation:landscape)').matches;
const naSirku=()=>matchMedia('(max-height:520px) and (orientation:landscape)').matches;
const prvni=u=>mapa.findIndex(m=>m.ui===u);
function pas(i,tise){const g=takty[i],e=$('pas');if(!g){e.hidden=true;return}const c=$('noty').getBoundingClientRect();let a=1e9,b=-1e9;const st=[...g.querySelectorAll('g.staff')],R=st.map(x=>{const L=[...x.children].filter(y=>y.tagName==='path');const q=L.length?L:[x];const r=q.map(y=>y.getBoundingClientRect());return{l:Math.min(...r.map(z=>z.left)),r:Math.max(...r.map(z=>z.right)),t:Math.min(...r.map(z=>z.top)),b:Math.max(...r.map(z=>z.bottom))}});if(!R.length)return;const t=Math.min(...R.map(r=>r.t))-16,d=Math.max(...R.map(r=>r.b))+16;
 e.hidden=false;Object.assign(e.style,{left:R[0].l-c.left+'px',top:t-c.top+'px',width:R[0].r-R[0].l+'px',height:d-t+'px'});
 if(!tise&&performance.now()-posl>3500){const sirka=naSirku(),dole=sirka||railek()?innerHeight:innerHeight-$('lista').offsetHeight,h=d-t;if(t<(sirka?10:30)||t>dole*(sirka?.4:.58)||d>dole)window.scrollTo({top:scrollY+t-(sirka?26:Math.max(36,(dole-h)*.14)),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}
for(const e of['touchmove','wheel'])addEventListener(e,()=>posl=performance.now(),{passive:true});
let tedE=[];const nota=id=>{tedE.forEach(e=>e.classList.remove('ted'));const e=id&&document.getElementById(id);tedE=e?[e]:[];tedE.forEach(e=>e.classList.add('ted'))};
$('noty').onclick=e=>{let i=-1,n=1e9;takty.forEach((g,j)=>{const r=g.getBoundingClientRect(),dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom),d=dx+dy*2;if(d<n){n=d;i=j}});if(i<0||n>60)return;const m=mapa[i];k=m.ui;kde();posl=performance.now();if(H&&H.hraje){stop();hraj(m.navic?0:m.b)}else{od=m.navic?0:m.b;pas(m.navic?prvni(k):i,true)}};
let od=0;

/* zvuk */
const potreba=()=>[...new Set([...Zvuk.SOUB[styl()],'bici',...(s.mix.vzor>0?[Hudba.NASTROJE[s.nastroj].pol==='snizec'||s.nastroj==='tuba'?'trombon':'roh']:[])])];
async function zvuky(){try{await Promise.all(potreba().map(x=>Zvuk.nacti(x)))}catch(e){return e}}
function kontext(){if(ctx)return;const C=window.AudioContext||window.webkitAudioContext;ctx=new C({latencyHint:'playback'});try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}H=new Zvuk.Hrac(ctx,s.mix)}
let bdeni=null;const bdi=async z=>{try{if(z&&!bdeni){bdeni=await navigator.wakeLock.request('screen');bdeni.onrelease=()=>bdeni=null}else if(!z&&bdeni){bdeni.release();bdeni=null}}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&H&&H.hraje){bdi(true);ctx.resume()}});
const hlaska=t=>{$('zpr').hidden=!t;$('zpr').textContent=t||''};
async function hraj(b){if(nacita)return;kontext();ctx.resume();ladit(false);if(b===undefined)b=od;od=0;const ch=potreba().some(x=>!Zvuk.BUF[x]);if(ch){nacita=true;$('hraj').disabled=true;$('kdet').textContent='Načítám zvuky…';const e=await zvuky();nacita=false;$('hraj').disabled=false;kde();if(e){hlaska('Zvuky se nestáhly, zkontroluj připojení a zkus to znovu.');return}}
 H.st.mix=s.mix;for(const i in Zvuk.SKUPINY)H.st.hlas(i);H.set({bpm:bpm(),cist:s.cist,A:s.A,styl:styl(),odpocet:s.odpocet,smycka:s.smycka});H.start(S,k,b);ikona();bdi(true);cykl()}
let hralOd=0;function zapisHrani(kam){if(Vstup.profil.host())return;const x=PO[kl()]=PO[kl()]||{};x.krat=(x.krat||0)+1;x.kdy=Date.now();x.pol=Math.max(x.pol||0,kam);x.bpm=Math.max(x.bpm||0,bpm());uloz();postup()}
function stop(){if(H)H.zastav();$('dalsi').hidden=true;nota();ikona();bdi(false)}
function ikona(){const h=H&&H.hraje;$('ik').setAttribute('d',h?'M6 6h12v12H6z':'M7 4l14 8-14 8z');$('hraj').setAttribute('aria-label',h?'Zastavit':'Přehrát')}
let tikac;try{tikac=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'],{type:'text/javascript'})));tikac.onmessage=()=>H&&H.tik(document.hidden?1.2:.22)}catch(e){setInterval(()=>H&&H.tik(),40)}
function cykl(){if(!H)return;const t=ctx.currentTime-(ctx.outputLatency||ctx.baseLatency||0);while(H.fr.length&&H.fr[0].t<=t){const e=H.fr.shift();if(e.typ==='nota')nota(e.id);else if(e.typ==='takt'){if(e.k!==k){k=e.k;kde()}let i=-1;mapa.forEach((m,j)=>{if(m.ui===e.k&&m.b<=e.b+1e-6)i=j});pas(i)}else if(e.typ==='ceka'){nota();$('dalsi').hidden=false;const u=S.U[e.k];$('dalsit').textContent='Další: '+u.titul}else if(e.typ==='konec'){const kam=k;k=0;stop();zapisHrani(kam);if(!Vstup.profil.host())zpetna(kam);kde();pas(0,true)}}
 if(H.hraje||H.fr.length)requestAnimationFrame(cykl)}
const pokracuj=()=>{if(H&&H.ceka){$('dalsi').hidden=true;H.dal();return true}};
async function ladit(z){const b=$('lad1');if(!z){b.setAttribute('aria-pressed',false);if(H)H.ladit(null,false);return}kontext();ctx.resume();stop();b.setAttribute('aria-pressed',true);if(!Zvuk.BUF.viola&&!Zvuk.BUF.tuba)await Promise.all(Zvuk.SOUB.smycce.map(x=>Zvuk.nacti(x))).catch(()=>{});if(b.getAttribute('aria-pressed')!=='true')return;H.set({A:s.A,cist:s.cist});H.st.mix={...s.mix,smycce:s.mix.smycce||80,zeste:s.mix.zeste||80};['smycce','bas','zeste'].forEach(i=>H.st.hlas(i));H.ladit(S.U[k],true)}
function skok(d){if(cv().melodie)return;const h=H&&H.hraje;stop();k=Math.max(0,Math.min(S.U.length-1,k+d));od=0;kde();posl=0;pas(prvni(k));if($('lad1').getAttribute('aria-pressed')==='true')ladit(true);if(h)hraj()}

/* události */
$('hraj').onclick=()=>{if(H&&H.hraje){od=0;stop()}else hraj()};$('dalsi').onclick=pokracuj;$('pp').onclick=()=>skok(-1);$('pd').onclick=()=>skok(1);
const drz=(b,d)=>{let t,i;const f=()=>{tempo(d*2);i=setTimeout(f,110)};b.onclick=()=>{if(!t)tempo(d*2);t=0};b.onpointerdown=()=>{t=0;i=setTimeout(()=>{t=1;f()},450)};for(const e of['pointerup','pointerleave','pointercancel'])b.addEventListener(e,()=>clearTimeout(i));b.oncontextmenu=e=>e.preventDefault()};drz($('tm'),-1);drz($('tp'),1);
$('to').onclick=()=>{delete s.tempo[kl()];uloz();if(H)H.set({bpm:bpm()});tempo()};
$('smy').onclick=()=>{s.smycka=!s.smycka;smy();if(H&&H.hraje){if(H.ceka){H.set({smycka:s.smycka});return}stop();hraj()}};
$('lad1').onclick=()=>ladit($('lad1').getAttribute('aria-pressed')!=='true');
$('nastroj').onchange=e=>{s.nastroj=e.target.value;k=0;uloz();znovu();zvuky()};$('tonina').onchange=e=>{s.trans=s.trans||{};const v=+e.target.value;v?s.trans[kl()]=v:delete s.trans[kl()];uloz();znovu()};$('klic').onchange=e=>{s.klic[s.nastroj]=e.target.value;uloz();sazba()};
const zmA=d=>{s.A=Math.max(430,Math.min(450,s.A+d));uloz();$('ao').textContent=s.A+' Hz';if(H)H.set({A:s.A});if($('lad1').getAttribute('aria-pressed')==='true'){H.ladit(null,false);H.ladit(S.U[k],true)}};$('am').onclick=()=>zmA(-1);$('ap').onclick=()=>zmA(1);
const zmZ=d=>{s.zoom=Math.max(60,Math.min(180,s.zoom+d));uloz();$('vo').textContent=s.zoom+' %';sazba()};$('vm').onclick=()=>zmZ(-10);$('vp').onclick=()=>zmZ(10);
$('vych').onclick=()=>{stop();const c=s.cv;s=klon();s.cv=c;if(H)H.st.mix=s.mix;uloz();znovu()};
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||!$('vs').hidden||!$('okna').hidden)return;if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter')&&e.target.id!=='dalsi')return;const p={' ':1,Enter:1,PageDown:1,ArrowRight:2,ArrowLeft:3,PageUp:3}[e.key];if(!p)return;e.preventDefault();if(p!==3&&pokracuj())return;if(e.key==='PageDown')skok(1);else if(p===1)$('hraj').click();else skok(p===2?1:-1)});
let sir=0;const ro=new ResizeObserver(()=>{document.body.style.setProperty('--dolu',(naSirku()||railek()?0:$('lista').offsetHeight)+'px');const w=$('noty').clientWidth;if(w!==sir){sir=w;clearTimeout(tkP);tkP=setTimeout(()=>CV.length&&sazba(),150)}});ro.observe($('noty'));ro.observe($('lista'));

/* publikace a cvičení */
document.querySelectorAll('[data-zavri]').forEach(b=>b.onclick=()=>b.closest('dialog').close());for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});
const okno=(n,f)=>{$('dvn').textContent=n;const d=$('dvo');d.textContent='';f(d);$('dv').showModal();const a=d.querySelector('[aria-current=true]');if(a)a.scrollIntoView({block:'center'})};
$('nazev').onclick=()=>okno(cv().cast,d=>{let u='';for(const c of CV.filter(c=>c.cast===cv().cast)){if(c.uroven!==u){u=c.uroven;d.append(el('h3',{textContent:'Úroveň '+u}))}const p=po(c),b=el('button',{className:'pol',onclick:()=>{$('dv').close();otevri(c.id)}},el('b',{textContent:c.cislo}),el('span',{textContent:c.nazev}),el('em',{textContent:p?(p.hod?p.hod+' z 5':'hráno '+(p.krat||1)+'×'):''}));if(c.id===s.cv)b.setAttribute('aria-current','true');d.append(b)}});
const BARVY=[['#fff','#1b31ab'],['#ff5a3c','#fff'],['#0d1130','#fff'],['#ffd8cc','#5c1a0b'],['#cfd6ff','#11163a'],['#8a1f3d','#fff']];
let ODK=[];const odkN=fetch('odkazy.json').then(r=>r.json()).then(x=>{ODK=x}).catch(()=>{});
const vyberPub=async()=>{await odkN;return new Promise(ok=>{stop();ladit(false);const V=$('okna'),G=$('vpg');G.textContent='';$('vpz').hidden=!PUB.id;$('vpk').textContent=Vstup.profil.jmeno?'Co dnes, '+Vstup.profil.jmeno+'?':'Co budeš cvičit?';
 SEZ.forEach((p,i)=>{const n=Object.keys(PO).filter(x=>x.startsWith(p.id+'/')).length,b=el('button',{className:'okn',onclick:async()=>{b.disabled=true;try{await otevriPub(p.id);V.hidden=true;document.body.style.overflow='';ok()}catch(e){b.disabled=false;hlaska('Publikace se nenačetla. Zkontroluj připojení.')}}},p.titul?el('img',{src:p.titul,alt:'Titulní strana'}):el('i',{},el('small',{textContent:p.autor}),el('b',{textContent:p.nazev})),el('span',{},el('strong',{textContent:p.nazev}),p.autor,el('em',{textContent:(n?n+' z ':'')+p.pocet+' cvičení'})),el('u'));const[B,T]=BARVY[i%BARVY.length];b.style.cssText=`--b:${B};--t:${T};--p:${n/p.pocet*100}%`;G.append(b)});
 for(const p of ODK){const b=el('a',{className:'okn',href:p.odkaz,target:'_blank',rel:'noopener'},el('i',{},el('b',{textContent:p.nazev}),el('small',{textContent:p.popis})),el('span',{},el('strong',{textContent:p.nazev}),el('em',{textContent:p.pocet})));b.style.cssText=`--b:${p.barva};--t:${p.text}`;G.append(b)}
 V.hidden=false;document.body.style.overflow='hidden';V.scrollTop=0})};
$('vpz').onclick=()=>{$('okna').hidden=true;document.body.style.overflow=''};
$('pub').onclick=$('preh').onclick=()=>vyberPub();
fetch('zmeny.json').then(r=>r.json()).then(Z=>{for(const z of Z)$('zmeny').append(el('h3',{textContent:z.kdy}),el('ul',{},...z.co.map(t=>el('li',{textContent:t}))))}).catch(()=>$('zmeny').hidden=true);
async function otevriPub(id){stop();if(PUB.id!==id){PUB=await Vstup.data('publikace/'+id+'.json');CV=PUB.cviceni}s.pub=id;if(!CV.some(c=>c.id===s.cv))s.cv=CV[0].id;k=0;klicS='';stav();popisky();sazba();uloz()}
const vedle=d=>{const L=CV.filter(c=>c.cast===cv().cast),i=L.findIndex(c=>c.id===s.cv)+d;if(L[i])otevri(L[i].id)};$('cp').onclick=()=>vedle(-1);$('cd').onclick=()=>vedle(1);
$('kdo').onclick=async()=>{stop();ladit(false);await Vstup.prepni();const c=s.cv,p=s.pub;nactiProfil();if(SEZ.some(x=>x.id===s.pub)){if(!s.cv)s.cv=c;await otevriPub(s.pub)}else await vyberPub();if(H)H.st.mix=s.mix};
/* postup a zpětná vazba */
function postup(){const U=$('uroven');U.textContent='';for(const u of'ABCDEF'){const L=CV.filter(c=>c.uroven===u);if(!L.length)continue;const n=L.filter(c=>po(c)).length;const b=el('u');b.style.setProperty('--p',n/L.length*100+'%');U.append(el('div',{},el('span',{textContent:'Úroveň '+u}),b,el('span',{textContent:n+' z '+L.length})))}
 const Z=$('zaznamy');Z.textContent='';for(const c of CV.filter(c=>po(c)).sort((a,b)=>(po(b).kdy||0)-(po(a).kdy||0)).slice(0,12)){const p=po(c),d=new Date(p.kdy);Z.append(el('li',{},c.cast+' '+c.cislo+': '+[p.hod&&p.hod+' z 5',p.kam,p.bpm&&'tempo '+p.bpm].filter(Boolean).join(', '),el('small',{textContent:[d.toLocaleDateString('cs-CZ'),(p.pot||[]).join(', '),p.pozn].filter(Boolean).join(' · ')})))}if(!Z.children.length)Z.append(el('li',{textContent:'Zatím nic. Zahraj si celé cvičení a přibude tu.'}))}
let hod=0,pot=[];
function zpetna(kam){if($('df').open)return;const c=cv(),p=po(c)||{};hod=0;pot=[];$('dfn').textContent='Jak to šlo? '+c.cast+' '+c.cislo;
 const kr=()=>{$('fh').textContent='';for(let i=1;i<=5;i++){const b=el('button',{type:'button',textContent:i+({1:' nešlo',5:' skvěle'}[i]||''),onclick:()=>{hod=i;kr()}});b.setAttribute('aria-pressed',hod===i);$('fh').append(b)}$('fo').textContent='';for(const x of['Ladění','Spoje','Výška','Hloubka','Dech','Rytmus','Polohy','Únava']){const b=el('button',{type:'button',textContent:x,onclick:()=>{pot=pot.includes(x)?pot.filter(y=>y!==x):[...pot,x];kr()}});b.setAttribute('aria-pressed',pot.includes(x));$('fo').append(b)}};kr();
 const f=$('fp');f.textContent='';if(c.melodie)for(const x of['celé','asi polovina','jen začátek'])f.add(new Option(x,x));else S.U.forEach((u,i)=>f.add(new Option(u.titul,i)));if(!c.melodie)f.value=Math.min(kam??k,S.U.length-1);
 const t=$('ft');t.textContent='';for(let b=Math.round(c.bpm*.4);b<=c.bpm*1.7;b+=2)t.add(new Option(b,b));const b=bpm();if(![...t.options].some(o=>+o.value===b))t.add(new Option(b,b));t.value=b;$('fn').value='';$('df').showModal()}
$('jak').onclick=()=>zpetna();
$('fz').onsubmit=e=>{e.preventDefault();const c=cv(),x=PO[kl()]=PO[kl()]||{krat:1};x.kdy=Date.now();if(hod)x.hod=hod;x.pot=pot;x.pozn=$('fn').value.trim();x.bpm=+$('ft').value;x.kam=$('fp').selectedOptions[0]?.textContent||'';uloz();$('df').close();popisky();Vstup.posli(['zpětná vazba '+PUB.nazev+' '+c.cast+' '+c.cislo,hod&&hod+' z 5',x.kam,'tempo '+x.bpm,pot.join(', '),x.pozn].filter(Boolean).join(' | '))};
/* stahování */
const st=t=>$('stp').textContent=t;$('stahs').hidden=!window.WEB;
$('st1').onclick=async()=>{try{const L=await(await fetch('soubory.json')).json(),c=await caches.open('cvicebna-data');let n=0,B=0;for(const f of L){if(!(await c.match(f))){const r=await fetch(f);if(!r.ok)throw Error(f);await c.put(f,r)}n++;st('Stahuju '+n+' z '+L.length+'…')}st('Hotovo. Všechno hraje i bez internetu. Nejjistější je přidat si aplikaci na plochu.')}catch(e){st('Stahování se přerušilo. Zkontroluj připojení a zkus to znovu.')}};
$('st2').onclick=async()=>{try{st('Připravuju zvuk…');await Promise.all(potreba().map(x=>Zvuk.nacti(x)));const q=60/(bpm()*cv().j);let d=S.U.reduce((a,u)=>a+u.del,0)*q*1.25+4;d=Math.min(d,600);const c=new OfflineAudioContext(2,Math.ceil(44100*d),44100),h=new Zvuk.Hrac(c,s.mix);h.set({bpm:bpm(),cist:s.cist,A:s.A,styl:styl(),odpocet:s.odpocet,smycka:false});if(S.vol.navaz==='ceka'){h.S=Hudba.stav(cv(),{...volby(),navaz:'takt'})}h.start(h.S||S,0,0);let g=0;while(h.hraje&&g++<9999)h.tik(1e6);const konec=Math.min(d,h.T+2.5),b=await c.startRendering(),n=Math.floor(konec*44100),v=new DataView(new ArrayBuffer(44+n*4)),w=(o,t)=>[...t].forEach((x,i)=>v.setUint8(o+i,x.charCodeAt()));w(0,'RIFF');v.setUint32(4,36+n*4,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,44100,true);v.setUint32(28,176400,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*4,true);const L=b.getChannelData(0),R=b.getChannelData(1);for(let i=0;i<n;i++){v.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);v.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true)}
 const a=el('a',{href:URL.createObjectURL(new Blob([v],{type:'audio/wav'})),download:`${PUB.nazev} ${cv().cast} ${cv().cislo} tempo ${bpm()}.wav`});document.body.append(a);a.click();a.remove();st('Doprovod je uložený ve stažených souborech.')}catch(e){console.error(e);st('Zvuk se nepodařilo připravit: '+e.message)}};
$('st3').onclick=()=>{if(!tk)return;stop();const T=$('tisk');T.textContent='';T.append(el('h2',{textContent:`${cv().cislo}. ${cv().nazev}`}),el('p',{textContent:`${PUB.autor}: ${PUB.nazev}, ${cv().cast} ${cv().cislo}`}));
 vysaz(882,42,{pageHeight:2700,adjustPageHeight:false});for(let i=1;i<=tk.getPageCount();i++)T.append(el('div',{innerHTML:tk.renderToSVG(i)}));
 addEventListener('afterprint',()=>{T.textContent='';klicS='';sazba()},{once:true});print()};
/* jen noty */
$('plt').onclick=()=>{const z=document.body.classList.toggle('pult');$('plt').setAttribute('aria-pressed',z);try{z?document.documentElement.requestFullscreen?.().catch(()=>{}):document.fullscreenElement&&document.exitFullscreen()}catch(e){}scrollTo(0,0);sazba()};

(async()=>{try{await Vstup.start();nactiProfil();SEZ=await Vstup.data('publikace/seznam.json');if(!SEZ.some(p=>p.id===s.pub)){CV=[];const p=SEZ[0].id;s.pub='';await vyberPub()}else await otevriPub(s.pub)}catch(e){console.error(e);hlaska('Cvičení se nenačetla. Zkontroluj připojení a obnov stránku.');return}
const vs=document.createElement('script');vs.src='sazba/verovio.js';vs.onload=()=>{const go=()=>{tk=new verovio.toolkit();klicS='';sazba();zvuky()};verovio.module.calledRun?go():verovio.module.onRuntimeInitialized=go};vs.onerror=()=>hlaska('Sazba not se nenačetla. Zkus stránku obnovit, doprovod hraje i bez not.');document.body.append(vs);})();
if(window.WEB&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
window.__t={volby,cv,get CV(){return CV},zpetna,get s(){return s},get S(){return S},get H(){return H},hraj,stop,otevri,znovu};
}

/* instalace na plochu: Android a počítač tlačítkem, iPhone a iPad návodem */
if(window.WEB&&!matchMedia('(display-mode:standalone)').matches&&!navigator.standalone){let vyzva=null;const $=x=>document.getElementById(x),ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);$('inst').hidden=false;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();vyzva=e});addEventListener('appinstalled',()=>{$('inst').hidden=$('instp').hidden=true});
 $('inst').onclick=()=>{if(vyzva){vyzva.prompt();vyzva=null;return}$('instp').textContent=ios?'Otevři stránku v Safari, klepni dole na Sdílet (čtvereček se šipkou), vyber „Přidat na plochu“ a potvrď.':'Otevři nabídku prohlížeče (tři tečky) a vyber „Instalovat aplikaci“ nebo „Přidat na plochu“.';$('instp').hidden=false}}
