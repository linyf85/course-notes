"use strict";
const fs=require("node:fs"),path=require("node:path"),{load}=require("cheerio");
const mappings=Object.assign({},...["methods","optics","atomic","complex","ai"].map(s=>JSON.parse(fs.readFileSync(path.join(__dirname,"thematic-"+s+".json"),"utf8"))));
const isOriginalSource=/^https:\/\/linyf85\.github\.io\/course-notes\/slides-[a-z0-9-]+\.html(?:#p-\d+)?$/;
function stripChunk(part,key,sourceLinks){
 const $=load(part.html,{},false);
 const first=$("h1,h2,h3,h4,h5,h6").first();
 // Retain original anchor for existing deep links, but not a slide-by-slide heading.
 const anchor=$("<span class='source-anchor' aria-hidden='true'></span>").attr("id","integrated-"+key+"-"+part.old);
 // A few original labels carry typeset formulae not repeated verbatim in their paragraphs.
 // Keep those mathematical labels as inline step prompts, never page titles.
 if(first.find("annotation").length){
   const prompt=$("<p class='thematic-step'><strong></strong></p>");
   const copy=first.clone(); copy.contents().filter((_,e)=>e.type==="text").first().each((_,e)=>{e.data=e.data.replace(/^(?:PDF\s*)?第\s*\d+\s*页[｜：:]\s*/,"");});
   prompt.find("strong").html(copy.html()); first.before(anchor);first.replaceWith(prompt);
 }else first.replaceWith(anchor);
 // Consolidate standalone source citations. Leave inline references, figures and text untouched.
 $("p").each((_,e)=>{
   const p=$(e),a=p.find("a"),hrefs=a.toArray().map(x=>$(x).attr("href"));
   if(!hrefs.length||!hrefs.every(x=>isOriginalSource.test(x||"")))return;
   const remaining=p.clone();remaining.find("a").remove();
   if(remaining.text().replace(/[\s、，,；;：:()（）·|]/g,"")||p.find("img,math,table,code").length)return;
   for(const href of hrefs)if(!sourceLinks.has(href))sourceLinks.set(href,part.title.replace(/^第\s*\d+\s*页｜/,""));
   p.remove();
 });
 return $.html();
}
function groupHTML(key,parts,g){
 const source=new Map();
 const $=load("",{},false);
 const section=$("<section class='thematic-unit'></section>").attr("data-covered-pages",g.start+"-"+g.end);
 section.append($("<h4 class='integrated-subheading'></h4>").text(g.title));
 if(g.intro) section.append($("<p class='thematic-bridge'></p>").text(g.intro));
 const all=parts.map(p=>stripChunk(p,key,source)).join("");
 section.append(all);
 if(source.size){
   const citations=$("<details class='thematic-sources'><summary>原课件对应位置</summary><nav aria-label='原课件对应位置'></nav></details>");
   for(const [href,label] of source){
     const page=href.match(/#p-(\d+)$/)?.[1]||"课件";
     citations.find("nav").append($("<a></a>").attr({href,title:label}).text(page==="课件"?page:"第 "+page+" 页"));
   }
   section.append(citations);
 }
 const result=$.html(section);
 // A content-preservation check: topic regrouping may remove source-title layout, not rendered mathematics.
 const formulas=markup=>{const doc=load(markup,{},false);return doc("annotation").toArray().map(e=>doc(e).text()).sort().join("\u0000");};
 if(formulas(parts.map(p=>p.html).join(""))!==formulas(result))throw Error("Topic regrouping lost mathematical content: "+key+" "+g.start+"–"+g.end);
 return result;
}
function teacherGroups(key,chosen){
 if(!chosen.length)throw Error("Missing topic source "+key);
 const a=chosen[0].p,b=chosen.at(-1).p, groups=(mappings[key]||[]).filter(g=>g.start>=a&&g.end<=b);
 const expected=chosen.map(p=>p.p).join(",");
 const actual=groups.flatMap(g=>Array.from({length:g.end-g.start+1},(_,i)=>g.start+i)).join(",");
 if(actual!==expected)throw Error("Thematic coverage mismatch "+key+" "+a+"–"+b+": "+actual);
 for(const g of groups)if(!g.title||!g.intro||/第\s*\d+\s*页|逐页|^原页讲解$/.test(g.title))throw Error("Invalid thematic title "+key+" "+g.start);
 return {label:groups.map(g=>g.title).length===1?groups[0].title:groups[0].title+"等 "+groups.length+" 个知识专题",html:groups.map(g=>groupHTML(key,chosen.filter(p=>p.p>=g.start&&p.p<=g.end),g)).join("")};
}
const regression=[
 [258,263,"回归模型、最小二乘估计与残差","先明确随机误差与条件均值的地位，再由平方误差最小化得到正规方程；最后用残差估计噪声方差。"],
 [264,267,"斜率检验、参数区间与预测区间","斜率显著性回答线性关系是否有证据，而平均响应区间与个体预测区间分别处理均值不确定性和额外随机误差。"],
 [268,270,"变量变换与非线性外观的回归","变换变量可使模型在参数上保持线性；解释预测时应还原到原单位，并区分模型与图形的线性。"],
 [271,274,"多元线性回归与二次曲线拟合","多个解释变量的正规方程统一为矩阵形式；二次曲线也能按线性参数模型处理，再用检验审查拟合。"],
 [275,276,"回归与方差分析的衔接","归纳模型、条件和推断目标的对应关系，再联系章末练习。"],
 [277,281,"综合练习：辨别设计与回归模型","先根据实验结构识别因素、重复、交互和响应变量，再选择方差分析或回归方法。"]
];
function statsHTML(key,chunks,clean){
 const results=[];let i=0;
 const stripPrefix=/^(?:(?:PDF\s*|pp\s*|书\s*)?(?:第\s*)?\d+(?:\s*[-–—、至与/]\s*(?:书\s*)?\d+)*(?:\s*页)?(?:\s*[（(][^）)]*[）)])?(?:\s*\/\s*书\s*\d+(?:[-–—]\d+)?)?)\s*[｜：:]\s*/;
 while(i<chunks.length){
   const x=chunks[i],num=x.title.match(/^PDF第(\d+)页｜/),g=key==="stats-inference"&&num?regression.find(([a,b])=>+num[1]>=a&&+num[1]<=b):null;
   if(g){
     const [a,b,title,intro]=g,parts=[];
     while(i<chunks.length){
       const y=chunks[i],m=y.title.match(/^PDF第(\d+)页｜/);
       if(!m||+m[1]<a||+m[1]>b)break;
       parts.push({...y,p:+m[1]});i++;
     }
     results.push(groupHTML(key,parts,{start:a,end:b,title,intro}));continue;
   }
   const $=load(clean(x.html,key,x.old),{},false),h=$("h4").first();
   const prefix=x.title.match(stripPrefix);
   if(prefix){
     h.contents().filter((_,e)=>e.type==="text").first().each((_,e)=>{e.data=e.data.replace(stripPrefix,"");});
     h.after($("<p class='thematic-reference'></p>").text("教材定位："+prefix[0].replace(/[｜：:]\s*$/,"")));
   }else if(/逐页|私用|补审|补稿|补写|原页讲解/.test(x.title)){
     const title=x.title.replace(/（[^）]*(?:逐页|补稿|补写|私用|原教材页码锚点)[^）]*）/g,"").replace(/逐页复审补订|逐页核对补稿|实读补稿|原教材核对补写|私有原书补审|教材复核补稿|教材复核补写|重点复核与补稿|教材核对补写|补审|补稿|补写/g,"知识梳理");
     h.text(title);
   }
   results.push($.html());i++;
 }
 return results.join("");
}
const isHistoricalRevision=slug=>slug.startsWith("revised-")&&(Object.hasOwn(mappings,slug.slice(8))||["stats-foundation","stats-inference","stats-process","stats-appendix"].includes(slug.slice(8)));
module.exports={teacherGroups,statsHTML,isHistoricalRevision};
