"use strict";
(() => {
 const root=document.querySelector("[data-slide-reader]");
 if(!root)return;
 const pages=Array.from(root.querySelectorAll("[data-slide-page]"));
 if(!pages.length)return;
 const bar=root.querySelector(".toolbar"),form=bar.querySelector("form"),field=form.querySelector("input"),counter=bar.querySelector("[data-counter]");
 const dialog=root.querySelector("dialog"),large=dialog.querySelector("img"),caption=dialog.querySelector("[data-dialog-title]");
 function jump(n){
  if(!Number.isInteger(n)||n<1||n>pages.length)return;
  history.replaceState(null,"","#p-"+n);
  pages[n-1].scrollIntoView({block:"start"});
  updateSoon();
 }
 let pending=false;
 function updateSoon(){
  if(pending)return;
  pending=true;requestAnimationFrame(()=>{
   pending=false;
   const remaining=document.documentElement.scrollHeight-(window.scrollY+window.innerHeight);
   if(window.scrollY>0&&remaining<3){counter.textContent="第 "+pages.length+" / "+pages.length+" 页";return;}
   const at=Math.max(15,bar.getBoundingClientRect().bottom+7);
   let lo=0,hi=pages.length-1;
   while(lo<hi){const mid=(lo+hi)>>1;if(pages[mid].getBoundingClientRect().bottom<at)lo=mid+1;else hi=mid;}
   counter.textContent="第 "+(lo+1)+" / "+pages.length+" 页";
  });
 }
 form.addEventListener("submit",e=>{e.preventDefault();if(field.value!=="")jump(Number(field.value));});
 window.addEventListener("scroll",updateSoon,{passive:true});
 window.addEventListener("resize",updateSoon);
 window.addEventListener("hashchange",legacy);
 function legacy(){
  const match=location.hash.match(/^#p=(\d{1,3})$/);
  if(match)requestAnimationFrame(()=>jump(Number(match[1])));
  else updateSoon();
 }
 if(typeof dialog.showModal==="function"){
  root.querySelectorAll("[data-enlarge]").forEach(b=>b.hidden=false);
  root.addEventListener("click",e=>{
   const b=e.target.closest?.("[data-enlarge]");
   if(!b)return;
   const p=pages[Number(b.dataset.enlarge)-1],original=p?.querySelector("img");
   if(!original)return;
   caption.textContent="第 "+b.dataset.enlarge+" / "+pages.length+" 页";
   large.alt=original.alt;large.src=original.getAttribute("src");
   dialog.showModal();
  });
  dialog.addEventListener("close",()=>large.removeAttribute("src"));
 }
 legacy();
})();
