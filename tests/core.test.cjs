/* GPL-3.0-or-later. Run: node --test tests/core.test.cjs */
const test=require("node:test");
const assert=require("node:assert/strict");
require("../currencies.js");require("../core.js");
test("tooltip selections keep legacy defaults and preserve empty selections",()=>{
  assert.deepEqual(APC.settings({tooltip:true}).tooltipItems,Object.keys(APC.tooltipFields));
  assert.deepEqual(APC.settings({tooltipItems:["fee","fee","unknown"]}).tooltipItems,["fee"]);
  assert.deepEqual(APC.settings({tooltipItems:[]}).tooltipItems,[]);
});
const detect=(text,settings={})=>APC.detector(APC.settings(settings))(text).map(m=>[m.original,m.amount,m.currency]);
test("tooltip currency style defaults to codes and accepts symbols",()=>{
  assert.equal(APC.settings().tooltipCurrencyStyle,"code");
  assert.equal(APC.settings({tooltipCurrencyStyle:"symbol"}).tooltipCurrencyStyle,"symbol");
  assert.equal(APC.settings({tooltipCurrencyStyle:"unknown"}).tooltipCurrencyStyle,"code");
});
test("tooltip rate precision accepts saved numbers and select values",()=>{
  assert.equal(APC.settings().tooltipRateDigits,"auto");
  assert.equal(APC.settings({tooltipRateDigits:"0"}).tooltipRateDigits,0);
  assert.equal(APC.settings({tooltipRateDigits:12}).tooltipRateDigits,12);
  assert.equal(APC.settings({tooltipRateDigits:13}).tooltipRateDigits,"auto");
});
const detections=[
 ["$1.0",{},[["$1.0",1,"USD"]]],
 ["$0.025",{},[["$0.025",0.025,"USD"]]],
 ["$0.000005",{},[["$0.000005",0.000005,"USD"]]],
 ["価格$1,234.56です",{},[["$1,234.56",1234.56,"USD"]]],
 ["CA$ 5",{},[["CA$ 5",5,"CAD"]]],
 ["US$1.00",{},[["US$1.00",1,"USD"]]],
 ["HK$10 / CN¥20",{},[["HK$10",10,"HKD"],["CN¥20",20,"CNY"]]],
 ["€1.25 / 12£",{},[["€1.25",1.25,"EUR"],["12£",12,"GBP"]]],
 ["￥100",{yen:"CNY"},[["￥100",100,"CNY"]]],
 ["$10",{dollar:"CAD"},[["$10",10,"CAD"]]],
 ["USD 100 / 12.5 EUR",{},[]],
 ["USD 100 / 12.5 EUR",{detectSymbols:false,detectCodes:true},[["USD 100",100,"USD"],["12.5 EUR",12.5,"EUR"]]],
 ["USD100",{detectCodes:true},[]],
 ["USD100",{detectCodes:true,codeSpace:false},[["USD100",100,"USD"]]],
 ["100USD",{detectCodes:true,codeSpace:false},[["100USD",100,"USD"]]],
 ["muRata GRM1555C1H472JE01D",{detectCodes:true,codeSpace:false,textSymbols:true},[]],
 ["1555C / STM32F103C8T6 / ABC12USD34",{detectCodes:true,codeSpace:false,textSymbols:true},[]],
 ["1555C$1 / AUSD 12 / 12 EUR3",{detectCodes:true,codeSpace:false,textSymbols:true},[]],
 ["RM 20 / 10 kr",{textSymbols:true},[["RM 20",20,"MYR"],["10 kr",10,"SEK"]]],
 ["RM20 / 10kr",{textSymbols:true},[]],
 ["1,234 / 1234 / 0.025",{},[]],
 ["$2,3 / $1.2.3 / $1XYZ / $1_2",{},[]],
 ["-$5 / +$5",{},[]],
 ["€1.234,56",{inputLocale:"de-DE"},[["€1.234,56",1234.56,"EUR"]]],
 ["1 234,56 €",{inputLocale:"fr-FR"},[["1 234,56 €",1234.56,"EUR"]]],
 ["CHF 1’234.56",{inputLocale:"de-CH",detectCodes:true},[["CHF 1’234.56",1234.56,"CHF"]]],
 ["$1",{detectSymbols:false,detectCodes:false},[]]
];
for(const [input,s,expected] of detections)test("detect: "+input+" "+JSON.stringify(s),()=>assert.deepEqual(detect(input,s),expected));
function converted(input,overrides={},rates={rates:{USD:1,JPY:160,EUR:0.8}}){
 const s=APC.settings(overrides),m=APC.detector(s)(input)[0];return APC.convert(m,s,rates);
}
test("default format and precision",()=>assert.equal(converted("$1.0").segments.map(x=>x.text).join(""),"$1.0 (¥160.0)"));
test("manual 0.025 USD",()=>assert.equal(converted("$0.025",{rateMode:"manual",manualRates:"USD=160"}).parts.converted,"4.0"));
test("six digits, fee and tiny unit",()=>assert.equal(converted("$0.0035",{digits:6,fee:3}).parts.converted,"0.576800"));
test("cross rate",()=>assert.equal(converted("€10").value,2000));
test("missing rate",()=>assert.equal(converted("€10",{rateMode:"manual",manualRates:"USD=160"}),null));
test("same currency unchanged",()=>assert.equal(converted("¥100"),null));
test("format custom",()=>assert.equal(converted("$1",{format:"{original} — {converted} {currency}",digits:0}).segments.map(x=>x.text).join(""),"$1 — 160 JPY"));
test("disabled site and subdomains",()=>assert.equal(APC.siteEnabled(APC.settings({sites:"example.com"}),"www.example.com"),false));
test("site override",()=>assert.equal(APC.siteEnabled(APC.settings({sites:"example.com",siteRules:{"www.example.com":true}}),"www.example.com"),true));
test("global off wins",()=>assert.equal(APC.siteEnabled(APC.settings({enabled:false,siteRules:{"example.com":true}}),"example.com"),false));
test("manual values",()=>assert.deepEqual(APC.manual("USD=160\nEUR=170\nFOO=5\nCAD=0\nUSD=x"),{USD:160,EUR:170}));
test("range",()=>assert.equal(APC.settings({digits:99,size:1,fee:-5}).digits,6));
