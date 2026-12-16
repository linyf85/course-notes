"use strict";
const cards=JSON.parse(document.getElementById("flow-data").textContent);
const lookup=Object.fromEntries(cards.map(c=>[c.id,c]));
const q=document.getElementById("q"), ids=["equation","domain","boundary","source"];
const fields=ids.map(x=>document.getElementById(x));
const select=document.getElementById("card-select"), count=document.getElementById("count");
const empty=document.getElementById("empty"), slot=document.getElementById("card-slot");
const articles=[...document.querySelectorAll(".flow-card")],rows=[...document.querySelectorAll("[data-result]")];
const filters=["type","area","bc","src"];
const canonical=s=>s.toLowerCase().replace(/[，。；、,;：:？?()（）]/g," ")
 .replace(/lplace|laplace/g,"laplace").replace(/无界(?:情况)?(?:下)?(?:的)?|全空间|整条实轴/g,"全直线")
 .replace(/热(?:传导)?方程/g,"热传导").replace(/波动方程/g,"波动")
 .replace(/边界非齐次|非齐次边界|非零值?边界|两端非零|端点非零|端点不为零/g,"边界非零")
 .replace(/齐次边界|边界齐次|两端为零|端点为零|零值边界/g,"边界零")
 .replace(/(?:没有|无)(?:热源|外力|源项)|源项为零/g,"无源项")
 .replace(/有(?:热源|外力|源项)|方程非齐次/g,"有源项")
 .replace(/显著性检验/g,"假设检验").replace(/\s+/g," ").trim();
const ctext=c=>canonical(c.search+" "+(c.bc==="nonzero"?"边界非零":c.bc==="zero"?"边界零":""));
let current=null;
function results(){
 const words=canonical(q.value).replace(/(有限区间|全直线|有界区域|热传导|波动|边界非零|边界零|有源项|无源项|laplace|poisson)/g," $1 ").split(/\s+/).filter(Boolean);
 const exact={"边界非零":["bc","nonzero"],"边界零":["bc","zero"],"有源项":["src","source"],"无源项":["src","zero"]};
 return cards.filter(c=>fields.every((f,i)=>!f.value||c[filters[i]]===f.value)&&words.every(word=>exact[word]?c[exact[word][0]]===exact[word][1]:ctext(c).includes(word)));
}
function show(active,matching,updateHash=true){
 current=active||null;
 const good=new Set(matching.map(c=>c.id));
 count.textContent=matching.length+" 个题型";
 articles.forEach(x=>{x.hidden=x.dataset.id!==current;});
 rows.forEach(x=>{x.hidden=!good.has(x.dataset.result);const a=x.querySelector("a");if(x.dataset.result===current)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");});
 empty.hidden=!!current;select.replaceChildren();select.disabled=!matching.length;
 for(const c of matching){const o=document.createElement("option");o.value=c.id;o.textContent=c.title;select.append(o);}
 if(current)select.value=current;
 const next=current?"#"+current:location.pathname+location.search;
 if(updateHash&&location.hash!==(current?"#"+current:""))history.replaceState(null,"",next);
}
function update(){const matching=results();show(matching.some(x=>x.id===current)?current:matching[0]?.id,matching);}
function clear(updateNow=true){q.value="";fields.forEach(f=>f.value="");if(updateNow)update();}
function jump(id,scroll=false,push=false){
 if(!lookup[id])return;
 let matching=results();
 if(!matching.some(c=>c.id===id)){clear(false);matching=results();}
 if(push&&location.hash!=="#"+id)history.pushState(null,"","#"+id);
 show(id,matching,!push);
 if(scroll)slot.scrollIntoView({block:"start",behavior:"auto"});
}
for(const f of fields)f.addEventListener("change",update);
q.addEventListener("input",update);q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();if(current)jump(current,true);}});
for(const id of ["reset","empty-reset"])document.getElementById(id).addEventListener("click",()=>{clear();q.focus();});
select.addEventListener("change",()=>jump(select.value,false,true));
document.addEventListener("click",e=>{const a=e.target.closest("a[href^='#']");const id=a?.getAttribute("href").slice(1);if(!id||!lookup[id]||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();jump(id,true,true);});
window.addEventListener("hashchange",()=>{if(lookup[location.hash.slice(1)])jump(location.hash.slice(1));else update();});
window.addEventListener("popstate",()=>{if(lookup[location.hash.slice(1)])jump(location.hash.slice(1));});
if(lookup[location.hash.slice(1)])jump(location.hash.slice(1),true);else{show(cards[0].id,cards,false);}
