# AstrALE — studio astrologico

App statica in italiano per temi natali, transiti su intervalli fino a 20 anni, cicli, eclissi e rivoluzioni solari, con calcolo nel browser tramite Swiss Ephemeris 2.10.03 (wrapper WASM 1.1.0, AGPL-3.0-or-later). Dati planetari inclusi per il periodo 1800–2399. Tutti i dati personali restano nel browser fino a esportazione esplicita.

## Avvio
Su GitHub Pages servire la radice del repository via HTTP(S); nel pacchetto sorgente source.zip servire invece la directory dist. Non occorre una build, gli asset WASM e l'atlante sono locali. Test numerici e di esportazione (dopo aver estratto source.zip): node test.mjs && node test-natal-export.mjs && node test-forecast.mjs && node test-pwa.mjs && node test-refinements.mjs.

## Sorgenti e licenze
- AstrALE: AGPL-3.0-or-later; LICENSE contiene le condizioni della AGPL.
- Swiss Ephemeris WASM: https://github.com/prolaxu/swisseph-wasm/tree/v1.1.0 (sorgente C e istruzioni di compilazione), pacchetto swisseph-wasm@1.1.0. Swiss Ephemeris di Astrodienst: https://www.astro.com/swisseph/
- Moment e Moment Timezone: MIT; codice sorgente e dati IANA presso https://github.com/moment/moment e https://github.com/moment/moment-timezone, versioni esatte nel package-lock.json.
- Dati città GeoNames (CC BY 4.0, https://www.geonames.org/), distribuiti da geonamescache; convertiti da make-cities.py. IANA timezone data: https://www.iana.org/time-zones. Per ricreare l'atlante, installare geonamescache e lanciare python make-cities.py.

I report sono interpretazioni simboliche semplici. La long. eclittica geocentrica è usata per gli aspetti e l'assegnazione della casa. Le case Placidus/Koch impossibili vicino ai poli non vengono sostituite di nascosto. Il database storico dei fusi è meno affidabile prima del 1970 e non può prevedere future modifiche normative.

Il modulo Il cielo nel tempo calcola gli eventi astronomici localmente nel browser. Le finestre sono classificate con criteri astrologici euristici, non con probabilità; la risposta alla domanda libera usa una classificazione prudente per parole intere e famiglie lessicali, con panoramica generale se compaiono più ambiti espliciti e il testo per AI può essere esportato. Orari e limiti temporali dei transiti sono UTC. Le rivoluzioni solari utilizzano il luogo scelto e la stessa località per tutti gli anni richiesti.

I governatori dei segni, delle cuspidi e degli angoli sono mostrati con domicili tradizionali e moderni; le catene dei dispositori identificano cicli e ricezioni reciproche per domicilio e sono incluse nel testo copiabile per AI.

Il sito si apre senza dati dimostrativi. Le esportazioni testuali per AI del tema natale e dei periodi possono essere generate integralmente in italiano o in inglese. I nomi propri, i luoghi inseriti e il testo libero della domanda vengono conservati nella lingua originaria; le etichette tecniche e l'area della domanda sono in inglese se selezionato.

Il tema natale include il Nodo Nord vero (Swiss Ephemeris) e il Nodo Sud opposto, indicati come punti dell’asse, non pianeti. I contatti ai nodi usano gli aspetti maggiori e le orbite selezionate con limite di 3°. Non alterano i conteggi dei pianeti, i dispositori o i bersagli delle previsioni temporali. Il pulsante Copia per AI affianca ai dati natali un prompt narrativo in italiano o in inglese con 22 aree di indagine; il modulo previsionale esporta un prompt narrativo autonomo IT/EN con 16 ambiti, risposta alla domanda, scenari concreti, cronologia e finestre UTC, distinguendo la selezione dal testo completo. Il motore astronomico e gli algoritmi di ricerca degli eventi non cambiano.

Il prompt natale contiene in apertura età civile e fascia orientativa (calcolate alla data locale del dispositivo all'esportazione), adattamento alle fasi della vita e cinque passaggi di preparazione, con particolare attenzione a minori e a distinguere una casa da una congiunzione alla cuspide. Mantiene i 22 ambiti senza imporre di trattare quelli non pertinenti.

Il prompt temporale usa cinque passaggi e riporta l'età civile all'inizio e all'ultimo giorno UTC incluso nella ricerca, distinguendo l'età di ciascuna finestra dalla data corrente. Il calcolo astronomico rimane invariato.

## Installazione su Android (web app)
Aprire il sito HTTPS in Chrome su Android, attendere che le risorse offline risultino pronte e usare il pulsante Installa AstrALE (se offerto dal browser) oppure il menu ⋮ > Aggiungi a schermata Home / Installa app. Non è un APK nativo. Il primo caricamento richiede Internet; in seguito temi, transiti, atlante e archivio locale sono disponibili offline finché il browser conserva la cache. La consultazione di AI esterne richiede una connessione a parte. Prima di cancellare i dati del browser esportare l'archivio temi in JSON; per ripristinarlo usare Archivio → Importa JSON (unisce i temi senza cancellare quelli esistenti, evita duplicati, verifica tutto il file prima di salvare e mantiene l’istante UTC e l’offset scelto). Lo ZIP dei sorgenti non comprende i temi privati salvati sul dispositivo.

## Ripristino dello ZIP
Estrarre lo ZIP su un computer. Nella cartella estratta, se Python 3 è disponibile, eseguire `python3 -m http.server 8000 --directory dist` e aprire http://localhost:8000. Non aprire index.html direttamente con file://: moduli JavaScript, WebAssembly e atlante richiedono un server HTTP. Il pacchetto contiene tutti gli asset del sito, il codice, le licenze e i test. La configurazione di hosting identifica il progetto originale; per una nuova pubblicazione usare una nuova identità di progetto.

## Aggiornamento — 1 gennaio 2027
- Archivio: importazione JSON locale con validazione, conferma del numero di temi aggiunti e controllo dei duplicati; i temi con la seconda occorrenza di un’ora ambigua conservano il loro UTC. Se una revisione dei fusi storici cambia l’offset, viene conservato esplicitamente quello del backup. Limite file 10 MB.
- Prompt natale: i transiti della singola data sono inclusi solo selezionando l’apposita spunta dopo il calcolo.
- Previsioni: i governatori tradizionali mantengono il contributo 0,95 alla pertinenza; i moderni distinti contribuiscono 0,80, senza sommarli per lo stesso bersaglio. Le attivazioni rapide ammettono fino a due contatti lunari per finestra lenta, con peso 0,05 ciascuno; i conteggi lunari pertinenti sono visibili separatamente nella timeline. Non cambiano posizioni, orbite, eclissi o intervalli astronomici.
- Export IT/EN: longitudini e velocità delle rivoluzioni solari, asse dei contatti di eclissi, date UTC precise; JSON previsionale con nodi e relativi aspetti natali, senza introdurre transiti ai nodi.
- Layout 2×2 su schermi ridotti, legenda e diciture AC/MC corrette, test con dati fittizi. L’aggiornamento della cache offline avviene secondo il normale ciclo del service worker, senza attivazione forzata.


## Versione 11 — affidabilità e rifiniture
- Il riconoscimento automatico usa lessico italiano delimitato da parole e restituisce panoramica generale per domande con più aree esplicite; l’area può sempre essere scelta manualmente. Le parole ambigue (come incontro) non prevalgono su un contesto specifico.
- Le finestre lente conservano fino a sei attivazioni rapide ordinarie e aggiungono fino a due lunari, senza sostituire le prime. Invariati i pesi di pertinenza e tutti i calcoli astronomici; il conteggio lunare è anche annunciato dai lettori di schermo.
- Archivio: rifiuto atomico di offset espliciti contraddittori; normalizzazione di orari equivalenti e deduplicazione sull’istante UTC; recupero prudente di ID duplicati e record non leggibili conservati separatamente nell’archivio locale. Un archivio interamente illeggibile non viene sovrascritto e può essere scaricato come testo di recupero. Segnalazione della quota piena; gli offset storici validi IANA restano conservati, senza approssimare l’istante in caso di fallback manuale non rappresentabile.
- Offset manuali ripristinati visibili nel badge e nei campi aperti; il valore fisso resta esplicito quando cambia la data. Corretti segnaposto della griglia, allineamento della spunta, stampa senza elementi dell’app e conteggio lunare accessibile.
- Il service worker mantiene il normale ciclo non forzato: dalla v11 in avanti, quando un aggiornamento è in attesa, compare un avviso per chiudere tutte le schede e riaprire l’app. Nessun reload automatico.
- I cinque gruppi di test si eseguono anche con npm test. Coprono inoltre collisioni ID, backup danneggiati, offset storici e contraddittori, falsi positivi, sei attivazioni ordinarie più due lunari, governatori moderni, eclissi lunari e riattivazioni, rivoluzioni in un luogo distinto, fusi di confine, recupero dopo errori polari, inventario cache, accessibilità e ciclo di aggiornamento simulato. Il test di accessibilità/CSS è statico, non una verifica visiva su Android.
