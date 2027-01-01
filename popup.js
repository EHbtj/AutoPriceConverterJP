/* GPL-3.0-or-later. */
APCI18n.localizePage();
const $=id=>document.getElementById(id);
let host="",s=APC.settings(),cache;
function render(){
  $("enabled").checked=s.enabled;
  $("siteEnabled").checked=APC.siteEnabled({...s,enabled:true},host);
  $("siteEnabled").disabled=!host||!s.enabled;
  $("clear").disabled=!host||!Object.hasOwn(s.siteRules,host);
  $("host").textContent=host||APCI18n.message("siteUnsupported");
  $("siteStatus").textContent=!host?APCI18n.message("webPagesOnly"):!s.enabled?APCI18n.message("globalDisabled"):APC.siteEnabled(s,host)?APCI18n.message("siteEnabled"):APCI18n.message("siteDisabled");
  $("target").textContent=APCI18n.message("popupTarget", s.target, s.rateMode==="manual"?APCI18n.message("fixedRates"):APCI18n.message("automaticRates"));
  $("rates").textContent=s.rateMode==="manual"?APCI18n.message("popupFee", s.fee):cache?.date?cache.source+" / "+cache.date+(cache.stale?APCI18n.message("popupCached"):""):APCI18n.message("noRates");
}
async function save(){await chrome.storage.local.set({settings:s});render()}
$("enabled").onchange=async()=>{s.enabled=$("enabled").checked;await save()};
$("siteEnabled").onchange=async()=>{s.siteRules={...s.siteRules,[host]:$("siteEnabled").checked};await save()};
$("clear").onclick=async()=>{delete s.siteRules[host];await save()};
$("settings").onclick=()=>chrome.runtime.openOptionsPage();
$("refresh").onclick=async()=>{try{$("refresh").disabled=true;$("status").textContent=APCI18n.message("refreshing");cache=await chrome.runtime.sendMessage({type:"GET_RATES",force:true});$("status").textContent=cache.error?APCI18n.message("refreshFailed", cache.error):APCI18n.message("refreshed");render()}catch(e){$("status").textContent=String(e)}finally{$("refresh").disabled=false}};
(async()=>{const data=await chrome.storage.local.get(["settings","ratesCache"]);s=APC.settings(data.settings);cache=data.ratesCache;const [tab]=await chrome.tabs.query({active:true,currentWindow:true});try{const u=new URL(tab.url);if(/^https?:$/.test(u.protocol))host=u.hostname}catch{}render()})().catch(e=>$("status").textContent=String(e));
