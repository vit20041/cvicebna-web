/* Vstup: heslo (jen na webu, zařízení si ho pamatuje), jméno nebo host, ukládání postupu, odesílání záznamů */
const Vstup=(()=>{'use strict';
const $=i=>document.getElementById(i),LS={g(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),el=(t,p={},...d)=>{const e=Object.assign(document.createElement(t),p);e.append(...d);return e};
let klic=null,zamek=null,form=null,jmeno=null;
/* klíč v IndexedDB: heslo samotné se nikam neukládá */
const db=()=>new Promise((o,x)=>{const r=indexedDB.open('cvicebna',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)});
const dbg=async k=>{const d=await db();return new Promise((o,x)=>{const r=d.transaction('k').objectStore('k').get(k);r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)})};
const dbs=async(k,v)=>{const d=await db();return new Promise((o,x)=>{const t=d.transaction('k','readwrite');t.objectStore('k').put(v,k);t.oncomplete=()=>o();t.onerror=()=>x(t.error)})};
async function odemkni(k,x){const b=b64(x);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)))}
async function zHesla(h){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(h.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(zamek.sul),iterations:zamek.kol},m,{name:'AES-GCM',length:256},false,['decrypt'])}
const txt=u=>new TextDecoder().decode(u);
async function over(k){await odemkni(k,zamek.zkouska);klic=k;if(zamek.zaznam)form=JSON.parse(txt(await odemkni(k,zamek.zaznam)))}
async function data(cesta){const r=await fetch(cesta);if(!r.ok)throw Error('Soubor '+cesta+' se nestáhl');const j=await r.json();return j&&j.zamek?JSON.parse(txt(await odemkni(klic,j.zamek))):j}
/* strana originálu: na webu zašifrovaná (.bin), jinde obrázek */
const BAL=20,baliky={};let rejs=null;
async function zBaliku(c){const[id,n]=c.split('/').slice(-2),q=Math.floor((n-1)/BAL),z=q*BAL;rejs=rejs||fetch('strany/rejstrik.json').then(r=>r.json());let L;try{L=(await rejs)[id]}catch(e){rejs=null;throw e}
 const k=id+'-'+q;baliky[k]=baliky[k]||fetch('strany/'+k+'.bin').then(r=>{if(!r.ok)throw Error(k);return r.blob()});let b;try{b=await baliky[k]}catch(e){delete baliky[k];throw e}
 let o=8;for(let i=z;i<n-1;i++)o+=L[i];return URL.createObjectURL(b.slice(o,o+L[n-1],'image/webp'))}
async function obraz(c){if(!window.WEB)return zBaliku(c);const r=await fetch(c+'.bin');if(!r.ok)throw Error(c);const b=new Uint8Array(await r.arrayBuffer());return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},klic,b.slice(12))],{type:'image/webp'}))}
/* záznam pro správce: fronta přežije i chvíli bez internetu */
function posli(co){if(!form)return;const F=LS.g('cv-fronta')||[];F.push([jmeno||'Host',co,Date.now()]);LS.s('cv-fronta',F.slice(-100));vyprazdni()}
let jede=false;async function vyprazdni(){if(jede||!form||!navigator.onLine)return;jede=true;try{let F=LS.g('cv-fronta')||[];while(F.length){const[j,c,t]=F[0],b=new URLSearchParams;b.set(form.jmeno,j);b.set(form.co,'Cvičebna '+new Date(t).toLocaleString('cs-CZ')+' | '+c);await fetch(form.url,{method:'POST',mode:'no-cors',body:b});F=(LS.g('cv-fronta')||[]).slice(1);LS.s('cv-fronta',F)}}catch(e){}jede=false}
addEventListener('online',vyprazdni);
const lide=()=>LS.g('cv-lide')||[];
const profil={get jmeno(){return jmeno},host:()=>!jmeno,cti(){return jmeno?LS.g('cv-p-'+jmeno)||{}:{}},pis(o){if(jmeno)LS.s('cv-p-'+jmeno,o)}};
function vstoupil(j,hotovo){jmeno=j;if(j){LS.s('cv-lide',[j,...lide().filter(x=>x!==j)].slice(0,12));LS.s('cv-posledni',j)}else LS.s('cv-posledni',null);$('vs').hidden=true;$('vs').textContent='';posli(j?'návštěva':'návštěva hosta');hotovo()}
function obrHeslo(){return new Promise(ok=>{const v=$('vs');v.hidden=false;v.textContent='';const i=el('input',{id:'vheslo',type:'password',autocomplete:'current-password',required:true}),ch=el('p',{className:'chyba',role:'alert',hidden:true}),t=el('button',{className:'hlv',textContent:'Odemknout'});
 const f=el('form',{},el('h1',{textContent:'Cvičebna'}),el('p',{textContent:'Heslo zadáš jen jednou, tohle zařízení si ho zapamatuje.'}),el('label',{textContent:'Heslo',htmlFor:'vheslo'}),i,ch,t);
 f.onsubmit=async e=>{e.preventDefault();t.disabled=true;t.textContent='Odemykám…';try{const k=await zHesla(i.value);await over(k);try{await dbs('klic',k);await dbs('sul',zamek.sul)}catch(e){}ok()}catch(e){ch.hidden=false;ch.textContent='Tohle heslo nesedí.';t.disabled=false;t.textContent='Odemknout';i.select()}};v.append(f);i.focus()})}
function obrKdo(){return new Promise(ok=>{const v=$('vs');v.hidden=false;v.textContent='';const k=el('div',{className:'kar'},el('h1',{textContent:'Kdo cvičí?'}));const L=lide();
 if(L.length){const d=el('div',{className:'lide'});for(const j of L)d.append(el('button',{textContent:j,onclick:()=>vstoupil(j,ok)}));k.append(d)}
 const i=el('input',{id:'vjmeno',autocomplete:'name',maxLength:40,required:true}),f=el('form',{style:'padding:0;margin:0;max-width:none;background:none'},el('label',{textContent:L.length?'Někdo jiný':'Jméno',htmlFor:'vjmeno'}),i,el('button',{className:'hlv',textContent:'Pokračovat a ukládat postup'}));f.onsubmit=e=>{e.preventDefault();const j=i.value.trim().replace(/\s+/g,' ');if(j)vstoupil(j,ok)};
 k.append(f,el('button',{className:'vedl',type:'button',textContent:'Pokračovat jako host',onclick:()=>vstoupil(null,ok)}),
  el('p',{textContent:form?'Postup a nastavení zůstávají v tomhle zařízení. Správce dostane jméno, čas návštěvy, otevřená cvičení a zpětnou vazbu. U hosta jen čas návštěvy.':'Postup a nastavení zůstávají jen v tomhle zařízení. U hosta se neukládá nic kromě času návštěvy.'}));v.append(k)})}
async function start(){if(window.WEB){zamek=await(await fetch('zamek.json')).json();try{const k=await dbg('klic'),z=await dbg('sul');if(!k||z!==zamek.sul)throw 0;await over(k)}catch(e){await obrHeslo()}}
 const p=LS.g('cv-posledni');if(p&&lide().includes(p)){jmeno=p;posli('návštěva')}else await obrKdo();if(!jmeno&&!window.WEB){const h=LS.g('cv-hoste')||[];h.push(new Date().toISOString());LS.s('cv-hoste',h.slice(-200))}vyprazdni()}
async function prepni(){await obrKdo()}
return{start,prepni,data,obraz,posli,profil,el}})();
