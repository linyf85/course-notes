"use strict";
const fs=require("node:fs"), path=require("node:path");
const {load}=require("cheerio");
const MarkdownIt=require("markdown-it");
const katex=require("katex");
const site=path.resolve(process.argv[2]||"_site");
const drafts=path.resolve(process.argv[3]||"updates");
const slugs=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const privateMatter=/(?:https?:\/\/(?:[^/.]+\.)?(?:chatgpt\.com|chat\.openai\.com|notion\.(?:so|site|com)|drive\.google\.com|docs\.google\.com)\b|notion-file-block:|sandbox:|x-amz-signature=|x-goog-signature=|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|林宇帆|林笙|\b25326081\b)/i;
const loadSafe=(f)=>load(fs.readFileSync(f,"utf8"));
const files=fs.existsSync(drafts)?fs.readdirSync(drafts).filter(f=>f.endsWith(".json")).sort():[];
const indexFile=path.join(site,"search.json");
const homeFile=path.join(site,"index.html");
const records=JSON.parse(fs.readFileSync(indexFile,"utf8"));
const entries=[];
const imageNames=new Set();
const duplicate=(t,s)=>records.some(r=>r.title===t&&r.subject===s);
const sectionName=x=>x.replace(/^\s+/,"");
function renderMath(tex,display){return katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:"ignore",trust:false,maxExpand:1500,maxSize:50,output:"htmlAndMathml"});}
function localImage(name,slug){
  if(!/^[a-z0-9-]+\.(?:png|jpe?g|webp)$/i.test(name)||!name.startsWith(slug+"-")) throw new Error("Use a local approved image filename beginning with "+slug+"-");
  const p=path.join(drafts,"assets",name);const st=fs.lstatSync(p);
  if(!st.isFile() || st.size>10_000_000)throw new Error("Image is missing or over the 10 MB limit: "+name);
  const data=fs.readFileSync(p);const ext=name.split(".").at(-1).toLowerCase();
  const png=data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg=data[0]===255&&data[1]===216&&data[2]===255;
  const webp=data.toString("ascii",0,4)==="RIFF"&&data.toString("ascii",8,12)==="WEBP";
  if(ext==="png"&&!png||/jpe?g/.test(ext)&&!jpeg||ext==="webp"&&!webp)throw new Error("Unexpected image format: "+name);
  imageNames.add(name);
  return "img-"+name;
}
function renderer(slug){
 const md=new MarkdownIt({html:false,linkify:false,breaks:false});
 md.inline.ruler.before("escape","course_math_inline",(state,silent)=>{
   const p=state.pos,s=state.src;
   if(s[p]!=="$"||s[p+1]==="$"||!s[p+1]||/\s/.test(s[p+1]))return false;
   let i=p+1;
   for(;i<state.posMax;i++){if(s[i]==="\n")return false;if(s[i]==="\\"){i++;continue;}if(s[i]==="$")break;}
   if(i>=state.posMax||s[i]!=="$"||s[i+1]==="$"||/\s/.test(s[i-1]))return false;
   if(!silent){const t=state.push("course_math_inline","",0);t.content=s.slice(p+1,i);}
   state.pos=i+1;return true;
 });
 md.block.ruler.before("fence","course_math_block",(state,start,end,silent)=>{
   const line=(n)=>state.src.slice(state.bMarks[n]+state.tShift[n],state.eMarks[n]).trim();
   const first=line(start);
   if(!first.startsWith("$$"))return false;
   let i=start+1, str="";
   if(first.length>4&&first.endsWith("$$"))str=first.slice(2,-2);
   else if(first==="$$"){
     for(;i<end&&line(i)!=="$$";i++);
     if(i>=end)throw new Error("Unclosed display formula in "+slug);
     str=state.getLines(start+1,i,state.blkIndent,false);i++;
   } else return false;
   if(silent)return true;
   state.line=i;const t=state.push("course_math_block","",0);t.block=true;t.content=str.trim();return true;
 },{alt:["paragraph","reference","blockquote","list"]});
 md.renderer.rules.course_math_inline=(t,i)=>renderMath(t[i].content,false);
 md.renderer.rules.course_math_block=(t,i)=>'<div class="math-block" role="region" aria-label="公式" tabindex="0">'+renderMath(t[i].content,true)+'</div>\n';
 md.renderer.rules.image=(tokens,i)=>{
   const t=tokens[i];
   const src=localImage(t.attrGet("src"),slug);
   const description=md.utils.escapeHtml(t.content);
   return '<figure><a href="'+src+'" target="_blank" rel="noopener" aria-label="打开大图"><img loading="lazy" decoding="async" src="'+src+'" alt="'+description+'"></a>'+(description?"<figcaption>"+description+"</figcaption>":"")+"</figure>";
 };
 md.renderer.rules.table_open=()=>'<div class="table-wrap" role="region" aria-label="笔记表格" tabindex="0"><table>';
 md.renderer.rules.table_close=()=>'</table></div>';
 return md;
}
function validate(file){
 const slug=file.slice(0,-5);
 if(slug.length>72||!slugs.test(slug)||/^n\d-\d\d$/.test(slug))throw new Error("Invalid new note slug: "+slug);
 if(fs.existsSync(path.join(site,slug+".html")))throw new Error("Cannot overwrite a historical note: "+slug);
 const input=JSON.parse(fs.readFileSync(path.join(drafts,file),"utf8"));
 const {title,subject,body}=input;
 if(![title,subject,body].every(x=>typeof x==="string"&&!!x.trim())||title.length>160||subject.length>48||body.length>800_000)throw new Error("Invalid note fields: "+slug);
 if([title,subject,body].some(x=>privateMatter.test(x)))throw new Error("Private reference detected in "+slug);
 if(duplicate(title,subject))throw new Error("Same title already exists in "+subject+": "+title);
 const md=renderer(slug), tokens=md.parse(body,{});
 const heads=[];
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i];if(t.type!=="heading_open")continue;
  const level=Math.min(6,+t.tag[1]+1), id="sec-"+(heads.length+1);
  t.attrSet("id",id);t.tag="h"+level;
  const close=tokens[i+2];if(close?.type==="heading_close")close.tag=t.tag;
  const htext=(tokens[i+1]?.content??"").replace(/[*_]/g,"").trim();
  heads.push({id,title:htext,level});
 }
 const html=md.renderer.render(tokens,md.options,{});
 const fragment=load(html,{},false);
 fragment(".katex-mathml,.katex-html [aria-hidden='true']").remove();
 const sitePath=slug+".html";
 const record={title,subject,path:sitePath,text:fragment.root().text().replace(/\s+/g," ").trim(),headings:heads};
 records.push(record);
 entries.push({...record,html,slug});
}
for(const file of files)validate(file);
if(!entries.length){console.log("No new course notes; the baseline archive remains unchanged.");process.exit(0);}
const index=loadSafe(homeFile);
const template=records.find(r=>/^n\d-\d\d\.html$/.test(r.path));
if(!template)throw new Error("Missing baseline note for layout");
const shell=path.join(site,template.path);
const documentIcon='<svg class="icon" aria-hidden="true"><use href="#doc"/></svg>';
const externalSubjects=new Map();
function selectorFor($,subject){
 return $(".nav-group").filter((_,el)=>$(el).children("summary").first().text().trim()===subject).first();
}
function buildSide($,active){
 const n=$(".sidebar nav").first();
 if(!n.length)throw new Error("Unable to locate subject sidebar");
 if(active){n.find(".entry").removeAttr("aria-current");n.find(".nav-group").removeAttr("open");}
 for(const e of entries){
  let group=selectorFor($,e.subject);
  if(!group.length){group=$('<details class="nav-group"><summary></summary></details>');group.find("summary").text(e.subject);n.append(group);}
  const a=$('<a class="entry"></a>').attr("href",e.path).append(documentIcon).append($("<span></span>").text(e.title));
  if(active?.path===e.path)a.attr("aria-current","page");
  group.append(a);
 }
 if(active){selectorFor($,active.subject).attr("open","");}
 if(!active){n.find(".nav-group").attr("open","");}
 $(".sidebar small").text(records.length+" 篇最终笔记 · "+new Set(records.map(r=>r.subject)).size+" 个学科");
}
function putOutline($,n){
 const toc=$(".mobile-toc nav,#outline");toc.empty();
 for(const h of n.headings)toc.append($("<a></a>").attr("href","#"+h.id).toggleClass("sub",h.level>2).text(h.title));
 if(!n.headings.length){$(".mobile-toc").remove();$(".outline").remove();}
}
for(const e of entries){
 const $=loadSafe(shell);
 $("title").text(e.title+" · 课程笔记库");$("h1").first().text(e.title);
 $(".crumb .subject").last().text(e.subject);$(".crumb .current").text(e.title);
 $(".page-header .pill").text(e.subject);
 $("article").toggleClass("optics",e.subject==="光学");
 const holder=$(".article-body");
 const oldToc=holder.find(".mobile-toc").first();
 const keep=oldToc.length?$.html(oldToc):'<details class="mobile-toc mobile"><summary>本页目录</summary><nav aria-label="本页目录"></nav></details>';
 holder.html(keep+e.html);putOutline($,e);buildSide($,e);
 fs.writeFileSync(path.join(site,e.path),$.html());
}
for(const r of records.filter(x=>/^n\d-\d\d\.html$/.test(x.path))){
 const dest=path.join(site,r.path);const $=loadSafe(dest);
 const prev=$(".sidebar .entry[aria-current='page']").attr("href");
 buildSide($,{path:r.path,subject:r.subject});
 if(prev)$(".sidebar .entry").filter((_,a)=>$(a).attr("href")===prev).attr("aria-current","page");
 fs.writeFileSync(dest,$.html());
}
buildSide(index,null);
index(".page-header .example-label").text(records.length+" 篇笔记");
for(const e of entries){
 let section=index(".home-card").filter((_,e2)=>index(e2).children("h2").text()===e.subject).first();
 if(!section.length){
   if(!externalSubjects.has(e.subject))externalSubjects.set(e.subject,"new-subject-"+(externalSubjects.size+1));
   const id=externalSubjects.get(e.subject);
   section=index('<section class="home-card"><h2></h2><nav></nav></section>');
   section.find("h2").attr("id",id).text(e.subject);section.find("nav").attr("aria-label",e.subject);
   index(".article-body").append(section);
   index(".mobile-toc nav,#outline").append(index("<a></a>").attr("href","#"+id).text(e.subject));
 }
 section.find("nav").append(index("<a></a>").attr("href",e.path).text(e.title));
}
fs.writeFileSync(homeFile,index.html());
fs.writeFileSync(indexFile,JSON.stringify(records));
for(const name of imageNames)fs.copyFileSync(path.join(drafts,"assets",name),path.join(site,"img-"+name));
console.log("Rendered "+entries.length+" additional note(s), "+imageNames.size+" verified local image(s), "+records.length+" indexed note(s).");
