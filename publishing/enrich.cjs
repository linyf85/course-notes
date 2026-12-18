"use strict";
const fs=require("node:fs"),path=require("node:path");
const {load}=require("cheerio");
const MarkdownIt=require("markdown-it"),katex=require("katex");
const site=path.resolve(process.argv[2]||"_site"),from=__dirname;
const index=path.join(site,"search.json");
const records=JSON.parse(fs.readFileSync(index,"utf8"));
const enhancements={};
for(const name of fs.readdirSync(path.join(from,"study")).sort()){
 if(!/^[a-z-]+\.json$/.test(name))throw Error("Unrecognized study file "+name);
 const part=JSON.parse(fs.readFileSync(path.join(from,"study",name),"utf8"));
 for(const [slug,note] of Object.entries(part)){
  if(!/^n[1-8]-\d\d$/.test(slug)||enhancements[slug])throw Error("Invalid or repeated study target "+slug);
  enhancements[slug]=note;
 }
}
const norm=s=>s.normalize("NFKC").replace(/\s/g,"").toLowerCase();
const privateData=/(?:chatgpt\.com|chat\.openai\.com|notion\.(?:so|site|com)|drive\.google\.com|docs\.google\.com|sandbox:|libfile_|x-amz-signature=|x-goog-signature=|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|林宇帆|林笙|\b25326081\b)/i;
let activeSlug="";
const md=new MarkdownIt({html:false,linkify:false,breaks:false});
const math=(tex,display)=>{try{return katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:"ignore",trust:false,maxExpand:1200,maxSize:45,output:"htmlAndMathml"})}catch(e){throw Error(activeSlug+": "+e.message)}};
md.inline.ruler.before("escape","study_inline",(s,silent)=>{
 const p=s.pos,src=s.src;
 if(src[p]!=="$"||src[p+1]==="$"||!src[p+1]||/\s/.test(src[p+1]))return false;
 let i=p+1;
 for(;i<s.posMax;i++){
  if(src[i]==="\n")return false;
  if(src[i]==="\\"){i++;continue;}
  if(src[i]==="$")break;
 }
 if(i>=s.posMax||src[i]!=="$"||/\s/.test(src[i-1]))return false;
 if(!silent)s.push("study_inline","",0).content=src.slice(p+1,i);
 s.pos=i+1;return true;
});
md.block.ruler.before("fence","study_display",(s,start,end,silent)=>{
 const line=n=>s.src.slice(s.bMarks[n]+s.tShift[n],s.eMarks[n]).trim();
 const first=line(start);
 let last=start+1,tex="";
 if(first==="$$"){
  for(;last<end&&line(last)!=="$$";last++);
  if(last>=end)throw Error(activeSlug+": display-math delimiter is not closed");
  tex=s.getLines(start+1,last,s.blkIndent,false).trim();last++;
 }else if(first.startsWith("$$")&&first.endsWith("$$")&&first.length>4){tex=first.slice(2,-2).trim();}
 else return false;
 if(!silent){const token=s.push("study_display","",0);token.block=true;token.content=tex;s.line=last;}
 return true;
},{alt:["paragraph","reference","blockquote","list"]});
md.renderer.rules.study_inline=(t,i)=>math(t[i].content,false);
md.renderer.rules.study_display=(t,i)=>'<div class="math-block" role="region" aria-label="公式，可横向滚动" tabindex="0">'+math(t[i].content,true)+'</div>\n';
md.renderer.rules.table_open=()=>'<div class="table-wrap" role="region" aria-label="学习对照表" tabindex="0"><table>';
md.renderer.rules.table_close=()=>'</table></div>';
md.validateLink=()=>false; // Study additions are self-contained; do not publish unreviewed source URLs.
md.disable("image");
function render(body){
 if(typeof body!=="string"||body.trim().length<50||body.length>15000||privateData.test(body))throw Error(activeSlug+": invalid, short or private study content");
 const html=md.render(body.trim());
 const frag=load(html,{},false);
 frag("h1,h2,h3,h4,h5,h6").each((_,e)=>{e.tagName="h4";e.name="h4";});
 return frag.html();
}
function outline($,id,title,atStart=false){
 for(const e of $(".mobile-toc nav,#outline").toArray()){
  const a=$("<a></a>").attr("href","#"+id).text(title);
  $(e)[atStart?"prepend":"append"](a);
 }
}
function panel($,type,id,title,body){
 const b=$('<section class="study-panel" data-study-section=""></section>').attr("data-study-section",type).attr("id",id);
 const titleTag=(type==="bridge"||type==="correction")?"h4":"h2";
 return b.append($("<"+titleTag+' class="study-panel-title"></'+titleTag+">").text(title)).append(render(body));
}
function headLink($,slug,original){
 const label=original?"原版笔记":"精讲版";
 const href=slug+(original?".html":"-original.html");
 const copy=original?"返回精讲版":"查看原版";
 const tag=$('<div class="study-version"><span class="study-badge"></span><a></a></div>');
 tag.find("span").text(label);tag.find("a").attr("href",href).text(copy);
 $("article .page-header").append(tag);
 $("head").append('<link rel="stylesheet" href="study-enhancements.css">');
}
let notes=0,blocks=0;
for(const [slug,r] of Object.entries(enhancements)){
 activeSlug=slug;
 const file=path.join(site,slug+".html");
 const target=records.find(e=>e.path===slug+".html");
 if(!target||!fs.existsSync(file))throw Error("Unknown archive note "+slug);
 if(!Array.isArray(r.inserts)||r.inserts.length<3||r.inserts.length>12)throw Error(slug+": use 3–12 matched teaching blocks");
 const raw=fs.readFileSync(file,"utf8");
 const old=load(raw), $=load(raw);
 if($(".article-body").length!==1||$(".page-header").length!==1)throw Error("Ambiguous layout: "+slug);
 headLink(old,slug,true);
 old("head").append('<meta name="robots" content="noindex,follow">');
 old("title").text(old("title").text()+"（原版）");
 fs.writeFileSync(path.join(site,slug+"-original.html"),old.html());
 headLink($,slug,false);
 const body=$(".article-body");
 const overview=panel($,"overview","study-first","先把这一章读懂",r.intro);
 const mobile=body.children(".mobile-toc").first();
 if(mobile.length)mobile.after(overview);else body.prepend(overview);
 outline($,"study-first","先把这一章读懂",true);
 const heads=body.find("h2[id],h3[id],h4[id],h5[id]").toArray().filter(x=>/^sec-/.test($(x).attr("id")||""));
 const used=new Set();
 for(const [i,ins] of r.inserts.entries()){
  if(typeof ins.match!=="string"||norm(ins.match).length<3)throw Error(slug+": invalid heading match");
  const exact=heads.filter(e=>norm($(e).text())===norm(ins.match));
  const m=exact.length?exact:heads.filter(e=>norm($(e).text()).includes(norm(ins.match)));
  if(m.length!==1||used.has(m[0]))throw Error(slug+": unmatched, repeated or ambiguous heading: "+ins.match+" ("+m.map(e=>$(e).text()).join("; ")+")");
  used.add(m[0]);
  const h=$(m[0]), tail=h.nextUntil("h2[id],h3[id],h4[id],h5[id]").last();
  const title=ins.title||"换个角度看这一节";
  if(typeof title!=="string"||title.length>110||privateData.test(title))throw Error(slug+": invalid bridge title");
  const item=panel($,ins.correction===true?"correction":"bridge","study-bridge-"+(i+1),title,ins.body);
  (ins.correction===true?h:(tail.length?tail:h)).after(item);blocks++;
 }
 body.append(panel($,"review","study-review","复习自检",r.recap));
 outline($,"study-review","复习自检");
 const origBody=old(".article-body"), rebuilt=body.clone();rebuilt.find('[data-study-section],.mobile-toc a[href="#study-first"],.mobile-toc a[href="#study-review"]').remove();
 if(origBody.html()!==rebuilt.html()){const a=origBody.html(),b=rebuilt.html();let i=0;while(a[i]===b[i]&&i<a.length)i++;throw Error(slug+": original body changed at "+i+" "+JSON.stringify([a.slice(i-40,i+90),b.slice(i-40,i+90)]));}
 const indexed=$("[data-study-section]").toArray().map(e=>{const c=$(e).clone();c.find(".katex-html").remove();return c.text().replace(/\s+/g," ").trim()}).join(" ");
 target.text=target.text+" "+indexed;
 target.headings=[{id:"study-first",title:"先把这一章读懂",level:2},...(target.headings||[]),{id:"study-review",title:"复习自检",level:2}];
 fs.writeFileSync(file,$.html());notes++;
}
const baseline=records.filter(e=>/^n[1-8]-\d\d\.html$/.test(e.path));
if(notes!==baseline.length||notes!==29)throw Error("Expected all 29 baseline notes, received "+notes);
const home=load(fs.readFileSync(path.join(site,"index.html"),"utf8"));
home("head").append('<link rel="stylesheet" href="study-enhancements.css">');
const homeIntro=home('p.intro').first();
if(!homeIntro.length)throw Error("Missing archive introduction");
homeIntro.after('<div class="callout study-home"><strong>全科笔记已加入精讲</strong><p>每篇都有阅读路线、按原章节插入的推导或算例，以及复习自检。原来的公式、图表、章节链接和解题流程都保留；打开笔记即可切回原版。</p></div>');
fs.writeFileSync(path.join(site,"index.html"),home.html());
fs.writeFileSync(index,JSON.stringify(records));
fs.copyFileSync(path.join(from,"study-enhancements.css"),path.join(site,"study-enhancements.css"));
console.log("Enhanced "+notes+" notes with "+blocks+" in-context explanations; original body round-trips exactly.");

// Apply the follow-up review within the original reading edition.
require("./integrate-revisions.cjs")(site);
