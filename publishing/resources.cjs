"use strict";
const fs=require("node:fs"),path=require("node:path"),{load}=require("cheerio");
const site=path.resolve(process.argv[2]||"_site");
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),"utf8"));
const old=read("slide-viewer-data.json").decks, add=read("expanded-slide-data.json").decks, decks={...old,...add,...(fs.existsSync(path.join(__dirname,"atomic-slides.json"))?read("atomic-slides.json").decks:{})};
if(fs.existsSync(path.join(__dirname,"diffraction-2-manifest.json")))Object.assign(decks,read("diffraction-2-manifest.json").decks);
for(const manifest of ["atomic-final-review-manifest.json","optics-sample-explanations-manifest.json"])if(fs.existsSync(path.join(__dirname,manifest)))Object.assign(decks,read(manifest).decks);
const groups=read("courseware-catalog.json");
const open=f=>load(fs.readFileSync(path.join(site,f),"utf8"));
const write=(f,$)=>fs.writeFileSync(path.join(site,f),$.html());
const safeSlug=s=>typeof s==="string"&&/^[a-z][a-z0-9-]{1,60}$/.test(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const digit=n=>String(n).padStart(3,"0");
const linksByNote=new Map(), used=new Set(), slots=new Map(), publicItems=[];
const noteRecords=JSON.parse(fs.readFileSync(path.join(site,"search.json"),"utf8"));
const noteName=new Map(noteRecords.filter(r=>/^[a-z][a-z0-9-]*\.html$/.test(r.path)).map(r=>[r.path.slice(0,-5),r.title]));
const subjectsWithMaterials=new Set();
const orderedSubjects=new Set(["原子物理","光学","数学物理方法"]);
const recordsByPath=new Map(noteRecords.map(r=>[r.path,r]));
const chapterRank=t=>{const m=String(t).match(/^(?:第\s*)?(\d{1,2})([A-Za-z]?)/);return m?Number(m[1])*100+(m[2]?m[2].toUpperCase().charCodeAt(0)-64:0):10000;};
function orderChapterLinks($){
 for(const group of $(".nav-group").toArray()){
  const g=$(group);if(!orderedSubjects.has(g.children("summary").first().text().trim()))continue;
  const links=g.children("a.entry").toArray().filter(a=>recordsByPath.has($(a).attr("href")));
  links.sort((a,b)=>chapterRank(recordsByPath.get($(a).attr("href")).title)-chapterRank(recordsByPath.get($(b).attr("href")).title));
  for(const a of links)g.append(a);
 }
 for(const card of $(".home-card").toArray()){
  const g=$(card);if(!orderedSubjects.has(g.children("h2").first().text().trim()))continue;
  for(const nav of g.children("nav").toArray()){
   const n=$(nav);const links=n.children("a").toArray().filter(a=>recordsByPath.has($(a).attr("href")));
   links.sort((a,b)=>chapterRank(recordsByPath.get($(a).attr("href")).title)-chapterRank(recordsByPath.get($(b).attr("href")).title));for(const a of links)n.append(a);
  }
 }
}

function navLink($){
 const a=$('<a class="entry study-materials-link" href="resources.html"></a>').text("课件资料");
 const anchor=$('.sidebar .nav-label').first();if(anchor.length)anchor.before(a);else $(".sidebar nav").first().prepend(a);
}
function rowLink($,note,short=true){
 if(!noteName.has(note)||!fs.existsSync(path.join(site,note+".html")))throw Error("Invalid linked course note "+note);
 return $("<a></a>").attr("href",note+".html").text(short?"读对应笔记":noteName.get(note));
}
function makeReader(o){
 const {slug,title,note,subject,key,from,to,data,jump}=o,count=to-from+1,label=esc(title);
 const multi=from!==1||to!==data.pages;
 const pdf=`slide-pdfs/${key}.pdf`, nativePDF=fs.existsSync(path.join(site,pdf));
 const slides=Array.from({length:count},(_,i)=>{
   const n=i+1, source=from+i, img=digit(source);
   const [w,h]=data.shapes?.[source]??[data.width,data.height];
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<100||h<100)throw Error("Bad canvas "+key+"/"+img);
   const rel=`slide-assets/${key}/${img}.webp`;
   if(!fs.existsSync(path.join(site,rel)))throw Error("Missing "+rel);
   return `<figure class="slide-canvas" id="p-${n}" data-slide-page="${n}"><img class="slide-picture" src="${rel}${nativePDF?"?v=pdf-20261227":""}" width="${w}" height="${h}" loading="${n===1?"eager":"lazy"}" decoding="async" alt="${label}，第 ${n} 页资料"><figcaption class="page-caption"><span>第 ${n} 页${multi?", 原件第 "+source+" 页":""}</span><button type="button" data-enlarge="${n}" aria-label="放大第 ${n} 页" hidden>放大</button></figcaption></figure>`;
 }).join("\n");
 const shortcuts=(jump??[]).map(([p,name])=>{
   if(!Number.isInteger(p)||p<from||p>to)throw Error("Bad chapter anchor "+slug);
   return `<a href="#p-${p-from+1}">${esc(name)}</a>`;
 }).join("");
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${label} · 课件阅读</title><link rel="stylesheet" href="slide-reader.css?v=library"><script src="slide-reader.js?v=library-end" defer></script></head>
<body><main class="reader" data-slide-reader>
<header class="slide-head"><div><h1>${label}</h1><p>${esc(subject)} · 共 ${count} 页${multi?" · 原件第 "+from+"–"+to+" 页":""} · 向下滚动连续阅读${nativePDF?(["optics-diffraction-2","atomic-final-review","optics-sample-explanations"].includes(key)?" · PDF 导出":" · 原生 PDF 导出"):""}</p></div><nav class="slide-links" aria-label="返回入口"><a href="resources.html#${slug}">返回资料目录</a>${note?`<a href="${note}.html">阅读对应笔记</a>`:""}${nativePDF?`<a href="${pdf}#page=${from}" target="_blank" rel="noopener">打开 PDF 原版</a>`:""}</nav></header>
${shortcuts?'<details class="reading-index"><summary>本资料内容速跳</summary><nav aria-label="课件内容">'+shortcuts+'</nav></details>':""}
<div class="toolbar" aria-label="阅读位置"><span data-counter>第 1 / ${count} 页</span><form class="jump-form"><label for="page">页码</label><input id="page" type="number" min="1" max="${count}" step="1" inputmode="numeric" placeholder="1" aria-label="输入页码" required><button type="submit">跳到</button></form></div>
<section class="slide-pages" aria-label="全部页面">${slides}</section>
<dialog class="slide-dialog" aria-label="放大资料"><header><strong data-dialog-title></strong><form method="dialog"><button type="submit">关闭</button></form></header><div class="dialog-canvas" tabindex="0" aria-label="放大的幻灯片，可横向和纵向滚动"><img alt=""></div></dialog>
<p class="reader-note">已到资料末尾 · 共 ${count} 页。此阅读版保留静态画面，不播放原动画与视频。</p>
</main></body></html>`;
 fs.writeFileSync(path.join(site,"slides-"+slug+".html"),html);
}
function register(dept,item){
 for(const n of [item.note,...(item.more??[])].filter(Boolean)){
  if(!noteName.has(n))throw Error("Unknown course note "+n);
  if(item.slug){
   const prev=linksByNote.get(n)??[];prev.push({dept:dept.id,slug:item.slug});linksByNote.set(n,prev);
  }
 }
 if(!item.slug)return;
 const slug=item.slug,key=item.asset??slug,data=decks[key];
 if(!safeSlug(slug)||!safeSlug(key)||!data||used.has(slug))throw Error("Invalid or duplicate courseware key "+slug);
 used.add(slug);subjectsWithMaterials.add(dept.id);
 const from=item.from??1,to=item.to??data.pages;
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to>data.pages||from>to)throw Error("Bad material page range "+slug);
 const marks=slots.get(key)??new Set();
 if(!item.alias){for(let i=from;i<=to;i++){if(marks.has(i))throw Error("Overlapping ranges in "+key+" page "+i);marks.add(i);}}
 slots.set(key,marks);
 publicItems.push({...item,subject:dept.title,key,from,to,data});
 makeReader(publicItems.at(-1));
}
for(const dept of groups){
 if(!safeSlug(dept.id))throw Error("Bad course id");
 for(const section of dept.groups)for(const item of section.items)register(dept,item);
}
for(const [key,deck] of Object.entries(decks))if(slots.get(key)?.size!==deck.pages)throw Error("Unmapped source slide(s) in "+key);
const dataBySlug=new Map(publicItems.map(i=>[i.slug,i]));
const total=Object.values(decks).reduce((a,d)=>a+d.pages,0);
const home=open("index.html"),$=open("index.html");
$("title").text("课件资料 · 课程笔记库");
navLink($);$(".sidebar .entry[aria-current='page']").removeAttr("aria-current");$(".study-materials-link").attr("aria-current","page");
$(".crumb").html('<a href="index.html">课程笔记</a><span aria-hidden="true">/</span><span>课件资料</span>');
$(".page-header").html('<h1>课件资料</h1><p class="intro">按学科、章节与资料类型查找课件、作业、习题、参考答案和试卷。所有资料在网页中从头滚到尾连续阅读，原笔记和解题流程不受影响。</p>');
const body=$(".article-body").empty(),jump=$('<nav class="materials-jump" aria-label="选择学科"></nav>');
for(const dept of groups)jump.append($("<a></a>").attr("href","#"+dept.id).text(dept.title));
body.append($('<p class="materials-summary"></p>').text(subjectsWithMaterials.size+" 门学科 · "+Object.keys(decks).length+" 份原始资料 · "+total+" 页在线阅读")).append(jump);
for(const dept of groups){
 const region=$('<section class="home-card material-course"></section>').attr("id",dept.id).append($("<h2></h2>").text(dept.title));
 for(const part of dept.groups){
  const sub=$("<section class='material-subgroup'></section>").append($("<h3></h3>").text(part.title));
  for(const item of part.items){
   const d=dataBySlug.get(item.slug);
   const row=$('<div class="study-resource-row"></div>');
   if(d)row.attr("id",d.slug);
   const main=$("<div></div>"),actions=$('<div class="study-resource-actions"></div>');
   const title=d?$("<a></a>").addClass("material-title").attr("href","slides-"+d.slug+".html").text(d.title):$("<strong></strong>").text(item.title);
   main.append(title).append($('<span class="study-resource-meta"></span>').text(d?
    (d.to-d.from+1)+" 页"+(d.from!==1||d.to!==d.data.pages?" · 原件第 "+d.from+"–"+d.to+" 页":"")+" · 连续阅读":
    item.missing));
   if(item.note)actions.append(rowLink($,item.note));
   for(const n of item.more??[])actions.append(rowLink($,n,false).addClass("material-extra-note"));
   row.append(main,actions);sub.append(row);
  }
  region.append(sub);
 }
 body.append(region);
}
const outline=$('<nav aria-label="学科目录"></nav>');
for(const g of groups)outline.append($("<a></a>").attr("href","#"+g.id).text(g.title));
$(".outline").empty().append("<strong>学科目录</strong>").append(outline);
$(".note-footer").html('<a href="index.html">返回课程笔记总览</a>');
write("resources.html",$);
navLink(home);home(".study-home").after('<p class="study-resources-entry"><a href="resources.html">打开课件资料 →</a> 按学科和分类直接阅读课件、练习和试卷，不影响笔记阅读。</p>');
orderChapterLinks(home);write("index.html",home);
for(const note of noteRecords){
 if(!/^[a-z0-9-]+\.html$/.test(note.path))continue;
 const h=open(note.path);navLink(h);orderChapterLinks(h);
 const link=linksByNote.get(note.path.slice(0,-5));
 if(link?.length){
  const where=link.length===1?link[0].slug:link[0].dept;
  const dest=h(".study-version").first(); const linkEl=h('<a>本章课件</a>').attr("href","resources.html#"+where); if(dest.length)dest.append(linkEl); else h(".page-header").first().append(h('<p class="study-version"></p>').append(linkEl));
 }
 write(note.path,h);
}
for(const n of ["slide-reader.js","slide-reader.css"])fs.copyFileSync(path.join(__dirname,n),path.join(site,n));
console.log("Catalogue: "+subjectsWithMaterials.size+" subjects, "+Object.keys(decks).length+" source files, "+publicItems.length+" readers, "+total+" images.");
