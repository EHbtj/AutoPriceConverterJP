/* Auto Price Converter JP. GPL-3.0-or-later. See LICENSE.
 * Adapted currency metadata, cached Intl formatter and cross-rate math from Xerrion
 * (2026); rewritten detection and preferences, 2027-01-01. */
(() => {
  "use strict";
  const {currencies, symbols} = globalThis.APC_DATA;
  const codes = Object.keys(currencies).sort();
  const tooltipFields = Object.freeze({
    conversion:"換算結果", baseRate:"基準レート", fee:"手数料", effectiveRate:"適用レート",
    source:"取得元", rateDate:"レート日付", checkedAt:"取得日時", stale:"キャッシュ利用の注意", disclaimer:"参考換算額の注意"
  });
  const tooltipKeys = Object.keys(tooltipFields);
  const defaults = {
    enabled:true, target:"JPY", detectSymbols:true, detectCodes:false, codeSpace:true,
    textSymbols:false, dollar:"USD", yen:"JPY", kr:"SEK", inputLocale:"en-US",
    format:"{original} ({symbol}{converted})", digits:1, group:true, outputLocale:"ja-JP",
    color:"inherit", size:100, highlight:false, highlightDuration:"always", backgroundColor:"#fff2a8",
    bold:false, italic:false, underline:false,
    tooltip:true, tooltipItems:Object.freeze(tooltipKeys), tooltipRateDigits:"auto",
    tooltipBackgroundColor:"#152332", tooltipColor:"#f5f8fc", tooltipSize:13,
    tooltipCurrencyStyle:"code", tooltipSymbolPosition:"before", rateMode:"auto", fee:0,
    manualRates:"USD=160", excludeForm:false, excludeButton:true, excludeCode:true,
    excludeSelectors:"", sites:"", siteRules:{}
  };
  const baseSymbols = Object.fromEntries(Object.entries(symbols).filter(([k])=>!codes.includes(k)));
  Object.assign(baseSymbols, {"US$":["USD"],"C$":["CAD"],"AU$":["AUD"],"CN¥":["CNY"],"CN￥":["CNY"],"JP¥":["JPY"],"JP￥":["JPY"],"￥":["JPY","CNY"]});
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const validRate = x => typeof x === "number" && Number.isFinite(x) && x > 0;
  const clamp = (v, min, max, fallback) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : fallback;
  const isColor = value => typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
  function settings(raw) {
    const s = {...defaults,...raw};
    s.digits = Math.round(clamp(s.digits,0,6,1));
    s.size = clamp(s.size,50,150,100);
    s.tooltipSize = Math.round(clamp(s.tooltipSize,10,24,defaults.tooltipSize));
    if(!isColor(s.color)) s.color=defaults.color;
    if(!isColor(s.backgroundColor)) s.backgroundColor=defaults.backgroundColor;
    if(s.highlightDuration!=="brief") s.highlightDuration=defaults.highlightDuration;
    for(const key of ["tooltipColor","tooltipBackgroundColor"]){
      if(!isColor(s[key])) s[key]=defaults[key];
    }
    for(const key of ["highlight","bold","italic","underline"]) s[key]=s[key]===true;
    s.fee = clamp(s.fee,0,100,0);
    s.tooltipItems = tooltipKeys.filter(key=>!Array.isArray(s.tooltipItems)||s.tooltipItems.includes(key));
    const rateDigits = s.tooltipRateDigits;
    const parsedRateDigits = typeof rateDigits==="string"&&/^[0-9]+$/.test(rateDigits)?Number(rateDigits):rateDigits;
    s.tooltipRateDigits = Number.isInteger(parsedRateDigits)&&parsedRateDigits>=0&&parsedRateDigits<=12?parsedRateDigits:"auto";
    if(s.tooltipCurrencyStyle!=="symbol") s.tooltipCurrencyStyle="code";
    if(s.tooltipSymbolPosition!=="after") s.tooltipSymbolPosition="before";
    if (!codes.includes(s.target)) s.target="JPY";
    if (!["en-US","de-DE","fr-FR","de-CH"].includes(s.inputLocale)) s.inputLocale="en-US";
    if (!["ja-JP","en-US","de-DE","fr-FR","de-CH"].includes(s.outputLocale)) s.outputLocale="ja-JP";
    if (typeof s.format !== "string" || s.format.split("{original}").length!==2 || !s.format.includes("{converted}")) s.format=defaults.format;
    return s;
  }
  // Strict regional syntax: integer, grouped integer, optional fractional amount.
  function numberSpec(locale) {
    const sep = locale==="de-DE"?".":locale==="fr-FR"?" ":locale==="de-CH"?"'":",";
    const dec = locale==="de-DE"||locale==="fr-FR"?",":".";
    const g = sep===" "?"[ \\u00a0\\u202f]":sep==="'"?"['’ʼ]":escape(sep);
    const num = "(?:\\d{1,3}(?:"+g+"\\d{3})+|\\d+)(?:"+escape(dec)+"\\d+)?";
    return {num, parse(s) {
      let n=s;
      if(sep===" ") n=n.replace(/[ \u00a0\u202f]/g,"");
      else if(sep==="'") n=n.replace(/['’ʼ]/g,"");
      else n=n.split(sep).join("");
      if(dec!==".") n=n.replace(dec,".");
      return Number(n);
    }};
  }
  function detector(s) {
    const spec=numberSpec(s.inputLocale);
    const gap="[ \\t\\u00a0\\u202f]*";
    const tokenMap={};
    if(s.detectSymbols) for(const [k,v] of Object.entries(baseSymbols)) {
      if(!/\p{Sc}/u.test(k) && !/[₵]/u.test(k) && !s.textSymbols) continue;
      tokenMap[k]=k==="$"?s.dollar:k==="¥"||k==="￥"?s.yen:k==="kr"?s.kr:v[0];
    }
    if(s.detectCodes) for(const c of codes) tokenMap[c]=c;
    const keys=Object.keys(tokenMap).sort((a,b)=>b.length-a.length);
    if(!keys.length) return ()=>[];
    const alt = keys.map(escape).join("|");
    // Codes and text-only symbols have their own whitespace rules, enforced after matching.
    const re = new RegExp("(?<![A-Za-z0-9_.$€£¥￥])(?:(?<prefix>"+alt+")(?<pg>"+gap+")(?<pn>"+spec.num+")|(?<sn>"+spec.num+")(?<sg>"+gap+")(?<suffix>"+alt+"))(?![A-Za-z0-9_]|[.,]\\d)","gu");
    return text => {
      const out=[];
      re.lastIndex=0;
      for(const m of text.matchAll(re)) {
        const q=m.groups, token=q.prefix||q.suffix, spacing=q.prefix?q.pg:q.sg;
        if(codes.includes(token)&&s.codeSpace&&!spacing) continue;
        if(q.prefix && codes.includes(token) && !spacing && /\d[ \t\u00a0\u202f]+$/.test(text.slice(Math.max(0,m.index-30),m.index))) continue;
        if(!codes.includes(token)&&!/[\p{Sc}₵]/u.test(token)&&!spacing) continue;
        // Don't convert a fragment following a malformed decimal, sign/exponent or grouping.
        if(m.index>0 && /[.,]/.test(text[m.index-1]) && /\d/.test(text[m.index-2]||"")) continue;
        if(m.index>0 && /[-−+]/.test(text[m.index-1])) continue;
        const end=m.index+m[0].length;
        if(q.prefix && /^(?:['’ʼ]\d|[ \u00a0\u202f]+\d{3}(?!\d))/.test(text.slice(end))) continue;
        if(q.suffix && /\d['’ʼ]$/.test(text.slice(Math.max(0,m.index-2),m.index))) continue;
        // Reject suffix of an adjacent symbol+amount with conflicting explicit currency.
        if(q.suffix && /[\p{Sc}]/u.test(text[m.index-1]||"")) continue;
        const amount=spec.parse(q.pn||q.sn);
        if(!Number.isFinite(amount)||amount<0||amount>1e12) continue;
        const currency=tokenMap[token];
        if(!codes.includes(currency)) continue;
        out.push({index:m.index,end,original:m[0],amount,currency});
      }
      return out;
    };
  }
  const cache=new Map();
  function formatNumber(value,s) {
    const key=[s.outputLocale,s.digits,s.group].join(":");
    if(!cache.has(key)) cache.set(key,new Intl.NumberFormat(s.outputLocale,{minimumFractionDigits:s.digits,maximumFractionDigits:s.digits,useGrouping:s.group}));
    return cache.get(key).format(value);
  }
  function manual(text) {
    const rates={};
    for(const line of String(text).split(/\r?\n/)) {
      const m=line.trim().match(/^([A-Z]{3})\s*=\s*(\d+(?:\.\d+)?)$/);
      if(m&&codes.includes(m[1])&&validRate(Number(m[2]))) rates[m[1]]=Number(m[2]);
    }
    return rates;
  }
  function convert(match,s,data) {
    if(match.currency===s.target) return null;
    const raw=s.rateMode==="manual"?manual(s.manualRates)[match.currency]:
      validRate(data?.rates?.[match.currency])&&validRate(data?.rates?.[s.target])?data.rates[s.target]/data.rates[match.currency]:null;
    if(!validRate(raw)) return null;
    const effective=raw*(1+s.fee/100), value=match.amount*effective;
    if(!Number.isFinite(value)) return null;
    const parts={original:match.original,converted:formatNumber(value,s),symbol:currencies[s.target].symbol,currency:s.target,source:match.currency,rate:effective.toPrecision(8)};
    const segments=s.format.split(/(\{(?:original|converted|symbol|currency|source|rate)\})/g).filter(Boolean).map(x=>({original:x==="{original}",text:parts[x.slice(1,-1)]!==undefined&&/^\{.*\}$/.test(x)?parts[x.slice(1,-1)]:x}));
    return {segments,value,raw,effective,parts};
  }
  function siteEnabled(s,host) {
    if(!s.enabled) return false;
    const entries=Object.entries(s.siteRules||{}).filter(([h])=>host===h||host.endsWith("."+h)).sort((a,b)=>b[0].length-a[0].length);
    if(entries.length) return entries[0][1]===true;
    return !String(s.sites).split(/\r?\n/).map(x=>x.trim().toLowerCase().replace(/^\*\./,"")).filter(Boolean).some(h=>host===h||host.endsWith("."+h));
  }
  function styleConversion(style,s) {
    if(s.color!=="inherit") style.color=s.color;
    style.fontSize=s.size+"%";
    if(s.highlight&&s.highlightDuration==="always") style.backgroundColor=s.backgroundColor;
    if(s.bold) style.fontWeight="bold";
    if(s.italic) style.fontStyle="italic";
    if(s.underline) style.textDecorationLine="underline";
  }
  function flashConversion(element,s) {
    if(s.highlight&&s.highlightDuration==="brief"){
      const frame={backgroundColor:s.backgroundColor};
      element.animate([frame,frame],{duration:1000,fill:"none"});
    }
  }
  function styleTooltip(style,s) {
    style.backgroundColor=s.tooltipBackgroundColor;
    style.color=s.tooltipColor;
    style.fontSize=s.tooltipSize+"px";
    style.setProperty("--apc-tooltip-detail-color",
      s.tooltipColor===defaults.tooltipColor?"#bac8d6":s.tooltipColor);
  }
  globalThis.APC={defaults,settings,tooltipFields,codes,currencies,detector,convert,manual,siteEnabled,validRate,formatNumber,styleConversion,flashConversion,styleTooltip};
})();
