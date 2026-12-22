"use strict";
const fs=require("node:fs"),path=require("node:path");
const katex=require("katex");
const files=["cards.txt",...fs.readdirSync(__dirname).filter(n=>/^cards-.+\.txt$/.test(n)).sort()];
const target=path.resolve(process.argv[2]||"_site");
if(!fs.existsSync(path.join(target,"index.html")))throw Error("Baseline course archive not found");
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const math=(x,d=false)=>katex.renderToString(x,{displayMode:d,throwOnError:true,strict:"ignore",trust:false,output:"htmlAndMathml",maxExpand:1300,maxSize:45});
const inline=s=>s.split(/(\$[^$\n]+\$)/).map(x=>x.startsWith("$")&&x.endsWith("$")?math(x.slice(1,-1)):esc(x)).join("");
const eq={heat:"热传导方程",wave:"波动方程",stable:"稳定场",series:"级数解法",methods:"数学物理方法",optics:"光学",atomic:"原子物理",complex:"复变函数",stats:"概率统计",ai:"人工智能",linear:"线性代数",thermo:"热学"};
const areas={finite:"有限区间",whole:"全直线",bounded:"有界区域",ode:"常微分方程",sample:"统计模型",classification:"方程分类与定解",neumann:"导数型边界",geometry:"曲线坐标与分离变量",interface:"介质界面",superposition:"光的叠加",interference:"干涉与相干性",imaging:"几何成像",diffraction:"衍射",polarization:"偏振态",alkali:"碱金属与电子自旋","multi-electron":"多电子原子",magnetic:"磁场与塞曼效应",xray:"第 8 章 · X 射线",nucleus:"第 10 章 · 原子核",analytic:"解析与初等函数",integrals:"复积分",series:"级数展开",residues:"留数与奇点",systems:"线性方程组",determinants:"行列式","vector-spaces":"向量组与基",matrices:"矩阵运算",diagonalization:"特征值与相似",quadratic:"二次型","first-law":"第一定律与过程",cycles:"热机循环",entropy:"熵变与平衡",statistics:"分子统计",probability:"概率模型",random:"随机变量与分布",inference:"估计与置信区间",tests:"零假设检验",anova:"方差分析",simulation:"统计计算与随机过程",search:"人工智能基础与搜索",ml:"机器学习",deep:"深度学习",nlp:"NLP 与大模型",evaluate:"评估指标与考试案例",regression:"回归",process:"随机过程",data:"数据表示"};
const order=["数学物理方法","光学","原子物理","复变函数","概率论与数理统计","人工智能导论","线性代数","热学"];
const subjectsFor={heat:order[0],wave:order[0],stable:order[0],series:order[0],methods:order[0],optics:order[1],atomic:order[2],complex:order[3],stats:order[4],ai:order[5],linear:order[6],thermo:order[7]};
const subject=c=>subjectsFor[c.type];
const areaLabel=c=>areas[c.area]||c.area;
const borders={zero:"零值边界",nonzero:"非零值边界",none:"不需端点边界",na:"不适用"};
const sources={zero:"无源项",source:"有源项",na:"不适用"};
const cards=[];
for(const line of files.map(f=>fs.readFileSync(path.join(__dirname,f),"utf8")).join("\n").split(/\r?\n/)){
 if(!line.trim())continue;
 if(line.startsWith(":: ")){const [id,type,area,bc,src,title]=line.slice(3).split(" | ");if(!/^[a-z0-9-]+$/.test(id)||cards.some(r=>r.id===id)||!eq[type]||!/^[a-z0-9-]+$/.test(area)||!borders[bc]||!sources[src]||!title)throw Error("Bad header: "+line);cards.push({id,type,area,bc,src,title,step:[]});continue;}
 const m=line.match(/^([a-z]+): (.+)$/);if(!m||!cards.length)throw Error("Bad line: "+line);
 const [,key,val]=m,c=cards.at(-1);
 if(key==="step")c.step.push(val);else c[key]=val;
}
if(!cards.length)throw Error("No exam workflows found");
for(const c of cards){
 for(const key of ["match","setup","formula","problem","answer","trap","note","tags"])if(!c[key])throw Error("Missing "+key+" for "+c.id);
 if(c.step.length<3||!c.note.match(/^\.\.\/(?:n[1-8]-\d\d|atomic-xray|atomic-nucleus|optics-polarization)\.html$/)||!fs.existsSync(path.join(target,c.note.slice(3))))throw Error("Missing learning source or steps: "+c.id);
}
function card(c,i){
 const label=c.area==="finite"||c.area==="bounded"?[eq[c.type],areaLabel(c),borders[c.bc],sources[c.src]]:[subject(c),areaLabel(c)];
 return '<article class="flow-card" data-id="'+c.id+'" id="'+c.id+'"'+' hidden'+' aria-labelledby="'+c.id+'-title"><header class="card-head"><div class="tags">'+label.map(t=>'<span>'+esc(t)+'</span>').join("")+'</div><h2 id="'+c.id+'-title">'+esc(c.title)+'</h2><p>'+inline(c.match)+'</p></header><div class="card-body"><section><h3>先识别题目</h3><p>'+inline(c.setup)+'</p></section><section><h3>按这三步做</h3><ol class="steps">'+c.step.map(s=>'<li>'+inline(s)+'</li>').join("")+'</ol></section><section><h3>考场上可直接写的式子</h3><div class="formula" role="region" aria-label="关键公式，可以横向滚动" tabindex="0">'+math(c.formula,true)+'</div></section><section><h3>练一道</h3><p>'+inline(c.problem)+'</p><details><summary>查看答案和关键一步</summary><p>'+inline(c.answer)+'</p></details></section><aside class="pitfall"><strong>别踩这个坑</strong><p>'+inline(c.trap)+'</p></aside><a class="note-link" href="'+c.note+'">回课程原笔记，查看完整推导</a></div></article>';
}
const options=(mapping)=>Object.entries(mapping).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join("");
function matrix(type,label){
 return '<tr><th scope="row">'+label+'</th><td><a href="#'+type+'-zero">齐次模态<span>直接分离</span></a></td><td><a href="#'+type+'-source">受迫模态<span>先投影源项</span></a></td><td><a href="#'+type+'-boundary">先齐次化<span>修正初值</span></a></td><td><a href="#'+type+'-both">两步合起来<span>先改边界，再投影</span></a></td></tr>';
}
const short={
 "heat-zero":"热传导 · 零边界、无源","heat-source":"热传导 · 零边界、有源","heat-boundary":"热传导 · 非零边界、无源","heat-both":"热传导 · 非零边界、有源",
 "wave-zero":"波动 · 固定端、无外力","wave-source":"波动 · 固定端、有外力","wave-boundary":"波动 · 非零端点、无外力","wave-both":"波动 · 非零端点、有外力",
 "laplace-rectangle":"Laplace 方程 · 矩形稳定场","poisson-rectangle":"Poisson 方程 · 矩形稳定场","heat-fourier":"傅里叶变换 · 全直线热传导","wave-fourier":"傅里叶变换 · 全直线波动",
 "legendre-series":"幂级数 · 勒让德递推","test-mean":"零假设检验 · 单样本均值","two-way-anova":"双因素方差分析 · 交互作用"
};


const book='<span class="nav-mark" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="12" height="14" rx="2"/><path d="M8 3v14m3-8h2.5m-2.5 3h2.5"/></svg></span>';
const doc='<svg class="doc-icon" aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h7l3 3v11H5zm7 0v4h3M8 10h4m-4 3h4"/></svg>';
const searchIcon='<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="4.7"/><path d="m12 12 4 4"/></svg>';
const allById=new Map(cards.map(c=>[c.id,c]));
const picked=new Set();
const leaf=(id,label)=>{
 const c=allById.get(id);if(!c||picked.has(id))throw Error("Invalid or duplicate directory leaf: "+id);
 picked.add(id);
 const accessible=label?(short[id]||c.title)+"，"+label:short[id]||c.title;
 return '<li><a class="tree-item" data-card="'+id+'" href="#'+id+'" aria-label="'+esc(accessible)+'">'+doc+'<span>'+esc(label||short[id]||c.title)+'</span></a></li>';
};
const treeBranch=(title,children,{id="",open=false,subjectCount=""}={})=>
 '<details class="tree-branch'+(subjectCount!==""?' subject':'')+'"'+(id?' data-branch="'+id+'"':'')+(open?' open':'')+'><summary><span>'+esc(title)+'</span>'+(subjectCount!==""?'<span class="subject-count">'+subjectCount+'</span>':'')+'</summary><div class="tree-children">'+children+'</div></details>';
const leaves=(rows)=>'<ul class="tree-leaves">'+rows.map(([id,label])=>leaf(id,label)).join("")+'</ul>';
const forms=(caseType)=>["heat","wave"].map(kind=>{
 const ids=caseType==="homogeneous"?[kind+"-zero",kind+"-boundary"]:[kind+"-source",kind+"-both"];
 const form=kind==="heat"?"热传导方程":"波动方程";
 return treeBranch(form,leaves([[ids[0],"齐次边界（端点为零）"],[ids[1],"非齐次边界（端点非零）"]]),{id:caseType+"-"+kind});
}).join("");
const finite=treeBranch("有限区间初边值问题",
 treeBranch("齐次方程（无源项）",forms("homogeneous"),{id:"homogeneous"})+
 treeBranch("非齐次方程（有源项）",forms("inhomogeneous"),{id:"inhomogeneous"}),{id:"finite",open:true});
const shortExtra={"heat-neumann":"绝热端 · 余弦模态","laplace-disk":"Laplace 方程 · 圆内稳定场","heat-fourier-source":"热传导 · 有源卷积","pde-pick":"从题面判断模型","pde-discriminant":"二阶 PDE 判别式","spherical-axisymmetric":"球坐标轴对称场","cylindrical-helmholtz":"柱坐标 Helmholtz 方程"};
Object.assign(short,shortExtra);
const mathGroup=(title,ids,branch)=>{const subset=ids.filter(id=>allById.has(id));return subset.length?treeBranch(title,leaves(subset.map(id=>[id,""])),{id:branch}):"";};
const fixedMath=
 mathGroup("方程分类与定解",["pde-pick","pde-discriminant"],"classification")+
 finite+
 mathGroup("其他边界条件",["heat-neumann"],"neumann")+
 treeBranch("稳定场",leaves([["laplace-rectangle","Laplace 方程 · 矩形"],["poisson-rectangle","Poisson 方程 · 矩形"],...(allById.has("laplace-disk")?[["laplace-disk","Laplace 方程 · 圆盘"]]:[])]),{id:"steady"})+
 treeBranch("全直线问题 · 傅里叶变换",leaves([["heat-fourier","热传导 · 无源"],["wave-fourier","波动 · 无外力"],...(allById.has("heat-fourier-source")?[["heat-fourier-source","热传导 · 有源"]]:[])]),{id:"fourier"})+
 mathGroup("球坐标与柱坐标",["spherical-axisymmetric","cylindrical-helmholtz"],"geometry")+
 treeBranch("常微分方程 · 级数法",leaves([["legendre-series","勒让德方程的递推"]]),{id:"series"});
const extraMath=new Map();
for(const c of cards.filter(c=>subject(c)===order[0]&&!picked.has(c.id))){
 if(!extraMath.has(c.area))extraMath.set(c.area,[]);
 extraMath.get(c.area).push([c.id,short[c.id]||c.title]);
}
const maths=treeBranch(order[0],fixedMath+[...extraMath].map(([k,r])=>treeBranch(areas[k]||k,leaves(r),{id:"more-"+k})).join(""),
 {id:"math",open:true,subjectCount:cards.filter(c=>subject(c)===order[0]).length});
const keys=["math","optics","atomic","complex","stats","ai","linear","thermo"];
const topicOrder={optics:["interface","superposition","interference","imaging","diffraction","polarization"],atomic:["alkali","multi-electron","magnetic","xray","nucleus"],complex:["analytic","integrals","series","residues"],stats:["probability","random","inference","tests","anova","regression","simulation","process"],ai:["data","search","ml","evaluate","deep","nlp"],linear:["systems","determinants","vector-spaces","matrices","diagonalization","quadratic"],thermo:["first-law","cycles","entropy","statistics"]};
const other=order.slice(1).map((name,i)=>{
 const byTopic=new Map();
 for(const c of cards.filter(x=>subject(x)===name)){
   const key=c.id==="test-mean"?"tests":c.id==="two-way-anova"?"anova":c.area;
   if(!byTopic.has(key))byTopic.set(key,[]);
   byTopic.get(key).push([c.id,short[c.id]||c.title]);
 }
 if(!byTopic.size)return "";
 const groupOrder=topicOrder[keys[i+1]]||[];
 const rank=k=>groupOrder.includes(k)?groupOrder.indexOf(k):999;
 const listed=[...byTopic].sort(([a],[b])=>rank(a)-rank(b));
 return treeBranch(name,listed.map(([key,r])=>treeBranch(areas[key]||key,leaves(r),{id:keys[i+1]+"-"+key})).join(""),{id:keys[i+1],subjectCount:[...byTopic.values()].flat().length});
}).join("");
const navigation=maths+other;
const nSubjects=new Set(cards.map(subject)).size;
if(picked.size!==cards.length)throw Error("Every card must appear once in the directory; missing "+cards.filter(c=>!picked.has(c.id)).map(x=>x.id).join(","));
const html='<!doctype html>'+
'<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>解题流程库 · 课程笔记</title><meta name="description" content="按学科浏览题型解题步骤、例题、易错点，也可按条件搜索。"><link rel="stylesheet" href="../equations.css"><link rel="stylesheet" href="flow.css"><script src="flow.js" defer></script></head><body data-view="directory">'+
'<a class="skip" href="#content">跳到主要内容</a><aside id="directory" class="directory" aria-label="按学科浏览"><a class="directory-brand" href="#directory" data-directory>'+book+'解题流程库</a><button type="button" class="directory-tool" data-search>'+searchIcon+'搜索题型<kbd>Ctrl / ⌘ K</kbd></button><a class="directory-tool back-notes" href="../">返回课程笔记库</a><div class="section-label">科目与题型</div><nav aria-label="科目与题型">'+navigation+'</nav></aside>'+
'<header class="top"><div class="top-inner"><nav aria-label="主导航"><a href="../">课程笔记库</a><span aria-hidden="true">/</span><a href="#directory" data-directory>解题流程库</a><span class="crumb-current" id="crumb-current" hidden></span></nav><button type="button" class="text-button top-search" data-search aria-label="搜索题型">'+searchIcon+'<span>搜索</span></button></div></header>'+
'<main id="content" class="wrap"><header id="library-home" class="library-home"><p class="eyebrow">课程笔记 · 解题流程</p><h1>解题流程库</h1><p>先选科目，再按条件逐层打开。只有选中具体题型后，才显示对应的解法和例题。</p><div class="summary-tags"><span>'+nSubjects+' 个科目</span><span>'+cards.length+' 种题型</span></div><div class="study-tip"><strong>从「边界」和「源项」分开判断</strong><p>如果你正在复习有限区间的波动和热传导，可以先看四种情况的并排对照。</p><button type="button" class="text-button" data-compare>打开有限区间对照表</button></div></header>'+
'<div id="reading" class="reading" hidden><nav class="read-tools" aria-label="题型操作"><button type="button" class="text-button" data-directory>返回题型目录</button><button type="button" class="text-button" data-compare>有限区间对照</button></nav><div id="card-slot">'+cards.map(card).join("")+'</div></div>'+
'<footer class="foot"><span>题型与例题为复习示范，不是考试范围承诺。</span><a href="../">回课程笔记库</a></footer></main>'+
'<dialog id="search-dialog" aria-label="搜索题型"><div class="dialog-head"><h2>搜索题型</h2><button type="button" class="text-button" data-close="search-dialog">关闭</button></div><div class="lookup"><div class="search-row"><label for="q">用题目条件搜索</label><input type="search" id="q" autocomplete="off" placeholder="例：热方程 两端非零 有热源"><button type="button" id="reset" class="secondary">清空</button></div><details class="more-filters"><summary>按方程和条件筛选</summary><div class="filters"><label>科目<select id="subject"><option value="">全部科目</option>'+options(Object.fromEntries(order.map(x=>[x,x])))+'</select></label><label>题型<select id="equation"><option value="">全部题型</option>'+options(Object.fromEntries(Object.entries(eq).filter(([k])=>cards.some(c=>c.type===k))))+'</select></label><label>定义域或专题<select id="domain"><option value="">不限制</option>'+options(Object.fromEntries(Object.entries(areas).filter(([k])=>cards.some(c=>c.area===k))))+'</select></label><label>边界<select id="boundary"><option value="">不限制</option>'+options(borders)+'</select></label><label>方程右端<select id="source"><option value="">不限制</option>'+options(sources)+'</select></label></div></details></div><div class="results"><div class="results-head"><strong>搜索结果</strong><span id="count" role="status" aria-live="polite"></span></div><ul id="result-list"></ul></div></dialog>'+
'<dialog id="compare-dialog" aria-label="有限区间对照表"><div class="dialog-head"><h2>有限区间的四种情况</h2><button type="button" class="text-button" data-close="compare-dialog">关闭</button></div><div class="compare"><p>边界是端点上给的函数值，源项是方程右端。先分开判断，再点格子看流程。</p><div class="table-frame" tabindex="0" role="region" aria-label="波动和热传导解法对照"><table><thead><tr><th scope="col">方程</th><th scope="col">边界零<br>源项零</th><th scope="col">边界零<br>有源项</th><th scope="col">边界非零<br>源项零</th><th scope="col">边界非零<br>有源项</th></tr></thead><tbody>'+matrix("heat","热传导")+matrix("wave","波动")+'</tbody></table></div></div></dialog>'+
'<script type="application/json" id="flow-data">'+JSON.stringify(cards.map(c=>({id:c.id,title:c.title,short:short[c.id]||c.title,subject:subject(c),type:c.type,area:c.area,bc:c.bc,src:c.src,search:[c.tags,c.title,eq[c.type],areaLabel(c),borders[c.bc],sources[c.src],c.match].join(" ")}))).replace(/</g,"\\u003c")+'</script></body></html>';
const output=path.join(target,"flows");fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,"index.html"),html);
for(const s of ["flow.css","flow.js"])fs.copyFileSync(path.join(__dirname,s),path.join(output,s));
const htmlFiles=fs.readdirSync(target).filter(f=>f.endsWith(".html"));
let links=0;
for(const name of htmlFiles){
 const f=path.join(target,name),src=fs.readFileSync(f,"utf8");
 const position='<div class="nav-label">学科与章节</div>';
 if(!src.includes(position))continue;if(src.includes('data-tool="flows"')){links++;continue;}
 const sidebar='<a class="entry" data-tool="flows" href="flows/"><svg class="icon" aria-hidden="true"><use href="#doc"/></svg>解题流程库</a>';
 let dest=src.replace(position,sidebar+position);
 if(name==="index.html"){
  const intro=/<p class="intro">[\s\S]*?<\/p>/;
  if(!intro.test(dest))throw Error("Missing homepage intro");
  dest=dest.replace(intro,m=>m+'<div class="callout"><svg class="icon" aria-hidden="true"><use href="#info"/></svg><div><strong><a href="flows/">打开解题流程库</a></strong>按题目里的方程、边界和源项找解法。每个题型都有步骤和折叠例题。</div></div>');
 } else {
  const related=cards.filter(c=>c.note==="../"+name);
  if(related.length){
   const next='<div class="article-body">';
   if(!dest.includes(next))throw Error("Could not link the related workflow for "+name);
   const relatedHtml='<aside class="callout course-flow-links" aria-label="本章解题流程"><svg class="icon" aria-hidden="true"><use href="#info"/></svg><div><strong>本章解题流程</strong>'+related.map(c=>'<a href="flows/#'+c.id+'">'+esc(short[c.id]||c.title)+'</a>').join(' · ')+'</div></aside>';
   dest=dest.replace(next,relatedHtml+next);
  }
 }
 fs.writeFileSync(f,dest);links++;
}
if(links<1)throw Error("No archive navigation links installed");
console.log(cards.length+" reviewed workflow cards; added navigation to "+links+" archive pages");
