import {getEngine,calculate,norm,separation,houseOf,signOf,position,ASPECTS,BODIES,SIGNS} from './engine.js';
export const toJD=ms=>ms/86400000+2440587.5;
export const toMS=jd=>Math.round((jd-2440587.5)*86400000);
export const iso=jd=>new Date(toMS(jd)).toISOString();
const signed=x=>norm(x+180)-180;
const EPS=1/86400, rulers=[4,3,2,1,0,2,3,4,5,6,6,5], modernRulers=[4,3,2,1,0,2,3,9,5,6,7,8];
const stepBy=[1,.25,.5,.5,.75,1,2,2,2,2];
const names=BODIES.map(x=>x[0]);
const weights=[.65,.3,.65,1,1.15,2.1,2.2,2,1.7,2];
export const TOPICS={
 general:{label:'Panoramica generale',h:[],p:[],action:'organizzare le priorità e riconoscere le occasioni di cambiamento'},
 work:{label:'Lavoro e vocazione',h:[10,6,2,11],p:[2,5,6,0],action:'presentare candidature, proporre idee, cercare contatti professionali e valutare opportunità concrete'},
 love:{label:'Amore e nuovi incontri',h:[5,7,8,11],p:[3,4,1],action:'ampliare le occasioni di incontro, vivere la socialità e dare spazio ai legami reciproci'},
 money:{label:'Denaro e autonomia',h:[2,8,10,6],p:[3,5,6],action:'rivedere priorità, risorse e possibili opportunità con un bilancio concreto'},
 home:{label:'Casa e famiglia',h:[4,3,9],p:[1,3],action:'esplorare soluzioni abitative, organizzare il cambiamento e confrontarsi con le persone coinvolte'},
 growth:{label:'Crescita e progetti',h:[1,3,5,9,11],p:[0,2,5,7],action:'sviluppare idee, studiare, esplorare alternative e avviare iniziative sostenibili'},
 social:{label:'Amicizie e vita sociale',h:[3,5,7,11],p:[2,3,5,1],action:'frequentare nuovi ambienti e consolidare i rapporti significativi'}
};
// Conservative lexical routing. A broad question is safer than a confident
// selection of the wrong life area; the user can always choose manually.
const topicLexicon={
 work:/^(?:lavor\p{L}*|carrier[ae]|impieg\p{L}*|assunz\p{L}*|assunt[oaie]|colloqui[oi]?|profession\p{L}*|vocazion[ei]|candidat[oaie]|candidatur[ae]|candidar\p{L}*|concors[oi]|collega|collegh[ei]|aziend\p{L}*)$/u,
 love:/^(?:amor[ei]|amoros[oaie]|sentiment\p{L}*|partner|coppi[ae]|innamor\p{L}*|matrimon\p{L}*|affett[oi]|affettiv\p{L}*|sess[oi]|intimit[ae])$/u,
 money:/^(?:denar[oi]|sold[oi]|economic\p{L}*|finanz\p{L}*|risors[ae]|patrimon\p{L}*|ricchezz[ae]|guadagn\p{L}*)$/u,
 home:/^(?:cas[ae]|abitazion[ei]|trasloc\p{L}*|famigli\p{L}*|familiar\p{L}*|genitor[ei]|madr[ei]|padr[ei]|immobil[ei]|immobiliar\p{L}*)$/u,
 growth:/^(?:progett\p{L}*|creativ\p{L}*|studi[oi]|studiar\p{L}*|studier\p{L}*|studiat\p{L}*|student\p{L}*|viagg\p{L}*|indipenden\p{L}*|crescit[ae]|cambiament[oi]|talent[oi]|formazion[ei])$/u,
 social:/^(?:amic[oaie]|amiche|amicizi[ae]|social[ei]|conoscenz[ae]|grupp[oi])$/u
};
export function inferTopic(q){
 const s=String(q??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const words=s.match(/[\p{L}\p{N}]+/gu)||[];
 const matched=Object.entries(topicLexicon).filter(([,pattern])=>words.some(w=>pattern.test(w))).map(([key])=>key);
 // A neutral encounter/relationship is only a romantic hint when no clearer
 // context is present. More than one explicit area remains a general query.
 if(!matched.length&&/\bret[ei]\s+(?:di\s+)?contatt[oi]\b/.test(s))return 'social';
 if(matched.length>1)return 'general';
 if(matched.length===1)return matched[0];
 return words.some(w=>/^(?:incontr(?!oll)\p{L}*|relazion[ei])$/u.test(w))?'love':'general';
}
export function natalTargets(c){return [...c.planets.map((p,i)=>({...p,id:i})),...c.angles.map((p,i)=>({...p,id:i+10,house:i?10:1}))]}
function planetAt(swe,jd,i){const {xx,retflag,warning}=swe.calc_ut_ex(jd,i,swe.SEFLG_SWIEPH|swe.SEFLG_SPEED);if(!(retflag&swe.SEFLG_SWIEPH)||!Number.isFinite(xx[0]))throw Error('Effemeridi Swiss non disponibili: '+(warning||names[i]));return {jd,lon:norm(xx[0]),speed:xx[3]}}
function station(swe,i,a,b){let l=a,r=b;while(r.jd-l.jd>EPS){let m=planetAt(swe,(l.jd+r.jd)/2,i);if(Math.sign(m.speed)===Math.sign(l.speed))l=m;else r=m}return planetAt(swe,(l.jd+r.jd)/2,i)}
// Unwrap longitude and split at stations. Every run is monotonic, including 360° crossings.
function getRuns(swe,i,start,end){
 let a=planetAt(swe,start,i);a.u=a.lon;let run=[a],runs=[],stations=[];
 for(let t=start;t<end-EPS;){t=Math.min(end,t+stepBy[i]);let b=planetAt(swe,t,i);if(a.speed*b.speed<0){let s=station(swe,i,a,b);s.u=a.u+signed(s.lon-a.lon);run.push(s);if(run.length>1)runs.push(run);stations.push({planet:i,jd:s.jd,lon:s.lon,motion:b.speed<0?'retrogrado':'diretto'});run=[s];a=s}b.u=a.u+signed(b.lon-a.lon);run.push(b);a=b}
 if(run.length>1)runs.push(run);return {runs,stations}
}
function limits(run){return [Math.min(run[0].u,run.at(-1).u),Math.max(run[0].u,run.at(-1).u)]}
function crossing(swe,i,run,x){
 const inc=run.at(-1).u>=run[0].u;let lo=0,hi=run.length-1;
 if(Math.abs(x-run[0].u)<1e-10)return run[0].jd;if(Math.abs(x-run.at(-1).u)<1e-10)return run.at(-1).jd;
 while(hi-lo>1){let m=(hi+lo)>>1;if((run[m].u<x)===inc)lo=m;else hi=m}
 let a=run[lo],b=run[hi];let l=a.jd,r=b.jd;
 while(r-l>EPS){let m=(l+r)/2,u=a.u+signed(planetAt(swe,m,i).lon-a.lon);if((u<x)===inc)l=m;else r=m}
 return (l+r)/2
}
function copies(center,low,high,orb=0){let out=[];for(let k=Math.ceil((low-orb-center)/360);k<=Math.floor((high+orb-center)/360);k++)out.push(center+360*k);return out}
function aspectWindows(swe,i,runs,point,asp,orb){
 if(orb<=0)return [];
 let intervals=[];
 for(let angle of (asp.angle===0||asp.angle===180?[asp.angle]:[asp.angle,-asp.angle])){
 const center=norm(point.lon+angle);
 for(let run of runs){const [lo,hi]=limits(run);
 for(let x of copies(center,lo,hi,orb)){
 let a=Math.max(lo,x-orb),b=Math.min(hi,x+orb);if(a>b)continue;
 let t1=crossing(swe,i,run,a),t2=crossing(swe,i,run,b);
 let exact=x>=lo-1e-10&&x<=hi+1e-10;
 let peak=crossing(swe,i,run,Math.max(lo,Math.min(hi,x)));
 intervals.push({start:Math.min(t1,t2),end:Math.max(t1,t2),peak,minOrb:Math.max(0,lo-x,x-hi),hits:exact?[peak]:[],branch:angle});
 }}
 }
 intervals.sort((a,b)=>a.start-b.start);
 let merged=[];for(let e of intervals){let p=merged.at(-1);if(p&&p.branch===e.branch&&e.start<=p.end+2*EPS){p.end=Math.max(p.end,e.end);p.hits=[...p.hits,...e.hits].filter((x,j,a)=>j===0||Math.abs(x-a[j-1])>2*EPS);if(e.minOrb<p.minOrb){p.minOrb=e.minOrb;p.peak=e.peak}}else merged.push(e)}
 return merged.map(e=>({...e,type:'aspect',planet:i,target:point.id,aspect:asp.angle,aspectName:asp.name,orbLimit:orb,lon:planetAt(swe,e.peak,i).lon,cycle:i===point.id&&[0,90,180].includes(asp.angle)}));
}
function crossings(swe,i,runs,lon){
 let hits=[];for(let r of runs){let [lo,hi]=limits(r);for(let x of copies(norm(lon),lo,hi)){let jd=crossing(swe,i,r,x);if(!hits.some(h=>Math.abs(h.jd-jd)<2*EPS))hits.push({jd,direct:r.at(-1).u>r[0].u})}}
 return hits.sort((a,b)=>a.jd-b.jd)
}
function occupancy(swe,i,runs,bounds,start,end,cusps=false){
 let initial=planetAt(swe,start+EPS,i).lon,idx=cusps?houseOf(initial,bounds)-1:signOf(initial);
 const crossingsAll=bounds.flatMap((x,k)=>crossings(swe,i,runs,x).map(h=>({...h,k}))).sort((a,b)=>a.jd-b.jd);
 let a=start,arr=[];
 for(let e of crossingsAll){if(e.jd<=start+2*EPS||e.jd>=end-2*EPS)continue;
 let next=e.direct?e.k:(e.k+11)%12;if(next===idx)continue;
 arr.push({planet:i,index:idx,start:a,end:e.jd,clippedStart:a===start,clippedEnd:false});a=e.jd;idx=next;
 }
 arr.push({planet:i,index:idx,start:a,end,clippedStart:a===start,clippedEnd:true});return arr
}
function eclipses(swe,c,targets,start,end,orb){
 let out=[];for(let kind of ['solare','lunare']){
 let t=start;for(let count=0;count<100;count++){
 const r=kind==='solare'?swe.sol_eclipse_when_glob(t,swe.SEFLG_SWIEPH,0,false):swe.lun_eclipse_when(t,swe.SEFLG_SWIEPH,0,false);
 if(!r||!Number.isFinite(r.tret[0]))throw Error('Calcolo eclissi non disponibile.');
 let jd=r.tret[0];if(jd>end)break;if(jd<t-EPS)throw Error('Data eclissi non valida.');t=jd+1;
 let sun=planetAt(swe,jd,0).lon,moon=planetAt(swe,jd,1).lon,lon=kind==='solare'?sun:moon;
 let contacts=[];for(let p of targets){let best=null;for(let axis of kind==='solare'?[sun]:[moon,sun])for(let a of ASPECTS.filter(a=>[0,90,180].includes(a.angle))){let o=Math.abs(separation(axis,p.lon)-a.angle);if(o<=orb&&(!best||o<best.orb))best={target:p.id,aspect:a.angle,aspectName:a.name,orb:o,axis}}
 if(best)contacts.push(best)}
 let f=r.retFlag,subtype=f&4?'totale':f&8?'anulare':f&32?'ibrida':f&16?'parziale':'penombrale';
 out.push({type:'eclipse',kind,subtype,jd,lon,sun,moon,house:houseOf(lon,c.cusps),contacts,activations:[]})
 }}return out.sort((a,b)=>a.jd-b.jd)
}
export async function scanForecast(c,opts,onProgress=()=>{},cancelled=()=>false){
 const swe=await getEngine(),start=toJD(opts.start),end=toJD(opts.end);
 if(!(end>start)||end-start>366*20+2||new Date(opts.start).getUTCFullYear()<1800||new Date(opts.end).getUTCFullYear()>2399)throw Error('Scegli un intervallo valido, entro 20 anni e nel periodo 1800–2399.');
 const targets=natalTargets(c),aspects=[],houses=[],signs=[],stations=[],runsBy={};
 const planets=opts.moon?[0,1,2,3,4,5,6,7,8,9]:[0,2,3,4,5,6,7,8,9];
 for(let j=0;j<planets.length;j++){
  if(cancelled())throw Error('Calcolo interrotto.');
  let i=planets[j];onProgress('Calcolo '+names[i]+'…',j/(planets.length+2));await new Promise(r=>setTimeout(r,0));
  const {runs,stations:ss}=getRuns(swe,i,start,end);runsBy[i]=runs;stations.push(...ss);
  for(let point of targets)for(let asp of ASPECTS){let orb=Math.min(opts.orb,asp.angle===60?2:opts.orb,i===1?1.5:opts.orb);
   for(let e of aspectWindows(swe,i,runs,point,asp,orb)){e.house=houseOf(e.lon,c.cusps);e.clippedStart=Math.abs(e.start-start)<2*EPS;e.clippedEnd=Math.abs(e.end-end)<2*EPS;aspects.push(e)}
  }
  houses.push(...occupancy(swe,i,runs,c.cusps,start,end,true));signs.push(...occupancy(swe,i,runs,Array.from({length:12},(_,k)=>k*30),start,end));
 }
 onProgress('Eclissi e riattivazioni…',.85);await new Promise(r=>setTimeout(r,0));
 const ee=eclipses(swe,c,targets,start,end,opts.eclipseOrb);
 for(let e of ee.filter(x=>x.contacts.length))for(let i of [3,4])for(let a of [0,90,180])for(let angle of a===90?[90,-90]:[a]){
 for(let hit of crossings(swe,i,runsBy[i],e.lon+angle)){if(hit.jd>e.jd&&hit.jd<=e.jd+opts.eclipseDays&&hit.jd<=end)e.activations.push({planet:i,jd:hit.jd,aspect:a})}
 }
 const returns=[];
 if(opts.solar){onProgress('Rivoluzioni solari…',.93);await new Promise(r=>setTimeout(r,0));
 for(const hit of aspects.filter(e=>e.planet===0&&e.target===0&&e.aspect===0).flatMap(e=>e.hits)){
 if(cancelled())throw Error('Calcolo interrotto.');
 let sc=await calculate({utc:{ms:toMS(hit)},lat:opts.solarLat,lon:opts.solarLon,system:c.data.system,includeAngles:true,orbs:c.data.orbs});
 returns.push({jd:hit,lat:opts.solarLat,lon:opts.solarLon,planets:sc.planets,angles:sc.angles,cusps:sc.cusps,aspects:sc.aspects});
 }}
 aspects.sort((a,b)=>a.start-b.start);stations.sort((a,b)=>a.jd-b.jd);
 onProgress('Pronto',1);return {start,end,opts,targets,aspects,houses,signs,stations,eclipses:ee,returns,version:c.version}
}
// Transparent editorial heuristic; scores rank symbolic windows, not probabilities.
export function relevance(e,c,topic){
 let t=TOPICS[topic]||TOPICS.general,p=e.target, house=p<10?c.planets[p].house:p===10?1:10;
 if(topic==='general')return 1+(p>=10?.4:0)+c.aspects.filter(a=>a.orb<=2.5&&[a.a.name,a.b.name].includes(p<10?names[p]:p===10?'Ascendente':'Medio Cielo')).length*.12;
 let masters=t.h.map(h=>rulers[signOf(c.cusps[h-1])]);
 let modernMasters=t.h.map(h=>modernRulers[signOf(c.cusps[h-1])]);
 return .22+(t.p.includes(p)?.9:0)+(t.h.includes(house)?.95:0)+(masters.includes(p)?.95:modernMasters.includes(p)?.8:0)+(t.h.includes(e.house)?.35:0)+(p===11&&topic==='work'?1.1:0)+(p===10&&topic==='growth'?.75:0)
}
function quality(e){
 if([60,120].includes(e.aspect))return 'support';
 if([90,180].includes(e.aspect))return 'challenge';
 if([3,5].includes(e.planet))return 'support';
 if([6,7,8,9,4].includes(e.planet))return 'challenge';
 return 'mixed'
}
export function rankWindows(result,c,topic){
 const rows=result.aspects.filter(e=>e.planet!==1||result.opts.moon).map(e=>({...e,relevance:relevance(e,c,topic),quality:quality(e)}));
 const linked=(a,b)=>a===b||c.aspects.some(x=>x.orb<=3&&[x.a.name,x.b.name].includes(result.targets[a]?.name)&&[x.a.name,x.b.name].includes(result.targets[b]?.name));
 const active=rows.filter(e=>e.planet>=5&&e.relevance>.5),triggers=rows.filter(e=>e.planet<=4&&e.relevance>.5).sort((a,b)=>a.peak-b.peak);
 const lunar=rows.filter(e=>e.planet===1&&e.relevance>.5);
 const lowerBound=peak=>{let l=0,h=triggers.length;while(l<h){const mid=(l+h)>>1;if(triggers[mid].peak<peak)l=mid+1;else h=mid;}return l;};
 const fastFor=event=>{const hits=[];for(let i=lowerBound(event.start);i<triggers.length&&triggers[i].peak<=event.end;i++)if(linked(event.target,triggers[i].target))hits.push(triggers[i]);
  const order=(a,b)=>b.relevance-a.relevance||Math.abs(a.peak-event.peak)-Math.abs(b.peak-event.peak);
  const ordinary=hits.filter(e=>e.planet!==1).sort(order),moon=hits.filter(e=>e.planet===1).sort(order);
  const selectedMoon=moon.slice(0,2);return [...ordinary.slice(0,6),...selectedMoon];};
 const clusters=[];
 for(let event of [...rows.filter(e=>e.relevance>.55&&e.planet>=3),...rows.filter(e=>e.relevance>1.8&&[0,2].includes(e.planet))]){
 let overlap=active.filter(e=>e!==event&&linked(event.target,e.target)&&e.start<=event.peak&&e.end>=event.peak);
 let quick=event.planet>=5?fastFor(event):[];
 let ec=result.eclipses.filter(e=>e.jd>=event.start&&e.jd<=event.end&&e.contacts.some(x=>linked(x.target,event.target)));
 const score=event.relevance*weights[event.planet]*(1+.25*(event.aspect===0||event.aspect===180))*(1-Math.min(.6,event.minOrb/event.orbLimit*.45))+overlap.length*.42+Math.min(quick.filter(e=>e.planet!==1).length,4)*.23+Math.min(quick.filter(e=>e.planet===1).length,2)*.05+ec.length*.8;
 clusters.push({...event,overlap,quick,eclipses:ec,score});
 }
 clusters.sort((a,b)=>b.score-a.score);
 const select=(kind,max)=>{let picked=[];for(let e of clusters.filter(e=>kind==='all'||e.quality===kind)){if(picked.some(p=>Math.abs(p.peak-e.peak)<14&&linked(p.target,e.target)))continue;picked.push(e);if(picked.length>=max)break}return picked};
 return {support:select('support',6),challenge:select('challenge',6),strong:select('all',8),all:clusters,lunar}
}
export const BNAME=i=>names[i];
export const eventLabel=(e,r)=>BNAME(e.planet)+' '+e.aspectName.toLowerCase()+' '+r.targets[e.target].name+' natale';
