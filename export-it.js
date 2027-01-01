import {ageContextLines,localReferenceDate} from './age-context.js';
import {position,formatOrb,formatOffset,ASPECTS,HOUSE_NAMES} from './engine.js';
import {dispositorLines} from './dispositors.js';
import {natalInstructions} from './natal-instructions.js';

export function natalItalian(c,transits=null,referenceDate=localReferenceDate()){
 let d=c.data;
 let lines=['ASTRALE — DATI ASTROLOGICI CALCOLATI',...(d.demo?['ATTENZIONE: TEMA DI ESEMPIO, INSERISCI I DATI REALI PER UN’ANALISI PERSONALE']:[]),`Nome: ${d.name||'—'}`,`Nascita: ${d.date} ${d.time} (ora locale) · ${d.place}`,...ageContextLines(d.date,'it',referenceDate),`Coordinate: ${d.lat}, ${d.lon} · Fuso: ${d.zone||'manuale'} · ${formatOffset(d.utc.offset)} ${d.utc.abbr}`,`UTC: ${new Date(d.utc.ms).toISOString()}; Giorno giuliano UT: ${c.jd.toFixed(8)}`,`Swiss Ephemeris ${c.version} · Zodiaco tropicale geocentrico · Case ${HOUSE_NAMES[d.system]}`,`Orbite: ${ASPECTS.map(a=>a.name+' '+(d.orbs?.[a.angle]??a.orb)+'°').join(', ')}; AC/MC: ${d.includeAngles?'max 3°':'esclusi'}`,'','PIANETI',...c.planets.map(p=>`${p.name}: ${position(p.lon).text} (long. ${p.lon.toFixed(6)}°), casa ${p.house}, velocità ${p.speed.toFixed(6)}°/giorno, ${p.retro?'retrogrado':'diretto'}`),'','ANGOLI',...c.angles.map(p=>`${p.name}: ${position(p.lon).text} (${p.lon.toFixed(6)}°)`),'','CUSPIDI',...c.cusps.map((x,i)=>`Casa ${i+1}: ${position(x).text} (${x.toFixed(6)}°)`),'','ASPETTI MAGGIORI',...c.aspects.map(a=>`${a.a.name} — ${a.b.name}: ${a.name} · orbe ${formatOrb(a.orb)}`)];
 if(c.nodes?.length)lines.push('','NODI LUNARI — ASSE VERO (punti, non pianeti)',...c.nodes.map(p=>`${p.name}: ${position(p.lon).text} (long. ${p.lon.toFixed(6)}°), casa ${p.house}, velocità ${p.speed.toFixed(6)}°/giorno, ${p.retro?'retrogrado':'diretto'}`),'ASPETTI AI NODI (orbe selezionata, max 3°)',...(c.nodeAspects?.length?c.nodeAspects.map(a=>`${a.a.name} — ${a.b.name}: ${a.name} · orbe ${formatOrb(a.orb)}`):['Nessun contatto maggiore entro le orbite.']));
 lines.push('',...dispositorLines(c));
 if(transits)lines.push('','TRANSITI',`${transits.date} ${transits.time} ${transits.zone} (${formatOffset(transits.utc.offset)}), UTC ${new Date(transits.utc.ms).toISOString()}`,...transits.planets.map(p=>`${p.name}: ${position(p.lon).text} (${p.lon.toFixed(6)}°), casa natale ${p.house}, ${p.retro?'retrogrado':'diretto'}`),'ASPETTI TRANSITO-NATALE (max 3°)',...transits.aspects.map(a=>`${a.a.name} in transito — ${a.b.name} natale: ${a.name}, orbe ${formatOrb(a.orb)}`));
 return lines.join('\n');
}

export function natalPromptItalian(c,t=null,referenceDate=localReferenceDate()){
 return natalInstructions('it',!!t,ageContextLines(c.data.date,'it',referenceDate))+'\n\n'+natalItalian(c,t,referenceDate);
}
