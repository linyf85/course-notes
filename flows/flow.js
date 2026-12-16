"use strict";
const cards=JSON.parse(document.getElementById("flow-data").textContent), byId=new Map(cards.map(c=>[c.id,c]));
const get=id=>document.getElementById(id), q=get("q"), fields=["subject","equation","domain","boundary","source"].map(get);
const search=get("search-dialog"), compare=get("compare-dialog"), list=get("result-list");
const articles=[...document.querySelectorAll(".flow-card")], items=[...document.querySelectorAll(".tree-item")];
const heading=get("crumb-current"), reading=get("reading"), home=get("library-home");
const keyFields=["subject","type","area","bc","src"];
const canonical=s=>s.toLowerCase().replace(/[，。；、,;：:？?()（）]/g," ")
 .replace(/lplace|laplace/g,"laplace").replace(/无界(?:情况)?(?:下)?(?:的)?|全空间|整条实轴/g,"全直线")
 .replace(/热(?:传导)?方程/g,"热传导").replace(/波动方程/g,"波动")
 .replace(/边界非齐次|非齐次边界|非零值?边界|两端非零|端点非零|端点不为零/g,"边界非零")
 .replace(/齐次边界|边界齐次|两端为零|端点为零|零值边界/g,"边界零")
 .replace(/(?:没有|无)(?:热源|外力|源项)|源项为零/g,"无源项")
 .replace(/有(?:热源|外力|源项)|方程非齐次/g,"有源项")
 .replace(/显著性检验/g,"假设检验").replace(/\s+/g," ").trim();
const exact={"边界非零":["bc","nonzero"],"边界零":["bc","zero"],"有源项":["src","source"],"无源项":["src","zero"]};
const indexed=cards.map(c=>({...c,norm:canonical(c.search+" "+c.short+" "+c.subject+" "+(c.bc==="nonzero"?"边界非零":c.bc==="zero"?"边界零":""))}));
const queryWords=()=>canonical(q.value).replace(/(有限区间|全直线|有界区域|热传导|波动|边界非零|边界零|有源项|无源项|laplace|poisson)/g," $1 ").split(/\s+/).filter(Boolean);
function results(){
 const words=queryWords();
 const matches=indexed.filter(c=>fields.every((f,i)=>!f.value||c[keyFields[i]]===f.value)&&words.every(w=>exact[w]?c[exact[w][0]]===exact[w][1]:c.norm.includes(w)));
 list.replaceChildren();
 for(const c of matches){
   const li=document.createElement("li"), a=document.createElement("a"), title=document.createElement("span"), sub=document.createElement("small");
   title.className="item-title";title.textContent=c.short;sub.textContent=c.subject;
   a.href="#"+c.id;a.dataset.card=c.id;a.append(title,sub);li.append(a);list.append(li);
 }
 get("count").textContent=matches.length+" 个题型";
 if(!matches.length){
   const li=document.createElement("li");li.className="search-empty";li.textContent="没有符合这些条件的题型。试试减少筛选条件，或从目录选科目。";list.append(li);
 }
}
function render(scroll=false){
 const current=byId.get(location.hash.slice(1));
 document.body.dataset.view=current?"reading":"directory";
 home.hidden=!!current;reading.hidden=!current;heading.hidden=!current;
 heading.textContent=current?"／ "+current.short:"";
 for(const article of articles)article.hidden=article.dataset.id!==current?.id;
 for(const a of items){
   if(a.dataset.card===current?.id){a.setAttribute("aria-current","page");for(let group=a.closest("details");group;group=group.parentElement.closest("details"))group.open=true;}
   else a.removeAttribute("aria-current");
 }
 document.title=current?current.title+" · 解题流程库":"解题流程库 · 课程笔记";
 if(scroll){
   window.scrollTo({top:0,behavior:"auto"});
   if(current){
     const h=get(current.id+"-title");h.tabIndex=-1;h.focus({preventScroll:true});
   }else{
     const dir=get("directory");dir.tabIndex=-1;dir.focus({preventScroll:true});
   }
 }
}
let lastOpener;
function openDialog(el,from){
 lastOpener=from||document.activeElement;
 if(!el.open)el.showModal();
 if(el===search){results();q.focus();}
}
for(const d of [search,compare])d.addEventListener("close",()=>{if(lastOpener?.isConnected&&lastOpener.getClientRects().length)lastOpener.focus();});
function route(id){
 if(search.open)search.close();if(compare.open)compare.close();
 const h=id?"#"+id:"";
 if(location.hash!==h)history.pushState(null,"",h||location.pathname+location.search);
 render(true);
}
document.addEventListener("click",e=>{
 const close=e.target.closest("[data-close]");if(close){get(close.dataset.close).close();return;}
 const searchBtn=e.target.closest("[data-search]");if(searchBtn){openDialog(search,searchBtn);return;}
 const compareBtn=e.target.closest("[data-compare]");if(compareBtn){openDialog(compare,compareBtn);return;}
 const link=e.target.closest("a[href^='#'],button[data-directory]");
 if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(link.hasAttribute("data-directory")){e.preventDefault();route(null);return;}
 const id=link.getAttribute("href")?.slice(1);
 if(!id||!byId.has(id))return;
 e.preventDefault();route(id);
});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();if(compare.open)compare.close();openDialog(search);}});
q.addEventListener("input",results);
q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const first=list.querySelector("a");if(first)route(first.dataset.card);}});
for(const f of fields)f.addEventListener("change",results);
get("reset").addEventListener("click",()=>{q.value="";fields.forEach(f=>f.value="");results();q.focus();});
window.addEventListener("hashchange",()=>render());
window.addEventListener("popstate",()=>render(true));
render();
