import {SIGNS,position,formatOrb} from './engine.js';
export const traits=[
['iniziativa, franchezza e desiderio di agire','impazienza e fatica nel rispettare i tempi altrui'],
['stabilità, concretezza e rapporto con ciò che è tangibile','resistenza al cambiamento e attaccamento alle certezze'],
['curiosità, scambio e capacità di collegare idee','dispersione e bisogno continuo di nuovi stimoli'],
['sensibilità, appartenenza e ricerca di protezione','difficoltà a esporsi quando manca sicurezza'],
['espressività, generosità e bisogno di riconoscimento','rischio di dipendere troppo dall’approvazione'],
['precisione, cura quotidiana e capacità di distinguere','autocritica e tendenza a voler controllare ogni dettaglio'],
['ricerca di equilibrio, reciprocità e senso estetico','indecisione quando gli interessi sono in conflitto'],
['intensità, riservatezza e desiderio di andare a fondo','fatica nel lasciare andare ciò che ha un peso emotivo'],
['esplorazione, fiducia e ricerca di significato','eccesso di aspettative o irrequietezza'],
['responsabilità, progettualità e tenacia','rigidità e pressione interna per ottenere risultati'],
['autonomia, originalità e apertura a prospettive non convenzionali','distanza emotiva o opposizione per principio'],
['immaginazione, ricettività e sensibilità alle sfumature','confini poco definiti o idealizzazione']
];
const themes=['identità, vitalità e direzione personale','bisogni emotivi, memoria e sicurezza affettiva','pensiero, comunicazione e apprendimento','affetti, piacere e valori relazionali','iniziativa, desiderio e gestione del conflitto','fiducia, crescita e prospettive','responsabilità, limiti e maturazione','autonomia, cambiamento e innovazione','immaginazione, ideali e permeabilità emotiva','trasformazione, potere e rapporto con l’intensità'];
const houses=['identità e modo di presentarsi','risorse, valori personali e sicurezza materiale','comunicazione, apprendimento e ambiente vicino','radici, famiglia e intimità domestica','creatività, piacere ed espressione personale','quotidianità, abitudini e servizio','relazioni significative e reciprocità','intimità, risorse condivise e trasformazioni','studio, viaggi e visione del mondo','direzione professionale e ruolo sociale','amicizie, reti e progetti condivisi','ritiro, immaginazione e vita interiore'];
const dynamics={Congiunzione:'mette in stretto contatto le due funzioni, che possono rafforzarsi o sovrapporsi',Sestile:'suggerisce una risorsa da attivare attraverso occasioni e scelte consapevoli',Quadratura:'mette in evidenza una tensione tra esigenze diverse, da integrare senza annullarne una',Trigono:'suggerisce una collaborazione spontanea tra le due funzioni, da valorizzare attivamente',Opposizione:'rappresenta una polarità che può acquistare equilibrio attraverso il confronto'};
export function reportSections(c){
 let s=c.planets[0],m=c.planets[1],a=c.angles[0],mc=c.angles[1];
 const el=['Fuoco','Terra','Aria','Acqua'],modes=['Cardinale','Fisso','Mobile'];const tops=(arr,names)=>names.filter((_,i)=>arr[i]===Math.max(...arr)).join(' e ');
 return [
 {title:'Identità, emozioni e Ascendente',paras:[`Il Sole in ${SIGNS[s.sign]}, in casa ${s.house}, mette al centro ${traits[s.sign][0]}. Il contesto simbolico è quello di ${houses[s.house-1]}. Una possibile area di lavoro è ${traits[s.sign][1]}.`,`La Luna in ${SIGNS[m.sign]}, in casa ${m.house}, descrive il modo in cui si cercano nutrimento emotivo e sicurezza: ${traits[m.sign][0]}. Questi temi possono manifestarsi nell’ambito di ${houses[m.house-1]}.`,`L’Ascendente in ${SIGNS[a.sign]} (${position(a.lon).text}) suggerisce un modo di entrare in contatto con il mondo attraverso ${traits[a.sign][0]}. Il Medio Cielo in ${SIGNS[mc.sign]} richiama una direzione pubblica ispirata a ${traits[mc.sign][0]}.`]},
 {title:'Equilibrio del tema',paras:[`Distribuzione dei 10 pianeti: ${el.map((x,i)=>x+' '+c.elements[i]).join(', ')}. L’elemento più rappresentato è ${tops(c.elements,el)}; modalità prevalente: ${tops(c.modes,modes)}. Sono conteggi semplici, non un punteggio di personalità.`]},
 {title:'Affetti, comunicazione e desiderio',paras:[2,3,4].map(i=>{let p=c.planets[i];return `${p.name} in ${SIGNS[p.sign]}, casa ${p.house}: ${themes[i]} si possono leggere attraverso ${traits[p.sign][0]}, nel campo di ${houses[p.house-1]}. La sfida simbolica è ${traits[p.sign][1]}.`})},
 {title:'Crescita, struttura e cambiamento',paras:[5,6,7,8,9].map(i=>{let p=c.planets[i];return `${p.name} in ${SIGNS[p.sign]}, casa ${p.house}${p.retro?' (retrogrado)':''}: ${themes[i]}. La qualità del segno è associata a ${traits[p.sign][0]}; la casa richiama ${houses[p.house-1]}.`})},
 {title:'Aspetti più stretti',paras:c.aspects.length?c.aspects.slice(0,8).map(x=>`${x.a.name} – ${x.b.name}, ${x.name.toLowerCase()} (orbe ${formatOrb(x.orb)}): ${dynamics[x.name]}. Leggi questa dinamica insieme ai segni e alle case dei punti coinvolti.`):['Nessun aspetto maggiore rientra nelle orbite selezionate.']}
 ];
}
