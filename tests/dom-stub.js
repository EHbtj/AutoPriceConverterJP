/* GPL-3.0-or-later. A browser-only storage mock for testing content.js. */
window.mockSettings=APC.settings({rateMode:"manual",manualRates:"USD=160\nEUR=175",excludeSelectors:".sku"});
const mockListeners=[];
window.chrome={
 i18n:{
  getUILanguage:()=>"en-US",
  getMessage:(key,args)=>({
   baseRateLine:()=>`Base rate: ${args[0]} = ${args[1]}`,
   effectiveRateLine:()=>`Effective rate: ${args[0]}`,
   popupFee:()=>`Fee: ${args[0]}%`,
   sourceLine:()=>`Source: ${args[0]}`,
   manualSource:()=>"Manual",
   estimateWarning:()=>"Estimated conversion. Your payment rate may differ."
  })[key]()
 },
 storage:{local:{get:async()=>({settings:window.mockSettings})},onChanged:{addListener:f=>mockListeners.push(f)}},
 runtime:{sendMessage:async()=>({rates:{USD:1,JPY:160,EUR:0.9}})}
};
window.changeMockSettings=change=>{
 window.mockSettings={...window.mockSettings,...change};
 for(const f of mockListeners)f({settings:{newValue:window.mockSettings}},"local");
};
window.originalPriceNode=document.querySelector("#price").firstChild;
const attachShadow=Element.prototype.attachShadow;
Element.prototype.attachShadow=function(options){
 const shadow=attachShadow.call(this,options);
 if(this.hasAttribute("data-apc-jp-tooltip"))window.mockTooltip=shadow;
 return shadow;
};
