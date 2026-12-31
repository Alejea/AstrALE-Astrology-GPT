import {signOf,position} from './engine.js';

// Traditional domiciles, plus modern co-rulers of Scorpio, Aquarius and Pisces.
const traditional=[4,3,2,1,0,2,3,4,5,6,6,5];
const modern=[4,3,2,1,0,2,3,9,5,6,7,8];

function ruler(c,index){
  const p=c.planets[index];
  return {index,name:p.name,sign:p.sign,house:p.house,lon:p.lon,retro:!!p.retro};
}
function pair(c,lon){
  const sign=signOf(lon);
  return {traditional:ruler(c,traditional[sign]),modern:ruler(c,modern[sign])};
}
function chain(c,index,map){
  const seen=new Map(),sequence=[];
  let current=index;
  while(!seen.has(current)){
    seen.set(current,sequence.length);
    sequence.push(ruler(c,current));
    current=map[signOf(c.planets[current].lon)];
  }
  return {sequence,cycle:sequence.slice(seen.get(current)),repeat:ruler(c,current)};
}
export function buildDispositors(c){
  const planets=c.planets.map((p,i)=>({name:p.name,lon:p.lon,house:p.house,...pair(c,p.lon),traditionalChain:chain(c,i,traditional),modernChain:chain(c,i,modern)}));
  const houses=c.cusps.map((lon,i)=>({house:i+1,lon,...pair(c,lon)}));
  const angles=c.angles.map(p=>({name:p.name,lon:p.lon,...pair(c,p.lon)}));
  function distinctCycles(key){
    const cycles=new Map();
    for(const p of planets){let cyc=p[key].cycle,signature=cyc.map(x=>x.index).sort((a,b)=>a-b).join(',');if(!cycles.has(signature))cycles.set(signature,cyc)}
    return [...cycles.values()];
  }
  return {planets,houses,angles,traditionalCycles:distinctCycles('traditionalChain'),modernCycles:distinctCycles('modernChain')};
}
function placement(p){return p.name+' in '+position(p.lon).text+', casa '+p.house+(p.retro?' retrogrado':'')}
function rulersText(x){
  let text='tradizionale: '+placement(x.traditional);
  return text+(x.traditional.index===x.modern.index?' · moderno: identico':' · moderno: '+placement(x.modern));
}
function chainText(ch){
  const p=ch.sequence.map(placement).join(' → ');
  const description=ch.cycle.length===1?'domicilio finale':ch.cycle.length===2?'ricezione mutua per domicilio':'ciclo di '+ch.cycle.length+' dispositori';
  return p+' → '+ch.repeat.name+' ['+description+']';
}
export function dispositorLines(c){
  const d=buildDispositors(c);
  return [
    'DISPOSITORI DEI PIANETI (domicili tradizionali e moderni)',
    ...d.planets.map(p=>p.name+' in '+position(p.lon).text+', casa '+p.house+' → '+rulersText(p)),
    '',
    'GOVERNATORI DELLE CUSPIDI DELLE CASE',
    ...d.houses.map(h=>'Casa '+h.house+' · '+position(h.lon).text+' → '+rulersText(h)),
    '',
    'GOVERNATORI DEGLI ANGOLI',
    ...d.angles.map(a=>a.name+' · '+position(a.lon).text+' → '+rulersText(a)),
    '',
    'ALBERO DEI DISPOSITORI — CATENE TRADIZIONALI',
    ...d.planets.map(p=>chainText(p.traditionalChain)),
    '',
    'ALBERO DEI DISPOSITORI — CATENE MODERNE',
    ...d.planets.map(p=>chainText(p.modernChain)),
    '',
    'Metodo: governi tradizionali per domicilio; nell’approccio moderno Plutone governa lo Scorpione, Urano l’Acquario e Nettuno i Pesci. Le catene si fermano quando tornano a un pianeta già incontrato.'
  ];
}
export const dispositorText=c=>dispositorLines(c).join('\n');
