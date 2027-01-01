import {ageContextLines,localReferenceDate,forecastAgeLines} from './age-context.js';
import {BODIES,position,formatOrb,formatOffset,ASPECTS} from './engine.js';
import {buildDispositors} from './dispositors.js';
import {natalInstructions} from './natal-instructions.js';
import {forecastInstructions} from './forecast-instructions.js';
import {iso} from './forecast.js';

const planets=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const points=[...planets,'Ascendant','Midheaven'];
const names=Object.fromEntries([...BODIES.map((x,i)=>[x[0],planets[i]]),['Ascendente','Ascendant'],['Medio Cielo','Midheaven'],['Nodo Nord vero','True North Node'],['Nodo Sud','South Node']]);
const aspectNames={0:'Conjunction',60:'Sextile',90:'Square',120:'Trine',180:'Opposition'};
const systems={P:'Placidus',K:'Koch',E:'Equal Houses',W:'Whole Sign'};
const topicNames={general:'General overview',work:'Work and career',love:'Love and new relationships',money:'Money and autonomy',home:'Home and family',growth:'Personal growth and projects',social:'Friendships and social life'};
const eclipseKinds={solare:'Solar',lunare:'Lunar'};
const eclipseTypes={totale:'total',anulare:'annular',ibrida:'hybrid',parziale:'partial',penombrale:'penumbral'};
const name=p=>names[p.name]||p.name;
const pos=lon=>{const p=position(lon);return `${p.degree}° ${String(p.minute).padStart(2,'0')}′ ${signs[p.sign]} (longitude ${lon.toFixed(6)}°)`};
const time=jd=>iso(jd).slice(0,19).replace('T',' ')+' UTC';
const motion=p=>p.retro?'retrograde':'direct';
const placement=p=>name(p)+' in '+pos(p.lon)+', house '+p.house+(p.retro?' · retrograde':'');
const rulers=x=>'traditional: '+placement(x.traditional)+' | modern: '+placement(x.modern);
const chain=x=>x.sequence.map(placement).join(' → ')+' → '+name(x.repeat)+' ['+(x.cycle.length===1?'final dispositor (domicile)':x.cycle.length===2?'mutual reception by domicile':'cycle of '+x.cycle.length+' dispositors')+']';
const aspectLine=a=>name(a.a)+' — '+name(a.b)+': '+aspectNames[a.angle]+' | orb '+formatOrb(a.orb);
function chartPositions(c){
 return ['PLANETS',...c.planets.map(p=>name(p)+' in '+pos(p.lon)+', house '+p.house+', speed '+p.speed.toFixed(6)+'°/day, '+motion(p)),'','ANGLES',...c.angles.map(p=>name(p)+': '+pos(p.lon)),'','HOUSE CUSPS',...c.cusps.map((x,i)=>'House '+(i+1)+': '+pos(x)),'','MAJOR ASPECTS',...c.aspects.map(aspectLine)];
}
function dispositors(c){
 const d=buildDispositors(c);
 return ['PLANETARY DISPOSITORS',...d.planets.map(p=>placement(p)+' → '+rulers(p)),
 '', 'HOUSE CUSP RULERS',...d.houses.map(h=>'House '+h.house+' · '+pos(h.lon)+' → '+rulers(h)),
 '', 'ANGLE RULERS',...d.angles.map(a=>name(a)+' · '+pos(a.lon)+' → '+rulers(a)),
 '', 'TRADITIONAL DISPOSITOR CHAINS',...d.planets.map(p=>chain(p.traditionalChain)),
 '', 'MODERN DISPOSITOR CHAINS',...d.planets.map(p=>chain(p.modernChain)),
 'Method: domicile rulers; modern rulership uses Pluto for Scorpio, Uranus for Aquarius and Neptune for Pisces. Chains stop at the first repeated planet.'];
}
export function natalEnglish(c,transits=null,referenceDate=localReferenceDate()){
 const d=c.data,abbr=d.utc.abbr==='manuale'?'manual':d.utc.abbr||'';
 const lines=['ASTRALE — CALCULATED ASTROLOGICAL DATA',...(d.demo?['CAUTION: SAMPLE CHART, NOT A PERSONAL CHART']:[]),'Name: '+(d.name||'—'),
 'Birth (local time): '+(d.date||'—')+' '+(d.time||'—')+' · '+(d.place||'—'),
 ...ageContextLines(d.date,'en',referenceDate),
 'Coordinates: '+d.lat+', '+d.lon+' | Time zone: '+(d.zone||'manual')+' | '+formatOffset(d.utc.offset??0)+' '+abbr,
 'UTC: '+new Date(d.utc.ms).toISOString()+' | Julian day UT: '+c.jd.toFixed(8),
 'Swiss Ephemeris '+c.version+' | Tropical, geocentric zodiac | '+systems[d.system]+' houses',
 'Orbs: '+ASPECTS.map(a=>aspectNames[a.angle]+' '+(d.orbs?.[a.angle]??a.orb)+'°').join(', ')+' | ASC/MC: '+(d.includeAngles?'maximum 3°':'excluded'),'',
 ...chartPositions(c)];
 if(c.nodes?.length)lines.push('','LUNAR NODES — TRUE AXIS (points, not planets)',...c.nodes.map(p=>name(p)+' in '+pos(p.lon)+', house '+p.house+', speed '+p.speed.toFixed(6)+'°/day, '+motion(p)),'ASPECTS TO NODES (selected orb, maximum 3°)',...(c.nodeAspects?.length?c.nodeAspects.map(aspectLine):['No major contacts within orb.']));
 lines.push('',...dispositors(c));
 if(transits)lines.push('','TRANSITS AT SELECTED INSTANT',transits.date+' '+transits.time+' '+transits.zone+' | '+formatOffset(transits.utc.offset)+' | UTC '+new Date(transits.utc.ms).toISOString(),...transits.planets.map(p=>name(p)+': '+pos(p.lon)+' | natal house '+p.house+' | '+motion(p)),'TRANSIT-TO-NATAL ASPECTS (max 3°)',...transits.aspects.map(a=>name(a.a)+' transiting — '+name(a.b)+' natal: '+aspectNames[a.angle]+' | orb '+formatOrb(a.orb)));
 return lines.join('\n');
}
export function natalPromptEnglish(c,t=null,referenceDate=localReferenceDate()){
 return natalInstructions('en',!!t,ageContextLines(c.data.date,'en',referenceDate))+'\n\n'+natalEnglish(c,t,referenceDate);
}
const clip=e=>(e.clippedStart?' | active at start of search':'')+(e.clippedEnd?' | active at end of search':'');
const event=e=>points[e.planet]+' transiting '+aspectNames[e.aspect].toLowerCase()+' natal '+points[e.target]+' | '+time(e.start)+' to '+time(e.end)+' | '+(e.hits.length?'exact: '+e.hits.map(time).join(', '):'closest approach: '+time(e.peak)+' (orb '+formatOrb(e.minOrb)+'; no exact hit within period)')+' | orb limit '+e.orbLimit+'° | natal house '+e.house+' | transit at peak: '+pos(e.lon)+clip(e);
const eclipse=e=>eclipseKinds[e.kind]+' eclipse ('+eclipseTypes[e.subtype]+') | '+time(e.jd)+' | '+pos(e.lon)+' | natal house '+e.house+' | Sun '+pos(e.sun)+' / Moon '+pos(e.moon)+' | '+(e.contacts.map(x=>aspectNames[x.aspect]+' natal '+points[x.target]+' (orb '+formatOrb(x.orb)+', axis '+(Math.abs(x.axis-e.sun)<1e-8?'Sun':'Moon')+': '+pos(x.axis)+')').join('; ')||'No natal contacts within orb')+(e.activations.length?' | Subsequent activations: '+e.activations.map(x=>planets[x.planet]+' '+aspectNames[x.aspect]+' '+time(x.jd)).join('; '):'');
const solar=(s,c)=>['SOLAR RETURN '+time(s.jd)+' | coordinates '+s.lat+', '+s.lon+' | '+systems[c.data.system]+' houses',...chartPositions(s)].join('\n');
const occupancy=(e,kind)=>planets[e.planet]+' | '+(kind==='house'?'natal house '+(e.index+1):signs[e.index])+' | '+time(e.start)+' to '+time(e.end)+' | '+((e.end-e.start).toFixed(2))+' days'+clip(e);
export function forecastPromptEnglish({chart,r,rank,topic,question,full}){
 const lines=[forecastInstructions('en',forecastAgeLines(chart.data.date,iso(r.start).slice(0,10),new Date(Math.round((r.end-2440587.5)*86400000)-1).toISOString().slice(0,10),'en')),'','ASTRALE — CALCULATED FORECAST DATA','Question (as entered): '+(question||'General overview of significant periods'),'Topic: '+(topicNames[topic]||topicNames.general),
 'Search period (UTC): '+time(r.start)+' to '+time(r.end)+' (end boundary)',
 'Swiss Ephemeris '+r.version+' | tropical, geocentric | aspect orb '+r.opts.orb+'° | eclipse orb '+r.opts.eclipseOrb+'° | eclipse reactivation window '+r.opts.eclipseDays+' days',
 'Moon transits: '+(r.opts.moon?'included':'excluded')+' | Solar returns: '+(r.opts.solar?'included':'excluded'),
 'Data coverage: '+(full?'full export (all calculated transit-to-natal aspects)':'selected contacts and occupancies; full export available'),'',natalEnglish(chart),'','SELECTED WINDOWS (heuristic ranking)'];
 for(const [label,arr] of [['Supportive',rank.support],['Challenging',rank.challenge],['Significant',rank.strong]]){
  lines.push(label.toUpperCase());
  for(const e of arr)lines.push(event(e),...e.overlap.map(x=>'  Overlap: '+event(x)),...e.quick.map(x=>'  Fast activation: '+event(x)),...e.eclipses.map(x=>'  Convergence: '+eclipse(x)));
 }
 const focused=full?r.aspects:[...new Set(rank.all.filter(e=>e.relevance>1||topic==='general'&&e.planet>=5).slice(0,110).map(e=>r.aspects.find(x=>x.planet===e.planet&&x.target===e.target&&x.aspect===e.aspect&&x.start===e.start)))].filter(Boolean).sort((a,b)=>a.start-b.start);
 lines.push('',full?'ALL TRANSIT-TO-NATAL ASPECTS':'OTHER RELEVANT ASPECTS (selection; full download available)',...focused.map(event),
 '', 'PLANETARY CYCLES AND RETURNS',...r.aspects.filter(e=>e.cycle&&e.planet>=4).map(event),
 '', 'ECLIPSES AND REACTIVATIONS',...r.eclipses.map(eclipse),
 '', 'SOLAR RETURNS',...r.returns.map(s=>solar(s,chart)),
 '', 'NATAL HOUSE OCCUPANCIES'+(full?'':' (Mars through Pluto)'),...r.houses.filter(e=>full||e.planet>=4).map(e=>occupancy(e,'house')),
 '', 'SIGN OCCUPANCIES / INGRESSES'+(full?'':' (Mars through Pluto)'),...r.signs.filter(e=>full||e.planet>=4).map(e=>occupancy(e,'sign')),
 '', 'STATIONS',...r.stations.map(e=>planets[e.planet]+' stations '+(e.motion==='retrogrado'?'retrograde':'direct')+' | '+time(e.jd)+' | '+pos(e.lon)));
 return lines.join('\n');
}
