import {ASPECTS,HOUSE_NAMES,resolveLocal,formatOffset} from './engine.js';

// Restore an instant only when the civil time and offset agree.
export function savedCandidateIndex(candidates,utc){
 return utc&&Number.isFinite(utc.ms)&&Number.isFinite(utc.offset)?candidates.findIndex(c=>Math.abs(c.ms-utc.ms)<1&&Math.abs(c.offset-utc.offset)<1e-8):-1;
}
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max=500)=>typeof x==='string'&&x.length<=max;
const themeShape=d=>isObject(d)&&text(d.date,10)&&text(d.time,8)&&text(d.name??'')&&text(d.place)&&text(d.zone??'',150)&&text(d.manual??'',16)&&typeof d.system==='string'&&Object.hasOwn(HOUSE_NAMES,d.system)&&typeof d.includeAngles==='boolean'&&Number.isFinite(d.lat)&&Math.abs(d.lat)<90&&Number.isFinite(d.lon)&&Math.abs(d.lon)<=180;
export function validateArchiveEntry(item,moment){
 const d=item?.data;
 if(!themeShape(d))throw Error('Dati del tema non validi.');
 if(d.utc!=null&&(!isObject(d.utc)||!Number.isFinite(d.utc.ms)||!Number.isFinite(d.utc.offset)))throw Error('Istante UTC non valido.');
 const orbs={};
 for(const a of ASPECTS){const v=d.orbs?.[a.angle]??a.orb;if(!Number.isFinite(v)||v<0||v>12)throw Error('Orbite non valide.');orbs[a.angle]=v;}
 const zone=(d.zone||'').trim(),originalManual=(d.manual||'').trim().replace('−','-');
 let manual=originalManual,candidates;
 try{candidates=resolveLocal(d.date,d.time,zone,moment,manual)}catch(e){if(!d.utc||manual)throw e;candidates=[];}
 let index=savedCandidateIndex(candidates,d.utc);
 if(d.utc&&index<0){
  // Never "correct" a contradicting explicit offset. Historical timezone
  // database changes may be recovered only for originally automatic offsets.
  if(originalManual)throw Error('L’offset manuale contraddice l’istante UTC salvato.');
  if(Math.abs(d.utc.offset)>840)throw Error('Offset storico non ripristinabile manualmente: verifica il fuso originale.');
  const fallback=formatOffset(d.utc.offset).slice(3).replace('−','-');
  const fixed=resolveLocal(d.date,d.time,zone,moment,fallback);
  // A rounded representation of an historical offset is acceptable only if
  // the millisecond instant itself is preserved. No silent sub-second shift.
  if(!fixed.some(c=>Math.abs(c.ms-d.utc.ms)<1&&Math.abs(c.offset-d.utc.offset)<=1/120))throw Error('L’istante UTC non corrisponde a data, ora e offset.');
  manual=fallback;candidates=fixed;index=0;
 }
 if(index<0){if(candidates.length!==1)throw Error('Ora ambigua o inesistente senza offset salvato.');index=0;}
 const utc=candidates[index];
 if(new Date(utc.ms).getUTCFullYear()<1800||new Date(utc.ms).getUTCFullYear()>2399)throw Error('Istante UTC fuori intervallo.');
 return {name:d.name||'',date:d.date,time:d.time,place:d.place,lat:d.lat,lon:d.lon,zone,manual,system:d.system,includeAngles:d.includeAngles,orbs,utc,demo:!!d.demo};
}
const normalizedTime=t=>/^\d{2}:\d{2}$/.test(t)?t+':00':t;
const normalizedManual=m=>{const s=(m||'').trim().replace('−','-');return /^[+-]\d{2}:\d{2}$/.test(s)?s+':00':s};
// The actual saved instant is the identity of a theme, not whether the same
// offset was obtained automatically or restored as a manual offset.
const signature=d=>JSON.stringify([d.name||'',d.date,normalizedTime(d.time),d.place,d.lat,d.lon,(d.zone||'').trim(),Number.isFinite(d.utc?.ms)?Math.round(d.utc.ms):normalizedManual(d.manual),d.system,!!d.includeAngles,ASPECTS.map(a=>d.orbs?.[a.angle]??a.orb)]);

// A broken record must not break the UI or be lost on the next save. Keep
// unreadable records unchanged, and repair missing/duplicate IDs deterministically.
export function readStoredArchive(raw,moment){
 const value=raw==null?[]:JSON.parse(raw);
 if(!Array.isArray(value))throw Error('Formato dell’archivio locale non leggibile.');
 const good=[],invalid=[];
 for(const item of value){
  try{if(!isObject(item)||!themeShape(item.data))throw Error('Tema non leggibile.');if(moment)validateArchiveEntry(item,moment);good.push(item);}
  catch{invalid.push(item);}
 }
 const validId=id=>(typeof id==='string'&&id.length>0&&id.length<=200)||Number.isSafeInteger(id);
 const reserved=new Set(good.filter(x=>validId(x.id)).map(x=>String(x.id))),used=new Set();
 const list=good.map((item,i)=>{
  let id=item.id;
  if(!validId(id)||used.has(String(id))){id='recuperato-'+i;while(reserved.has(String(id))||used.has(String(id)))id+='-r';}
  used.add(String(id));return {...item,id};
 });
 return {list,invalid};
}
export function nextArchiveId(list,now=Date.now()){
 const ids=new Set(list.map(x=>String(x.id)));
 let id=now;while(ids.has(String(id)))id++;return id;
}
export function mergeArchive(raw,existing,moment,now=Date.now()){
 if(!Array.isArray(raw))throw Error('Formato non valido: scegli un file esportato da Archivio temi.');
 const incoming=raw.map((item,i)=>{try{return validateArchiveEntry(item,moment)}catch(e){throw Error('Tema '+(i+1)+': '+e.message)}});
 const list=[...existing],known=new Set(existing.map(x=>signature(x.data))),ids=new Set(existing.map(x=>String(x.id)));
 let added=0,duplicates=0,id=now;
 for(const data of incoming){
  const key=signature(data);if(known.has(key)){duplicates++;continue;}known.add(key);
  while(ids.has(String(id)))id++;ids.add(String(id));list.push({id:id++,data});added++;
 }
 return {list,added,duplicates};
}
