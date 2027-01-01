/* GPL-3.0-or-later. */
const $=id=>document.getElementById(id);
let host="",s=APC.settings(),cache;
function render(){
  $("enabled").checked=s.enabled;
  $("siteEnabled").checked=APC.siteEnabled({...s,enabled:true},host);
  $("siteEnabled").disabled=!host||!s.enabled;
  $("clear").disabled=!host||!Object.hasOwn(s.siteRules,host);
  $("host").textContent=host||"このページは対象外";
  $("siteStatus").textContent=!host?"通常のWebページで使用できます。":!s.enabled?"全体が無効です。":APC.siteEnabled(s,host)?"このサイトで有効":"このサイトで無効";
  $("target").textContent="換算先: "+s.target+" / "+(s.rateMode==="manual"?"固定レート":"自動レート");
  $("rates").textContent=s.rateMode==="manual"?"手数料: "+s.fee+"%":cache?.date?cache.source+" / "+cache.date+(cache.stale?"（キャッシュ）":""):"レート未取得";
}
async function save(){await chrome.storage.local.set({settings:s});render()}
$("enabled").onchange=async()=>{s.enabled=$("enabled").checked;await save()};
$("siteEnabled").onchange=async()=>{s.siteRules={...s.siteRules,[host]:$("siteEnabled").checked};await save()};
$("clear").onclick=async()=>{delete s.siteRules[host];await save()};
$("settings").onclick=()=>chrome.runtime.openOptionsPage();
$("refresh").onclick=async()=>{try{$("refresh").disabled=true;$("status").textContent="更新中…";cache=await chrome.runtime.sendMessage({type:"GET_RATES",force:true});$("status").textContent=cache.error?"更新失敗: "+cache.error:"更新しました";render()}catch(e){$("status").textContent=String(e)}finally{$("refresh").disabled=false}};
(async()=>{const data=await chrome.storage.local.get(["settings","ratesCache"]);s=APC.settings(data.settings);cache=data.ratesCache;const [tab]=await chrome.tabs.query({active:true,currentWindow:true});try{const u=new URL(tab.url);if(/^https?:$/.test(u.protocol))host=u.hostname}catch{}render()})().catch(e=>$("status").textContent=String(e));
