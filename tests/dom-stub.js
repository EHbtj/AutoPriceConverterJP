/* GPL-3.0-or-later. A browser-only storage mock for testing content.js. */
window.mockSettings=APC.settings({rateMode:"manual",manualRates:"USD=160\nEUR=175",excludeSelectors:".sku"});
const mockListeners=[];
window.chrome={
 storage:{local:{get:async()=>({settings:window.mockSettings})},onChanged:{addListener:f=>mockListeners.push(f)}},
 runtime:{sendMessage:async()=>({rates:{USD:1,JPY:160,EUR:0.9}})}
};
window.changeMockSettings=change=>{
 window.mockSettings={...window.mockSettings,...change};
 for(const f of mockListeners)f({settings:{newValue:window.mockSettings}},"local");
};
window.originalPriceNode=document.querySelector("#price").firstChild;
