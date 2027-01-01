import {forecastAgeLines} from './age-context.js';
import {scanForecast,rankWindows,inferTopic,TOPICS,BNAME,eventLabel,iso,toMS,toJD} from './forecast.js';
import {position,formatOrb,SIGNS,BODIES,ASPECTS,HOUSE_NAMES} from './engine.js';
import {buildDispositors} from './dispositors.js';
import {forecastPromptEnglish} from './export-en.js';
import {natalItalian} from './export-it.js';
import {forecastInstructions} from './forecast-instructions.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const day=86400000;
const date=jd=>new Date(toMS(jd)).toLocaleDateString('it-IT',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const time=jd=>iso(jd).slice(0,16).replace('T',' ')+' UTC';
const span=e=>date(e.start)+' – '+date(e.end);
const body=i=>BNAME(i);
const aspect=a=>ASPECTS.find(x=>x.angle===a)?.name||a+'°';
const topicText=(k)=>TOPICS[k]||TOPICS.general;
const planetText=['visibilità e iniziativa personale','bisogni emotivi','scambi, contatti e decisioni','attrazione, collaborazione e piacere','iniziativa, confronto e azione','opportunità, sviluppo e apertura','costanza, consolidamento e responsabilità','indipendenza e cambiamenti imprevisti','immaginazione, ispirazione e aspettative','ridefinizione profonda e intensità'];
const themeOf=['identità','emozioni','idee e contatti','affetti e valori','iniziativa','sviluppo','responsabilità','autonomia','ideali','trasformazione','identità e autonomia','vocazione e visibilità'];
function narrative(e,topic){
 let a=topicText(topic),p=planetText[e.planet];
 if(e.quality==='support')return 'Questa è una finestra da privilegiare per '+a.action+'. Il contatto mette in primo piano '+p+' e coinvolge '+themeOf[e.target]+'.';
 if(e.quality==='challenge')return 'Periodo di maggiore pressione e movimento, nel quale '+p+' possono richiedere più attenzione. Conviene calibrare tempi e aspettative, soprattutto nell’ambito di '+a.label.toLowerCase()+'.';
 return 'Fase di attivazione: il tema di '+p+' acquista rilevanza. Può essere utile '+a.action+'.';
}
function eventText(e,r){return eventLabel(e,r)+' | '+span(e)+' | '+(e.hits.length?'esatto: '+e.hits.map(time).join(', '):'massima vicinanza: '+time(e.peak)+' (orbe '+formatOrb(e.minOrb)+', nessuna esattezza nell’intervallo)')+' | orbe limite '+e.orbLimit+'° | casa natale '+e.house+(e.clippedStart?' | già attivo al limite iniziale':'')+(e.clippedEnd?' | ancora attivo al limite finale':'')}
const precisePos=lon=>position(lon).text+' (long. '+lon.toFixed(6)+'°)';
const axisName=(e,x)=>Math.abs(x.axis-e.sun)<1e-8?'Sole':'Luna';
function eclipseText(e,r){return 'Eclissi '+e.kind+' '+e.subtype+' — '+exportTime(e.jd)+' — '+precisePos(e.lon)+' | casa '+e.house+' | Sole '+precisePos(e.sun)+' / Luna '+precisePos(e.moon)+' | '+(e.contacts.map(x=>x.aspectName+' '+r.targets[x.target].name+' (orbe '+formatOrb(x.orb)+', asse '+axisName(e,x)+': '+precisePos(x.axis)+')').join('; ')||'Nessun contatto entro orbe')+(e.activations.length?' | riattivazioni: '+e.activations.map(x=>body(x.planet)+' '+aspect(x.aspect)+' '+exportTime(x.jd)).join('; '):'')}
function related(e,r){return [...e.overlap.map(a=>eventLabel(a,r)+' (esattezza o picco '+date(a.peak)+')'),...e.quick.map(a=>eventLabel(a,r)+' · '+date(a.peak)),...e.eclipses.map(a=>'Eclissi '+a.kind+' · '+date(a.jd))]}
function windowCard(e,r,topic){
 let cls=e.quality, tag=cls==='support'?'Favorevole':cls==='challenge'?'Impegnativo':'Attivazione';
 return '<article class="forecast-window '+cls+'"><span class="forecast-chip">'+tag+'</span><div class="dates">'+esc(span(e))+'</div><h4>'+esc(eventLabel(e,r))+'</h4><p>'+esc(narrative(e,topic))+'</p><p class="help"><strong>'+(e.hits.length?'Passaggi esatti: ':'Picco di vicinanza: ')+'</strong>'+esc((e.hits.length?e.hits:[e.peak]).map(date).join(' · '))+(e.hits.length?'':' · orbe '+formatOrb(e.minOrb))+'</p><details><summary>Perché questo periodo?</summary><p class="help">'+esc(eventText(e,r))+'</p>'+(related(e,r).length?'<ul>'+related(e,r).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="help">Nessun ulteriore contatto convergente rilevato in questa finestra secondo le regole selezionate.</p>')+'</details></article>'
}
function cardSection(items,r,topic,empty,label){
 if(!items.length)return '<p>'+esc(empty)+'</p>';
 const cards=list=>'<div class="forecast-cards">'+list.map(e=>windowCard(e,r,topic)).join('')+'</div>';
 return cards(items.slice(0,2))+(items.length>2?'<details class="forecast-more"><summary>Mostra '+(items.length-2)+' '+esc(label)+'</summary>'+cards(items.slice(2))+'</details>':'');
}
export function timeline(r,rank){
 let months=(r.end-r.start)/30.44,unit=months<=18?1:months<=60?3:12;
 let t=new Date(toMS(r.start)),items=[];t.setUTCDate(1);t.setUTCHours(0,0,0,0);while(toJD(t.getTime())<r.end){let a=toJD(t.getTime()),u=new Date(t);u.setUTCMonth(u.getUTCMonth()+unit);let b=toJD(u.getTime()),relevant=rank.all.filter(e=>e.peak>=Math.max(a,r.start)&&e.peak<Math.min(b,r.end)),goodEvents=relevant.filter(e=>e.quality==='support'),hardEvents=relevant.filter(e=>e.quality==='challenge'),good=goodEvents.reduce((s,e)=>s+e.score,0),hard=hardEvents.reduce((s,e)=>s+e.score,0);const moonCount=(rank.lunar||[]).filter(e=>e.peak>=Math.max(a,r.start)&&e.peak<Math.min(b,r.end)).length;items.push({moonCount,label:t.toLocaleDateString('it-IT',{timeZone:'UTC',month:unit===12?undefined:'short',year:'2-digit'}),good,hard,goodCount:goodEvents.length,hardCount:hardEvents.length});t=u}
 const mx=Math.max(1,...items.flatMap(x=>[x.good,x.hard]));return '<div class="forecast-timeline">'+items.map(o=>'<div class="forecast-tick" role="group" aria-label="'+esc(o.label+': '+o.goodCount+' favorevoli, '+o.hardCount+' impegnativi'+(r.opts.moon?', '+o.moonCount+' contatti lunari':''))+'"><strong>'+esc(o.label)+'</strong><div class="mini-bars" aria-hidden="true"><i class="good" style="width:'+Math.round(o.good/mx*100)+'%"></i><i class="hard" style="width:'+Math.round(o.hard/mx*100)+'%"></i></div><span class="forecast-counts">+'+o.goodCount+' / −'+o.hardCount+(r.opts.moon?' · Luna '+o.moonCount:'')+'</span></div>').join('')+'</div><p class="help">+ favorevoli · − impegnativi. I numeri indicano quanti contatti raggiungono il picco nel periodo; le barre mostrano il loro peso complessivo secondo i criteri del sito, non probabilità di eventi.'+(r.opts.moon?' I contatti lunari sono contati a parte per non sovrastare i transiti più lenti.':'')+'</p>'
}
function solarText(s,c){return ['RIVOLUZIONE SOLARE '+exportTime(s.jd)+' | coordinate '+s.lat+', '+s.lon+' | Case '+HOUSE_NAMES[c.data.system],'PIANETI',...s.planets.map(p=>p.name+' '+precisePos(p.lon)+', casa '+p.house+', velocità '+p.speed.toFixed(6)+'°/giorno, '+(p.retro?'retrogrado':'diretto')),'ANGOLI',...s.angles.map(p=>p.name+': '+precisePos(p.lon)),'CUSPIDI',...s.cusps.map((x,i)=>'Casa '+(i+1)+': '+precisePos(x)),'ASPETTI MAGGIORI',...s.aspects.map(a=>a.a.name+' '+a.name+' '+a.b.name+' (orbe '+formatOrb(a.orb)+')')].join('\n')}

const exportTime=jd=>iso(jd).slice(0,19).replace('T',' ')+' UTC';
function exportEventText(e,r){return eventLabel(e,r)+' | '+exportTime(e.start)+' – '+exportTime(e.end)+' | '+(e.hits.length?'esatto: '+e.hits.map(exportTime).join(', '):'massima vicinanza: '+exportTime(e.peak)+' (orbe '+formatOrb(e.minOrb)+', nessuna esattezza nell’intervallo)')+' | orbe limite '+e.orbLimit+'° | casa natale '+e.house+' | transito al picco: '+position(e.lon).text+' (long. '+e.lon.toFixed(6)+'°)'+(e.clippedStart?' | già attivo al limite iniziale':'')+(e.clippedEnd?' | ancora attivo al limite finale':'')}
export function forecastPromptItalian({chart,r,rank,topic,question,full}){
 const line=[forecastInstructions('it',forecastAgeLines(chart.data.date,iso(r.start).slice(0,10),new Date(Math.round((r.end-2440587.5)*86400000)-1).toISOString().slice(0,10),'it')),'','ASTRALE — ANALISI TEMPORALE CALCOLATA','Domanda: '+(question||'Panoramica dei periodi significativi'), 'Area: '+topicText(topic).label,'Periodo UTC: '+exportTime(r.start)+' – '+exportTime(r.end)+' (limite finale)','Swiss Ephemeris '+r.version+' | tropicale geocentrico | orbe '+r.opts.orb+'°, eclissi '+r.opts.eclipseOrb+'°','Transiti lunari: '+(r.opts.moon?'inclusi':'esclusi')+' | Rivoluzioni solari: '+(r.opts.solar?'incluse':'escluse')+' | Riattivazioni eclissi: '+r.opts.eclipseDays+' giorni','Copertura dati: '+(full?'esportazione completa degli aspetti calcolati':'selezione di contatti e permanenze; esportazione completa disponibile'),'',natalItalian(chart),'','FINESTRE SELEZIONATE (ordinamento editoriale, non probabilità)'];
 for(let [name,arr] of [['Favorevoli',rank.support],['Impegnative',rank.challenge],['Significative',rank.strong]]){line.push(name.toUpperCase());for(let e of arr)line.push(exportEventText(e,r),...e.overlap.map(a=>'  Sovrapposizione: '+exportEventText(a,r)),...e.quick.map(a=>'  Attivazione rapida: '+exportEventText(a,r)),...e.eclipses.map(a=>'  Convergenza: '+eclipseText(a,r)))}
 let focused=full?r.aspects:[...new Set(rank.all.filter(e=>e.relevance>1||topic==='general'&&e.planet>=5).slice(0,110).map(e=>r.aspects.find(x=>x.planet===e.planet&&x.target===e.target&&x.aspect===e.aspect&&x.start===e.start)))].filter(Boolean).sort((a,b)=>a.start-b.start);
 line.push('',full?'TUTTI GLI ASPETTI AL NATALE':'ALTRI ASPETTI PERTINENTI (selezione, esportazione completa disponibile)',...focused.map(e=>exportEventText(e,r)));
 line.push('','CICLI E RITORNI PLANETARI',...r.aspects.filter(e=>e.cycle&&e.planet>=4).map(e=>exportEventText(e,r)));
 line.push('','ECLISSI E RIATTIVAZIONI',...r.eclipses.map(e=>eclipseText(e,r)));
 line.push('','RIVOLUZIONI SOLARI',...r.returns.map(s=>solarText(s,chart)));
 const occ=(arr,kind)=>arr.map(e=>body(e.planet)+' | '+(kind==='house'?'casa '+(e.index+1):SIGNS[e.index])+' | '+exportTime(e.start)+' → '+exportTime(e.end)+' | '+(e.end-e.start).toFixed(2)+' giorni'+(e.clippedStart?' (inizio al limite)':'')+(e.clippedEnd?' (fine al limite)':''));
 line.push('','PERMANENZE NELLE CASE'+(full?'':' (pianeti da Marte a Plutone)'),...occ(r.houses.filter(e=>full||e.planet>=4),'house'),'','INGRESSI NEI SEGNI'+(full?'':' (pianeti da Marte a Plutone)'),...occ(r.signs.filter(e=>full||e.planet>=4),'sign'),'','STAZIONI',...r.stations.map(e=>body(e.planet)+' '+e.motion+' '+exportTime(e.jd)+' '+precisePos(e.lon)));
 return line.join('\n')
 }
export function forecastJsonData(chart,r,rank,topic,question){
 return {question,topic,natal:{data:chart.data,jd:chart.jd,planets:chart.planets,angles:chart.angles,cusps:chart.cusps,aspects:chart.aspects,nodes:chart.nodes,nodeAspects:chart.nodeAspects,dispositors:buildDispositors(chart)},forecast:r,selected:{support:rank.support,challenge:rank.challenge,strong:rank.strong}};
}
export function initForecast({getChart,isStale,showToast,download}){
 let result=null,calcChart=null,worker=null,token=0,running=false,page=0,detail='aspects',planet='all',rank=null,topic='general',question='';
 const out=$('forecastOutput'),err=$('forecastError');
 const inputDate=ms=>new Date(ms).toISOString().slice(0,10);
 $('forecastFrom').value=inputDate(Date.now());let selected=12;
 function duration(n){let a=new Date($('forecastFrom').value+'T00:00:00Z');if(!Number.isFinite(a.getTime()))return;let d=a.getUTCDate();a.setUTCDate(1);a.setUTCMonth(a.getUTCMonth()+n);let max=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+1,0)).getUTCDate();a.setUTCDate(Math.min(d,max));$('forecastTo').value=inputDate(a.getTime()-day);selected=n;document.querySelectorAll('[data-months]').forEach(x=>x.classList.toggle('selected',+x.dataset.months===n))}
 duration(12);
 document.querySelectorAll('[data-months]').forEach(x=>x.onclick=()=>{duration(+x.dataset.months);settingsChanged()});
 $('forecastFrom').onchange=()=>{if(selected)duration(selected)};
 $('forecastTo').oninput=e=>{if(e.isTrusted){selected=0;document.querySelectorAll('[data-months]').forEach(x=>x.classList.remove('selected'))}};
 document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{$('forecastQuestion').value=b.dataset.q;$('forecastTopic').value='auto';document.querySelectorAll('[data-q]').forEach(x=>x.classList.toggle('selected',x===b));settingsChanged()});
 $('solarPlace').onchange=()=>{$('solarCoordinates').hidden=$('solarPlace').value!=='custom';if(getChart()){$('solarLat').value=$('solarLat').value||getChart().data.lat;$('solarLon').value=$('solarLon').value||getChart().data.lon}};
 function stop(){token++;if(worker){worker.terminate();worker=null}running=false;$('forecastRun').disabled=false;$('forecastCancel').hidden=true;$('forecastProgress').hidden=true}
 function settingsChanged(){if(!result&&!running)return;stop();result=null;calcChart=null;err.hidden=true;out.className='empty';out.textContent='Impostazioni modificate. Premi «Calcola il periodo» per aggiornare i risultati.'}
 $('forecastForm').addEventListener('input',settingsChanged);
 $('forecastForm').addEventListener('change',settingsChanged);
 function refresh(){let c=getChart();$('forecastPerson').textContent=c&&!isStale()?(c.data.demo?'Tema di esempio · ':c.data.name?c.data.name+' · ':'Tema natale · ')+c.data.date+' · '+c.data.place:'Calcola prima un tema natale valido.'}
 function invalidate(v){if(v||calcChart&&calcChart!==getChart()){stop();result=null;calcChart=null;out.className='empty';out.textContent='Tema natale modificato. Calcola nuovamente il periodo.';err.hidden=true}refresh()}
 function progress(message,value){$('forecastProgressText').textContent=message;$('forecastBar').value=value}
 function failure(message){stop();err.hidden=false;err.textContent=message;out.className='empty';out.textContent='Nessun risultato nuovo. Correggi i dati e riprova.'}
 $('forecastCancel').onclick=()=>{stop();out.className='empty';out.textContent='Calcolo interrotto.'};
 $('forecastForm').onsubmit=async ev=>{
 ev.preventDefault();stop();err.hidden=true;let c=getChart();if(!c||isStale()){failure('Calcola prima un tema natale aggiornato.');return}
 let start=Date.parse($('forecastFrom').value+'T00:00:00Z'),end=Date.parse($('forecastTo').value+'T00:00:00Z')+day,solar=$('forecastSolar').checked,custom=$('solarPlace').value==='custom';
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>day*(366*20+2)){failure('Scegli un intervallo valido, massimo 20 anni.');return}
 if(solar&&custom&&(!$('solarLat').value||!$('solarLon').value)){failure('Inserisci le coordinate del luogo della rivoluzione solare.');return}
 let opts={start,end,orb:+$('forecastOrb').value,eclipseOrb:+$('eclipseOrb').value,eclipseDays:+$('eclipseDays').value,moon:$('forecastMoon').checked,solar,solarLat:custom?+$('solarLat').value:c.data.lat,solarLon:custom?+$('solarLon').value:c.data.lon};
 if(solar&&(Math.abs(opts.solarLat)>=90||Math.abs(opts.solarLon)>180)){failure('Coordinate rivoluzione solare non valide.');return}
 question=$('forecastQuestion').value.trim();topic=$('forecastTopic').value==='auto'?inferTopic(question):$('forecastTopic').value;
 let id=++token;calcChart=c;result=null;running=true;$('forecastRun').disabled=true;$('forecastCancel').hidden=false;$('forecastProgress').hidden=false;out.className='empty';out.textContent='Ricerca dei transiti nell’intervallo…';progress('Inizializzazione…',0);
 function success(r){if(id!==token||getChart()!==c)return;stop();result=r;rank=rankWindows(result,c,topic);page=0;detail='aspects';planet='all';render()}
 try{
  worker=new Worker(new URL('./forecast-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{if(id!==token)return;if(data.type==='progress')progress(data.message,data.value);else if(data.type==='result')success(data.result);else if(data.type==='error')failure(data.message)};
  worker.onerror=async()=>{if(id!==token)return;worker?.terminate();worker=null;try{let r=await scanForecast(c,opts,progress,()=>id!==token);success(r)}catch(e){if(id===token)failure(e.message)}};
  worker.postMessage({chart:c,opts});
 }catch{try{let r=await scanForecast(c,opts,progress,()=>id!==token);success(r)}catch(e){if(id===token)failure(e.message)}}
 };
 function render(){
  let r=result,top=rank.support[0],hard=rank.challenge[0],general=topic==='general';
  let text=general&&question?'La domanda è conservata integralmente. Non è stato riconosciuto un ambito specifico: puoi selezionarlo manualmente o esportare il testo per un’AI.':'Le finestre sono ordinate per pertinenza al tema e convergenza di contatti; non sono probabilità di eventi.';
  out.className='forecast-result';out.innerHTML='<div class="section-header"><div><p class="eyebrow">RISULTATI CALCOLATI</p><h2>'+esc(topicText(topic).label)+'</h2><p>'+esc(date(r.start)+' – '+date(r.end-1/86400))+' · Swiss Ephemeris '+esc(r.version)+'</p></div></div>'+(question?'<p><strong>La tua domanda:</strong> '+esc(question)+'</p>':'')+'<p class="help">'+esc(text)+'</p><div class="toolbar"><label class="export-language" for="forecastExportLanguage">Lingua per AI<select id="forecastExportLanguage"><option value="it">Italiano</option><option value="en">English</option></select></label><button class="button primary" id="forecastCopy">Copia testo per AI</button><button class="button secondary" id="forecastTxt">Scarica testo completo</button><button class="button secondary" id="forecastJson">Esporta JSON</button></div>'+
  (top?'<div class="forecast-summary"><p class="eyebrow">FINESTRA DA PRIVILEGIARE</p><h3>'+esc(span(top))+'</h3><div class="dates">'+esc(eventLabel(top,r))+'</div><p>'+esc(narrative(top,topic))+'</p><p class="help">Picco '+esc(date(top.peak))+(top.clippedStart||top.clippedEnd?' · finestra tagliata dal limite dell’analisi':'')+'. Valutazione astrologica, senza garanzia di un evento.</p></div>':'<p>Nessun indicatore favorevole sufficientemente pertinente nell’intervallo selezionato.</p>')+
  '<h3>Intensità nel tempo</h3>'+timeline(r,rank)+'<h3>Periodi favorevoli</h3>'+cardSection(rank.support,r,topic,'Nessuna finestra selezionata.','periodi favorevoli')+'<h3>Periodi impegnativi</h3>'+cardSection(rank.challenge.slice(0,4),r,topic,'Nessuna finestra selezionata.','periodi impegnativi')+'<h3>Convergenze e attivazioni</h3>'+cardSection(rank.strong.filter(e=>e.overlap.length||e.quick.length||e.eclipses.length).slice(0,4),r,topic,'Nessuna sovrapposizione rilevante fra le finestre principali.','convergenze')+
  '<details class="forecast-calendar"><summary>Calendario tecnico: aspetti, case ed eclissi</summary><p class="help">Esplora tutti gli eventi nell’intervallo; gli orari sono in UTC. Prima e ultima permanenza possono essere già iniziate o non ancora concluse ai limiti del periodo.</p><div class="forecast-detail-controls"><div><label for="forecastDetail">Tipo di evento</label><select id="forecastDetail"><option value="aspects">Aspetti al tema natale</option><option value="houses">Permanenze nelle case</option><option value="signs">Ingressi nei segni</option><option value="stations">Stazioni e moto</option><option value="cycles">Cicli e ritorni planetari</option><option value="eclipses">Eclissi e riattivazioni</option><option value="returns">Rivoluzioni solari</option></select></div><div><label for="forecastPlanet">Pianeta</label><select id="forecastPlanet"><option value="all">Tutti</option>'+BODIES.filter((_,i)=>i!==1||r.opts.moon).map(([n],_,arr)=>'<option value="'+BODIES.findIndex(x=>x[0]===n)+'">'+n+'</option>').join('')+'</select></div></div><div id="forecastDetails"></div></details><p class="forecast-note">Metodo: aspetti maggiori, orbe massima '+r.opts.orb+'° (sestile ≤ 2°, Luna ≤ 1,5°), eclissi '+r.opts.eclipseOrb+'° sui contatti maggiori duri; riattivazioni di Marte e Venere entro '+r.opts.eclipseDays+' giorni. Le finestre sono calcolate entro le date richieste; classificazione simbolica per tema, governatori tradizionali e moderni (peso leggermente inferiore per i moderni quando distinti), case, natura del transito e convergenze. Le stime astronomiche sono distinte dalle interpretazioni, che non sono scientificamente validate. Nessuna previsione garantisce un incontro, assunzione o risultato economico. Non usare il calendario come unica base di decisioni rilevanti.</p>';
  $('forecastDetail').onchange=e=>{detail=e.target.value;page=0;renderDetail()};$('forecastPlanet').onchange=e=>{planet=e.target.value;page=0;renderDetail()};renderDetail();
  $('forecastCopy').onclick=async()=>{let prompt=makeText(false);try{await navigator.clipboard.writeText(prompt);showToast('Testo con domanda e transiti copiato. Incollalo nella tua AI.')}catch{download(new Blob([prompt],{type:'text/plain;charset=utf-8'}),'AstrALE-previsioni-AI.txt');showToast('Testo scaricato in TXT.')}};
  $('forecastTxt').onclick=()=>download(new Blob([makeText(true)],{type:'text/plain;charset=utf-8'}),'AstrALE-previsioni-complete.txt');
  $('forecastJson').onclick=()=>download(new Blob([JSON.stringify(forecastJsonData(calcChart,r,rank,topic,question),null,2)],{type:'application/json'}),'AstrALE-previsioni.json')
 }
 function makeText(full){
  const args={chart:calcChart,r:result,rank,topic,question,full};
  return $('forecastExportLanguage').value==='en'?forecastPromptEnglish(args):forecastPromptItalian(args);
 }
 function renderDetail(){
  let r=result,root=$('forecastDetails');$('forecastPlanet').disabled=['eclipses','returns'].includes(detail);
  let rows=[],head=[];
  if(detail==='aspects'||detail==='cycles'){
   head=['Contatto','Finestra (UTC)','Esattezza / picco'];
   rows=r.aspects.filter(e=>detail!=='cycles'||e.cycle).filter(e=>planet==='all'||e.planet===+planet).map(e=>[eventLabel(e,r)+'<small>Casa '+e.house+' · orbe '+e.orbLimit+'°</small>',span(e)+'<small>'+time(e.start)+'<br>'+time(e.end)+(e.clippedStart||e.clippedEnd?'<br>Intervallo delimitato':'')+'</small>',(e.hits.length?e.hits.map(time).join('<br>'):time(e.peak)+'<small>Orbe minima '+formatOrb(e.minOrb)+'; nessun esatto</small>')])
  }else if(detail==='houses'||detail==='signs'){
   head=['Pianeta','Posizione','Ingresso – uscita'];
   rows=r[detail].filter(e=>planet==='all'||e.planet===+planet).sort((a,b)=>a.start-b.start).map(e=>[body(e.planet),detail==='houses'?'Casa '+(e.index+1):SIGNS[e.index],time(e.start)+'<br>'+time(e.end)+'<small>'+Math.round((e.end-e.start)*10)/10+' giorni'+(e.clippedStart?' · in corso all’inizio':'')+(e.clippedEnd?' · in corso alla fine':'')+'</small>'])
  }else if(detail==='stations'){
   head=['Pianeta','Moto','Stazione'];rows=r.stations.filter(e=>planet==='all'||e.planet===+planet).map(e=>[body(e.planet),e.motion,time(e.jd)+'<small>'+position(e.lon).text+'</small>'])
  }else if(detail==='eclipses'){
   head=['Eclissi','Grado e contatti','Riattivazioni successive'];rows=r.eclipses.map(e=>['Eclissi '+e.kind+' '+e.subtype+'<small>'+time(e.jd)+'</small>',position(e.lon).text+' · casa '+e.house+'<small>'+(e.contacts.map(x=>x.aspectName+' '+r.targets[x.target].name+' · '+formatOrb(x.orb)).join('<br>')||'Nessun contatto stretto')+'</small>',e.activations.map(x=>body(x.planet)+' '+aspect(x.aspect)+'<small>'+time(x.jd)+'</small>').join('<br>')||'—'])
  }else{
   root.innerHTML=r.returns.map(s=>'<article class="forecast-solar"><h4>'+esc(date(s.jd))+'</h4><p class="help">'+esc(time(s.jd))+' · '+s.lat.toFixed(3)+'°, '+s.lon.toFixed(3)+'°</p><p>'+s.angles.map(p=>esc(p.name+': '+position(p.lon).text)).join('<br>')+'</p><details><summary>Posizioni, case e aspetti della rivoluzione</summary><div class="table-wrap"><table><thead><tr><th>Pianeta</th><th>Posizione</th><th>Casa</th></tr></thead><tbody>'+s.planets.map(p=>'<tr><td>'+p.name+'</td><td>'+position(p.lon).text+'</td><td>'+p.house+'</td></tr>').join('')+'</tbody></table></div><p class="help">'+s.aspects.slice(0,15).map(a=>esc(a.a.name+' '+a.name+' '+a.b.name+' · '+formatOrb(a.orb))).join('<br>')+'</p></details></article>').join('')||'<p class="empty">Nessuna rivoluzione solare calcolata in questo intervallo.</p>';return
  }
  let size=window.matchMedia('(max-width: 780px)').matches?8:24,np=Math.max(1,Math.ceil(rows.length/size));page=Math.min(page,np-1);let part=rows.slice(page*size,(page+1)*size);
  root.innerHTML='<div class="table-wrap"><table class="forecast-table"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+part.map(row=>'<tr>'+row.map((x,j)=>'<td data-label="'+esc(head[j])+'">'+x+'</td>').join('')+'</tr>').join('')+(rows.length?'':'<tr><td colspan="'+head.length+'" class="empty">Nessun evento.</td></tr>')+'</tbody></table></div><div class="forecast-page"><button class="button secondary" id="prevForecast" '+(page===0?'disabled':'')+'>Precedente</button><span>'+rows.length+' eventi · '+(page+1)+' / '+np+'</span><button class="button secondary" id="nextForecast" '+(page>=np-1?'disabled':'')+'>Successiva</button></div>';
  $('prevForecast').onclick=()=>{page--;renderDetail()};$('nextForecast').onclick=()=>{page++;renderDetail()};
 }
 return {invalidate,refresh}
}
