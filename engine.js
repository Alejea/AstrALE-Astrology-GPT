import SwissEph from './vendor/src/swisseph.js';
export const SIGNS=['Ariete','Toro','Gemelli','Cancro','Leone','Vergine','Bilancia','Scorpione','Sagittario','Capricorno','Acquario','Pesci'];
export const ZODIAC=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
export const BODIES=[['Sole','☉'],['Luna','☽'],['Mercurio','☿'],['Venere','♀'],['Marte','♂'],['Giove','♃'],['Saturno','♄'],['Urano','♅'],['Nettuno','♆'],['Plutone','♇']];
export const HOUSE_NAMES={P:'Placidus',K:'Koch',E:'Case uguali',W:'Segni interi'};
export const ASPECTS=[{name:'Congiunzione',symbol:'☌',angle:0,orb:8,color:'#795420'},{name:'Sestile',symbol:'⚹',angle:60,orb:4,color:'#13717c'},{name:'Quadratura',symbol:'□',angle:90,orb:6,color:'#a4434d'},{name:'Trigono',symbol:'△',angle:120,orb:6,color:'#13717c'},{name:'Opposizione',symbol:'☍',angle:180,orb:8,color:'#a4434d'}];
export const norm=x=>((x%360)+360)%360;
export const signOf=x=>Math.floor(norm(x)/30);
export const separation=(a,b)=>Math.min(norm(a-b),norm(b-a));
export function position(x){const m=Math.round(norm(x)*60)%21600;return {sign:Math.floor(m/1800),degree:Math.floor(m%1800/60),minute:m%60,text:`${Math.floor(m%1800/60)}° ${String(m%60).padStart(2,'0')}′ ${SIGNS[Math.floor(m/1800)]}`}}
export const formatOrb=n=>{let m=Math.round(n*60);return `${Math.floor(m/60)}° ${String(m%60).padStart(2,'0')}′`};
export const formatOffset=(minutes)=>{let seconds=Math.round(Math.abs(minutes)*60);return `UTC${minutes<0?'−':'+'}${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}${seconds%60?':'+String(seconds%60).padStart(2,'0'):''}`};
export function resolveLocal(date,time,zoneName,moment,manual=''){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date), tm=/^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(time);
 if(!match||!tm)throw Error('Inserisci data e ora complete.');
 const [y,mo,d]=match.slice(1).map(Number),[h,mi,s=0]=tm.slice(1).filter(x=>x!==undefined).map(Number);
 if(y<1800||y>2399||h>23||mi>59||s>59)throw Error('Intervallo supportato: 1800–2399, orario valido.');
 const wall=Date.UTC(y,mo-1,d,h,mi,s);const check=new Date(wall);
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)throw Error('Data non valida.');
 if(manual!==''){
  const parts=/^([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(manual.trim());
  if(!parts||+parts[2]>14||+parts[3]>59||+(parts[4]||0)>59||(+parts[2]===14&&(+parts[3]||+(parts[4]||0))))throw Error('Offset manuale non valido: usa ad esempio +01:00 o −05:00 (segno meno ASCII).');
  const off=(parts[1]==='-'?-1:1)*(+parts[2]*60 + +parts[3]+ +(parts[4]||0)/60);
  return [{ms:wall-off*60000,offset:off,abbr:'manuale'}];
 }
 const zone=moment.tz.zone(zoneName);if(!zone)throw Error('Fuso IANA non riconosciuto: seleziona la città o un fuso valido.');
 const offsets=[...new Set(zone.offsets)];
 return offsets.map(west=>({ms:Math.round(wall+west*60000),offset:-west,abbr:''})).filter(x=>Math.abs(x.ms-zone.utcOffset(x.ms)*60000-wall)<1).map(x=>({...x,abbr:zone.abbr(x.ms)})).sort((a,b)=>a.ms-b.ms);
}
let promise;
export async function getEngine(){return promise??= (async()=>{const s=new SwissEph();await s.initSwissEph();return s})()}
export function houseOf(lon,cusps){for(let i=0;i<12;i++){let span=norm(cusps[(i+1)%12]-cusps[i]);if(norm(lon-cusps[i])<span)return i+1;}throw Error('Cuspi delle case non valide.')}
export async function calculate(data){
 const swe=await getEngine();
 if(!Number.isFinite(data.lat)||!Number.isFinite(data.lon)||Math.abs(data.lat)>=90||Math.abs(data.lon)>180)throw Error('Coordinate non valide.');
 if(!HOUSE_NAMES[data.system])throw Error('Sistema di case non supportato.');
 const d=new Date(data.utc.ms);
 if(d.getUTCFullYear()<1800||d.getUTCFullYear()>2399)throw Error('L’istante UTC è fuori dal periodo 1800–2399.');
 const hour=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600+d.getUTCMilliseconds()/3600000;
 const jd=swe.julday(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),hour,swe.SE_GREG_CAL);
 const {cusps:raw,ascmc}=swe.houses_ex2(jd,0,data.lat,data.lon,data.system);
 const houseError=swe.getLastError();if(houseError)throw Error('Il sistema '+HOUSE_NAMES[data.system]+' non è definito per queste coordinate. Scegli Case uguali o Segni interi. ('+houseError+')');
 const cusps=Array.from(raw.slice(1,13)),asc=ascmc[0],mc=ascmc[1];
 if(cusps.length!==12||cusps.some(x=>!Number.isFinite(x)))throw Error('Calcolo case non valido.');
 const planets=BODIES.map(([name,symbol],i)=>{
  const {xx,retflag,warning}=swe.calc_ut_ex(jd,i,swe.SEFLG_SWIEPH|swe.SEFLG_SPEED);
  if(!(retflag&swe.SEFLG_SWIEPH))throw Error('Effemeridi Swiss non disponibili per questa data: '+warning);
  const lon=norm(xx[0]);return{name,symbol,lon,lat:xx[1],speed:xx[3],retro:xx[3]<0,house:houseOf(lon,cusps),sign:signOf(lon)};
 });
 const angles=[{name:'Ascendente',symbol:'AC',lon:asc,sign:signOf(asc),angle:true},{name:'Medio Cielo',symbol:'MC',lon:mc,sign:signOf(mc),angle:true}];
 const objects=data.includeAngles?[...planets,...angles]:planets;
 const aspects=[];
 for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++){let a=objects[i],b=objects[j];if(a.angle&&b.angle)continue;let sep=separation(a.lon,b.lon);
  for(const asp of ASPECTS){const orb=Math.abs(sep-asp.angle),lim=(a.angle||b.angle)?Math.min(3,data.orbs?.[asp.angle]??asp.orb):data.orbs?.[asp.angle]??asp.orb;if(orb<=lim)aspects.push({...asp,a,b,orb,sep,limit:lim});}
 }
 aspects.sort((a,b)=>a.orb-b.orb);
 const elements=[0,0,0,0],modes=[0,0,0];planets.forEach(p=>{elements[p.sign%4]++;modes[p.sign%3]++});
 // Geocentric true North Node; the South Node is the opposite point of the same axis.
 // Keep both separate from the ten planets, their dispositors and forecast targets.
 const lunarNode=swe.calc_ut_ex(jd,swe.SE_TRUE_NODE,swe.SEFLG_SWIEPH|swe.SEFLG_SPEED);
 if(!(lunarNode.retflag&swe.SEFLG_SWIEPH)||!Number.isFinite(lunarNode.xx[0])||!Number.isFinite(lunarNode.xx[3]))throw Error('Nodo lunare vero non disponibile: '+(lunarNode.warning||'calcolo non valido'));
 const nodes=[['Nodo Nord vero','☊',norm(lunarNode.xx[0])],['Nodo Sud','☋',norm(lunarNode.xx[0]+180)]].map(([name,symbol,lon])=>({name,symbol,lon,speed:lunarNode.xx[3],retro:lunarNode.xx[3]<0,house:houseOf(lon,cusps),sign:signOf(lon),node:true}));
 // Node contacts use the chosen major-aspect orbs, capped at 3°, as for other sensitive points.
 // The inherent opposition of the nodes is not a separate aspect.
 const nodeAspects=[];
 for(const a of nodes)for(const b of objects)for(const asp of ASPECTS){
  const sep=separation(a.lon,b.lon),orb=Math.abs(sep-asp.angle),lim=Math.min(3,data.orbs?.[asp.angle]??asp.orb);
  if(orb<=lim)nodeAspects.push({...asp,a,b,orb,sep,limit:lim});
 }
 nodeAspects.sort((a,b)=>a.orb-b.orb);
 return {data,jd,version:swe.version(),planets,angles,cusps,aspects,elements,modes,nodes,nodeAspects};
}
