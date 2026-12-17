"use strict";
const fs=require("node:fs"),path=require("node:path"),{load}=require("cheerio");
const site=path.resolve(process.argv[2]||"_site");
const config=path.join(__dirname,"slide-viewer-data.json");
const viewer=fs.existsSync(config)?JSON.parse(fs.readFileSync(config,"utf8")).decks:null;
const schema=[
  ["n2-01","optics-interface.pptx","介质界面的传播（2026-10-22）",55,59038575],
  ["n2-02","optics-superposition.pptx","光的叠加",43,16022956],
  ["n2-03","optics-interference.pptx","干涉与相干性",101,5705687],
  ["n2-04","optics-geometry-1.pptx","几何光学第 1 讲",52,2709423],
  ["n2-04","optics-geometry-3.pptx","《光学》第 3 份课件",58,17565517],
  ["n2-05","optics-diffraction.pptx","衍射",34,3729603],
  ["n2-05","optics-fresnel.pptx","费涅耳圆孔衍射和圆屏衍射",18,1044376],
];
const privateGroups=[
 ["methods","数学物理方法","已核到方程分类、分离变量、傅里叶变换和级数解的 PDF；正交曲线坐标系仅核到课件名称。"],
 ["atomic","原子物理","已核到碱金属原子、多电子原子、磁场中的原子等课程 PDF。"],
 ["complex","复变函数","有一份课程汇总 PDF。"],
 ["stats","概率论与数理统计","已核到教材；没有已核实的教师原 PPT 可以公开下载。"],
 ["ai","人工智能导论","有合并版课程 PDF；不是可单独下载的 PPTX。"],
 ["linear","线性代数","资料以教材和历年题为主；未找到对应的教师原 PPT。"],
 ["heat","热学","资料以笔记、思维导图为主。后续整理的复习授课 PPT 不是教师原课件。"]
];
const open=name=>load(fs.readFileSync(path.join(site,name),"utf8"));
const write=(name,$)=>fs.writeFileSync(path.join(site,name),$.html());
const navlink=$=>{const a=$('<a class="entry study-materials-link" href="resources.html"></a>').text("课件资料");const anchor=$('.sidebar .nav-label').first();if(anchor.length)anchor.before(a);else $(".sidebar nav").first().prepend(a);};
const home=open("index.html");
const $=open("index.html");
navlink($);
$(".sidebar .entry[aria-current='page']").removeAttr("aria-current");
$(".study-materials-link").attr("aria-current","page");
$("title").text("课件资料 · 课程笔记库");
$(".crumb").html('<a href="index.html">课程笔记</a><span aria-hidden="true">/</span><span>课件资料</span>');
$(".page-header").html('<h1>课件资料</h1><p class="intro">课件与笔记分开放。每份课件都可在同一个网页上下滚动阅读；复习时仍可按原来的课程目录打开笔记。</p>');
const body=$(".article-body").empty().append('<div class="study-panel" data-study-section="overview"><h2 class="study-panel-title">光学 · 7 份原课件</h2><p>'+(viewer?"这 7 份课件已转为静态幻灯片。连续排列在长页里，可上下滚动，也可以跳到指定页或放大一张；动画和内嵌视频不会播放。":"这批课件正在转为站内阅读版，不提供原 PPT 下载。")+'光学第二讲的 PDF 不在这批公开资料内。</p></div>');
const list=$('<section class="home-card" id="optics"><h2></h2></section>');list.find("h2").text(viewer?"按对应章节阅读":"已整理的原课件");
for(const [slug,name,title,pages] of schema){
 const stem=name.slice(0,-5);
 const row=$('<div class="study-resource-row"></div>').attr("id",stem);
 const main=$('<div></div>').append($('<strong></strong>').text(title)).append($('<span class="study-resource-meta"></span>').text(pages+" 页 · "+(viewer?"可连续阅读":"阅读版待上线")));
 const links=$('<div class="study-resource-actions"></div>');
 if(viewer){
  if(!(viewer[stem]?.pages===pages)||!fs.existsSync(path.join(site,"slide-assets",stem,"001.webp")))throw Error("Missing verified slides: "+stem);
  links.append($("<a>在线阅读</a>").attr("href","slides-"+stem+".html"));
 }
 links.append($("<a>读对应笔记</a>").attr("href",slug+".html"));
 row.append(main,links);list.append(row);
}
body.append(list);
const unavailable=$('<section class="home-card" id="private-sources"><h2>其他学科 · 资料状态</h2><p>未确认可公开的原件不会挂在本站。下列是已核对到的来源，不是公开下载链接。</p></section>');
for(const [id,subject,description] of privateGroups)unavailable.append($('<div class="study-resource-row"></div>').attr("id",id).append($('<div></div>').append($("<strong></strong>").text(subject)).append($('<span class="study-resource-meta"></span>').text(description))));
body.append(unavailable);
$(".outline").html('<strong>本页目录</strong><nav><a href="#optics">光学公开课件</a><a href="#private-sources">其他学科资料状态</a></nav>');
$(".note-footer").html('<a href="index.html">返回课程笔记总览</a>');
write("resources.html",$);
navlink(home);home(".study-home").after('<p class="study-resources-entry"><a href="resources.html">打开课件资料 →</a> 独立查看已公开的课件，不影响笔记阅读。</p>');
write("index.html",home);
const refs=JSON.parse(fs.readFileSync(path.join(site,"search.json"),"utf8"));
for(const note of refs){
 if(!/^[a-z0-9-]+\.html$/.test(note.path))continue;
 const h=open(note.path);navlink(h);
 let optical=schema.filter(row=>row[0]+".html"===note.path);
 if(optical.length){
  const link=h('<a>本章原课件</a>').attr("href","resources.html#"+optical[0][1].slice(0,-5));
  h(".study-version").append(link);
 }
 write(note.path,h);
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(viewer){
 for(const [note,name,title,pages] of schema){
  const stem=name.slice(0,-5), data=viewer[stem], label=escape(title);
  const slideList=Array.from({length:pages},(_,i)=>{
   const n=i+1, img=String(n).padStart(3,"0");
   return `<figure class="slide-canvas" id="p-${n}" data-slide-page="${n}"><img class="slide-picture" src="slide-assets/${stem}/${img}.webp" width="${data.width}" height="${data.height}" loading="${n===1?"eager":"lazy"}" decoding="async" alt="${label}，第 ${n} 页幻灯片"><figcaption class="page-caption"><span>第 ${n} 页</span><button type="button" data-enlarge="${n}" aria-label="放大第 ${n} 页" hidden>放大</button></figcaption></figure>`;
  }).join("\n");
  const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${label} · 课件阅读</title><link rel="stylesheet" href="slide-reader.css?v=continuous"><script src="slide-reader.js?v=continuous" defer></script></head>
<body><main class="reader" data-slide-reader>
<header class="slide-head"><div><h1>${label}</h1><p>光学 · 共 ${pages} 页 · 向下滚动连续阅读</p></div><nav class="slide-links" aria-label="返回入口"><a href="resources.html#${stem}">返回课件资料</a><a href="${note}.html">阅读对应笔记</a></nav></header>
<div class="toolbar" aria-label="阅读位置">
<span data-counter>第 1 / ${pages} 页</span>
<form class="jump-form"><label for="page">页码</label><input id="page" type="number" min="1" max="${pages}" step="1" inputmode="numeric" placeholder="1" aria-label="输入页码" required><button type="submit">跳到</button></form>
</div>
<section class="slide-pages" aria-label="全部幻灯片">${slideList}</section>
<dialog class="slide-dialog" aria-label="放大幻灯片"><header><strong data-dialog-title></strong><form method="dialog"><button type="submit">关闭</button></form></header><div class="dialog-canvas" tabindex="0" aria-label="放大的幻灯片，可横向和纵向滚动"><img alt=""></div></dialog>
<p class="reader-note">已到课件末尾 · 共 ${pages} 页。此阅读版保留静态画面，不播放原动画与视频。</p>
</main></body></html>`;
  fs.writeFileSync(path.join(site,"slides-"+stem+".html"),html);
 }
 for(const n of ["slide-reader.js","slide-reader.css"])fs.copyFileSync(path.join(__dirname,n),path.join(site,n));
}
console.log("Indexed 7 optics decks independently from course notes, online reader="+!!viewer+".");
