/* Teorie: transpozice, ladění, vedení hlasů, stavba úseků a MusicXML. Funguje v prohlížeči i v Node.js. */
const Hudba=(()=>{'use strict';
const P='CDEFGAB',PC=[0,2,4,5,7,9,11],DEL={w:4,h:2,q:1,e:.5,s:.25,t:.125,x:.0625},TYP={w:'whole',h:'half',q:'quarter',e:'eighth',s:'16th',t:'32nd',x:'64th'};
const posun=[[0,0],[-1,-1],[-1,-2],[-2,-3],[-2,-4],[-3,-5],[-4,-6],[-4,-7],[-5,-8],[-5,-9],[-6,-10]];   // B A As G Ges F E | s ventilem Es D Des C
const posunAlt=[[3,5],[2,4],[2,3],[1,2],[0,1],[0,0],[-1,-1]];                                              // Es D Des C H B A
const JMP=['1','2','3','4','5','6','7','♭♭3V','♯5V','♭6V','7V'],HMAT=['0','2','1','1-2','2-3','1-3','1-2-3','1-4','1-2-4','2-3-4','1-3-4'];
const HM={'1V':'4','♭2V':'2-4','♭♭3V':'1-4','♭3V':'1-4','♯5V':'1-2-4','6V':'2-3-4','♭6V':'2-3-4','♭7V':'1-3-4','7V':'1-3-4'};
const hmat=l=>/V/.test(l)?(HM[l.replace(/[()]/g,'')]||''):HMAT[+l.replace(/[^\d]/g,'')-1]||'';
const inter=(a,b)=>[b.p+7*b.o-a.p-7*a.o,midi(b)-midi(a)];
const VDAL=[['Eb2','♭♭3V'],['D2','♯5V'],['Db2','♭6V'],['C2','♭7V']];
// posune interval t o sem půltónů a vybere nejčitelnější zápis tóniny
function posunT(zakl,t,sem,mol,okt=0){let n=null;for(let l=-8;l<=8;l++){const u=[t[0]+l,t[1]+sem],x=tr(zakl,u);if(Math.abs(x.a)>1)continue;const k=kv(x.p,x.a)-(mol?3:0),c=Math.abs(k)+(k>6||k<-6?20:0)+(k===6?.5:0);if(!n||c<n[0]-1e-9)n=[c,u]}return n?[n[1][0],n[1][1]]:[t[0],t[1]+sem]}
// nabídka rozsahu sekvence
function rozsahy(cv,nastroj){if(cv.melodie)return[];const alt=NASTROJE[nastroj].pol==='hmat3'||nastroj==='alt'||!NASTROJE[nastroj].pol,o=[],L=cv.sekv?cv.sekv.map(x=>x[1]):cv.pevne||cv.polohy[1]<7?[]:['7'],sedm=L.some(k=>k.replace(/[♭♯()]/g,'')==='7'),dal=cv.dal||(!cv.sekv&&!cv.bezDal&&cv.smer>0);if(sedm)o.push('6');if(sedm||(dal&&!alt))o.push('7');if(dal&&!alt)o.push('V');return o}
// psano = o kolik se part píše výš, než zní; zni = o kolik zní výš než trombonový originál; pol: snizec | hmat | hmat3 (bez kvartového ventilu)
const NASTROJE={tenor:{jm:'Tenorový trombon',klic:'bas',pol:'snizec'},bas:{jm:'Basový trombon',klic:'bas',pol:'snizec'},alt:{jm:'Altový trombon in Es',klic:'alt',pol:'snizec'},barit:{jm:'Baskřídlovka',klic:'housleB',pol:'hmat'},
 trubka:{jm:'Trubka, křídlovka in B',klic:'housle',pol:'hmat3',psano:[1,2],zni:[7,12]},roh:{jm:'Lesní roh in F',klic:'housle',psano:[4,7]},tuba:{jm:'Tuba',klic:'bas',zni:[-7,-12]},
 klarinet:{jm:'Klarinet in B',klic:'housle',psano:[1,2],zni:[7,12]},altsax:{jm:'Altsaxofon in Es',klic:'housle',psano:[5,9],zni:[7,12]},tensax:{jm:'Tenorsaxofon in B',klic:'housle',psano:[8,14]},fletna:{jm:'Flétna, housle, klavír',klic:'housle',zni:[7,12]},cello:{jm:'Violoncello, fagot',klic:'bas'}};
const KLICE={bas:['basový','F',4,0,0],tenor:['tenorový','C',4,0,0],alt:['altový','C',3,0,0],housle:['houslový in C','G',2,0,0],housleB:['houslový in B (o nonu výš)','G',2,8,14]};
const N=(s)=>{const m=/^([A-G])([b#]*)(-?\d)?$/.exec(s);let a=0;for(const c of m[2])a+=c==='#'?1:-1;return{p:P.indexOf(m[1]),a,o:m[3]===undefined?4:+m[3]}};
const midi=n=>12*(n.o+1)+PC[n.p]+n.a;
function tr(n,[l,s]){let q=n.p+7*n.o+l;const m=midi(n)+s;for(;;){const o=Math.floor(q/7),p=q-7*o,a=m-12*(o+1)-PC[p];if(a>2)q++;else if(a<-2)q--;else return{p,o,a}}}
const kv=(p,a)=>[0,2,4,-1,1,3,5][p]+7*a;                       // poloha v kvintovém kruhu (C=0)
const Zn=a=>a>0?'♯'.repeat(a):'♭'.repeat(-a);
const CZ={C:'C',D:'D',E:'E',F:'F',G:'G',A:'A',B:'H',Cb:'Ces',Db:'Des',Eb:'Es',Fb:'Fes',Gb:'Ges',Ab:'As',Bb:'B','C#':'Cis','D#':'Dis','E#':'Eis','F#':'Fis','G#':'Gis','A#':'Ais','B#':'His'};
const cesky=n=>CZ[P[n.p]+(n.a<0?'b'.repeat(-n.a):'#'.repeat(n.a))];
// kvalita: [půltóny, písmeno, centy vůči základnímu tónu v čistém ladění]
const Q={'':[[0,0,0],[4,2,-13.7],[7,4,2]],m:[[0,0,0],[3,2,15.6],[7,4,2]],'7':[[0,0,0],[4,2,-13.7],[7,4,2],[10,6,-3.9]],m7:[[0,0,0],[3,2,15.6],[7,4,2],[10,6,17.6]],'ø':[[0,0,0],[3,2,-5.9],[6,4,9.8],[10,6,-3.9]],o7:[[0,0,0],[3,2,-5.9],[6,4,9.8],[9,6,0]],'+':[[0,0,0],[4,2,-13.7],[8,4,0]],m6:[[0,0,0],[3,2,15.6],[7,4,2],[9,5,-15.6]],'6':[[0,0,0],[4,2,-13.7],[7,4,2],[9,5,-15.6]],'9':[[0,0,0],[2,1,3.9],[4,2,-13.7],[7,4,2],[10,6,-3.9]],'^7':[[0,0,0],[4,2,-13.7],[7,4,2],[11,6,-11.7]],'7sus':[[0,0,0],[5,3,-2],[7,4,2],[10,6,-3.9]],add9:[[0,0,0],[2,1,3.9],[4,2,-13.7],[7,4,2]],'5':[[0,0,0],[7,4,2]]};
const QT={'':'',m:'m','7':'7',m7:'m7','ø':'m7♭5',o7:'dim7','+':'+',m6:'m6','6':'6','9':'9','^7':'maj7','7sus':'7sus4',add9:'add9','5':'5'};
function zaklC(d,kval,mol){return({0:0,1:11.7,2:/^m/.test(kval)?-17.6:3.9,3:15.6,4:-13.7,5:-2,6:-9.8,7:2,8:13.7,9:-15.6,10:mol?17.6:-3.9,11:-11.7})[d]}
function akord(s,t,ton,mol){const m=/^([A-G][b#]*)(add9|\^7|7sus|m7|m6|m|7|5|ø|o7|\+|6|9)?(?:\/([A-G][b#]*))?$/.exec(s);if(!m)throw Error('akord '+s);const r=tr(N(m[1]),t),q=m[2]||'',b=m[3]?tr(N(m[3]),t):null;
 const rp=((midi(r)%12)+12)%12,T=((midi(ton)%12)+12)%12,c0=zaklC((rp-T+12)%12,q,mol);
 const tony=Q[q].map(([h,l,c])=>{const x=tr({...r,o:4},[l,h]);return{pc:(rp+h)%12,c:c0+c,st:h,p:x.p,a:x.a}});
 let bas=tony[0];if(b){const bp=((midi(b)%12)+12)%12;bas=tony.find(x=>x.pc===bp)||tony[0]}
 return{r,q,b,tony,bas,klic:rp+q+(b?'/'+bas.pc:'')}}
// n-tole: 3 = 3:2, 5 = 5:4, 6 = 5:6 (pětice osmin přes tři čtvrtky)
const KV={3:[3,2],5:[5,4],6:[5,6]};
function noty(txt){let i=0,t=0;return txt.split('|').map(tk=>{const z0=t,L=tk.trim().split(/\s+/).map(w=>{const m=/^(r|[A-G][b#]*\d)([whqestx])(\.?)([356]?)(.*)$/.exec(w);if(!m)throw Error('nota '+w);const d=DEL[m[2]]*(m[3]?1.5:1)*(m[4]?KV[m[4]][1]/KV[m[4]][0]:1),GR=[...m[5].matchAll(/\{([>=_]?)([^}]*)\}/g)],f=m[5].replace(/\{[^}]*\}/g,''),o={d,tri:m[4]?KV[m[4]]:0,typ:TYP[m[2]],tec:!!m[3],t:t-z0,pauza:m[1]==='r'};
  if(!o.pauza){o.n=N(m[1]);o.i=i++;const l=/\[(.+?)\]/.exec(f),y=/!([mpfz]+)/.exec(f),g=f.replace(/\[.+?\]/,'').replace(/![mpfz]+/,'');o.lab=l&&l[1];o.dyn=y&&y[1];for(const[k,c]of[['leg','('],['legK',')'],['vaz','~'],['nadech',','],['cr','<'],['dim','>'],['kv','='],['sk','\\'],['skK','/'],['kor','^'],['stac',"'"],['acc','-'],['ten','_'],['tr','%'],['ob','&'],['prl','$']])if(g.includes(c))o[k]=1;for(const q of GR){if(q[1]==='='){o.ef=q[2];continue}if(q[1]==='_')o.dlp=1;o[q[1]==='>'?'po':'pre']=q[2].split(',').map(N)}}
  t+=d;return o});return{noty:L,del:t-z0}})}
const akordy=txt=>txt.split('|').map(b=>b.trim().split(/\s+/).map(w=>{const k=w.lastIndexOf(':');return[w.slice(0,k),+w.slice(k+1)]}));

/* Polohy ke každé notě. Kandidát = [poloha na snižci, popisek, přirážka]; mezi nimi hledá nejkratší cestu. Čísla z originálu jsou pevná. */
const PARC=[0,12,19,24,28,31,34,36,38,40,42,43],VENT=[['1V',1],['♭2V',2.3],['♭♭3V',3.5],['♯5V',4.7],['♭6V',6.2],['7V',7]];
function kandPol(m,vent,hmaty){const K=[];for(let i=0;i<PARC.length;i++){const p=34+PARC[i]-m+1;if(p<1||p>7||i===10)continue;K.push([i===6?p-.31:p,(i===6?'♯':'')+p,i,p])}
 let zs=K.filter(x=>x[2]!==6||m===66||m===67).sort((a,b)=>(a[2]===6?-1:b[2]===6?1:a[3]-b[3]))[0];const V=K.filter(x=>x[2]!==6||(x[3]>1&&!hmaty)).map(x=>[x[0],hmaty?String(x[3]):x[1],x===zs?0:x[2]===6?1.6:.9+Math.max(0,x[2]-6)*.4]);
 if(hmaty){const z=V.filter(x=>x[2]===0);if(z.length)return z}
 if(vent&&m<=48)for(const f of[41,48])VENT.forEach(([l,x],i)=>{if(f-i===m&&(m<40||i<2))V.push([x,l,m<40?0:.8])});return V}
const cisPol=l=>{const q=l.replace(/[()]/g,''),v=VENT.find(x=>x[0]===q);return v?v[1]:/V/.test(q)?+q.replace(/[^\d]/g,''):+q.replace(/[^\d]/g,'')-(q[0]==='♯'?.3:q[0]==='♭'?-.3:0)};
const jdePol=(m,l)=>{const q=l.replace(/[()]/g,''),v=VENT.findIndex(x=>x[0]===q),z=v>=0?29-v:/V/.test(q)?null:35-(+q.replace(/[^\d]/g,''));return z===null||[0,12,19,24,28,31,34,36,38,40,41,42,43,44,46,47,48].includes(m-z)};
function doplnPol(u,cv,{dm,vent,hmaty,prev}){const L=[];let drz=null,pr=null;for(const t of u.takty)for(const o of t.noty){if(o.pauza){pr=null;continue}if(pr&&pr.vaz&&pr.m===o.m){o.lab='';pr=o;L.length&&(L[L.length-1].d+=o.d);continue}
  const m=o.m-dm;let K;if(o.labR){drz=o.labR;K=[[cisPol(o.labR),o.labR,0]]}else if(!cv.melodie){const z=[drz,u.krokR].find(x=>x&&/^[(♭♯]*\dV?\)?$/.test(x)&&jdePol(m,x));if(z)K=[[cisPol(z),z.replace(/[()]/g,''),0]]}
  L.push({o,d:o.d,K:K||kandPol(m,vent,hmaty)});pr=o}
 if(!cv.melodie&&!u.krokR){const s=[1,2,3,4,5,6,7].find(p=>L.every(x=>jdePol(x.o.m-dm,String(p))));if(s)for(const x of L)x.K=[[s,String(s),0]]}
 const sek=60/(cv.bpm*cv.j);let P=null,pd=1;for(const x of L){if(!x.K.length){x.o.lab='';P=null;continue}const w=Math.max(.05,Math.min(.6,.06/(pd*sek)));x.C=x.K.map((k,i)=>{let b=0,z=-1;if(P){b=1e9;P.C.forEach((c,j)=>{const q=c[0]+Math.abs(P.K[j][0]-k[0])*w;if(q<b){b=q;z=j}})}return[b+k[2],z]});x.P=P;P=x;pd=x.d}
 for(let i=L.length-1,b=null;i>=0;i--){const x=L[i];if(!x.C)continue;if(b===null||b<0)b=x.C.reduce((a,c,j)=>c[0]<x.C[a][0]?j:a,0);x.o.lab=prev(x.K[b][1]);b=x.C[b][1]}}

/* Způsoby cvičení (varianty artikulace pod etudou): {u:délka jednotky, v:'V2 S2' = vázat 2, krátce 2, od:posun}. Vzor běží přes celou etudu, delší noty zůstávají samostatné. */
function zpusob(vz,z){const G=[];let t=0;for(const m of z.v.split(' ')){G.push([m[0],+m.slice(1),t]);t+=+m.slice(1)}const P=t,L=[];let b=0;vz.forEach(k=>{k.noty.forEach(o=>L.push([o,(b+o.t)/z.u-(z.od||0)]));b+=k.del});
 for(const[o]of L){delete o.leg;delete o.legK;delete o.stac}
 const ok=(o)=>!o.pauza&&Math.abs(o.d-z.u)<1e-6;for(let i=0;i<L.length;i++){const[o,x]=L[i];if(!ok(o))continue;const q=((Math.round(x)%P)+P)%P,g=G.find(g=>q>=g[2]&&q<g[2]+g[1]);if(g[0]==='V'){const n=g[1]-(q-g[2]);let j=1;while(j<n&&L[i+j]&&ok(L[i+j][0]))j++;if(q===g[2]&&j===g[1]){const k=L[i+j-1][0];if(j===2&&o.n.p===k.n.p&&o.n.a===k.n.a&&o.n.o===k.n.o)o.vaz=1;else{o.leg=1;k.legK=1}i+=j-1;continue}}if(!o.vaz)o.stac=1}return vz}

/* Úseky: jeden úsek = jedna poloha (nebo celá melodie). vol: {nastroj, polohy:'6'|'7'|'V', harm:'bohata'|'klidna'|'bordun', navaz:'noty'|'takt'|'ceka', verze} */
function stav(cv,vol){const NA=NASTROJE[vol.nastroj],sem=(vol.posun||0),alt=vol.nastroj==='alt',ba=/^hmat/.test(NA.pol||''),h3=NA.pol==='hmat3',bezV=alt||h3||!NA.pol,bezZn=!NA.pol||sem!==0,delT=cv.takt[0]*4/cv.takt[1],U=[];const vz=vol.zpusob&&cv.zpusoby&&cv.zpusoby[vol.zpusob-1]?zpusob(noty(cv.noty),cv.zpusoby[vol.zpusob-1]):noty(cv.noty),AK=akordy(cv.melodie?(vol.harm==='klidna'&&cv.klidna)||cv.bohata:vol.harm!=='klidna'&&cv.bohata?cv.bohata:cv.klidna||cv.noty.split('|').map(()=>'@:'+delT).join('|'));
 const HL=l=>h3&&/V/.test(l)?'':hmat(l);
 const lab=l=>{if(!l||bezZn)return'';if(!ba&&!alt)return l;if(alt)return/V/.test(l)?(cv.melodie?({'1V':'6','♭2V':'7'})[l.replace(/[()]/g,'')]||'':''):l;const c=+l.replace(/[^\d]/g,'');return!/V/.test(l)&&cv.melodie&&c<6?'':HL(l)};
 if(cv.melodie){const v=cv.verze&&vol.verze==='b'?'b':'a',V=cv.verze?cv.verze[v]:{t:[0,0],alt:cv.klic==='alt'&&[0,0]},mol=!cv.dur,ton0=N(cv.ton||(mol?'A2':'Bb2'));let t=alt?(V.alt||[V.t[0]+3,V.t[1]+5]):V.t,ton=tr(ton0,t);const kk=()=>kv(ton.p,ton.a)-(mol?3:0);if(!V.alt){if(kk()<-7){t=[t[0]-1,t[1]];ton=tr(ton0,t)}else if(kk()>7){t=[t[0]+1,t[1]];ton=tr(ton0,t)}}
  U.push({t,ton,mol,pol:-1,nazev:cesky(ton).replace(/^./,c=>mol?c.toLowerCase():c)+(mol?' moll':' dur'),pred:mol?kv(ton.p,ton.a)-3:kv(ton.p,ton.a)});
 }else if(cv.sekv){const z=N(cv.zaklad||'Bb2');let L=cv.sekv.map((x,i)=>[...x.slice(0,2),x[2],i]);if(vol.polohy==='6')L=L.filter(x=>x[1].replace(/[♭♯()]/g,'')!=='7');if(vol.polohy==='V'&&cv.dal&&!bezV)L=[...L,...cv.dal.map((x,i)=>[...x.slice(0,2),x[2],100+i])];if(alt)L=L.filter(x=>!/V|vent/.test(x[1]));
  for(const[tn,kr,pp,ix]of L){let ton=N(tn),t=inter(z,ton);if(alt){t=[t[0]+3,t[1]+5];ton=tr(z,t);if(kv(ton.p,ton.a)<-6){t[0]--;ton=tr(z,t)}else if(kv(ton.p,ton.a)>6){t[0]++;ton=tr(z,t)}}U.push({t,ton,mol:!!cv.mol,pol:ix,pp:pp||{},nazev:cesky(ton).replace(/^./,c=>cv.mol?c.toLowerCase():c)+(cv.mol?' moll':' dur'),krok:ba?HL(kr):kr,krokR:kr,pred:0})}
 }else{let ks=[];const[a,b]=cv.polohy;for(let k=a;k<=b;k++)ks.push(k-1);if(vol.polohy==='6'&&!cv.pevne)ks=ks.filter(k=>k<6);if(vol.polohy==='V'&&!bezV&&!cv.bezDal&&cv.smer>0){if(cv.pevne)ks.push(6,7,8,9);else ks.push(7,8,9,10)}if(cv.smer<0)ks.reverse();
  for(const k of ks){const t=alt?posunAlt[k]:posun[k],ton=tr(N('Bb2'),t),v7=k>=7||(k===6&&cv.pevne&&!alt);const jm=v7&&k===6?'♭2V':JMP[k];U.push({t,ton,mol:false,pol:k,nazev:cesky(ton)+' dur',krok:ba?HMAT[v7&&k===6?0:k].replace(/^0$/,v7?'2-4':'0'):jm,krokR:jm,pred:0})}}
 const okt=NA.zni||[0,0];U.forEach(u=>{const z=cv.melodie?N(cv.ton||(u.mol?'A2':'Bb2')):cv.sekv?N(cv.zaklad||'Bb2'):N('Bb2');if(sem)u.t=posunT(z,u.t,sem,u.mol);u.t=[u.t[0]+okt[0],u.t[1]+okt[1]];u.ton=tr(z,u.t);u.nazev=cesky(u.ton).replace(/^./,c=>u.mol?c.toLowerCase():c)+(u.mol?' moll':' dur');if(cv.melodie)u.pred=kv(u.ton.p,u.ton.a)-(u.mol?3:0);if(bezZn)u.krok=u.krokR='';u.titul=u.krok?(ba?'hmat '+u.krok:u.krok+(/V|vent/.test(u.krok)?'':'. poloha'))+' · '+u.nazev:u.nazev});
 U.forEach((u,i)=>{const dalsi=U[i+1],rozs=vol.navaz!=='noty'&&!cv.melodie;
  // druhý hlas dvojhlasu: hraje ho přehrávač, ligatury slité do jednoho tónu
  if(cv.druhy){u.druhy=[];let z=0,p=null;for(const b of noty(cv.druhy)){for(const o of b.noty){if(o.pauza){p=null;continue}const m=midi(tr(o.n,u.t));if(p&&p.v&&p.m===m){p.d+=o.d;p.v=o.vaz}else u.druhy.push(p={b:z+o.t,d:o.d,m,v:o.vaz})}z+=b.del}}
  let ni=0;u.takty=vz.map(b=>({del:b.del,noty:b.noty.map(o=>{if(o.pauza)return{...o};const x={...o,n:tr(o.n,u.t)};if(o.pre)x.pre=o.pre.map(n=>tr(n,u.t));if(o.po)x.po=o.po.map(n=>tr(n,u.t));x.m=midi(x.n);let l=u.pp?u.pp[o.i]||'':o.lab;
    if(cv.popisky&&u.pol>0)l=(cv.popisky[u.pol]||[])[o.i]||'';else if(cv.popisky&&u.pol===0)l=o.lab||'';
    if(cv.melodie&&vol.verze==='b'){if(cv.popisky_b)l=cv.popisky_b[l]||l;if(cv.vb){l=cv.vb.lab[o.i]||'';if(cv.vb.dyn[o.i])x.dyn=cv.vb.dyn[o.i]}}x.lab=vol.pol==='nic'?'':lab(l);x.labR=bezZn?'':l||'';return x})}));
  const KO=i===U.length-1&&cv.koda&&u.nazev&&(cv.koda.pol===undefined||cv.koda.pol===u.pol)?cv.koda:null,kT=KO&&inter(N(KO.ton),u.ton),kI=u.takty.reduce((a,t)=>a+t.noty.filter(o=>!o.pauza).length,0);
  if(KO)noty(KO.noty).forEach(b=>u.takty.push({del:b.del,noty:b.noty.map(o=>o.pauza?{...o}:(()=>{const n=tr(o.n,kT);return{...o,i:o.i+kI,n,m:midi(n),lab:''}})())}));
  if(vol.pol==='vse'&&NA.pol)doplnPol(u,cv,{dm:alt?5:h3?12:0,vent:!alt&&!h3,hmaty:ba,prev:l=>ba?HL(l):l});
  const A=(cil)=>{const V=[];let b=0;const pr=(s,d)=>{let a;if(vol.harm==='bordun'&&cv.zaklady){a=akord(/^[A-G][b#]*/.exec(s)[0]+'5',u.t,u.ton,u.mol)}else if(vol.harm==='bordun'){const z=s[0]==='*'&&cil?cil:u;a=akord('Bb5',z.tB,z.ton,z.mol);a={...a,bordun:1}}
     else if(s[0]==='*'){if(!cil)a=akord('Bb',u.tB,u.ton,false);else a=akord(s==='*V7sus'?'F7sus':'F7',cil.tB,cil.ton,false)}
     else if(s==='@'||s==='@m')a=akord(cv.mol||s==='@m'?'Bbm':'Bb',u.tB,u.ton,!!cv.mol);else a=akord(s,u.t,u.ton,u.mol);V.push({b,d,a});b+=d};
    AK.forEach(tk=>tk.forEach(([s,d])=>pr(rozs&&s[0]==='*'?'@':s,d)));if(cv.melodie&&vol.harm==='bordun'&&!cv.zaklady)V.forEach(x=>x.a=akord('Bb5',u.tB,u.ton,u.mol));if(KO){const d=u.takty.slice(vz.length).reduce((a,t)=>a+t.del,0);V.push({b,d,a:akord(vol.harm==='bordun'?KO.akord.replace(/m?$/,'5'):KO.akord,kT,u.ton,u.mol)});b+=d}u.delN=b;
    if(rozs&&cil){if(vol.harm!=='bohata'||!cv.bohata)V.push({b,d:delT,a:akord(vol.harm==='bordun'?'Bb5':cv.mol?'Bbm':'Bb',cil.tB,cil.ton,!!cv.mol)});else{pr('*V7sus',delT/2);pr('*V7',delT/2)}}
    const o=[];for(const x of V){const l=o[o.length-1];if(l&&l.a.klic===x.a.klic)l.d+=x.d;else o.push({...x})}return o};
  u.tB=inter(N('Bb2'),u.ton);U[i].A=A;u.navic=rozs&&dalsi});
 U.forEach((u,i)=>{const d=U[i+1];u.ak=u.A(d||null);u.akS=u.A(u);u.del=u.ak.reduce((s,x)=>s+x.d,0);u.delS=u.akS.reduce((s,x)=>s+x.d,0);u.delT=delT;delete u.A});
 let s=null;for(const u of U){[u.hl,s]=vedeni(u.ak,s)}for(const u of U)[u.hlS]=vedeni(u.akS,u.hl[0]);
 return{U,delT,cv,vol}}

/* Vedení hlasů: bas a čtyři horní hlasy, paprskové hledání nejplynulejších spojů. */
const ROZ=[[43,57],[50,65],[57,72],[64,79]],STR=[50,57,64,71];
function vedeni(ak,pred){const naj=(pc,a,b)=>{const o=[];for(let m=a+((pc-a)%12+12)%12;m<=b;m+=12)o.push(m);return o};
 let P=[{c:0,h:pred?[pred]:[]}];const z=pred?1:0;
 for(const{a}of ak){const kan=[];const zv=a.tony,vod=zv.filter(x=>x.st===4||x.st===3).map(x=>x.pc),sept=zv.filter(x=>x.st>=10).map(x=>x.pc),pcs=zv.map(x=>x.pc),zt=zv[0].pc;
  const moz=ROZ.map(([l,h])=>pcs.flatMap(p=>naj(p,l,h)));
  for(const x0 of moz[0])for(const x1 of moz[1])if(x1-x0>=3&&x1-x0<=14)for(const x2 of moz[2])if(x2-x1>=2&&x2-x1<=12)for(const x3 of moz[3])if(x3-x2>=3&&x3-x2<=12){
   const v=[x0,x1,x2,x3],q=v.map(x=>x%12);let c=0;const n=p=>q.filter(x=>x===p).length;let ok=true;for(const p of vod)if(!n(p))ok=false;else if(n(p)>1)c+=6;for(const p of sept)if(!n(p))ok=false;else if(n(p)>1)c+=12;if(!ok)continue;
   if(zv.length===4&&zv[1].st===2&&!n(zv[1].pc))continue;if(zv.some(t=>t.st===5)&&!n(zv.find(t=>t.st===5).pc))continue;
   if(!n(zt)&&a.bas.pc!==zt)continue;if(!n(zt))c+=2;const kv5=zv.find(t=>t.st>=6&&t.st<=8);if(kv5&&!n(kv5.pc))c+=3;v.forEach((x,i)=>c+=Math.abs(x-STR[i])*.16);if(x1-x0<5&&x0<48)c+=4;kan.push([c,v])}
  const B=naj(a.bas.pc,31,45),N1=[];
  for(const s of P){const l=s.h[s.h.length-1];for(const[c0,v]of kan){let c=s.c+c0;if(l)for(let i=0;i<4;i++){const d=Math.abs(v[i]-l.v[i]);c+=d*.9+(d>4?d*.8:0)}
    let nb=null;for(const b of B){let k=Math.abs(b-37)*.12+(l?Math.abs(b-l.b)*.25:0);if(v[0]-b<4)k+=9;if(l)for(let i=0;i<4;i++){const i1=(l.v[i]-l.b)%12,i2=(v[i]-b)%12;if(i1===i2&&(i1===0||i1===7)&&b!==l.b&&v[i]!==l.v[i]&&(b-l.b)*(v[i]-l.v[i])>0)k+=5}if(!nb||k<nb[0])nb=[k,b]}
    N1.push({c:c+nb[0],s,h:{b:nb[1],v}})}}
  N1.sort((x,y)=>x.c-y.c);P=N1.slice(0,24).map(x=>({c:x.c,h:[...x.s.h,x.h]}))}
 const H=P[0].h.slice(z);H.forEach((h,i)=>{const c=pc=>(ak[i].a.tony.find(t=>t.pc===pc)||{c:0}).c;h.cb=c(h.b%12);h.cv=h.v.map(x=>c(x%12))});return[H,H[H.length-1]]}
/* Centy tónu melodie podle právě znějícího akordu */
function centy(u,m,b,ak){const a=(ak.find(x=>b>=x.b-1e-6&&b<x.b+x.d-1e-6)||ak[0]).a,t=a.tony.find(x=>x.pc===m%12);if(t)return t.c;const d=((m-midi(u.ton))%12+12)%12;return zaklC(d,d===2?'':'x',u.mol)}

/* MusicXML */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const D=480;
function rozloz(d,mer){const o=[];let z=d;for(const x of[4,3,2,1.5,1,.75,.5,.25])while(z>=x-1e-6){o.push(x);z-=x}return o}
const TY={4:['whole',0],3:['half',1],2:['half',0],1.5:['quarter',1],1:['quarter',0],.75:['eighth',1],.5:['eighth',0],.25:['16th',0]};
// dvojhlas: druhý hlas se vysází stejně jako první (bez akordů a popisků) a přidá jako další osnova
const spodni=cv=>/ 2\. hlas/.test(cv.nazev||'');
function xml(S,{klic='bas',doprovod=false,znacky=true,sirka=900,zlomy=null,oba=false,puvodni=true}={}){const{U,cv,delT,vol}=S,TN=cv.textyN||{},TX=TN[vol.nastroj]||(NASTROJE[vol.nastroj].pol!=='snizec'&&TN.hmat)||cv.texty,K=KLICE[klic],PS=klic==='housleB'?[0,0]:NASTROJE[vol.nastroj].psano||[0,0],T=[K[3]+PS[0],K[4]+PS[1]],vic=doprovod,dK=(()=>{const c=tr(N('C4'),T);return kv(c.p,c.a)})();
 const kl=(s,l,o,n)=>`<clef${n?` number="${n}"`:''}><sign>${s}</sign><line>${l}</line>${o?`<clef-octave-change>${o}</clef-octave-change>`:''}</clef>`;
 const Tk=n=>{let r=cv.takt;for(const k in cv.takty||{})if(+k<=n)r=cv.takty[k];return r};const mt=`<time><beats>${cv.takt[0]}</beats><beat-type>${cv.takt[1]}</beat-type></time>`;
 const vyska=n=>`<pitch><step>${P[n.p]}</step>${n.a?`<alter>${n.a}</alter>`:''}<octave>${n.o}</octave></pitch>`;
 const ACC={'0':'natural','1':'sharp','2':'double-sharp','-1':'flat','-2':'flat-flat'};
 const pred=k=>{const o={};'FCGDAEB'.split('').slice(0,Math.max(0,k)).forEach(x=>o[P.indexOf(x)]=1);'BEADGCF'.split('').slice(0,Math.max(0,-k)).forEach(x=>o[P.indexOf(x)]=-1);return o};
 let A='',B='',C='',mi=0,rad=0;const mapa=[],pk={};
 const kz=cv.predzn||{};U.forEach((u,ui)=>{const dB=cv.melodie?dK:0,pz=(cv.ton||cv.melodie)?u.pred-(kv(N(cv.ton||(cv.dur?'Bb2':'A2')).p,N(cv.ton||(cv.dur?'Bb2':'A2')).a)-(cv.dur?0:3)):0;const BP=cv.melodie&&cv.bezp||0;let zap=u.pred+BP;const norm=x=>x>7?x-12:x<-7?x+12:x;let kfs=u.pred+dB+BP,ks=pred(cv.melodie?kfs:0),ksD=pred(cv.melodie?u.pred+BP:0);let b0=0;const takty=[...u.takty];if(u.navic)takty.push({del:delT,noty:[],navic:1});
  takty.forEach((tk,ti)=>{mi++;let atZ='',atD='';const kZ=cv.klice&&cv.klice[ti+1]&&ti>0&&puvodni&&klic===(cv.klic||'bas')?kl(...KLICE[cv.klice[ti+1]].slice(1,3)):'';if(kZ)atZ=`<attributes>${kZ}</attributes>`;const nt=cv.takty&&cv.takty[ti+1]&&ti>0&&String(cv.takty[ti+1])!==String(ti===1&&cv.takty[1]&&Math.abs(u.takty[0].del-delT)>1e-6?cv.takt:Tk(ti))?`<time><beats>${cv.takty[ti+1][0]}</beats><beat-type>${cv.takty[ti+1][1]}</beat-type></time>`:'';if(nt){atD=`<attributes>${nt}</attributes>`;atZ=`<attributes>${nt}${kZ}</attributes>`}if(cv.melodie&&kz[ti+1]!==undefined&&ti>0){zap=kz[ti+1]+pz;kfs=zap+dB;ks=pred(kfs);ksD=pred(zap);atZ=`<attributes><key><fifths>${kfs}</fifths></key>${nt}${kZ}</attributes>`;atD=`<attributes><key><fifths>${zap}</fifths></key>${nt}</attributes>`}const st={},stT={},stB={};const vaha=Math.max(tk.noty.filter(x=>!x.pauza).reduce((s,x)=>s+(x.typ==='16th'||x.typ==='32nd'?18:x.lab?30:24)+((x.pre||[]).length+(x.po||[]).length)*17+(x.d>=1.5?10:0),0),62)+20;
   let zlom=false;if(ti===0){zlom=mi>1;rad=0}else if(zlomy?zlomy.has(mi-1):!tk.navic&&rad+vaha>sirka){zlom=true}if(zlom||ti===0)rad=klic?90:0;rad+=vaha;
   const at=mi===1?`<attributes><divisions>${D}</divisions><key><fifths>${cv.melodie?kfs:0}</fifths></key>${mt}${kl(K[1],K[2])}</attributes>`:'';
   const pr=zlom?'<print new-system="yes"/>':'';A+=`<measure number="${mi}">${pr}${at}${atZ}`;mapa.push({ui,b:b0,del:tk.del,navic:tk.navic});
   const akT=u.ak.filter(x=>x.b<b0+tk.del-1e-6&&x.b+x.d>b0+1e-6).map(x=>({s:Math.max(x.b,b0)-b0,d:Math.min(x.b+x.d,b0+tk.del)-Math.max(x.b,b0),x,nov:x.b>=b0-1e-6}));
   const zac=ti===0&&!cv.melodie?`<direction placement="above"><direction-type><words font-weight="bold">${esc(u.titul)}</words></direction-type></direction>`:TX&&TX[ti+1]?`<direction placement="above"><direction-type><words font-weight="bold">${esc(TX[ti+1])}</words></direction-type></direction>`:'';A+=zac;
   const mis='above',zz=znacky?akT.filter((x,i)=>x.nov&&(!tk.navic||i===akT.length-1)).map(({s,x})=>{if(tk.navic)s=0;const r=tr(x.a.r,T),bb=x.a.b&&tr(x.a.b,T);return{s,x:`<harmony placement="${mis}"><root><root-step>${P[r.p]}</root-step>${r.a?`<root-alter>${r.a}</root-alter>`:''}</root><kind text="${QT[x.a.q]}">${({'':'major',m:'minor','7':'dominant',m7:'minor-seventh','ø':'half-diminished',o7:'diminished-seventh','+':'augmented',m6:'minor-sixth','6':'major-sixth','9':'dominant-ninth','^7':'major-seventh','7sus':'suspended-fourth',add9:'major','5':'power'})[x.a.q]}</kind>${bb?`<bass><bass-step>${P[bb.p]}</bass-step>${bb.a?`<bass-alter>${bb.a}</bass-alter>`:''}</bass>`:''}`}}):[];
   const harm=(od,dO)=>zz.filter(z=>z.s>=od-1e-6&&z.s<dO-1e-6).map(z=>z.x+(z.s-od>1e-6?`<offset>${Math.round((z.s-od)*D)}</offset>`:'')+'</harmony>').join('');
   if(!tk.noty.length)A+=harm(0,tk.del)+`<direction placement="above"><direction-type><words font-style="italic">nádech</words></direction-type></direction><note id="r${mi}"><rest measure="yes"/><duration>${tk.del*D}</duration></note>`;
   const skup=skupiny(tk.noty,{takt:Tk(ti+1)});
   tk.noty.forEach((o,k)=>{if(o.t>1e-6&&cv.klice&&puvodni&&klic===(cv.klic||'bas')){const kS=cv.klice[(ti+1)+'@'+Math.round(o.t*1e4)/1e4];if(kS)A+=`<attributes>${kl(...KLICE[kS].slice(1,3))}</attributes>`}A+=harm(o.t,o.t+o.d);if(o.pauza){A+=`<note><rest${o.d>=tk.del-1e-6?' measure="yes"':''}/><duration>${Math.round(o.d*D)}</duration><type>${o.typ}</type>${o.tec?'<dot/>':''}${o.tri?`<time-modification><actual-notes>${o.tri[0]}</actual-notes><normal-notes>${o.tri[1]}</normal-notes></time-modification>`:''}${tup(tk.noty,k)?`<notations>${tup(tk.noty,k)}</notations>`:''}</note>`;return}
    if(o.dyn)A+=`<direction placement="below"><direction-type><dynamics><${o.dyn}/></dynamics></direction-type></direction>`;
    if(o.kv||o.cr||o.dim||(o.dyn&&pk.w)){if(pk.w){A+='<direction placement="below"><direction-type><wedge type="stop"/></direction-type></direction>';pk.w=0}if(o.cr||o.dim){A+=`<direction placement="below"><direction-type><wedge type="${o.cr?'crescendo':'diminuendo'}"/></direction-type></direction>`;pk.w=1}}
    const grc=(L,l,dl)=>L.map((q,gi)=>{const n=tr(q,T),kk=n.p+7*n.o,ma=kk in st?st[kk]:(ks[n.p]||0);st[kk]=n.a;return`<note><grace${L.length===1&&!l&&!dl?' slash="yes"':''}/>${vyska(n)}<type>${L.length>1?'16th':'eighth'}</type>${ma!==n.a?`<accidental>${ACC[n.a]}</accidental>`:''}${L.length>1?`<beam number="1">${gi===0?'begin':gi===L.length-1?'end':'continue'}</beam><beam number="2">${gi===0?'begin':gi===L.length-1?'end':'continue'}</beam>`:''}</note>`}).join('');if(o.pre)A+=grc(o.pre,0,o.dlp);const n=tr(o.n,T),kk=n.p+7*n.o,ma=kk in st?st[kk]:(ks[n.p]||0),ac=ma!==n.a&&!(pk.t===kk);st[kk]=n.a;
    const not=[];const tu=tup(tk.noty,k);if(tu)not.push(tu);if(o.legK)not.push('<slur type="stop" number="1"/>');if(o.leg)not.push('<slur type="start" number="1" placement="above"/>');if(o.vaz)not.push('<tied type="start"/>');if(pk.t===kk)not.push('<tied type="stop"/>');if(o.skK)not.push('<slide type="stop" number="1"/>');if(o.sk)not.push('<slide type="start" number="1" line-type="solid"/>');if(o.kor)not.push('<fermata/>');if(o.nadech||o.stac||o.acc||o.ten)not.push(`<articulations>${o.acc?'<accent/>':''}${o.stac?'<staccato/>':''}${o.ten?'<tenuto/>':''}${o.nadech?'<breath-mark/>':''}</articulations>`);if(o.ef==='frul')not.push('<ornaments><tremolo type="single">3</tremolo></ornaments>');if(o.tr||o.ob||o.prl)not.push(`<ornaments>${o.tr?'<trill-mark/>':o.ob?'<turn/>':'<inverted-mordent/>'}</ornaments>`);if(o.lab)not.push(`<technical><fingering placement="below">${esc(o.lab)}</fingering></technical>`);
    A+=`<note id="n${ui}_${o.i}">${vyska(n)}<duration>${Math.round(o.d*D)}</duration>${pk.t===kk?'<tie type="stop"/>':''}${o.vaz?'<tie type="start"/>':''}<type>${o.typ}</type>${o.tec?'<dot/>':''}${ac?`<accidental>${ACC[n.a]}</accidental>`:''}${o.tri?`<time-modification><actual-notes>${o.tri[0]}</actual-notes><normal-notes>${o.tri[1]}</normal-notes></time-modification>`:''}${skup[k]}${not.length?`<notations>${not.join('')}</notations>`:''}</note>`;if(o.po)A+=grc(o.po,1);pk.t=o.vaz?kk:-99});
   const posl=ui===U.length-1&&ti===takty.length-1,kon=ti===takty.length-1&&!cv.melodie;const br=posl?'<barline location="right"><bar-style>light-heavy</bar-style></barline>':kon?'<barline location="right"><bar-style>light-light</bar-style></barline>':'';A+=br+'</measure>';
   if(vic){const part=(jm,hl,stA,kx)=>{let X=`<measure number="${mi}">${pr}${mi===1?`<attributes><divisions>${D}</divisions><key><fifths>${cv.melodie?u.pred+BP:0}</fifths></key>${mt}${kx}</attributes>`:atD}`;
     akT.forEach(({s,d,x})=>{const h=u.hl[u.ak.indexOf(x)],ms=hl(h).slice().sort((a,b)=>a-b);rozloz(d).forEach((dd,ci,arr)=>{ms.forEach((m,mk)=>{const t=x.a.tony.find(q=>q.pc===m%12),n={p:t.p,a:t.a,o:0};n.o=Math.round((m-PC[n.p]-n.a)/12)-1;const kk=n.p+7*n.o,ma=kk in stA?stA[kk]:(ksD[n.p]||0);stA[kk]=n.a;
       X+=`<note>${mk?'<chord/>':''}${vyska(n)}<duration>${dd*D}</duration>${ci?'<tie type="stop"/>':''}${ci<arr.length-1?'<tie type="start"/>':''}<type>${TY[dd][0]}</type>${TY[dd][1]?'<dot/>':''}${ma!==n.a?`<accidental>${ACC[n.a]}</accidental>`:''}${ci||ci<arr.length-1?`<notations>${ci?'<tied type="stop"/>':''}${ci<arr.length-1?'<tied type="start"/>':''}</notations>`:''}</note>`})})});return X+br+'</measure>'};
    B+=part('h',h=>h.v.filter(m=>m>=60).length?h.v.filter(m=>m>=60):[h.v[3]],stT,kl('G',2));C+=part('d',h=>[...new Set([h.b,...h.v.filter(m=>m<60)])],stB,kl('F',4))}
   b0+=tk.del})});
 const hl=vic?'<part-group type="start" number="1"><group-symbol>brace</group-symbol><group-barline>yes</group-barline></part-group>':'';
 let DP='';const dole=oba&&cv.druhy&&spodni(cv);
 if(oba&&cv.druhy){const c2={...cv,noty:cv.druhy,druhy:null,zpusoby:null,texty:null,textyN:null,klice:null,vb:null},x2=xml(stav(c2,{...vol,zpusob:0}),{klic,znacky:znacky&&dole,sirka:1e9}).xml;DP=/<part id="P1">([\s\S]*)<\/part>/.exec(x2)[1].replace(/<print new-system="yes"\/>/g,'').replace(/id="([nr])/g,'id="d$1');
  if(dole){A=A.replace(/<harmony[\s\S]*?<\/harmony>/g,'');const Z=[...A.matchAll(/<measure number="\d+">(<print new-system="yes"\/>)?/g)].map(m=>m[1]||'');let q=0;DP=DP.replace(/<measure number="\d+">/g,m=>m+Z[q++]);A=A.replace(/<print new-system="yes"\/>/g,'')}}
 const sk1=DP?'<part-group type="start" number="2"><group-symbol>bracket</group-symbol><group-barline>yes</group-barline></part-group>':'',sk2=DP?'<part-group type="stop" number="2"/>':'',P1='<score-part id="P1"><part-name></part-name></score-part>',P4=DP?'<score-part id="P4"><part-name></part-name></score-part>':'';
 return{xml:`<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list>${sk1}${dole?P4+P1:P1+P4}${sk2}${hl}${vic?'<score-part id="P2"><part-name></part-name></score-part><score-part id="P3"><part-name></part-name></score-part><part-group type="stop" number="1"/>':''}</part-list>${dole?`<part id="P4">${DP}</part>`:''}<part id="P1">${A}</part>${DP&&!dole?`<part id="P4">${DP}</part>`:''}${vic?`<part id="P2">${B}</part><part id="P3">${C}</part>`:''}</score-partwise>`,mapa}}
// zalomení řádků podle skutečné šířky taktů: svg = vysázené bez zalomení, sirka v jednotkách stránky. Takty se nikdy nestlačí pod přirozenou šířku.
function rozvrh(svg,mapa,sirka){const M=[...svg.matchAll(/<g[^>]*class="measure"[\s\S]*?<path d="M(-?[\d.]+) -?[\d.]+ L(-?[\d.]+) /g)].map(m=>(m[2]-m[1])/10);if(M.length!==mapa.length)return null;
 const h=/class="(?:note|rest)"[\s\S]*?(?:translate\(|<use[^>]*x=")(\d+)/.exec(svg),h0=/class="measure"[\s\S]*?<path d="M(-?[\d.]+)/.exec(svg),hl=h&&h0?Math.max(0,(h[1]-h0[1])/10-90):250;
 const S=sirka,VUL=1.07,Z=new Set;let nej=0;for(let a=0;a<M.length;){let b=a;while(b<M.length&&mapa[b].ui===mapa[a].ui)b++;const n=b-a,w=i=>M[a+i]+(a+i===0?0:0),C=[0],Zp=[-1];
  for(let j=1;j<=n;j++){C[j]=1e18;let q=0;for(let i=j-1;i>=0;i--){q+=w(i);const c=q+(a+i===0?0:hl);if(c*VUL>S&&i<j-1)break;const v=j===n?Math.max(0,(S-c)/S)**2*.35:((S-c)/S)**2,p=C[i]+v+.02+(c>S?5:0)+(j===n&&i===j-1&&n>1?(mapa[a+i].navic?1.2:.2):0);if(p<C[j]){C[j]=p;Zp[j]=i}if(i===j-1)nej=Math.max(nej,c/S)}}
  for(let j=n;j>0;j=Zp[j])if(a+Zp[j]>0)Z.add(a+Zp[j]);a=b}return{zlomy:Z,nej}}
// začátek a konec triolové závorky: skupina = nejmenší celá doba
function tup(L,k){if(!L[k].tri)return'';let i=k,z=0;while(i>0&&L[i-1].tri)i--;let s=0,a=i;for(let q=i;q<L.length&&L[q].tri;q++){if(s===0)a=q;s+=L[q].d;const cel=Math.abs(s-Math.round(s*2)/2)<1e-6&&q>a;if(q===k&&a===k)z|=1;if(cel){if(q===k)z|=2;s=0}}return(z&1?'<tuplet type="start" bracket="no"/>':'')+(z&2?'<tuplet type="stop"/>':'')}
function skupiny(L,cv){const r=L.map(()=>''),g=cv.takt[1]===8?1.5:cv.takt[0]===3?1:2,s16=L.some(o=>o.typ==='16th'||o.typ==='32nd'||o.typ==='64th'||o.tri);const UR={eighth:1,'16th':2,'32nd':3,'64th':4};const kr=o=>!o.pauza&&UR[o.typ];const osm=cv.takt[1]===8&&[2,4,8].includes(cv.takt[0]),gg=osm?(L.some(o=>o.typ==='32nd'||o.typ==='64th')?.5:1):cv.takt[1]===8?1.5:s16?1:g,q=o=>Math.floor((o.t+1e-6)/gg);let i=0;
 while(i<L.length){if(!kr(L[i])){i++;continue}let j=i;while(j+1<L.length&&kr(L[j+1])&&q(L[j+1])===q(L[i]))j++;
  if(j>i)for(let k=i;k<=j;k++){const w=k===i?'begin':k===j?'end':'continue';let x=`<beam number="1">${w}</beam>`;for(let v=2;v<=UR[L[k].typ];v++){const a=k>i&&UR[L[k-1].typ]>=v,b=k<j&&UR[L[k+1].typ]>=v;x+=`<beam number="${v}">${a&&b?'continue':a?'end':b?'begin':k===i?'forward hook':'backward hook'}</beam>`}r[k]=x}i=j+1}return r}
const taktV=(cv,n)=>{let r=cv.takt;for(const k in cv.takty||{})if(+k<=n)r=cv.takty[k];return r};
return{stav,xml,spodni,rozvrh,rozsahy,taktV,vedeni,centy,midi,tr,cesky,NASTROJE,KLICE,JMP,HMAT,noty,akordy,N,Zn}})();
if(typeof module!=='undefined')module.exports=Hudba;
