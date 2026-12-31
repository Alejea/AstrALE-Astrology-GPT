// Calendar age, not a division of elapsed milliseconds by an average year.
// The reference is the device's local civil date at export, not the transit date.
const pad=n=>String(n).padStart(2,'0');
export function localReferenceDate(now=new Date()){
 return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
}
function parseDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return null;
 const [y,m,d]=value.split('-').map(Number),date=new Date(Date.UTC(y,m-1,d));
 return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d?date:null;
}
export function ageContext(birthDate,referenceDate=localReferenceDate()){
 const b=parseDate(birthDate), r=parseDate(referenceDate);
 if(!b||!r)return {referenceDate,kind:'unknown'};
 if(b>r)return {referenceDate,kind:'future'};
 let years=r.getUTCFullYear()-b.getUTCFullYear();
 // For 29 February births, use 1 March in non-leap years: do not classify a minor as adult early.
 let anniversary=new Date(Date.UTC(b.getUTCFullYear()+years,b.getUTCMonth(),b.getUTCDate()));
 if(anniversary>r){years--;anniversary=new Date(Date.UTC(b.getUTCFullYear()+years,b.getUTCMonth(),b.getUTCDate()))}
 function addMonths(date,n){
  const first=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+n,1));
  const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  first.setUTCDate(Math.min(date.getUTCDate(),last));return first;
 }
 let months=Math.min(11,(r.getUTCFullYear()-anniversary.getUTCFullYear())*12+r.getUTCMonth()-anniversary.getUTCMonth());
 if(addMonths(anniversary,months)>r)months--;
 const days=Math.round((r-addMonths(anniversary,months))/86400000);
 const stage=years<3?'earlyChildhood':years<6?'preschool':years<12?'schoolAge':years<18?'adolescence':years<30?'youngAdult':years<65?'adult':'laterAdult';
 return {referenceDate,kind:years<18?'minor':'adult',years,months,days,stage};
}
const stages={
 it:{earlyChildhood:'prima infanzia',preschool:'età prescolare',schoolAge:'infanzia in età scolare',adolescence:'adolescenza',youngAdult:'prima età adulta',adult:'età adulta',laterAdult:'età adulta avanzata'},
 en:{earlyChildhood:'early childhood',preschool:'preschool age',schoolAge:'school-age childhood',adolescence:'adolescence',youngAdult:'young adulthood',adult:'adulthood',laterAdult:'later adulthood'}
};
export function ageContextLines(birthDate,language='it',referenceDate=localReferenceDate()){
 const a=ageContext(birthDate,referenceDate),en=language==='en';
 const lines=[(en?'Age reference date (device local date): ':'Data di riferimento per l’età (data locale del dispositivo): ')+a.referenceDate];
 if(a.kind==='future')return [...lines,en?'Age: not applicable (birth date is in the future). No lived experiences may be assumed.':'Età: non applicabile (data di nascita futura). Non presumere esperienze già vissute.'];
 if(a.kind==='unknown')return [...lines,en?'Age: not available; do not assume adulthood.':'Età: non disponibile; non presumere l’età adulta.'];
 function unit(n,one,many){return n+' '+(n===1?one:many)}
 const age=en?[unit(a.years,'year','years'),unit(a.months,'month','months'),unit(a.days,'day','days')]:[unit(a.years,'anno','anni'),unit(a.months,'mese','mesi'),unit(a.days,'giorno','giorni')];
 lines.push((en?'Age: ':'Età: ')+age.join(', '),(en?'Indicative life stage: ':'Fase della vita (orientativa): ')+stages[en?'en':'it'][a.stage]+(a.kind==='minor'?(en?' — minor':' — minorenne'):''));
 return lines;
}

// Forecast endpoints are UTC civil dates, not the current device date. The last
// included day is used because the forecast end is exclusive.
export function forecastAgeLines(birthDate,startIso,lastIso,language='it'){
 const en=language==='en';
 return [(en?'Age at start of period (UTC date): ':'Età all’inizio del periodo (data UTC): ')+startIso,
 ...ageContextLines(birthDate,language,startIso).slice(1),
 (en?'Age at last included day (UTC date): ':'Età all’ultimo giorno incluso (data UTC): ')+lastIso,
 ...ageContextLines(birthDate,language,lastIso).slice(1)];
}
