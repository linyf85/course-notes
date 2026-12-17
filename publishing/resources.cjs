"use strict";
const fs=require("node:fs"),path=require("node:path"),{load}=require("cheerio");
const site=path.resolve(process.argv[2]||"_site");
const base="https://github.com/linyf85/course-notes/releases/download/optics-courseware-v1/";
const live=fs.existsSync(path.join(__dirname,"study-resources-live.json"));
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
$(".page-header").html('<h1>课件资料</h1><p class="intro">课件与笔记分开放。公开原件从这里下载，复习时仍可按原来的课程目录阅读笔记。</p>');
const body=$(".article-body").empty().append('<div class="study-panel" data-study-section="overview"><h2 class="study-panel-title">光学 · 7 份原课件</h2><p>'+(live?"公开副本保留讲义页、插图和公式，移除了联系信息及非正文编辑元数据。":"这批课件正在准备上架，下载入口将在发布验证后开放。")+'光学第二讲的 PDF 不在这批公开资料内。</p></div>');
const list=$('<section class="home-card" id="optics"><h2></h2></section>');list.find("h2").text(live?"按对应章节下载":"已整理的原课件");
for(const [slug,name,title,pages,bytes] of schema){
 const row=$('<div class="study-resource-row"></div>').attr("id",name.replace(/\.pptx$/,""));
 const main=$('<div></div>').append($('<strong></strong>').text(title)).append($('<span class="study-resource-meta"></span>').text("PPTX · "+pages+" 页 · "+(bytes/1048576).toFixed(1)+" MB"));
 const links=$('<div class="study-resource-actions"></div>');
 if(live)links.append($("<a>下载课件</a>").attr("href",base+name));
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
console.log("Indexed 7 optics decks independently from course notes, live="+live+".");
