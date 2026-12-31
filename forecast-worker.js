import {scanForecast} from './forecast.js';
self.onmessage=async({data})=>{try{let result=await scanForecast(data.chart,data.opts,(message,value)=>self.postMessage({type:'progress',message,value}));self.postMessage({type:'result',result})}catch(e){self.postMessage({type:'error',message:e.message||String(e)})}};
