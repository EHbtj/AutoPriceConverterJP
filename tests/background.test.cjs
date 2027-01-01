/* GPL-3.0-or-later. Mocked API/storage tests; does not call live servers. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,"..");
function sandbox(fetcher,initial={}){
 const data={...initial};let message, calls=[];
 const ev={addListener(){}};
 const ctx=vm.createContext({console,Date,AbortSignal,fetch:async(url,opts)=>{calls.push(url);return fetcher(url,opts)},chrome:{
  storage:{local:{get:async k=>({[k]:data[k]}),set:async v=>Object.assign(data,v)}},
  alarms:{create(){},onAlarm:ev},runtime:{onInstalled:ev,onStartup:ev,onMessage:{addListener(fn){message=fn}}}
 }});
 ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),ctx));
 vm.runInContext(fs.readFileSync(path.join(root,"background.js"),"utf8"),ctx);
 return {data,calls,get(force=false){return new Promise(resolve=>message({type:"GET_RATES",force},{},resolve))}};
}
const response=(rates={USD:1.1,JPY:176})=>({ok:true,json:async()=>({base:"EUR",date:"2027-01-01",rates})});
test("fetch primary and cache",async()=>{
 const app=sandbox(async()=>response());const a=await app.get(),b=await app.get();
 assert.equal(a.rates.EUR,1);assert.equal(b.rates.JPY,176);assert.equal(app.calls.length,1);assert.equal(a.source,"Xerrion API");
});
test("fallback and forced refresh",async()=>{
 const app=sandbox(async url=>{if(url.includes("xerrion"))throw Error("offline");return response()});
 const a=await app.get();assert.equal(a.source,"Frankfurter");assert.equal(app.calls.length,2);
 await app.get(true);assert.equal(app.calls.length,4);
});
test("cache fallback after network failure",async()=>{
 const old={rates:{EUR:1,USD:1,JPY:160},checkedAt:1,date:"2026-12-01",source:"Xerrion API"};
 const app=sandbox(async()=>{throw Error("network")},{ratesCache:old});const a=await app.get();
 assert.equal(a.stale,true);assert.equal(a.rates.JPY,160);assert.equal(app.calls.length,2);
});
test("no fake rates on total failure",async()=>{
 const app=sandbox(async()=>{throw Error("network")});const a=await app.get();
 assert.equal(Object.keys(a.rates).length,0);assert.equal(a.stale,true);
});
test("invalid provider response ignored",async()=>{
 const app=sandbox(async url=>url.includes("xerrion")?response({USD:1.1,JPY:-1}):response());const a=await app.get();
 assert.equal(a.source,"Frankfurter");assert.equal(a.rates.JPY,176);
});
test("concurrent requests share a single fetch",async()=>{
 const app=sandbox(async()=>{await new Promise(r=>setTimeout(r,25));return response()});await Promise.all([app.get(),app.get()]);assert.equal(app.calls.length,1);
});
test("manifest resources exist and use Manifest V3",()=>{
 const m=JSON.parse(fs.readFileSync(path.join(root,"manifest.json")));
 assert.equal(m.manifest_version,3);
 for(const f of [m.background.service_worker,m.action.default_popup,m.options_ui.page,...m.content_scripts[0].js])assert.ok(fs.existsSync(path.join(root,f)),f);
});
