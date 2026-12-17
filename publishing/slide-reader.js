"use strict";
(() => {
 const root=document.querySelector("[data-slide-reader]");
 if(!root)return;
 const img=root.querySelector(".slide-picture"),wrap=root.querySelector(".slide-canvas"),form=root.querySelector("form"),field=form.querySelector("input"),counter=root.querySelector("[data-counter]"),error=root.querySelector("[data-slide-error]");
 const previous=root.querySelector("[data-prev]"),next=root.querySelector("[data-next]"),zoom=root.querySelector("[data-zoom]");
 const count=Number(root.dataset.pages), deck=root.dataset.deck, title=root.dataset.title;
 let total=Number.isInteger(count)&&count>0&&count<400?count:1;
 const path=n=>"slide-assets/"+deck+"/"+String(n).padStart(3,"0")+".webp";
 const bounded=n=>Number.isFinite(n)?Math.max(1,Math.min(total,Math.trunc(n))):1;
 const fromHash=()=>{const m=location.hash.match(/^#p=(\d{1,3})$/);return m?bounded(Number(m[1])):1};
 let current=fromHash(),large=false;
 function zoomTo(value){
  large=value;wrap.classList.toggle("is-zoomed",large);zoom.setAttribute("aria-pressed",String(large));
  zoom.textContent=large?"恢复大小":"放大阅读";if(!large)wrap.scrollLeft=wrap.scrollTop=0;
 }
 function show(request,keepHash=false){
  current=bounded(request);const src=path(current);
  if(img.getAttribute("src")!==src){error.hidden=true;img.setAttribute("src",src);}
  img.alt=title+"，第 "+current+" 页幻灯片";
  field.value=String(current);counter.textContent="第 "+current+" / "+total+" 页";
  previous.disabled=current===1;next.disabled=current===total;
  if(!keepHash)history.replaceState(null,"","#p="+current);
  if(large)wrap.scrollLeft=wrap.scrollTop=0;
  if(current<total)new Image().src=path(current+1);
 }
 img.addEventListener("error",()=>{error.hidden=false});
 img.addEventListener("load",()=>{error.hidden=true});
 previous.addEventListener("click",()=>show(current-1));
 next.addEventListener("click",()=>show(current+1));
 form.addEventListener("submit",e=>{e.preventDefault();if(field.value)show(Number(field.value));else field.value=String(current)});
 zoom.addEventListener("click",()=>zoomTo(!large));
 window.addEventListener("hashchange",()=>show(fromHash(),true));
 document.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target?.closest?.("input,select,textarea,[contenteditable]"))return;
  if(e.key==="ArrowLeft"){e.preventDefault();show(current-1);}
  if(e.key==="ArrowRight"){e.preventDefault();show(current+1);}
  if(e.key==="Escape")zoomTo(false);
 });
 show(current,true);
})();
