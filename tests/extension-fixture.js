/* GPL-3.0-or-later. */
let n=5;
document.getElementById("update").addEventListener("click",()=>{
 n+=2;
 document.getElementById("dynamic").textContent="Dynamic: $"+n.toFixed(2);
});
