/* Auto Price Converter JP, GPL-3.0-or-later. Non-official modified version.
 * DOM scanner/observer/restore lifecycle adapted from Xerrion, 2027-01-01. */
(() => {
  "use strict";
  const marker="data-apc-jp-price";
  const ownSelector="["+marker+"]";
  const splitMarker="data-apc-jp-split";
  const splitSelector="["+splitMarker+"]";
  const inlinePriceTags=new Set(["SPAN","B","STRONG","EM","I","SMALL","SUP","SUB"]);
  const baseExclude="script,style,noscript,template,input,textarea,select,option,optgroup,datalist,[contenteditable],[role='textbox'],[role='combobox'],[role='spinbutton'],[role='searchbox'],svg,math,canvas,iframe,object,embed,head,[hidden],[aria-hidden='true']";
  let s=APC.settings(), rates=null, find=()=>[], exclude=baseExclude, active=false, generation=0;
  const tracked=new Set(), info=new WeakMap(), splitPrices=new WeakMap(), dirty=new Set();
  let timer=null, host=null, bubble=null, hovered=null;
  const observer=new MutationObserver(onMutations);
  function watch(){
    if(active) observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true});
  }
  function makeExclusions(){
    const list=[baseExclude];
    if(s.excludeForm) list.push("form");
    if(s.excludeButton) list.push("button,[role='button']");
    if(s.excludeCode) list.push("pre,code,kbd,samp");
    for(const line of String(s.excludeSelectors).split(/\r?\n/)){
      const selector=line.trim();
      if(!selector) continue;
      try{document.documentElement.matches(selector);list.push(selector)}catch(e){console.warn("APC JP: invalid exclusion selector",selector)}
    }
    exclude=list.join(",");
  }
  function blocked(el){
    return !el||!!el.closest(exclude+","+ownSelector+",[data-apc-jp-tooltip]");
  }
  function restore(el, changed=false){
    if(el.hasAttribute(splitMarker)){
      info.get(el)?.prefix?.remove();
      el.remove();
      tracked.delete(el);
      if(hovered===el)hide();
      return;
    }
    const item=info.get(el);
    const old=item?.match.original ?? el.getAttribute(marker);
    if(!el.isConnected){tracked.delete(el);return}
    let value=old;
    if(changed&&item&&el.textContent!==item.rendered){
      const first=el.querySelector("[data-apc-jp-original]");
      // If the site modifies an owned element, keep its new original instead of stale text.
      value=first?first.textContent:el.textContent;
    }
    if(item?.originalNode && el.contains(item.originalNode)){
      const originalNode=item.originalNode;
      originalNode.data=value??originalNode.data;
      el.replaceWith(originalNode);
    }else el.replaceWith(document.createTextNode(value??el.textContent));
    tracked.delete(el);
    if(hovered===el) hide();
  }
  function restoreAll(){
    observer.disconnect();clearTimeout(timer);timer=null;dirty.clear();hide();
    for(const el of [...tracked]) restore(el,true);
    // Recover remnants after extension reload. Don't touch unrelated page markup.
    for(const el of document.querySelectorAll(ownSelector)) restore(el);
    for(const el of document.querySelectorAll(splitSelector)) el.remove();
  }
  function makePrice(match,result,originalNode=null){
    const el=document.createElement("span");
    el.setAttribute(marker,match.original);
    el.style.display="inline";
    // Avoid change to original style; only generated segments get user styles.
    for(const segment of result.segments){
      const span=document.createElement("span");
      if(segment.original) span.setAttribute("data-apc-jp-original","");
      else {
        APC.styleConversion(span.style,s);
        APC.flashConversion(span,s);
      }
      span.textContent=segment.text;
      el.append(span);
    }
    info.set(el,{match,result,rendered:el.textContent,originalNode});
    tracked.add(el);
    return el;
  }
  function splitMatch(parent, wrapper=null, prefix=null){
    const parts=[];
    function collect(element){
      for(const child of element.childNodes){
        if(child===wrapper||child===prefix)continue;
        if(child.nodeType===Node.TEXT_NODE)parts.push(child.data);
        else if(child.nodeType===Node.ELEMENT_NODE){
          if(!inlinePriceTags.has(child.tagName)||blocked(child)||!collect(child))return false;
        }
      }
      return true;
    }
    if(!collect(parent)||parts.filter(part=>part.trim()).length<2)return null;
    const text=parts.join("").trim();
    const matches=find(text);
    return matches.length===1&&matches[0].index===0&&matches[0].end===text.length?matches[0]:null;
  }
  function scanSplit(node){
    let candidate=null;
    for(let parent=node.parentElement;parent&&!blocked(parent);parent=parent.parentElement){
      const existing=splitPrices.get(parent);
      if(existing?.parentElement===parent)return true;
      const match=splitMatch(parent);
      if(match)candidate={parent,match};
      if(!inlinePriceTags.has(parent.tagName))break;
    }
    if(!candidate)return false;
    const {parent,match}=candidate;
    const result=APC.convert(match,s,rates);
    if(!result)return true;
    const wrapper=makePrice(match,result);
    wrapper.setAttribute(splitMarker,"");
    const original=wrapper.querySelector("[data-apc-jp-original]");
    if(original.previousSibling){
      const prefix=wrapper.cloneNode(false);
      while(wrapper.firstChild!==original)prefix.append(wrapper.firstChild);
      info.set(prefix,info.get(wrapper));
      info.get(wrapper).prefix=prefix;
      parent.prepend(prefix);
    }
    original.remove();
    info.get(wrapper).splitRendered=wrapper.textContent;
    if(wrapper.childNodes.length)parent.append(wrapper);
    else parent.prepend(wrapper);
    splitPrices.set(parent,wrapper);
    return true;
  }
  function scanText(node){
    if(!node.isConnected||blocked(node.parentElement)||!node.data.trim())return;
    if(scanSplit(node))return;
    const text=node.data;
    const matches=find(text);
    // For an element containing just a price, retain the original Text node.
    // Frameworks may update it in-place; retaining identity permits live updates.
    if(matches.length===1&&matches[0].index===0&&matches[0].end===text.length){
      const match=matches[0],result=APC.convert(match,s,rates);
      if(!result)return;
      const wrapper=makePrice(match,result,node);
      node.before(wrapper);
      wrapper.querySelector("[data-apc-jp-original]").replaceChildren(node);
      return;
    }
    let start=0, fragment=null;
    for(const match of matches){
      const result=APC.convert(match,s,rates);
      if(!result)continue;
      if(!fragment)fragment=document.createDocumentFragment();
      fragment.append(document.createTextNode(text.slice(start,match.index)));
      fragment.append(makePrice(match,result));
      start=match.end;
    }
    if(fragment){
      fragment.append(document.createTextNode(text.slice(start)));
      node.replaceWith(fragment);
    }
  }
  function scan(root){
    if(!root?.isConnected)return;
    if(root.nodeType===Node.TEXT_NODE){scanText(root);return}
    if(root.nodeType!==Node.ELEMENT_NODE||blocked(root))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
      acceptNode(n){
        if(n.nodeType===Node.ELEMENT_NODE) return blocked(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP;
        return n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
      }
    });
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    for(const n of nodes)scanText(n);
  }
  function onMutations(records){
    if(!active)return;
    for(const m of records){
      const element=m.target.nodeType===Node.TEXT_NODE?m.target.parentElement:m.target;
      const owned=element?.closest?.(ownSelector);
      if(owned){dirty.add(owned);continue}
      if(element?.closest?.("[data-apc-jp-tooltip]"))continue;
      if(m.type==="childList"){
        // Removing or adding an inline piece can change a split price.
        if(element?.nodeType===Node.ELEMENT_NODE&&
           Array.from(element.children).every(child=>inlinePriceTags.has(child.tagName)))dirty.add(element);
        for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)dirty.add(n);
      }else dirty.add(m.target);
    }
    if(!timer)timer=setTimeout(flush,80);
  }
  function flush(){
    timer=null;
    if(!active){dirty.clear();return}
    // Capture records arriving between observer callback and flush.
    const records=observer.takeRecords();
    if(records.length){onMutations(records);clearTimeout(timer);timer=null}
    observer.disconnect();
    try{
      const roots=[...dirty].filter(n=>n.isConnected);dirty.clear();
      for(const el of [...tracked]){
        const item=info.get(el);
        if(!el.isConnected){
          if(item?.prefix?.isConnected){roots.push(item.prefix.parentElement);item.prefix.remove()}
          tracked.delete(el);continue
        }
        const excluded=!!el.parentElement?.closest(exclude);
        if(el.hasAttribute(splitMarker)){
          const parent=el.parentElement;
          if(excluded||el.textContent!==item.splitRendered||
             (item.prefix&&item.prefix.parentElement!==parent)||
             splitMatch(parent,el,item.prefix)?.original!==item.match.original){
            restore(el);
            if(!excluded)roots.push(parent);
          }
          continue;
        }
        const changed=el.textContent!==item?.rendered;
        if(changed||excluded){
          const parent=el.parentElement;
          restore(el,changed);
          if(!excluded&&parent)roots.push(parent);
        }
      }
      const unique=[...new Set(roots)].filter(n=>n.isConnected);
      for(const root of unique){
        if(unique.some(n=>n!==root&&n.nodeType===1&&n.contains(root)))continue;
        scan(root);
      }
    }finally{watch()}
  }
  function ensureTooltip(){
    if(host?.isConnected)return;
    host=document.createElement("div");host.setAttribute("data-apc-jp-tooltip","");
    host.lang=APCI18n.locale;
    host.style.cssText="all:initial!important;position:fixed!important;z-index:2147483647!important;pointer-events:none!important;display:none!important;inset:auto!important";
    const shadow=host.attachShadow({mode:"closed"});
    const style=document.createElement("style");
    style.textContent=":host{color-scheme:light dark}.tip{box-sizing:border-box;max-width:min(340px,92vw);padding:12px 15px;border-radius:9px;background:#152332;color:#f5f8fc;font:13px/1.5 system-ui,sans-serif;box-shadow:0 8px 24px #0005;border:1px solid #455364;white-space:pre-wrap;overflow-wrap:anywhere}.main{font-weight:700;font-size:calc(1em + 2px);margin-bottom:5px}.muted{color:var(--apc-tooltip-detail-color);font-size:calc(1em - 1px)}";
    bubble=document.createElement("div");bubble.className="tip";bubble.setAttribute("role","tooltip");
    shadow.append(style,bubble);document.documentElement.append(host);
  }
  function show(el){
    if(!active||!s.tooltip||!s.tooltipItems.length)return;
    const item=info.get(el);if(!item)return;
    const {match,result}=item;
    const includes=key=>s.tooltipItems.includes(key);
    const digits=s.tooltipRateDigits;
    const rateFormat=new Intl.NumberFormat(APCI18n.locale,digits==="auto"
      ?{maximumSignificantDigits:10}
      :{minimumFractionDigits:digits,maximumFractionDigits:digits});
    const withCurrency=(amount,code)=>{
      const symbol=APC.currencies[code]?.symbol;
      if(s.tooltipCurrencyStyle!=="symbol"||!symbol)return amount+" "+code;
      return s.tooltipSymbolPosition==="after"?amount+symbol:symbol+amount;
    };
    const manual=s.rateMode==="manual";
    const lines=[];
    if(includes("baseRate"))lines.push(APCI18n.message("baseRateLine", withCurrency(1,match.currency), withCurrency(rateFormat.format(result.raw),s.target)));
    const applied=[];
    if(includes("fee"))applied.push(APCI18n.message("popupFee", s.fee));
    if(includes("effectiveRate"))applied.push(APCI18n.message("effectiveRateLine", rateFormat.format(result.effective)));
    if(applied.length)lines.push(applied.join("　"));
    if(includes("source"))lines.push(APCI18n.message("sourceLine", manual?APCI18n.message("manualSource"):rates?.source||APCI18n.message("unknown")));
    if(!manual){
      if(includes("rateDate"))lines.push(APCI18n.message("rateDateLine", rates?.date||APCI18n.message("unknown")));
      if(includes("checkedAt"))lines.push(APCI18n.message("checkedAtLine", rates?.checkedAt?new Date(rates.checkedAt).toLocaleString(APCI18n.locale):APCI18n.message("unknown")));
      if(includes("stale")&&(rates?.stale||Date.now()-rates?.checkedAt>24*3600000))lines.push(APCI18n.message("cachedWarning"));
    }
    if(includes("disclaimer"))lines.push(APCI18n.message("estimateWarning"));
    const showConversion=includes("conversion");
    if(!showConversion&&!lines.length)return;
    ensureTooltip();
    APC.styleTooltip(bubble.style,s);
    bubble.replaceChildren();
    if(showConversion){
      const title=document.createElement("div");title.className="main";
      title.textContent=withCurrency(match.amount,match.currency)+" → "+withCurrency(result.parts.converted,s.target);
      bubble.append(title);
    }
    if(lines.length){
      const details=document.createElement("div");details.className="muted";
      details.textContent=lines.join("\n");
      bubble.append(details);
    }
    host.style.setProperty("display","block","important");
    const r=el.getBoundingClientRect(), b=host.getBoundingClientRect();
    host.style.setProperty("left",Math.max(6,Math.min(r.left,innerWidth-b.width-6))+"px","important");
    host.style.setProperty("top",Math.max(6,r.bottom+b.height+10<innerHeight?r.bottom+6:r.top-b.height-6)+"px","important");
    hovered=el;
  }
  function hide(){
    if(host)host.style.setProperty("display","none","important");
    hovered=null;
  }
  document.addEventListener("pointerover",e=>{
    const el=e.target?.closest?.(ownSelector);
    if(el&&el!==hovered)show(el);
  },true);
  document.addEventListener("pointerout",e=>{
    if(hovered&&!hovered.contains(e.relatedTarget))hide();
  },true);
  document.addEventListener("scroll",hide,true);
  window.addEventListener("resize",hide);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")hide()},true);
  async function reload(){
    const gen=++generation;
    active=false;restoreAll();
    const saved=await chrome.storage.local.get(["settings","ratesCache"]);
    if(gen!==generation)return;
    s=APC.settings(saved.settings);makeExclusions();
    if(!APC.siteEnabled(s,location.hostname))return;
    if(s.rateMode==="auto"){
      rates=saved.ratesCache||null;
      // Start even on a slow network if a valid cache exists.
      if(!rates){
        try{rates=await chrome.runtime.sendMessage({type:"GET_RATES"})}catch{rates=null}
        if(gen!==generation)return;
      }else if(Date.now()-rates.checkedAt>12*3600000){
        chrome.runtime.sendMessage({type:"GET_RATES"}).catch(()=>{});
      }
    }else rates=null;
    find=APC.detector(s);
    active=true;scan(document.body);watch();
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="local"&&(changes.settings||(changes.ratesCache&&s.rateMode==="auto")))reload().catch(console.warn);
  });
  reload().catch(console.warn);
})();
