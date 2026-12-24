"use strict";
const fs=require("node:fs"),path=require("node:path"),{load}=require("cheerio");
const MarkdownIt=require("markdown-it"),katex=require("katex");
const registerDisplayMath=require("./math-blocks.cjs");
const site=path.resolve(process.argv[2]||"_site");
const data=JSON.parse(fs.readFileSync(path.join(__dirname,"public-lectures.json"),"utf8"));
if(!Array.isArray(data)||!data.length)throw Error("Missing lecture notes");
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const privateMatter=/(https?:\/\/|mailto:|sandbox:|libfile[_-]|feishu\.cn|林宇帆|林笙|\b25326081\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b)/i;
const open=filename=>load(fs.readFileSync(path.join(site,filename),"utf8"));
const write=(filename,$)=>fs.writeFileSync(path.join(site,filename),$.html());
function math(tex,display){return katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:"ignore",trust:false,maxExpand:1500,maxSize:50,output:"htmlAndMathml"});}
function renderer(slug){
 const md=new MarkdownIt({html:false,linkify:false,breaks:false});
 md.inline.ruler.before("escape","lecture_math_inline",(state,silent)=>{
  const p=state.pos,s=state.src;if(s[p]!=="$"||s[p+1]==="$"||!s[p+1]||/\s/.test(s[p+1]))return false;
  let i=p+1;for(;i<state.posMax;i++){if(s[i]==="\n")return false;if(s[i]==="\\"){i++;continue;}if(s[i]==="$")break;}
  if(i>=state.posMax||s[i]!=="$"||s[i+1]==="$"||/\s/.test(s[i-1]))return false;
  if(!silent){const t=state.push("lecture_math_inline","",0);t.content=s.slice(p+1,i);}
  state.pos=i+1;return true;
 });
 registerDisplayMath(md,"lecture_math_block",()=>slug,math);md.renderer.rules.lecture_math_inline=(t,i)=>math(t[i].content,false);
 md.renderer.rules.image=()=>{throw Error("No embedded images in lecture summaries")};
 md.renderer.rules.table_open=()=>'<div class="table-wrap" role="region" aria-label="讲记表格" tabindex="0"><table>';
 md.renderer.rules.table_close=()=>'</table></div>';
 return md;
}
const seen=new Set(),baseIndex="lectures.html", allPages=JSON.parse(fs.readFileSync(path.join(site,"search.json"),"utf8"));
const home=open("index.html"),templatePath=allPages.find(r=>/^n\d-\d\d\.html$/.test(r.path)).path;
const summaryBySubject=new Map(allPages.filter(r=>/^summary-[a-z0-9-]+\.html$/.test(r.path)).map(r=>[r.subject,r.path]));
function pinCourseOverview($){
 for(const group of $(".nav-group").toArray()){const g=$(group),entry=g.children("a.entry").filter((_,a)=>/^summary-[a-z0-9-]+\.html$/.test($(a).attr("href")||"")).first();const head=g.children("summary").first();if(entry.length&&head.length)head.after(entry);}
 for(const n of $(".home-card nav").toArray()){const nav=$(n),entry=nav.children("a").filter((_,a)=>/^summary-[a-z0-9-]+\.html$/.test($(a).attr("href")||"")).first();if(entry.length)nav.prepend(entry);}
}
function navigation($,active=false){
 pinCourseOverview($);
 $(".lecture-notes-link").remove();
 const a=$('<a class="entry lecture-notes-link" href="lectures.html"></a>').text("课堂讲记");
 const resources=$(".study-materials-link").first();if(resources.length)resources.after(a);else $(".sidebar nav").first().prepend(a);
 if(active){$(".sidebar .entry[aria-current='page']").removeAttr("aria-current");a.attr("aria-current","page");}
}
function toc($,heads){
 const m=$(".mobile-toc nav,#outline");m.empty();
 for(const h of heads)m.append($("<a></a>").attr("href","#"+h.id).text(h.title));
}
const index=open("resources.html");navigation(index,true);index("title").text("课堂讲记 · 课程笔记库");
index(".crumb").html('<a href="index.html">课程笔记</a><span aria-hidden="true">/</span><span>课堂讲记</span>');
index(".page-header").html('<h1>课堂讲记</h1><p class="intro">依据课堂讲解按学科知识体系归纳，串联概念、推导、例题与易错点。课堂内容与课件笔记互补；原始录音文稿仅在私人资料库保留。</p>');
const holder=index(".article-body").empty();
const summaries=[];
const notePathMap=new Map();
for(const item of data){
 const {slug,subject,count,body}=item;
 if(!/^[a-z0-9-]+$/.test(slug)||seen.has(slug)||typeof subject!=="string"||!Number.isInteger(count)||count<1||typeof body!=="string"||body.length>50000||privateMatter.test(subject+"\n"+body))throw Error("Invalid public lecture note "+slug);
 seen.add(slug);const md=renderer(slug),tokens=md.parse(body.replace(/^# [^\n]*\n+/,""),{});
 const heads=[];for(let i=0;i<tokens.length;i++){const t=tokens[i];if(t.type!=="heading_open")continue;const id="lecture-"+(heads.length+1);t.attrSet("id",id);heads.push({id,title:tokens[i+1]?.content||"知识主题",level:Number(t.tag.slice(1))});}
 const topics=heads.filter(h=>h.level===2);if(topics.length<1)throw Error("Missing knowledge sections "+slug);
 const page=load(fs.readFileSync(path.join(site,templatePath),"utf8"));navigation(page,true);
 page("title").text(subject+"｜课堂讲记 · 课程笔记库");
 page(".crumb").html('<a href="index.html">课程笔记</a><span aria-hidden="true">/</span><a href="lectures.html">课堂讲记</a><span aria-hidden="true">/</span><span>'+escape(subject)+'</span>');
 page(".page-header h1").text(subject+"｜课堂讲记");page(".page-header .pill").text(subject);page(".page-header .example-label").text("体系化知识笔记");
 page(".page-header .study-version").remove();page(".page-header").append(page('<p class="study-version"><a href="lectures.html">返回课堂讲记目录</a></p>'));
 const old=page(".article-body .mobile-toc").first();const keep=old.length?page.html(old):'<details class="mobile-toc mobile"><summary>本页目录</summary><nav aria-label="本页目录"></nav></details>';
 page(".article-body").html(keep+md.renderer.render(tokens,md.options,{}));toc(page,heads);
 page(".note-footer").html('<a href="lectures.html">返回课堂讲记目录</a> · <a href="index.html">课程笔记总览</a>');
 page("article").toggleClass("optics",subject==="光学");const file="lecture-"+slug+".html";
 const peers=allPages.filter(r=>r.subject===subject||(subject==="概率论与数理统计"&&r.subject==="概率统计"));
 const overview=summaryBySubject.get(subject);if(overview)page(".page-header .study-version").append(page("<a></a>").attr("href",overview).text("全课程总结"));
 if(peers.length){const d=page("<details class='lecture-related'><summary>返回对应精讲笔记</summary></details>");for(const r of peers)d.append(page("<a></a>").attr("href",r.path).text(r.title)).append(" · ");page(".page-header .study-version").append(d);}
 write(file,page);
 summaries.push({subject,count,file,slug,heads:topics});
 notePathMap.set(subject,{file,heads:topics});
 if(subject==="概率论与数理统计")notePathMap.set("概率统计",{file,heads:topics});
}
holder.append(index('<p class="materials-summary"></p>').text(summaries.length+" 门课程 · "+summaries.reduce((a,b)=>a+b.count,0)+" 份课堂材料融合整理"));
for(const s of summaries){
 const card=index('<section class="home-card material-course"></section>').attr("id","course-"+s.slug);card.append(index("<h2></h2>").text(s.subject));const nav=index("<nav></nav>");nav.append(index("<a></a>").attr("href",s.file).text("阅读完整知识笔记"));for(const h of s.heads)nav.append(index("<a></a>").attr("href",s.file+"#"+h.id).text(h.title));card.append(nav);holder.append(card);
}
index(".outline").empty().append("<strong>学科目录</strong>");const outNav=index("<nav></nav>");for(const s of summaries)outNav.append(index("<a></a>").attr("href","#course-"+s.slug).text(s.subject));index(".outline").append(outNav);
index(".note-footer").html('<a href="index.html">返回课程笔记总览</a>');write(baseIndex,index);
navigation(home);home(".lecture-home-entry").remove();const entry=home('<p class="study-resources-entry lecture-home-entry"><a href="lectures.html">打开课堂讲记 →</a> 按学科知识体系查阅课堂讲解、推导与解题方法。</p>');const after=home(".study-resources-entry").last();if(after.length)after.after(entry);else home(".article-body").prepend(entry);write("index.html",home);
const anchors={"n1-01":1,"n1-02":3,"n1-03":1,"n1-05":4,"n1-06":5,"n1-07":5,"n2-01":3,"n2-02":4,"n2-03":5,"n2-04":2,"n2-05":6,"optics-diffraction-advanced":6,"atomic-basics":1,"atomic-energy-radiation":2,"atomic-quantum-basics":3,"n3-01":4,"n3-02":5,"n3-03":6,"atomic-xray":7,"atomic-nucleus":7,"n4-01":1,"n4-02":4,"n5-01":1,"n5-02":4,"n5-03":8,"n5-04":9,"n6-01":1,"n6-02":4,"n6-03":7};
for(const p of ["resources.html",...allPages.flatMap(r=>[r.path,r.path.replace(/\.html$/,"-original.html")])]){
 if(!/^[a-z0-9-]+\.html$/.test(p)||!fs.existsSync(path.join(site,p)))continue;
 const $=open(p);navigation($);
 const record=allPages.find(r=>r.path===p||r.path===p.replace(/-original\.html$/,".html")),dest=record&&notePathMap.get(record.subject);
 if(dest){
  const slug=p.slice(0,-5).replace(/-original$/,""),idx=anchors[slug],h=idx?dest.heads[idx-1]:null;
  const link=$("<a class='lecture-version-link'></a>").attr("href",dest.file+(h?"#"+h.id:"")).text(h?"课堂讲记":"课堂讲记（本课程）").attr("title",h?h.title:"查看该课程的知识归纳");
  $(".lecture-version-link").remove();let row=$(".page-header .study-version").first();
  if(!row.length){row=$('<div class="study-version"></div>');$(".page-header").first().append(row);}
  row.append(link);
 }
 const overview=record&&summaryBySubject.get(record.subject);
 if(overview&&record.path!==overview){let row=$(".page-header .study-version").first();if(!row.length){row=$("<div class='study-version'></div>");$(".page-header").first().append(row);}$(".course-overview-link").remove();row.append($("<a class='course-overview-link'></a>").attr("href",overview).text("全课程总结"));}
 write(p,$);
}
console.log("Classroom note area: "+summaries.length+" courses, "+summaries.reduce((a,b)=>a+b.count,0)+" records. No raw transcripts.");
