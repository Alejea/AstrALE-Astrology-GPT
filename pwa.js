// The app is static; only its own public resources are cached.
const install=document.getElementById('installApp');
const status=document.getElementById('offlineStatus');
let offered=null;
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();offered=event;install.hidden=false;
});
install.addEventListener('click',async()=>{
 if(!offered)return;
 const prompt=offered;offered=null;install.hidden=true;
 try{await prompt.prompt();await prompt.userChoice}catch{ /* browser controls the installation UI */ }
});
window.addEventListener('appinstalled',()=>{install.hidden=true;offered=null});
if('serviceWorker' in navigator&&window.isSecureContext){
 status.textContent='Preparazione uso offline…';
 navigator.serviceWorker.register('./sw.js').then(registration=>{
  const active=()=>{status.textContent='Risorse offline pronte. Il primo utilizzo è completato.'};
  const failed=()=>{status.textContent='Offline non ancora disponibile. Riprova con una connessione.'};
  if(registration.active)active();
  const monitor=worker=>{
   if(!worker)return;
   worker.addEventListener('statechange',()=>{if(worker.state==='activated')active();else if(worker.state==='redundant'&&!registration.active)failed()});
   if(worker.state==='activated')active();
  };
  monitor(registration.installing||registration.waiting);
  registration.addEventListener('updatefound',()=>monitor(registration.installing));
  navigator.serviceWorker.ready.then(active).catch(failed);
 }).catch(()=>{status.textContent='Installazione offline non disponibile su questo browser.'});
}else status.textContent='Per l’uso offline apri AstrALE in un browser compatibile tramite HTTPS.';
