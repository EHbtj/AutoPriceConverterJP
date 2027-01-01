/* GPL-3.0-or-later. Modified from Xerrion exchange rate API approach, 2027-01-01. */
importScripts("currencies.js","core.js");
const HOURS=12*60*60*1000;
let pending=null;
async function retrieve(force=false) {
  const {ratesCache}=await chrome.storage.local.get("ratesCache");
  if(!force && ratesCache && Date.now()-ratesCache.checkedAt<HOURS) return ratesCache;
  if(pending) return pending;
  pending=(async()=>{
    let lastError;
    for(const [url,source] of [
      ["https://apc-api.xerrion.io/rates/latest","Xerrion API"],
      ["https://api.frankfurter.dev/v1/latest?base=EUR","Frankfurter"]
    ]) {
      try {
        const res=await fetch(url,{signal:AbortSignal.timeout(10000),cache:"no-store"});
        if(!res.ok) throw Error("HTTP "+res.status);
        const d=await res.json();
        if(d.base && d.base!=="EUR") throw Error("Unexpected base");
        const rates=Object.fromEntries(Object.entries(d.rates||{}).filter(([k,v])=>/^[A-Z]{3}$/.test(k)&&APC.validRate(v)));
        rates.EUR=1;
        if(!rates.USD||!rates.JPY) throw Error("Missing rates");
        const result={rates,base:"EUR",date:d.date||null,checkedAt:Date.now(),source,stale:false};
        await chrome.storage.local.set({ratesCache:result});
        return result;
      } catch(e) {lastError=String(e);}
    }
    if(ratesCache) return {...ratesCache,stale:true,error:lastError};
    return {rates:{},error:lastError,stale:true};
  })().finally(()=>{pending=null;});
  return pending;
}
chrome.runtime.onInstalled.addListener(()=>chrome.alarms.create("updateRates",{periodInMinutes:60}));
chrome.runtime.onStartup.addListener(()=>chrome.alarms.create("updateRates",{periodInMinutes:60}));
chrome.alarms.onAlarm.addListener(async a=>{
  if(a.name!=="updateRates")return;
  const {settings}=await chrome.storage.local.get("settings");
  const s=APC.settings(settings);
  if(s.enabled&&s.rateMode==="auto") await retrieve();
});
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.type!=="GET_RATES") return false;
  retrieve(m.force===true).then(reply,e=>reply({rates:{},error:String(e)}));
  return true;
});
