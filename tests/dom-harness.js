/* GPL-3.0-or-later. Browser-only regression checks (manual file open). */
(async()=>{
 const $=id=>document.getElementById(id),text=id=>$(id).textContent, mark="[data-apc-jp-price]";
 const log=[], check=(label,actual,expected)=>{const ok=actual===expected;log.push((ok?"PASS ":"FAIL ")+label+(ok?"":" | "+JSON.stringify(actual)+" != "+JSON.stringify(expected)))};
 const wait=()=>new Promise(r=>setTimeout(r,250));
 await wait();
 check("first price",text("price"),"$1.0 (¥160.0)");
 check("multiple",text("multiple"),"部品 $0.025 (¥4.0) / €1.0 (¥175.0)");
 check("model unaffected",text("model"),"muRata GRM1555C1H472JE01D / 1555C");
 check("ISO off",text("iso"),"USD 12.50");
 check("input", $("input").value,"$3");check("textarea",text("textarea"),"$4");check("option",text("select"),"$5");
 check("editor",text("editor"),"$6");check("code",text("code"),"$7");check("button",text("button"),"$8");check("CSS exclusion",text("custom"),"$9");
 check("form initially allowed",text("formprice"),"$2 (¥320.0)");
 $("dynamic").textContent="$0.5";await wait();check("dynamic insertion",text("dynamic"),"$0.5 (¥80.0)");
 window.originalPriceNode.data="$2.5";await wait();check("update on retained Text node",text("price"),"$2.5 (¥400.0)");
 window.originalPriceNode.data="$3.0";await wait();check("second Text update",text("price"),"$3.0 (¥480.0)");
 check("single wrapper", $("price").querySelectorAll(mark).length,1);
 const el=$("price").querySelector(mark);el?.dispatchEvent(new MouseEvent("pointerover",{bubbles:true}));
 check("tooltip visible",document.querySelector("[data-apc-jp-tooltip]")?.style.display,"block");
 changeMockSettings({detectCodes:true,excludeForm:true,digits:2});await wait();
 check("ISO enabled",text("iso"),"USD 12.50 (¥2,000.00)");check("form excluded",text("formprice"),"$2");check("updated precision",text("price"),"$3.0 (¥480.00)");
 $("dynamic").classList.add("sku");await wait();check("dynamic exclusion",text("dynamic"),"$0.5");
 changeMockSettings({enabled:false});await wait();
 check("restored",text("price"),"$3.0");check("all wrappers removed",document.querySelectorAll(mark).length,0);
 changeMockSettings({enabled:true});await wait();check("enable again",text("price"),"$3.0 (¥480.00)");
 $("result").textContent=log.join("\n")+"\n\n"+log.filter(x=>x.startsWith("PASS")).length+"/"+log.length+" passed";
})().catch(e=>document.getElementById("result").textContent=String(e));
