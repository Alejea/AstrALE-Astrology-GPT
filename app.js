import {getEngine,calculate,resolveLocal,norm,signOf,position,formatOrb,formatOffset,BODIES,SIGNS,ZODIAC,HOUSE_NAMES,ASPECTS,separation,houseOf} from './engine.js';
import {reportSections} from './report.js';
import {dispositorText} from './dispositors.js';
import {initForecast} from './forecast-ui.js';
import {natalPromptEnglish} from './export-en.js';
import {natalItalian,natalPromptItalian} from './export-it.js';
import {mergeArchive,savedCandidateIndex,validateArchiveEntry,readStoredArchive,nextArchiveId} from './archive.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const num=(n,d=5)=>Number(n).toFixed(d);
const canonical=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const countries=new Intl.DisplayNames(['it'],{type:'region'});const country=x=>{try{return countries.of(x)||x}catch{return x}};
const cityName=c=>c[7]||c[0];const cityLabel=c=>cityName(c)+', '+country(c[1])+(c[1]==='US'?' · '+c[2]:'');
let forecastUI;
let selected=null,chart=null,transits=null,isDemo=false,calcTimer,searchTimer,searchSeq=0,calcSeq=0,toastTimer,ambiguityKey='',transitAmbiguityKey='',restoredUtc=null,transitSeq=0;
const cityCache=new Map();
const elNames=['Fuoco','Terra','Aria','Acqua'];
const nowTime=()=>{let n=window.moment.tz('Europe/Rome');$('transitDate').value=n.format('YYYY-MM-DD');$('transitTime').value=n.format('HH:mm:ss');};
nowTime();
$('tzVersion').textContent=moment.tz.dataVersion;
const zones=moment.tz.names();$('zones').innerHTML=zones.map(z=>'<option value="'+esc(z)+'"></option>').join('');
$('orbitFields').innerHTML=ASPECTS.map(a=>`<div><label for="orb${a.angle}">${a.name} °</label><input id="orb${a.angle}" type="number" step=".5" min="0" max="12" value="${a.orb}"></div>`).join('');
function showToast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500)}
function showError(message){$('error').hidden=!message;$('error').textContent=message||''}
function selectCity(c){selected=c;$('city').value=cityLabel(c);$('lat').value=c[3];$('lon').value=c[4];$('zone').value=c[5];$('offset').value='';$('locationBadge').textContent=`${num(c[3],4)}°, ${num(c[4],4)}° · ${c[5]}`;$('city').setAttribute('aria-expanded','false');$('cities').hidden=true;ambiguityKey='';schedule()}
function closeCities(){$('cities').hidden=true;$('city').setAttribute('aria-expanded','false')}
async function searchCities(q){
 let seq=++searchSeq,qnorm=canonical(q.split(',')[0]);if(qnorm.length<2){closeCities();return}
 let parts=q.split(',').map(canonical);let k=qnorm.charCodeAt(0)%32;let results=$('cities');results.hidden=false;$('city').setAttribute('aria-expanded','true');results.textContent='Ricerca…';
 try{
 if(!cityCache.has(k))cityCache.set(k,fetch('cities/'+k+'.json').then(r=>r.ok?r.json():[]).catch(e=>{cityCache.delete(k);throw e}));
 const rows=await cityCache.get(k);if(seq!==searchSeq)return;
 let ranked=[];for(let c of rows){let a=canonical(c[0]),b=canonical(c[7]||'');if(!a.startsWith(qnorm)&&!b.startsWith(qnorm))continue;
 if(parts[1]&&!canonical(country(c[1])).includes(parts[1])&&!canonical(c[1]).includes(parts[1])&&!canonical(c[2]).includes(parts[1]))continue;
 let score=(a===qnorm||b===qnorm?1e9:0)+(c[1]==='IT'?1e6:0)+c[6];ranked.push([score,c]);}
 ranked.sort((a,b)=>b[0]-a[0]);let matches=ranked.slice(0,18).map(x=>x[1]);results.replaceChildren();
 if(!matches.length){results.textContent='Nessun risultato. Usa coordinate e fuso manuali.';return}
 for(let c of matches){let b=document.createElement('button');b.type='button';b.className='city-result';b.setAttribute('role','option');b.innerHTML=`<strong>${esc(cityLabel(c))}</strong><small>${num(c[3],3)}°, ${num(c[4],3)}° · ${esc(c[5])}</small>`;b.onclick=()=>selectCity(c);results.append(b)}
 }catch(e){if(seq===searchSeq)results.textContent='Atlante non disponibile. Inserisci le coordinate manualmente.'}
}
$('city').addEventListener('input',()=>{isDemo=false;selected=null;$('lat').value='';$('lon').value='';$('zone').value='';$('offset').value='';$('locationBadge').textContent='Seleziona un risultato della ricerca.';clearTimeout(searchTimer);searchSeq++;searchTimer=setTimeout(()=>searchCities($('city').value),180);schedule()});
$('city').addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!$('cities').hidden){e.preventDefault();$('cities').querySelector('button')?.focus()}if(e.key==='Escape')closeCities()});
$('cities').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?document.activeElement.nextElementSibling:document.activeElement.previousElementSibling)?.focus()}if(e.key==='Escape'){closeCities();$('city').focus()}});
document.addEventListener('click',e=>{if(!e.target.closest('.city-wrap'))closeCities()});
function setManualVisible(visible){$('manual').hidden=!visible;$('manualToggle').textContent=visible?'Nascondi coordinate e fuso manuali':'Inserisci coordinate e fuso manualmente';$('manualToggle').setAttribute('aria-expanded',String(visible));}
$('manualToggle').onclick=()=>setManualVisible($('manual').hidden);
for(let id of ['lat','lon','zone','offset'])$(id).addEventListener('input',()=>{$('locationBadge').textContent='Coordinate/fuso impostati manualmente.'+($('offset').value.trim()?' · Offset fisso '+$('offset').value.trim():'');selected=null});
function readData(){
 const date=$('date').value,time=$('time').value,zone=$('zone').value.trim(),manual=$('offset').value.trim().replace('−','-');
 if(!date||!time||$('lat').value===''||$('lon').value===''||!zone&&!manual){$('timeInfo').textContent='';$('ambiguity').hidden=true;ambiguityKey='';return null;}
 const candidates=resolveLocal(date,time,zone,moment,manual);
 if(!candidates.length){$('timeInfo').textContent='Quest’ora locale non esiste nel giorno indicato (passaggio all’ora legale).';throw Error('Ora inesistente nel fuso selezionato. Verifica l’ora o imposta un offset esplicito.')}
 const key=date+'|'+time+'|'+zone+'|'+manual;
 let choice=0;
 if(candidates.length>1){
  $('ambiguity').hidden=false;
  if(ambiguityKey!==key){ambiguityKey=key;$('utcChoice').innerHTML='<option value="">Seleziona l’offset</option>'+candidates.map((c,i)=>`<option value="${i}">${formatOffset(c.offset)} · ${esc(c.abbr)} · ${new Date(c.ms).toISOString().slice(11,19)} UTC</option>`).join('')}
  if(restoredUtc){const saved=savedCandidateIndex(candidates,restoredUtc);if(saved>=0)$('utcChoice').value=String(saved);restoredUtc=null;}
  if($('utcChoice').value===''){$('timeInfo').textContent='Ora ripetuta durante il cambio dell’ora. Scegli il fuso effettivo.';return null}choice=+$('utcChoice').value;
 }else{$('ambiguity').hidden=true;ambiguityKey='';restoredUtc=null}
 const utc=candidates[choice];$('timeInfo').textContent=`${formatOffset(utc.offset)} · ${utc.abbr} · ${new Date(utc.ms).toISOString().replace('T',' ').slice(0,19)} UTC`+(+date.slice(0,4)<1970?' · verifica fuso storico':'');
 const orbs={};for(const a of ASPECTS){let v=+$('orb'+a.angle).value;if(!Number.isFinite(v)||v<0||v>12)throw Error('Le orbite devono essere comprese tra 0° e 12°.');orbs[a.angle]=v}
 return {name:$('person').value.trim(),date,time,place:($('city').value.trim()||'Coordinate manuali'),lat:+$('lat').value,lon:+$('lon').value,zone,manual,system:$('system').value,includeAngles:$('includeAngles').checked,orbs,utc,demo:isDemo};
}
function schedule(){if(chart){disableExports(true);transitSeq++;}clearTimeout(calcTimer);calcTimer=setTimeout(()=>runBirth(false),350)}
$('birthForm').addEventListener('input',e=>{if(e.target.id!=='city'){isDemo=false;schedule()}});
$('birthForm').addEventListener('change',e=>{if(e.target.id!=='city'){isDemo=false;schedule()}});
$('birthForm').onsubmit=e=>{e.preventDefault();clearTimeout(calcTimer);document.querySelector('[data-tab="positions"]').click();runBirth(true)};
async function runBirth(explicit=false){
 const seq=++calcSeq;let d;
 try{d=readData();if(!d){if(explicit)showError('Completa data, ora, coordinate e fuso per calcolare.');if(chart){$('status').hidden=false;$('status').textContent='I dati sono incompleti: è ancora visibile il calcolo precedente.';disableExports(true)}return;}showError('');$('calculate').textContent='Calcolo in corso…';$('calculate').disabled=true;const c=await calculate(d);if(seq!==calcSeq)return;chart=c;transitSeq++;transits=null;renderChart();renderTransitEmpty();$('status').hidden=true;disableExports(false);if(!$('transits').hidden)runTransits();}
 catch(e){if(seq!==calcSeq)return;showError(e.message);if(chart){$('status').hidden=false;$('status').textContent='Calcolo non aggiornato: correggi i dati per sostituire il tema precedente.';disableExports(true)}}
 finally{if(seq===calcSeq){$('calculate').textContent='Calcola tema natale';$('calculate').disabled=false}}
}
function syncTransitPrompt(){const available=!!transits&&!$('copyAI').disabled;$('includeTransitPromptLabel').hidden=!available;$('includeTransitPrompt').disabled=!available;if(!available)$('includeTransitPrompt').checked=false;}
function disableExports(v){for(let id of ['saveChart','copyAI','saveData','downloadReport','printReport'])$(id).disabled=v;syncTransitPrompt();forecastUI?.invalidate(v)}
function drawWheel(target,c,t=null){
 let ctx=target.getContext('2d'),size=target.width,scale=size/1000;ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,1000,1000);let cx=500,cy=500;
 ctx.fillStyle='#f8fbff';ctx.fillRect(0,0,1000,1000);
 const theta=lon=>Math.PI-(norm(lon-(c?.angles[0].lon||0))*Math.PI/180);
 const pt=(l,r)=>[cx+r*Math.cos(theta(l)),cy+r*Math.sin(theta(l))];
 const circ=(r,col,w=1)=>{ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()};
 const line=(l,r1,r2,color,w=1,dash=[])=>{const a=pt(l,r1),b=pt(l,r2);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])};
 const txt=(s,x,y,fontsize,color,weight='400')=>{ctx.font=`${weight} ${fontsize}px system-ui, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)};
 const edge=443,signRing=391,houseRing=311,inner=246;
 for(let i=0;i<12;i++){
 let start=theta(i*30),end=theta((i+1)*30);ctx.beginPath();ctx.arc(cx,cy,edge,start,end,true);ctx.arc(cx,cy,signRing,end,start,false);ctx.closePath();ctx.fillStyle=['#e8e4f2','#e1eaf2','#dceeea','#f0e5e9'][i%4];ctx.fill();
 line(i*30,signRing,edge,'#a3afbf',1.8);
 let p=pt(i*30+15,(edge+signRing)/2);txt(ZODIAC[i]+'︎',...p,36,'#564668','500');
 }
 circ(edge,'#9c835c',2);circ(signRing,'#9daebe',1.8);circ(houseRing,'#acbaca',1.5);circ(inner,'#bac7d5',1.2);
 for(let i=0;i<360;i+=5)line(i,signRing,signRing-(i%10===0?13:7),'#95a6b8',i%30===0?2:1);
 if(!c){txt('AstrALE',500,485,42,'#715120');txt('Il tuo tema natale',500,530,20,'#53657b');return}
 for(let i=0;i<12;i++){let cusp=c.cusps[i],next=c.cusps[(i+1)%12];line(cusp,inner,houseRing,'#a5b3c4',i%3===0?2.2:1);let p=pt(cusp+norm(next-cusp)/2,278);txt(i+1,...p,22,'#52657c','600')}
 for(let a of c.aspects){if(a.a.angle||a.b.angle)continue;let pp=pt(a.a.lon,inner-2),qq=pt(a.b.lon,inner-2);ctx.beginPath();ctx.moveTo(...pp);ctx.lineTo(...qq);ctx.lineWidth=a.angle===0?3:2;ctx.strokeStyle=a.color+'b5';ctx.setLineDash(a.angle===90||a.angle===180?[8,5]:[]);ctx.stroke();ctx.setLineDash([])}
 for(let [label,l] of [['AC',c.angles[0].lon],['DC',c.angles[0].lon+180],['MC',c.angles[1].lon],['IC',c.angles[1].lon+180]]){line(l,houseRing,edge+4,'#715120',2.4);let p=pt(l,468);txt(label,...p,23,'#69491d','700')}
 function markers(planets,r,color){
  let a=planets.map(p=>({p,angle:norm(p.lon)})).sort((x,y)=>x.angle-y.angle);let gap=360,idx=0;let largest=-1;for(let i=0;i<a.length;i++){let d=norm(a[(i+1)%a.length].angle-a[i].angle);if(d>largest){largest=d;idx=(i+1)%a.length}}let ordered=[...a.slice(idx),...a.slice(0,idx)];let last=-Infinity,prev=-Infinity;
  for(let item of ordered){let ang=item.angle;while(ang<prev)ang+=360;prev=ang;item.disp=Math.max(ang,last+10);last=item.disp}
  let shift=ordered.reduce((s,x)=>s+x.disp-(x.angle<ordered[0].angle?x.angle+360:x.angle),0)/ordered.length;
  for(let {p,disp} of ordered){let actual=pt(p.lon,r+32),mark=pt(disp-shift,r+5),label=pt(disp-shift,r);ctx.beginPath();ctx.moveTo(...actual);ctx.lineTo(...mark);ctx.strokeStyle=color+'a0';ctx.lineWidth=1.5;ctx.stroke();txt(p.symbol,...label,32,color,'600');if(p.retro){let rr=pt(disp-shift,r-22);txt('R',...rr,13,color)}}
 }
 markers([...c.planets,...c.nodes],345,'#263955');
 if(t){markers(t.planets,220,'#086e7c');for(const p of t.planets)line(p.lon,inner+4,inner+18,'#086e7c',2)}
}
function renderChart(){
 const c=chart,d=c.data; $('chartTitle').textContent=d.demo?'Tema di esempio':d.name?'Tema natale di '+d.name:'Tema natale';
 $('chartSubtitle').textContent=`${d.date.split('-').reverse().join('/')} · ${d.time} · ${d.place} · ${HOUSE_NAMES[d.system]} · ${formatOffset(d.utc.offset)}`;
 $('bigThree').innerHTML=[c.planets[0],c.planets[1],c.angles[0],c.angles[1]].map(p=>{let pos=position(p.lon);return `<div class="placement"><span class="glyph">${esc(p.symbol)}</span><div><small>${esc(p.name)}</small><strong>${SIGNS[pos.sign]}</strong><span class="degree">${pos.degree}° ${String(pos.minute).padStart(2,'0')}′</span></div></div>`}).join('');
 drawWheel($('wheel'),c);
 $('planetRows').innerHTML=[...c.planets,...c.nodes].map(p=>`<tr><td><span class="planet-glyph">${p.symbol}</span>${p.name}</td><td>${position(p.lon).text}</td><td>${p.house}</td><td>${p.retro?'R · Retrogr.':'D'}</td></tr>`).join('');
 $('houseRows').innerHTML=c.cusps.map((x,i)=>`<tr><td>${i+1}${i===0&&['P','K'].includes(d.system)?' · AC':i===9&&['P','K'].includes(d.system)?' · MC':''}</td><td>${position(x).text}</td></tr>`).join('');
 $('aspectRows').innerHTML=[...c.aspects,...c.nodeAspects].sort((a,b)=>a.orb-b.orb).map(a=>`<tr><td>${a.a.name} – ${a.b.name}</td><td><span style="color:${a.color}">${a.symbol}</span> ${a.name}</td><td>${formatOrb(a.orb)}</td></tr>`).join('')||'<tr><td colspan="3">Nessun aspetto con le orbite selezionate.</td></tr>';
 $('dispositorBody').textContent=dispositorText(c);
 renderReport();
}
function transitReport(){if(!transits)return [];let dyn={Congiunzione:'attivazione e intensificazione',Sestile:'possibile opportunità di confronto',Quadratura:'tensione da gestire',Trigono:'possibile fluidità e integrazione',Opposizione:'polarità da bilanciare'};return [{title:'Transiti del '+transits.date,paras:transits.aspects.slice(0,8).map(a=>a.a.name+' in transito, casa natale '+a.a.house+', '+a.name.toLowerCase()+' a '+a.b.name+' natale (orbe '+formatOrb(a.orb)+'): '+dyn[a.name]+'. Questo è un contatto simbolico da contestualizzare nel tema; non indica un evento certo.').concat(transits.aspects.length?[]:['Nessun contatto maggiore entro le orbite selezionate.'])}]}
function allReportSections(){return [...reportSections(chart),...transitReport()]}
function renderReport(){
 $('reportBody').className='';
 $('reportBody').innerHTML=allReportSections().map((s,i)=>`<article class="report-block"><h3>${esc(s.title)}</h3>${i===1?`<div class="element-grid">${elNames.map((x,j)=>`<div class="element-card"><strong>${chart.elements[j]}</strong>${x}</div>`).join('')}</div>`:''}${s.paras.map(p=>'<p>'+esc(p)+'</p>').join('')}</article>`).join('')+'<p class="help">Lettura orientativa basata su associazioni astrologiche tradizionali. Per un’interpretazione più articolata, usa «Copia per AI».</p>';
}
function renderTransitEmpty(){syncTransitPrompt();$('transitOutput').className='empty';$('transitOutput').textContent='Scegli data e ora, poi calcola la sovrapposizione al tema natale.'}
async function runTransits(){
 let seq=++transitSeq;$('transitError').hidden=true;if(transits){transits=null;syncTransitPrompt();renderReport();}
 try{
 if(!chart||$('saveChart').disabled)throw Error('Calcola prima un tema natale valido.');
 let date=$('transitDate').value,time=$('transitTime').value,zone=$('transitZone').value.trim();
 let cand=resolveLocal(date,time,zone,moment);if(!cand.length)throw Error('Ora locale inesistente durante il cambio d’ora.');
 let choice=0,key=date+'|'+time+'|'+zone;
 $('transitAmbiguity').hidden=cand.length<2;
 if(cand.length>1){
  if(transitAmbiguityKey!==key){transitAmbiguityKey=key;$('transitUtcChoice').innerHTML='<option value="">Seleziona l’offset</option>'+cand.map((c,i)=>'<option value="'+i+'">'+formatOffset(c.offset)+' · '+esc(c.abbr)+'</option>').join('');}
  if($('transitUtcChoice').value===''){$('transitOutput').textContent='Scegli l’offset effettivo per calcolare i transiti.';return;}choice=+$('transitUtcChoice').value;
 }else transitAmbiguityKey='';
 let utc=cand[choice],tc=await calculate({utc,lat:0,lon:0,system:'E',includeAngles:false});
 if(seq!==transitSeq)return;
 tc.planets.forEach(p=>p.house=houseOf(p.lon,chart.cusps));
 const pts=[...chart.planets,...(chart.data.includeAngles?chart.angles:[])],aspects=[];
 for(const a of tc.planets)for(let b of pts)for(let asp of ASPECTS){let sep=separation(a.lon,b.lon),orb=Math.abs(sep-asp.angle),limit=Math.min(3,chart.data.orbs[asp.angle]);if(orb<=limit)aspects.push({...asp,a,b,orb,sep})}
 aspects.sort((a,b)=>a.orb-b.orb);
 transits={date,time,zone,utc,planets:tc.planets,aspects};syncTransitPrompt();renderReport();
 const out=$('transitOutput');out.className='';out.innerHTML=`<p class="help">${esc(date)} ${esc(time)} · ${formatOffset(utc.offset)} · ${esc(zone)} · orbe massima 3°</p><div class="chart-container"><canvas id="transitWheel" width="1000" height="1000" aria-label="Ruota natale con transiti in verde petrolio"></canvas></div><p class="help">Pianeti natali in blu scuro, transiti in verde petrolio. Le case appartengono al tema natale.</p><div class="toolbar"><button id="saveTransit" class="button secondary">Salva grafico transiti PNG</button></div><h3>Transiti al tema natale</h3><div class="table-wrap"><table><thead><tr><th>Transito</th><th>Punto natale</th><th>Aspetto</th><th>Orbe</th></tr></thead><tbody>${aspects.map(a=>`<tr><td>${a.a.name}</td><td>${a.b.name}</td><td>${a.symbol} ${a.name}</td><td>${formatOrb(a.orb)}</td></tr>`).join('')||'<tr><td colspan="4">Nessun aspetto maggiore entro le orbite.</td></tr>'}</tbody></table></div><h3>Posizioni dei transiti</h3><div class="table-wrap"><table><thead><tr><th>Pianeta</th><th>Posizione</th><th>Casa natale</th><th>Moto</th></tr></thead><tbody>${tc.planets.map(p=>`<tr><td><span class="planet-glyph">${p.symbol}</span>${p.name}</td><td>${position(p.lon).text}</td><td>${p.house}</td><td>${p.retro?'R':'D'}</td></tr>`).join('')}</tbody></table></div>`;drawWheel($('transitWheel'),chart,transits);$('saveTransit').onclick=()=>saveCanvas($('transitWheel'),'AstrALE-transiti.png');
 }catch(e){if(seq===transitSeq){$('transitError').textContent=e.message;$('transitError').hidden=false}}
}
let transitTimer; $('transitForm').addEventListener('input',()=>{transitSeq++;if(transits){transits=null;syncTransitPrompt();renderReport();$('transitOutput').textContent='Aggiornamento transiti…';}clearTimeout(transitTimer);transitTimer=setTimeout(()=>{if($('transitDate').value&&$('transitTime').value&&$('transitZone').value)runTransits()},500)});
$('transitForm').onsubmit=e=>{e.preventDefault();runTransits()};
$('transitNow').onclick=()=>{let zone=$('transitZone').value.trim();let n=moment.tz.zone(zone)?moment.tz(zone):moment.tz('Europe/Rome');$('transitDate').value=n.format('YYYY-MM-DD');$('transitTime').value=n.format('HH:mm:ss');runTransits()};
document.querySelectorAll('.tab').forEach(t=>{t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===t));document.querySelectorAll('.panel').forEach(x=>x.hidden=x.id!==t.dataset.tab);if(t.dataset.tab==='archive')renderSaved();if(t.dataset.tab==='forecast')forecastUI?.refresh();if(t.dataset.tab==='transits'&&chart&&!transits&&!$('saveChart').disabled)runTransits()}});
$('forecastJump').onclick=()=>{document.querySelector('[data-tab="forecast"]').click();$('forecast').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function saveCanvas(c,name){let out=document.createElement('canvas');out.width=1000;out.height=1150;let x=out.getContext('2d');x.fillStyle='#f8fbff';x.fillRect(0,0,1000,1150);x.drawImage(c,0,104,1000,1000);let d=chart.data;x.textAlign='center';x.fillStyle='#715120';x.font='bold 30px Georgia, serif';x.fillText('AstrALE · '+(d.name||'Tema natale')+(c.id==='transitWheel'?' · Transiti':''),500,35,950);x.fillStyle='#293c55';x.font='20px system-ui';x.fillText(d.date+' · '+d.time+' · '+d.place+' · '+HOUSE_NAMES[d.system]+' · '+formatOffset(d.utc.offset),500,70,960);if(c.id==='transitWheel'&&transits)x.fillText('Transiti del '+transits.date+' · '+transits.time+' · '+formatOffset(transits.utc.offset),500,94,960);x.font='17px system-ui';x.fillText('Swiss Ephemeris '+chart.version+' · Tropicale geocentrico',500,1130,960);out.toBlob(blob=>{if(blob)download(blob,name)},'image/png')}
$('saveChart').onclick=()=>saveCanvas($('wheel'),'AstrALE-tema-natale.png');
function technicalText(includeTransits=true){return natalItalian(chart,includeTransits?transits:null);}
$('copyAI').onclick=async()=>{let selectedTransits=$('includeTransitPrompt').checked?transits:null;let prompt=$('natalExportLanguage').value==='en'?natalPromptEnglish(chart,selectedTransits):natalPromptItalian(chart,selectedTransits);try{await navigator.clipboard.writeText(prompt);showToast('Prompt copiato. Apri la tua AI e incollalo.');}catch{let ta=document.createElement('textarea');ta.value=prompt;document.body.append(ta);ta.select();let ok=document.execCommand('copy');ta.remove();if(ok)showToast('Prompt copiato. Incollalo nella tua AI.');else{download(new Blob([prompt],{type:'text/plain;charset=utf-8'}),'AstrALE-prompt-AI.txt');showToast('Prompt scaricato in TXT.')}}};
$('downloadReport').onclick=()=>download(new Blob([technicalText()+'\n\nREPORT SIMBOLICO\n\n'+allReportSections().map(s=>s.title+'\n'+s.paras.join('\n\n')).join('\n\n')],{type:'text/plain;charset=utf-8'}),'AstrALE-report.txt');
$('printReport').onclick=()=>window.print();
const storage='astrale-themes-v1';
function getArchiveState(){return readStoredArchive(localStorage.getItem(storage),moment);}
function archiveError(e){return e?.name==='QuotaExceededError'||e?.name==='NS_ERROR_DOM_QUOTA_REACHED'?'Spazio insufficiente nel browser. Esporta l’archivio e libera spazio.':'Archivio locale non leggibile o non disponibile. I dati originali non sono stati sovrascritti.';}
function putSaved(list){
 try{const state=getArchiveState();localStorage.setItem(storage,JSON.stringify([...list,...state.invalid]));return true}
 catch(e){showToast(archiveError(e));return false}
}
$('saveData').onclick=()=>{try{let {list}=getArchiveState();list.unshift({id:nextArchiveId(list),data:chart.data});if(putSaved(list)){showToast('Tema salvato sul dispositivo.');renderSaved()}}catch(e){showToast(archiveError(e))}};
function loadData(d){
 try{d=validateArchiveEntry({data:d},moment)}catch(e){showToast(e.message);return;}
 clearTimeout(calcTimer);disableExports(true);selected=null;restoredUtc=d.utc;isDemo=!!d.demo;
 $('person').value=d.name||'';$('date').value=d.date;$('time').value=d.time;$('city').value=d.place;$('lat').value=d.lat;$('lon').value=d.lon;$('zone').value=d.zone||'';$('offset').value=d.manual||'';$('system').value=d.system;$('includeAngles').checked=d.includeAngles;
 for(let a of ASPECTS)$('orb'+a.angle).value=d.orbs?.[a.angle]??a.orb;
 $('locationBadge').textContent=`${num(d.lat,4)}°, ${num(d.lon,4)}° · ${[d.zone,d.manual?formatOffset(d.utc.offset)+' manuale':''].filter(Boolean).join(' · ')||formatOffset(d.utc.offset)}`;
 if(d.manual)setManualVisible(true);
 ambiguityKey='';runBirth(true);
}
function renderSaved(){
 const root=$('savedList');root.replaceChildren();
 let state;try{state=getArchiveState()}catch(e){root.textContent=archiveError(e);return;}
 if(state.invalid.length){const warning=document.createElement('p');warning.className='notice';warning.setAttribute('role','status');warning.textContent=state.invalid.length+' voci non leggibili conservate nell’archivio originale. Le altre restano disponibili.';root.append(warning);}
 if(!state.list.length){const empty=document.createElement('p');empty.textContent='Nessun tema leggibile salvato.';root.append(empty);return;}
 for(let item of state.list){
  let box=document.createElement('div');box.className='saved-row';box.innerHTML=`<div><strong>${esc(item.data.name||item.data.place||'Tema natale')}</strong><p>${esc(item.data.date)} · ${esc(item.data.time)} · ${esc(item.data.place)}</p></div><div class="toolbar"><button class="button secondary load">Apri</button><button class="button secondary remove">Elimina</button></div>`;
  box.querySelector('.load').onclick=()=>{loadData(item.data);document.querySelector('[data-tab="positions"]').click()};
  box.querySelector('.remove').onclick=()=>{if(confirm('Eliminare questo tema dall’archivio locale?')){try{if(putSaved(getArchiveState().list.filter(x=>x.id!==item.id)))renderSaved()}catch(e){showToast(archiveError(e))}}};
  root.append(box)
 }
}
$('exportArchive').onclick=()=>{
 try{
  const {list,invalid}=getArchiveState();
  download(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}),'AstrALE-archivio.json');
  if(invalid.length)showToast('Esportati i temi leggibili. Le voci danneggiate restano conservate sul dispositivo.');
 }catch(e){try{const raw=localStorage.getItem(storage);if(raw!=null){download(new Blob([raw],{type:'text/plain;charset=utf-8'}),'AstrALE-archivio-recupero.txt');showToast('Archivio non leggibile: scaricata una copia originale per il recupero.');return;}}catch{}showToast(archiveError(e));}
};
$('importArchive').onclick=()=>$('archiveFile').click();
$('archiveFile').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{
 if(file.size>10*1024*1024)throw Error('Backup troppo grande (limite 10 MB).');
 const raw=JSON.parse(await file.text()),merged=mergeArchive(raw,getArchiveState().list,moment);
 if(merged.added&&!putSaved(merged.list))return;
 renderSaved();showToast((merged.added===1?'1 tema importato':merged.added+' temi importati')+' · '+(merged.duplicates===1?'1 già presente':merged.duplicates+' già presenti'));
 }catch(err){showToast('Importazione non riuscita: '+err.message);}};
forecastUI=initForecast({getChart:()=>chart,isStale:()=>$('saveChart').disabled,showToast,download});
drawWheel($('wheel'),null);renderSaved();getEngine().then(e=>{$('engineState').textContent='Swiss Ephemeris '+e.version();if($('date').value)runBirth(false)}).catch(e=>{$('engineState').textContent='Motore non disponibile';showError(e.message)});
