/* GPL-3.0-or-later. Settings UI, 2027-01-01. */
APCI18n.localizePage();
const $=id=>document.getElementById(id);
const form=$("form"), status=$("status");
const bools=["enabled","detectSymbols","detectCodes","codeSpace","textSymbols","group","highlight","bold","italic","underline","tooltip","excludeForm","excludeButton","excludeCode"];
const fields=["target","inputLocale","dollar","yen","kr","format","digits","outputLocale","size","backgroundColor","highlightDuration","tooltipRateDigits","tooltipCurrencyStyle","tooltipSymbolPosition","tooltipBackgroundColor","tooltipColor","tooltipSize","rateMode","fee","manualRates","excludeSelectors","sites"];
const tooltipChoices=APC.tooltipKeys.map(key=>{
  const label=document.createElement("label");label.className="check";
  const input=document.createElement("input");input.type="checkbox";
  label.append(input,APCI18n.message("tooltip_"+key));$("tooltipChoices").append(label);
  return [key,input];
});
let original=APC.settings(), cache=null;
const displayNames=new Intl.DisplayNames([APCI18n.locale],{type:"currency"});
function choices(id,codes){for(const code of codes){const opt=document.createElement("option");opt.value=code;opt.textContent=code+" — "+displayNames.of(code);$(id).append(opt)}}
choices("target",APC.codes);choices("dollar",["USD","CAD","AUD","NZD","MXN","SGD","HKD"]);
choices("yen",["JPY","CNY"]);choices("kr",["SEK","NOK","DKK","ISK"]);
for(const [id,max] of [["digits",6],["tooltipRateDigits",12]]){
  for(let i=0;i<=max;i++){
    const opt=document.createElement("option");opt.value=i;opt.textContent=APCI18n.message("digitCount", i);$(id).append(opt);
  }
}
function populate(s){
  for(const k of bools)$(k).checked=s[k];
  for(const k of fields)$(k).value=s[k];
  for(const [key,input] of tooltipChoices)input.checked=s.tooltipItems.includes(key);
  $("inheritColor").checked=s.color==="inherit";
  $("customColor").value=/^#[0-9a-f]{6}$/i.test(s.color)?s.color:"#2563eb";
  render();
}
function read(){
  const s={...original};
  for(const k of bools)s[k]=$(k).checked;
  for(const k of fields)s[k]=$(k).value;
  s.tooltipItems=tooltipChoices.filter(([,input])=>input.checked).map(([key])=>key);
  s.color=$("inheritColor").checked?"inherit":$("customColor").value;
  return APC.settings(s);
}
function render(){
  const s=read();$("codeSpace").disabled=!s.detectCodes;$("textSymbols").disabled=!s.detectSymbols;
  $("tooltipItems").disabled=!s.tooltip;
  $("tooltipAppearance").disabled=!s.tooltip;
  $("tooltipPreview").hidden=!s.tooltip;
  $("tooltipSizeValue").textContent=s.tooltipSize+" px";
  APC.styleTooltip($("tooltipPreview").style,s);
  $("tooltipCurrencyStyle").disabled=!s.tooltipItems.some(key=>key==="conversion"||key==="baseRate");
  $("tooltipSymbolPosition").disabled=$("tooltipCurrencyStyle").disabled||s.tooltipCurrencyStyle!=="symbol";
  $("tooltipRateDigits").disabled=!s.tooltipItems.some(key=>key==="baseRate"||key==="effectiveRate");
  $("customColor").disabled=$("inheritColor").checked;$("sizeValue").textContent=s.size+"%";
  $("backgroundColor").disabled=!s.highlight;
  $("highlightDuration").disabled=!s.highlight;
  $("autoPanel").hidden=s.rateMode!=="auto";$("manualPanel").hidden=s.rateMode!=="manual";
  const sampleData=s.rateMode==="auto"&&cache?.rates?cache:{rates:{USD:1,JPY:160,EUR:0.92}};
  const usingExample=s.rateMode==="auto"&&!cache?.rates;
  const sampleRate=s.rateMode==="manual"?APC.manual(s.manualRates).USD:sampleData.rates[s.target]/sampleData.rates.USD;
  $("previewRate").textContent=(usingExample?APCI18n.message("previewRate"):s.rateMode==="manual"?APCI18n.message("manualSource"):APCI18n.message("cacheSource"))+": "+(Number.isFinite(sampleRate)?"1 USD = "+Number(sampleRate.toPrecision(8))+" "+s.target:APCI18n.message("noUSDRate"));
  $("preview").replaceChildren();
  for(const source of ["$0.0035","$0.025","$1.0","$12.50","$1,250.00"]){
    const m=APC.detector(APC.settings({...s,detectSymbols:true,dollar:"USD",inputLocale:"en-US"}))(source)[0];
    const r=m&&APC.convert(m,s,sampleData);
    const row=document.createElement("div");row.className="previewLine";
    const left=document.createElement("span");left.textContent=source;
    const right=document.createElement("div");
    if(!r)right.textContent=source+" ("+APCI18n.message("previewExcluded")+")";
    else for(const seg of r.segments){
      const span=document.createElement("span");
      span.textContent=seg.text;
      if(!seg.original){
        APC.styleConversion(span.style,s);
        APC.flashConversion(span,s);
      }
      right.append(span);
    }
    row.append(left,right);$("preview").append(row);
  }
  const detected=APC.detector(s)($("testText").value);
  $("testResult").replaceChildren();
  if(!detected.length)$("testResult").textContent=APCI18n.message("noMatches");
  for(const m of detected){const div=document.createElement("div");div.className="testItem";div.textContent=m.original+" → "+m.amount+" "+m.currency;$("testResult").append(div)}
}
function setStatus(text,kind="success"){status.textContent=text;status.className=kind}
function validation(s){
  if($("format").value.split("{original}").length!==2)return APCI18n.message("originalRequired");
  if(!$("format").value.includes("{converted}"))return APCI18n.message("convertedRequired");
  for(const line of s.excludeSelectors.split(/\r?\n/)){if(line.trim())try{document.documentElement.matches(line.trim())}catch{return APCI18n.message("invalidSelector", line)}}
  for(const line of s.sites.split(/\r?\n/)){if(line.trim()&&!/^(?:\*\.)?[a-z0-9.-]+$/i.test(line.trim()))return APCI18n.message("invalidDomain", line)}
  if(s.rateMode==="manual")for(const line of s.manualRates.split(/\r?\n/)){if(line.trim()&&!Object.keys(APC.manual(line)).length)return APCI18n.message("invalidRate", line)}
  return null;
}
function siteRules(){
  const el=$("siteOverrides");el.replaceChildren();
  const entries=Object.entries(original.siteRules||{});
  if(!entries.length)return;
  const label=document.createElement("label");label.textContent=APCI18n.message("siteOverrides");el.append(label);
  for(const [host,val] of entries){
    const row=document.createElement("div");row.className="siteRule";
    const span=document.createElement("span");span.textContent=host+" — "+(val?APCI18n.message("enabled"):APCI18n.message("disabled"));
    const b=document.createElement("button");b.type="button";b.textContent=APCI18n.message("remove");
    b.onclick=()=>{delete original.siteRules[host];siteRules();setStatus(APCI18n.message("saveChanges"))};row.append(span,b);el.append(row);
  }
}
function rateStatus(data){
  if(!data?.rates||!Object.keys(data.rates).length){$("rateStatus").textContent=APCI18n.message("noAutomaticRates");return}
  $("rateStatus").textContent=(data.stale?APCI18n.message("cachedStatus"):"")+APCI18n.message("rateStatus", data.source, data.date||APCI18n.message("unknown"), new Date(data.checkedAt).toLocaleString(APCI18n.locale));
}
form.addEventListener("input",()=>{render();setStatus(APCI18n.message("unsaved"),"warning")});
$("testText").addEventListener("input",render);
form.addEventListener("submit",async e=>{
  e.preventDefault();const s=read(),err=validation(s);
  if(err){setStatus(err,"warning");return}
  try{await chrome.storage.local.set({settings:s});original=s;setStatus(APCI18n.message("saved"));siteRules()}catch(e){setStatus(String(e),"warning")}
});
$("reset").onclick=()=>{if(!confirm(APCI18n.message("confirmReset")))return;original=APC.settings();populate(original);siteRules();setStatus(APCI18n.message("resetPending"),"warning")};
$("refresh").onclick=async()=>{
  $("refresh").disabled=true;$("rateStatus").textContent=APCI18n.message("fetching");
  try{cache=await chrome.runtime.sendMessage({type:"GET_RATES",force:true});rateStatus(cache);render()}catch(e){$("rateStatus").textContent=APCI18n.message("fetchFailed", e)}
  finally{$("refresh").disabled=false}
};
(async()=>{const data=await chrome.storage.local.get(["settings","ratesCache"]);original=APC.settings(data.settings);cache=data.ratesCache;populate(original);siteRules();rateStatus(cache)})().catch(e=>setStatus(String(e),"warning"));
