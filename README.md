# AstrALE — studio astrologico

App statica in italiano per temi natali, transiti su intervalli fino a 20 anni, cicli, eclissi e rivoluzioni solari, con calcolo nel browser tramite Swiss Ephemeris 2.10.03 (wrapper WASM 1.1.0, AGPL-3.0-or-later). Dati planetari inclusi per il periodo 1800–2399. Tutti i dati personali restano nel browser fino a esportazione esplicita.

## Avvio
Servire la directory dist via HTTP(S). Non occorre una build, gli asset WASM e l'atlante sono locali. Test numerici e di esportazione: node test.mjs && node test-natal-export.mjs && node test-forecast.mjs && node test-pwa.mjs.

## Sorgenti e licenze
- AstrALE: AGPL-3.0-or-later; LICENSE contiene le condizioni della AGPL.
- Swiss Ephemeris WASM: https://github.com/prolaxu/swisseph-wasm/tree/v1.1.0 (sorgente C e istruzioni di compilazione), pacchetto swisseph-wasm@1.1.0. Swiss Ephemeris di Astrodienst: https://www.astro.com/swisseph/
- Moment e Moment Timezone: MIT; codice sorgente e dati IANA presso https://github.com/moment/moment e https://github.com/moment/moment-timezone, versioni esatte nel package-lock.json.
- Dati città GeoNames (CC BY 4.0, https://www.geonames.org/), distribuiti da geonamescache; convertiti da make-cities.py. IANA timezone data: https://www.iana.org/time-zones. Per ricreare l'atlante, installare geonamescache e lanciare python make-cities.py.

I report sono interpretazioni simboliche semplici. La long. eclittica geocentrica è usata per gli aspetti e l'assegnazione della casa. Le case Placidus/Koch impossibili vicino ai poli non vengono sostituite di nascosto. Il database storico dei fusi è meno affidabile prima del 1970 e non può prevedere future modifiche normative.

Il modulo Il cielo nel tempo calcola gli eventi astronomici localmente nel browser. Le finestre sono classificate con criteri astrologici euristici, non con probabilità; la risposta alla domanda libera usa una semplice classificazione per parole e il testo per AI può essere esportato. Orari e limiti temporali dei transiti sono UTC. Le rivoluzioni solari utilizzano il luogo scelto e la stessa località per tutti gli anni richiesti.

I governatori dei segni, delle cuspidi e degli angoli sono mostrati con domicili tradizionali e moderni; le catene dei dispositori identificano cicli e ricezioni reciproche per domicilio e sono incluse nel testo copiabile per AI.

Il sito si apre senza dati dimostrativi. Le esportazioni testuali per AI del tema natale e dei periodi possono essere generate integralmente in italiano o in inglese. I nomi propri, i luoghi inseriti e il testo libero della domanda vengono conservati nella lingua originaria; le etichette tecniche e l'area della domanda sono in inglese se selezionato.

Il tema natale include il Nodo Nord vero (Swiss Ephemeris) e il Nodo Sud opposto, indicati come punti dell’asse, non pianeti. I contatti ai nodi usano gli aspetti maggiori e le orbite selezionate con limite di 3°. Non alterano i conteggi dei pianeti, i dispositori o i bersagli delle previsioni temporali. Il pulsante Copia per AI affianca ai dati natali un prompt narrativo in italiano o in inglese con 22 aree di indagine; il modulo previsionale esporta un prompt narrativo autonomo IT/EN con 16 ambiti, risposta alla domanda, scenari concreti, cronologia e finestre UTC, distinguendo la selezione dal testo completo. Il motore previsionale non cambia.

Il prompt natale contiene in apertura età civile e fascia orientativa (calcolate alla data locale del dispositivo all'esportazione), adattamento alle fasi della vita e cinque passaggi di preparazione, con particolare attenzione a minori e a distinguere una casa da una congiunzione alla cuspide. Mantiene i 22 ambiti senza imporre di trattare quelli non pertinenti.

Il prompt temporale usa cinque passaggi e riporta l'età civile all'inizio e all'ultimo giorno UTC incluso nella ricerca, distinguendo l'età di ciascuna finestra dalla data corrente. Il calcolo astronomico rimane invariato.

## Installazione su Android (web app)
Aprire il sito HTTPS in Chrome su Android, attendere che le risorse offline risultino pronte e usare il pulsante Installa AstrALE (se offerto dal browser) oppure il menu ⋮ > Aggiungi a schermata Home / Installa app. Non è un APK nativo. Il primo caricamento richiede Internet; in seguito temi, transiti, atlante e archivio locale sono disponibili offline finché il browser conserva la cache. La consultazione di AI esterne richiede una connessione a parte. Prima di cancellare i dati del browser esportare l'archivio temi in JSON: lo ZIP dei sorgenti non comprende i temi privati salvati sul dispositivo.

## Ripristino dello ZIP
Estrarre lo ZIP su un computer. Nella cartella estratta, se Python 3 è disponibile, eseguire `python3 -m http.server 8000 --directory dist` e aprire http://localhost:8000. Non aprire index.html direttamente con file://: moduli JavaScript, WebAssembly e atlante richiedono un server HTTP. Il pacchetto contiene tutti gli asset del sito, il codice, le licenze e i test. La configurazione di hosting identifica il progetto originale; per una nuova pubblicazione usare una nuova identità di progetto.
