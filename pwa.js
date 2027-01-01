// The app is static; only its own public resources are cached.
const install=document.getElementById('installApp');
const status=document.getElementById('offlineStatus');
const updateNotice=document.getElementById('updateNotice');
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
  const showWaiting=()=>{updateNotice.hidden=false;};
  const refresh=()=>{
   if(registration.active)active();
   if(registration.waiting)showWaiting();
   else if(!registration.installing)updateNotice.hidden=true;
  };
  const monitor=worker=>{
   if(!worker)return;
   const stateChanged=()=>{
    if(worker.state==='installed'&&(registration.waiting||navigator.serviceWorker.controller||registration.active))showWaiting();
    else if(worker.state==='activated'){updateNotice.hidden=true;active();}
    else if(worker.state==='redundant'&&!registration.active)failed();
   };
   worker.addEventListener('statechange',stateChanged);
   stateChanged();
  };
  refresh();
  monitor(registration.installing||registration.waiting);
  registration.addEventListener('updatefound',()=>monitor(registration.installing));
  navigator.serviceWorker.addEventListener('controllerchange',refresh);
  navigator.serviceWorker.ready.then(refresh).catch(failed);
 }).catch(()=>{status.textContent='Installazione offline non disponibile su questo browser.'});
}else status.textContent='Per l’uso offline apri AstrALE in un browser compatibile tramite HTTPS.';
