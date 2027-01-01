/* Zvuk: vzorky, aranže doprovodu a přehrávání. Výšky jsou v centech přesně podle zvoleného ladění. */
const Zvuk=(()=>{'use strict';
const SR=44100;
// nástroj: [soubor, skupina, hlasitost, strana, dolní propust Hz, dozvuk]
const I={h1:['housle','smycce',.62,-.38,5200,.34],h2:['housle','smycce',.5,-.12,4200,.34],va:['viola','smycce',.58,.16,3800,.3],ce:['celo','smycce',.62,.34,3200,.26],kb:['kb','bas',.8,.14,2400,.14],
 r1:['roh','zeste',.56,-.3,3600,.4],r2:['roh','zeste',.56,-.12,3200,.4],r3:['roh','zeste',.56,.1,3000,.4],tb:['trombon','zeste',.47,.3,2600,.32],tu:['tuba','zeste',.72,.18,2200,.22],
 kl:['klavir','klavir',.92,-.06,9000,.2],pz:['pizz','bas',1.4,.08,5000,.12],ha:['harfa','harfa',.6,-.42,9000,.36],bi:['bici','bici',.62,.05,14000,.1],vz:['trombon','vzor',.95,0,4600,.2],vr:['roh','vzor',.95,0,4600,.2],me:['bici','metronom',.9,0,16000,0],dv:['trombon','druhy',.85,.28,4000,.22],un:['klavir','uni',1,.1,9000,.2]};
const SKUPINY={smycce:'Smyčce',zeste:'Žestě',klavir:'Klavír',harfa:'Harfa',bas:'Kontrabas',bici:'Bicí',vzor:'Vzorový part',druhy:'Druhý hlas',uni:'Klavír s tebou',metronom:'Metronom'};
const STYLY={smycce:['smycce','bas','bici'],zeste:['zeste','bici'],klavir:['klavir','bas','bici'],orchestr:['smycce','zeste','harfa','bas','bici'],metronom:['bici'],ton:['smycce']};
const SOUB={smycce:['housle','viola','celo','kb','pizz'],zeste:['roh','trombon','tuba'],klavir:['klavir','pizz','bici'],orchestr:['housle','viola','celo','kb','pizz','roh','harfa'],metronom:['bici'],ton:['celo','viola','bici']};
let HL=null;const BUF={},SL={};
async function hlava(){return HL=HL||await(await fetch('zvuky/banka.json')).json()}
async function nacti(k,hlas){if(BUF[k])return BUF[k];if(SL[k])return SL[k];return SL[k]=(async()=>{try{await hlava();const r=await fetch('zvuky/'+k+'.mp3');if(!r.ok)throw Error('Zvuk '+k+' se nestáhl');const d=await r.arrayBuffer();hlas&&hlas(k);
  const c=new OfflineAudioContext(2,1,SR),b=await new Promise((o,e)=>{const p=c.decodeAudioData(d,o,e);p&&p.catch&&p.catch(e)});
  const x=b.getChannelData(0);let i=0;while(i<SR*.4&&Math.abs(x[i])<.35)i++;const p=i<SR*.4?i/b.sampleRate-.05:0;   // mp3 posun podle značky na začátku
  return BUF[k]={b,p,z:HL[k]}}catch(e){delete SL[k];throw e}})()}
function sal(ctx,s=2.1){const n=Math.floor(s*ctx.sampleRate),b=ctx.createBuffer(2,n,ctx.sampleRate);let r=12345;const R=()=>(r=(r*16807)%2147483647)/1073741823.5-1;for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0,e=0;for(let i=0;i<n;i++){const t=i/ctx.sampleRate,k=Math.min(.86,.25+t*.5);l=l*k+R()*(1-k);const v=l*Math.exp(-t*3.1)*(t<.012?0:1);d[i]=v;e+=v*v}const g=.9/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=g}return b}

class Stul{constructor(ctx,mix){this.ctx=ctx;this.mix=mix;const c=ctx.createDynamicsCompressor();c.threshold.value=-9;c.ratio.value=5;c.attack.value=.006;c.release.value=.22;c.knee.value=8;this.out=ctx.createGain();this.out.gain.value=1.4;this.out.connect(c);c.connect(ctx.destination);
  const v=ctx.createConvolver();v.normalize=false;v.buffer=sal(ctx);const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=170;this.rv=ctx.createGain();this.rv.connect(hp);hp.connect(v);v.connect(this.out);
  this.sk={};this.skR={};for(const k in SKUPINY){const a=this.sk[k]=ctx.createGain(),b=this.skR[k]=ctx.createGain();a.connect(this.out);b.connect(this.rv);a.gain.value=b.gain.value=this.hl(k)}
  this.ch={};for(const k in I){const[,s,,pan,f,r]=I[k],n=ctx.createGain(),lp=ctx.createBiquadFilter(),q=ctx.createGain();lp.type='lowpass';lp.frequency.value=f;lp.Q.value=.4;n.connect(lp);let x=lp;if(ctx.createStereoPanner){x=ctx.createStereoPanner();x.pan.value=pan;lp.connect(x)}x.connect(this.sk[s]);q.gain.value=r;x.connect(q);q.connect(this.skR[s]);this.ch[k]=n}
  this.ziv=new Set}
 hl(k){return Math.pow((this.mix[k]??0)/100,2)}
 hlas(k){for(const g of[this.sk[k],this.skR[k]])g.gain.setTargetAtTime(this.hl(k),this.ctx.currentTime,.04)}
 // spustí tón; vrátí funkci na ukončení v čase
 ton(k,m,c,t,v,at,A,od=0,x=null){const[f,,g]=I[k];let B=BUF[f],z;if(m==='klik'||m==='klik1'){const b=Nastroje.drevo(m==='klik1'?2:1);B={b,p:0,z:[[m,0,b.duration]]}}if(!B)return null;if(typeof m==='string'){z=B.z.find(x=>x[0]===m);if(!z)return null}else{z=B.z[0];for(const x of B.z)if(Math.abs(x[0]-m)<Math.abs(z[0]-m))z=x}
  const n=this.ctx.createBufferSource(),e=this.ctx.createGain(),s=B.p+z[1];n.buffer=B.b;const r=typeof m==='string'?1:Math.pow(2,(m-z[0]+c/100)/12)*A/440;n.playbackRate.value=r;if(x&&x.frul){const lf=this.ctx.createOscillator(),lg=this.ctx.createGain(),vg=this.ctx.createGain();lf.frequency.value=23;lg.gain.value=.42;vg.gain.value=.58;lf.connect(lg);lg.connect(vg.gain);n.connect(vg);vg.connect(e);lf.start(t);lf.stop(t+30)}else n.connect(e);e.connect(this.ch[k]);const lp=z.length>3;if(lp){n.loop=true;n.loopStart=s+z[3];n.loopEnd=s+z[4]}
  t=Math.max(t,this.ctx.currentTime);const V=v*g;e.gain.setValueAtTime(0,t);if(at>.004){e.gain.linearRampToValueAtTime(V,t+at)}else e.gain.setValueAtTime(V,t);
  if(x&&x.oh){const P=n.playbackRate,y=s_=>r*Math.pow(2,s_/12);P.setValueAtTime(y(x.oh0||0),t);for(const[dt,st]of x.oh)P.exponentialRampToValueAtTime(y(st),t+dt)}if(x&&x.zt){e.gain.setValueAtTime(V,t+x.zt[0]);e.gain.linearRampToValueAtTime(V*.05,t+x.zt[1])}if(lp)n.start(t,s+(od||(at>.1?.05:0)));else n.start(t,s,z[2]/1);const o={n,e,V,t,at};this.ziv.add(o);n.onended=()=>{this.ziv.delete(o);e.disconnect()};
  o.konec=(q,rel)=>{q=Math.max(q,this.ctx.currentTime,t);const p=e.gain;const tv=q<t+at?V*(q-t)/at:V;if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(q);else{p.cancelScheduledValues(q);p.setValueAtTime(tv,q)}p.setTargetAtTime(0,q,rel/3.2);n.stop(q+rel*2);o.hotovo=1};return o}
 ticho(rel=.12){for(const o of this.ziv)try{o.konec(this.ctx.currentTime,rel)}catch(e){}}}

/* Aranže: z akordů a hlasů udělá události {b,d,k,m,c,v,at,re} (doby jsou ve čtvrtích) */
function aranz(u,sm,cv,styl,cist,spq){if(styl==='metronom')return[];const ak=sm?u.akS:u.ak,hl=sm?u.hlS:u.hl,E=[],C=c=>cist?c:0,mer=cv.takt[0]*4/cv.takt[1],del=sm?u.delS:u.del;
 const add=(k,b,d,m,c,v,at,re)=>{if(d>0&&b<del-1e-6)E.push({b,d:Math.min(d,del-b),k,m,c:C(c),v,at,re})};
 const pomalu=Math.min(1,spq*2),AT=Math.min(.34,.16+.18*pomalu*.6),RE=.55,vlna=b=>{const p=(b%(mer*2))/(mer*2);return .9+.1*Math.sin(Math.PI*p)};
 // jen základní tón: drží tóniku, u cvičení procházejících tóninami základ právě znějícího akordu
 if(styl==='ton'){const L=[];for(const x of cv.zaklady?ak:[{b:0,d:del}]){const pc=cv.zaklady?x.a.tony[0].pc:Hudba.midi(u.ton)%12,l=L[L.length-1];if(l&&l.pc===pc)l.d+=x.d;else L.push({b:x.b,d:x.d,pc})}for(const x of L){const m=36+(x.pc+5)%12+7;add('ce',x.b,x.d,m,0,1,.25,.5);add('va',x.b,x.d,m+12,0,.55,.3,.5)}return E}
 // držené hlasy: společné tóny se váží
 const drz=(k,ix,v,at,re,taktem,okt=0)=>{let l=null;ak.forEach((x,i)=>{const h=hl[i],m=(ix<0?h.b:h.v[ix])+okt,c=ix<0?h.cb:h.cv[ix];if(l&&l.m===m&&Math.abs(l.c-c)<1&&!(taktem&&Math.abs(x.b/mer-Math.round(x.b/mer))<1e-6))l.d+=x.d;else{if(l)add(k,l.b,l.d,l.m,l.c,v*vlna(l.b),at,re);l={b:x.b,d:x.d,m,c}}});if(l)add(k,l.b,l.d,l.m,l.c,v*vlna(l.b),at,re)};
 const v1=b=>{let i=0;while(i+1<ak.length&&ak[i+1].b<=b+1e-6)i++;return{x:ak[i],h:hl[i]}};
 const ton=(o,j)=>{const T=[[o.h.b,o.h.cb],...o.h.v.map((m,i)=>[m,o.h.cv[i]])];const q=Math.floor(j/5);return[T[j%5][0]+12*q,T[j%5][1]]};
 const R=cv.rytmus,rych=R==='rychle'||R==='valcik'||(R==='sest'&&!cv.melodie);
 // rytmus nesou bicí a kontrabas, akordy se jen drží
 const tez=R==='sest'?Array.from({length:Math.round(mer/1.5)},(_,i)=>i*1.5):R==='valcik'?[0]:mer===5?[0,3]:mer%2?[0]:Array.from({length:mer/2},(_,i)=>i*2);
 let sem=7;const nah=()=>(sem=(sem*16807)%2147483647)/2147483647,bg=styl==='klavir'?.8:styl==='orchestr'?1.9:2.1,bic=(b,m,v)=>add('bi',b,.4,m,0,v*bg*(m==='bd1'?.8:1)*(.88+.24*nah()),0,.1);
 const TK=[];{let z=0,n=0;for(const t of u.takty){n++;TK.push([z,t.del,Hudba.taktV(cv,n)]);z+=t.del}while(z<del-1e-6){TK.push([z,mer,cv.takt]);z+=mer}}
 const opora=(k,v,d,at,re)=>{if(cv.takty){for(const[b,w]of TK){const o=v1(b);add(k,b,Math.min(d,w),o.h.b,o.h.cb,v,at,re)}return}for(let b=0;b<del-1e-6;b+=mer)for(const x of tez){const o=v1(b+x);add(k,b+x,d,o.h.b,o.h.cb,v*(x?.8:1),at,re)}};
  const ruzne=!!cv.takty;
 const bubny=()=>{if(ruzne){for(const[b,d,T]of TK){const o=T[1]===8;for(let x=0,i=0;x<d-1e-6;x+=o?.5:1,i++){const zac=o?(T[0]%3===0?i%3===0:T[0]===5?i===0||i===3:T[0]===7?i===0||i===2||i===4:i%2===0):i%2===0;x===0?bic(b,'bd1',.85):zac?bic(b+x,o||x%2?'ss':'bd1',.55):bic(b+x,'hh',.36)}}return}
 for(let b=0;b<del-1e-6;b+=mer){
  // rovné doby: první těžká, ostatní lehké; u osminových taktů velké doby a tiché osminy
  if(R==='sest')tez.forEach((x,i)=>{bic(b+x,i?'ss':'bd1',i?.55:.85);bic(b+x+.5,'hh',.24);bic(b+x+1,'hh',.24)});
  else for(let i=0;i<mer-.01;i++){i?bic(b+i,'ss',i*2===mer?.6:.46):bic(b,'bd1',.9);if(mer>=4&&i*2===mer)bic(b+i,'bd1',.45)}}};
 bubny();
 if(styl==='smycce'){drz('h1',3,.78,AT,RE);drz('h2',2,.8,AT,RE);drz('va',1,.9,AT,RE);drz('ce',0,.92,AT*.9,RE);drz('kb',-1,.62,AT*.7,RE*.8);opora('pz',.75,1.8,0,.3)}
 if(styl==='zeste'){const a=.07,r=.32;drz('r1',3,.85,a,r);drz('r2',2,.85,a,r);drz('r3',1,.9,a,r);drz('tb',0,.95,a,r);drz('tu',-1,.95,a,r,1)}
 if(styl==='orchestr'){drz('h1',3,.68,AT,RE);drz('h2',2,.68,AT,RE);drz('va',1,.78,AT,RE);drz('ce',0,.82,AT*.9,RE);drz('kb',-1,.58,AT*.7,RE*.8);drz('r2',1,.42,.2,.5);drz('r1',2,.36,.2,.5);opora('pz',.7,1.8,0,.3);
  // harfa: jeden rozložený akord za takt, pak nechá doznít
  const kr=1,vz=rych?[1,3,4]:[1,2,3,4];for(const[b,mer]of TK)vz.forEach((j,i)=>{if(i*kr<mer){const o=v1(b+i*kr),[m,c]=ton(o,j);add('ha',b+i*kr,mer-i*kr,m,c,i?.55:.72,0,.8)}})}
 if(styl==='klavir'){const bas=(b,d,kv,v)=>{const o=v1(b);let m=o.h.b,c=o.h.cb;if(kv){const a=o.x.a,t=a.tony.find(t=>t.st===7);if(t&&a.bas===a.tony[0]){m+=m+7>45?-5:7;c=t.c}}if(m<28)m+=12;add('pz',b,d,m,c,v,0,.16)};
  const ako=(b,d,v,od=0)=>{const o=v1(b);d=Math.min(d,o.x.b+o.x.d-b);for(let i=od;i<4;i++)add('kl',b+.004*i,d,o.h.v[i],o.h.cv[i],v*(i===3?1.05:.85),0,.2)};
  if(ruzne){for(const[b,w]of TK){bas(b,Math.min(w,2),0,1);for(let x=1;x<w-.4;x++)ako(b+x,.8,.45)}}else if(R==='pomalu'){const vz=[0,2,3,4];for(let b=0;b<del-1e-6;b++){const o=v1(b),p=(b-o.x.b)|0,i=vz[Math.round(b%mer)%4];const j=p===0?0:i===0?1:i,[m,c]=ton(o,j);add('kl',b,o.x.b+o.x.d-b,m,c,p===0?.85:.56+.1*(b%1===0),0,.45);if(p===0&&o.x.d>=1)add('kl',b,o.x.d,o.h.v[3],o.h.cv[3],.62,0,.45)}
   for(let i=0;i<ak.length;i++)bas(ak[i].b,Math.min(ak[i].d,2),0,.85)}
  // klavír: bas na těžké doby, akord drží; mění se jen s dobou nebo harmonií
  if(!ruzne&&R==='rychle'){const D=new Set;for(let b=0;b<del-1e-6;b+=mer)for(let x=0;x<mer;x+=mer%2?mer:2)D.add(b+x);for(const x of ak)D.add(x.b);const L=[...D].filter(b=>b<del-1e-6).sort((a,b)=>a-b);L.forEach((b,i)=>{const d=(L[i+1]??del)-b;bas(b,d,0,b%mer?.8:1);ako(b,d,b%mer?.46:.58)})}
  if(!ruzne&&R==='valcik')for(let b=0,t=0;b<del-1e-6;b+=3,t++){bas(b,2.4,t%2,1);const o=v1(b);add('kl',b,1,o.h.v[0],o.h.cv[0],.5,0,.3);ako(b+1,.8,.5,1);ako(b+2,.8,.46,1);}
  if(!ruzne&&R==='sest')for(let b=0;b<del-1e-6;b+=3){bas(b,1.4,0,1);if(b+1.5<del-1e-6)bas(b+1.5,1.2,1,.8);[1,2,3,4,3,2].forEach((j,i)=>{const o=v1(b+i*.5),[m,c]=ton(o,j);add('kl',b+i*.5,Math.min(1.5,o.x.b+o.x.d-b-i*.5),m,c,i%3?.55:.75,0,.3)});}}
 return E}

/* Ozdoby v ukázce: z jedné noty udělá skutečně znějící tóny. Délky ve čtvrtích, časy ozdob v sekundách přes spq. */
const KRF=[3,0,4,1,5,2,6],PCN=[0,2,4,5,7,9,11];
function soused(n,sm,f){let p=n.p+sm,o=n.o;if(p>6){p-=7;o++}if(p<0){p+=7;o--}const a=f>0?+(KRF.indexOf(p)<f):f<0?-(6-KRF.indexOf(p)<-f):0;return 12*(o+1)+PCN[p]+a}
function ozdoba(o,h,dal,spq,f,pred,od){const q=x=>x/spq,L=[],T=(b,d,m,x={})=>{const e={...h,b,d,m,re:.05,at:.012,...x};L.push(e);return e};let b=h.b,k=h.b+h.d;
 if(o.pre){const M=o.pre.map(Hudba.midi);if(o.dlp){const d=Math.abs(o.d*4/3-Math.round(o.d*4/3))<1e-6&&o.tec?o.d*2/3:o.d/2;T(b,d,M[0],{v:.9,re:.08});b+=d}else{const g=Math.min(q(M.length>2?.075:M.length>1?.085:.07),h.d*.5/M.length),z=M.length*g,pr=pred&&!od&&pred.b+pred.d>=b-1e-6&&pred.d>z*1.6;let x=pr?b-z:b;if(pr)pred.d=b-z-pred.b;else b+=z;for(const m of M){T(x,g,m,{at:.01,v:.72});x+=g}}}
 const po=o.po?o.po.map(Hudba.midi):[],pg=Math.min(q(.1),(k-b)*.3/Math.max(1,po.length)),kp=k-po.length*pg;
 if(o.tr){const H=soused(o.n,1,f),dl=kp-b;let n=Math.max(3,Math.round(dl/q(.105)));if(n%2===0)n++;const zac=Math.min(q(.16),dl*.2),kr=(dl-zac)/(n-1);T(b,zac,o.m);for(let i=1;i<n;i++)T(b+zac+(i-1)*kr,kr,i%2?H:o.m,{at:.008,v:.76})}
 else if(o.prl){const g=Math.min(q(.085),(kp-b)*.25);T(b,g,o.m);T(b+g,g,soused(o.n,1,f),{at:.008});T(b+2*g,kp-b-2*g,o.m,{at:.008})}
 else if(o.ob){const g=Math.min(q(.13),(kp-b)*.15),z=kp-4*g;T(b,z-b,o.m);[soused(o.n,1,f),o.m,soused(o.n,-1,f),o.m].forEach((m,i)=>T(z+i*g,g,m,{at:.008,v:.76}))}
 else{const e=T(b,kp-b,o.m,{at:b>h.b?.01:h.at,re:h.re}),s=(kp-b)*spq,O=[];if(o.sk&&dal&&!dal.pauza)O.push([s*.3,0],[s*.97,dal.m-o.m]);const x=o.ef;
  if(x==='scoop')e.oh0=-2.5,O.push([.05,-2.2],[.2,0]);if(x==='plop')e.oh0=6,O.push([.03,5],[.17,0]);
  if(x==='fall'){O.push([s*.4,0],[s*.95,-7]);e.zt=[s*.45,s*.97]}if(x==='doit'){O.push([s*.45,0],[s*.95,7]);e.zt=[s*.55,s*.97]}
  if(x==='bend')O.push([s*.3,0],[s*.52,-1.3],[s*.62,-1.3],[s*.82,0]);if(x==='ghost')e.v*=.22;
  if(x==='vib')for(let t=Math.min(.35,s*.25),i=0;t<s-.05;t+=.095,i++)O.push([t,i%2?-.38:.38]);
  if(x==='shake')for(let t=.12,i=0;t<s-.05;i++){const v=i%2?0:3;O.push([t,v],[t+.055,v]);t+=.085}
  if(x==='frul')e.frul=1;if(O.length)e.oh=O}
 po.forEach((m,i)=>T(kp+i*pg,pg,m,{at:.008,v:.76}));L[L.length-1].re=h.re;return L}

/* Přehrávač */
class Hrac{constructor(ctx,mix,na){this.ctx=ctx;this.st=new Stul(ctx,mix);this.na=na||{};this.fr=[];this.hraje=false;this.vol={bpm:72,cist:true,A:442,styl:'smycce',odpocet:true,smycka:false}}
 set(v){Object.assign(this.vol,v)}
 spq(b){const cv=this.S.cv,q=60/(this.vol.bpm*cv.j);if(cv.tempa&&b!==undefined)for(const[o,d,x,y]of cv.tempa)if(b>=o&&b<d)return q*(x+(y-x)*Math.min(1,(b-o+.5)/(d-o)));return q}
 usek(k,od=0){const S=this.S,u=S.U[k],sm=this.vol.smycka&&S.U.length>0;let E=[];const cv=S.cv,ceka=S.vol.navaz==='ceka'&&u.navic&&!sm;this.k=k;let del=sm?u.delS:u.del;
  // poslechni a zopakuj: hranice frází ve čtvrtích; začíná se vždy od začátku fráze
  const ozv=this.vol.ozv&&cv.fraze,M=[];if(ozv){const n=cv.fraze*S.delT;for(let b=cv.frod||0;b<del-1e-6;b+=n)M.push([b,Math.min(del,b+n)]);let z=M.findIndex(x=>od<x[1]-1e-6);if(z<0)z=0;M.splice(0,z);if(z||od>=(cv.frod||0)-1e-6)od=M[0][0];else{od=0;M.unshift([0,cv.frod,1])}}
  for(const e of aranz(u,sm,cv,this.vol.styl,this.vol.cist,this.spq())){let{b,d}=e;if(b+d<=od+1e-6)continue;if(b<od){if(!I[e.k]||!['smycce','zeste','bas'].includes(I[e.k][1])||e.k==='pz'||e.od)continue;d-=od-b;b=od}E.push({...e,b,d,typ:'ton'})}
  let b0=0;const ak=sm?u.akS:u.ak,vk=Hudba.NASTROJE[S.vol.nastroj].pol==='snizec'||S.vol.nastroj==='tuba'?'vz':'vr';let posl=null;u.takty.forEach((t,ti)=>{let pv=null;t.noty.forEach((o,oi)=>{const b=b0+o.t;if(!o.pauza&&b>=od-1e-6){E.push({typ:'nota',b,id:`n${k}_${o.i}`});if(pv)pv.d+=o.d;else{const h={typ:'ton',b,d:o.stac?o.d*.55:o.d,k:vk,m:o.m,c:this.vol.cist?Hudba.centy(u,o.m,b,ak):0,v:o.acc?.95:.8,at:.03,re:.09,l:1};const Z=o.pre||o.po||o.tr||o.ob||o.prl||o.ef||o.sk?ozdoba(o,h,t.noty[oi+1]||(u.takty[ti+1]||{noty:[]}).noty[0],this.spq(b),u.pred||0,posl,od):[h];E.push(...Z);posl=Z[Z.length-1];pv=o.vaz?posl:null}if(!o.vaz)pv=null}else if(o.pauza)posl=null});b0+=t.del});
  // klavír hraje part s tebou; dlouhé tóny po taktu znovu rozezní
  if(this.vol.uni||ozv){const L=[];let z=0,p=null;for(const t of u.takty){for(const o of t.noty){if(o.pauza){p=null;continue}if(p&&p.vz&&p.m===o.m)p.d+=o.d;else L.push(p={b:z+o.t,d:o.d,m:o.m});p.vz=o.vaz}z+=t.del}
   for(const n of L)for(let x=0;x<n.d-1e-6;x+=4){const b=n.b+x;if(b>=od-1e-6)E.push({typ:'ton',uk:1,b,d:Math.min(4,n.d-x)*.98,k:'un',m:n.m,c:this.vol.cist?Hudba.centy(u,n.m,b,ak):0,v:x?.5:.85,at:0,re:.16,l:1})}}
  if(u.druhy)for(const o of u.druhy)if(o.b>=od-1e-6&&o.b<del-1e-6)E.push({typ:'ton',b:o.b,d:o.d*.97,k:'dv',m:o.m,c:this.vol.cist?Hudba.centy(u,o.m,o.b,ak):0,v:.8,at:.03,re:.09,l:1});
  {const T=[];let z=0,n=0;for(const t of u.takty){n++;T.push([z,t.del,Hudba.taktV(cv,n)]);z+=t.del}for(;z<del-1e-6;z+=S.delT)T.push([z,S.delT,cv.takt]);
   T.forEach(([z,w,tk],ti)=>{const o=tk[1]===8,kr=o?.5:1,pos=ti===0&&u.takty.length>1?Math.max(0,S.delT-w):0;for(let x=0;x<w-1e-6;x+=kr){const b=z+x;if(b<od-1e-6||b>=del-1e-6)continue;const m=x+pos;E.push({typ:'ton',b,d:.3,k:this.vol.styl==='metronom'?'bi':'me',l:1,m:m<1e-6?'klik1':'klik',c:0,v:m<1e-6?1:o&&Math.abs(m%1.5)>.01&&tk[0]%3===0?.45:.7,at:0,re:.05})}})}
  {let b=0;for(const t of u.takty){if(b>=od-1e-6&&b<del-1e-6)E.push({typ:'takt',b,k});b+=t.del}for(;b<del-1e-6;b+=S.delT)if(b>=od-1e-6)E.push({typ:'takt',b,k})}
  for(let b=Math.ceil(od*2)/2;b<del;b+=.5)E.push({typ:'nic',b});
  if(ozv){const V=[];let t=0;for(const[a,z,jen]of M){for(const f of jen?[1]:[0,1]){if(!jen)V.push({typ:'faze',b:t,f});for(const e of E){if(e.typ==='ton'){if(f?e.uk:0)continue;const o=Math.max(e.b,a),w=Math.min(e.b+e.d,z);if(e.b>=z-1e-6||w<=a+1e-6||e.b<a-1e-6&&(e.l||!['smycce','zeste','bas'].includes(I[e.k][1])||e.k==='pz'))continue;V.push({...e,b:t+o-a,bo:o,d:w-o})}else if(e.b>=a-1e-6&&e.b<z-1e-6)V.push({...e,b:t+e.b-a,bo:e.b})}t+=z-a}}E=V;del=t;od=0}
  if(ceka&&!ozv)E.push({typ:'cekej',b:u.delN});E.push({typ:'konec',b:del});
  const P={konec:0,cekej:1,faze:1.5,takt:2};this.E=E.sort((a,b)=>a.b-b.b||(P[a.typ]??3)-(P[b.typ]??3));this.i=0;this.B=od;this.off=[]}
 start(S,k,od=0){this.zastav(true);this.S=S;this.hraje=true;this.ceka=false;this.T=this.ctx.currentTime+.12;const cv=S.cv;this.usek(k,od);
  if(this.vol.odpocet){const n=cv.takt[1]===8?.5:1,q=this.spq(od);for(let b=0,i=0;b<S.delT-1e-6;b+=n,i++){const m=cv.takt[1]===8?i%3===0:i===0;this.st.ton('bi',m?'klik1':'klik',0,this.T+b*q,cv.takt[1]===8&&!m?.7:1.7,0,440)}this.fr.push({t:this.T,typ:'odpocet'});this.T+=S.delT*q}
  this.tik()}
 cas(b){if(b>this.B){this.T+=(b-this.B)*this.spq(this.B);this.B=b}return this.T}
 tik(LOOK=.22){if(!this.hraje)return;const now=this.ctx.currentTime;if(this.T<now-.4&&!this.ceka)this.T=now+.03;
  let g=0;while(this.hraje&&!this.ceka&&g++<4000){const e=this.E[this.i],o=this.off[0];const b=o&&o.b<=(e?e.b:1e9)+1e-6?o.b:e.b;if(this.T+(b-this.B)*this.spq(this.B)>this.ctx.currentTime+LOOK)break;const t=this.cas(b);
   if(o&&o.b<=(e?e.b:1e9)+1e-6){this.off.shift();o.o.konec(t,o.re);continue}this.i++;this.udal(e,t)}}
 udal(e,t){if(e.typ==='ton'){if(I[e.k][1]==='vzor'&&!(this.st.mix.vzor>0)||e.k==='me'&&!(this.st.mix.metronom>0))return;const j=e.at>.1?0:(I[e.k][1]==='klavir'||e.k==='ha'?Math.random()*.008:0);const dyn=this.dyn(e.bo??e.b);const o=this.st.ton(e.k,e.m,e.c,t+j,e.v*(e.k==='me'||e.l?1:dyn),e.at,this.vol.A,e.od,e.oh||e.frul?e:null);if(o&&typeof e.m!=='string'){const q={b:e.b+e.d-(e.l?.0:0),o,re:e.re};let i=this.off.findIndex(x=>x.b>q.b);if(i<0)i=this.off.length;this.off.splice(i,0,q)}}
  else if(e.typ==='takt'||e.typ==='nota')this.fr.push({t,typ:e.typ,id:e.id,k:this.k,b:e.bo??e.b});
  else if(e.typ==='faze')this.fr.push({t,typ:'faze',f:e.f});
  else if(e.typ==='cekej'){this.ceka=true;const n=this.S.U[this.k+1];this.fr.push({t,typ:'ceka',k:this.k+1});this.drz=this.akordDrz(n,t+.05)}
  else if(e.typ==='konec'){for(const o of this.off)o.o.konec(t,o.re);const U=this.S.U;let n=this.vol.smycka?this.k:this.k+1;if(n>=U.length){this.hraje=false;this.fr.push({t:t+.3,typ:'konec'});return}this.usek(n)}}
 dyn(b){const cv=this.S.cv;if(!cv.melodie)return 1;let q=0,r=.92;const V={ppp:.55,pp:.64,ff:1.2,fff:1.25,p:.72,mp:.84,mf:.95,f:1.12,fz:1.15,fp:1};const u=this.S.U[0];if(!u.dy){u.dy=[];let z=0;for(const t of u.takty){for(const o of t.noty)if(o.dyn)u.dy.push([z+o.t,V[o.dyn]]);z+=t.del}}for(const[x,v]of u.dy)if(x<=b+1e-6)r=v;return r}
 akordDrz(u,t){if(this.vol.styl==='metronom')return[];const h=u.hl[0],c=x=>this.vol.cist?x:0,A=this.vol.A,L=[],s=this.vol.styl;const p=s==='zeste'?['tb','r3','r2','r1','tu']:['ce','va','h2','h1','kb'];h.v.forEach((m,i)=>L.push(this.st.ton(p[i],m,c(h.cv[i]),t,.75,.35,A)));L.push(this.st.ton(p[4],h.b,c(h.cb),t,.85,.3,A));if(s==='klavir'&&!BUF.viola){[h.b,...h.v].forEach((m,i)=>L.push(this.st.ton('kl',m,c(i?h.cv[i-1]:h.cb),t+i*.04,.6,0,A)))}return L.filter(Boolean)}
 dal(){if(!this.ceka)return;const t=this.ctx.currentTime+.1;for(const o of this.drz||[])o.konec(t+.05,.5);this.drz=null;this.ceka=false;this.T=t;const S=this.S,cv=S.cv,n=cv.takt[1]===8?.5:1,q=this.spq();for(let b=0,i=0;b<S.delT-1e-6;b+=n,i++)this.st.ton('bi',i?'klik':'klik1',0,t+b*q,cv.takt[1]===8&&i%3?.5:1.1,0,440);this.tik()}
 zastav(tise){this.hraje=false;this.ceka=false;this.fr=[];this.off=[];this.drz=null;this.st.ticho(tise?.08:.3)}
 ladit(u,zap){if(this.lad){for(const o of this.lad)o.konec(this.ctx.currentTime,.5);this.lad=null}if(!zap)return;const c=this.vol.cist?2:0,A=this.vol.A,m=(Hudba.midi(u.ton)%12)+36,t=this.ctx.currentTime+.03,y=[];const z=BUF.viola?['kb','ce','va','h2']:['tu','tb','r2','r1'];[[m>45?m-12:m,0],[m+12,0],[m+19,c],[m+24,0]].forEach(([x,k],i)=>y.push(this.st.ton(z[i],x,k,t,.9,.3,A)));this.lad=y.filter(Boolean)}}
return{Hrac,Stul,nacti,aranz,I,SKUPINY,STYLY,SOUB,BUF,hlava}})();
if(typeof module!=='undefined')module.exports=Zvuk;
