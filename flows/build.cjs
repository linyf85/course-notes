"use strict";
const fs=require("node:fs"),path=require("node:path");
const katex=require("katex");
const file=path.join(__dirname,"cards.txt");
const target=path.resolve(process.argv[2]||"_site");
if(!fs.existsSync(path.join(target,"index.html")))throw Error("Baseline course archive not found");
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const math=(x,d=false)=>katex.renderToString(x,{displayMode:d,throwOnError:true,strict:"ignore",trust:false,output:"htmlAndMathml",maxExpand:1300,maxSize:45});
const inline=s=>s.split(/(\$[^$\n]+\$)/).map(x=>x.startsWith("$")&&x.endsWith("$")?math(x.slice(1,-1)):esc(x)).join("");
const eq={heat:"热传导方程",wave:"波动方程",stable:"稳定场",series:"级数解法",stats:"概率统计"};
const areas={finite:"有限区间",whole:"全直线",bounded:"有界区域",ode:"常微分方程",sample:"统计模型"};
const borders={zero:"零值边界",nonzero:"非零值边界",none:"不需端点边界"};
const sources={zero:"无源项",source:"有源项",na:"不适用"};
const cards=[];
for(const line of fs.readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.trim())continue;
 if(line.startsWith(":: ")){const [id,type,area,bc,src,title]=line.slice(3).split(" | ");if(!/^[a-z0-9-]+$/.test(id)||cards.some(r=>r.id===id)||!eq[type]||!areas[area]||!borders[bc]||!sources[src]||!title)throw Error("Bad header: "+line);cards.push({id,type,area,bc,src,title,step:[]});continue;}
 const m=line.match(/^([a-z]+): (.+)$/);if(!m||!cards.length)throw Error("Bad line: "+line);
 const [,key,val]=m,c=cards.at(-1);
 if(key==="step")c.step.push(val);else c[key]=val;
}
if(!cards.length)throw Error("No exam workflows found");
for(const c of cards){
 for(const key of ["match","setup","formula","problem","answer","trap","note","tags"])if(!c[key])throw Error("Missing "+key+" for "+c.id);
 if(c.step.length<3||!c.note.match(/^\.\.\/n[1-8]-\d\d\.html$/)||!fs.existsSync(path.join(target,c.note.slice(3))))throw Error("Missing learning source or steps: "+c.id);
}
function card(c,i){
 const label=c.type==="stats"?[eq[c.type],areas[c.area]]:c.area==="finite"||c.area==="bounded"?[eq[c.type],areas[c.area],borders[c.bc],sources[c.src]]:[eq[c.type],areas[c.area]];
 return '<article class="flow-card" data-id="'+c.id+'" id="'+c.id+'"'+(i?' hidden':'')+' aria-labelledby="'+c.id+'-title"><header class="card-head"><div class="tags">'+label.map(t=>'<span>'+esc(t)+'</span>').join("")+'</div><h2 id="'+c.id+'-title">'+esc(c.title)+'</h2><p>'+inline(c.match)+'</p></header><div class="card-body"><section><h3>先识别题目</h3><p>'+inline(c.setup)+'</p></section><section><h3>按这三步做</h3><ol class="steps">'+c.step.map(s=>'<li>'+inline(s)+'</li>').join("")+'</ol></section><section><h3>考场上可直接写的式子</h3><div class="formula" role="region" aria-label="关键公式，可以横向滚动" tabindex="0">'+math(c.formula,true)+'</div></section><section><h3>练一道</h3><p>'+inline(c.problem)+'</p><details><summary>查看答案和关键一步</summary><p>'+inline(c.answer)+'</p></details></section><aside class="pitfall"><strong>别踩这个坑</strong><p>'+inline(c.trap)+'</p></aside><a class="note-link" href="'+c.note+'">回课程原笔记，查看完整推导</a></div></article>';
}
const options=(mapping)=>Object.entries(mapping).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join("");
function matrix(type,label){
 return '<tr><th scope="row">'+label+'</th><td><a href="#'+type+'-zero">齐次模态<span>直接分离</span></a></td><td><a href="#'+type+'-source">受迫模态<span>先投影源项</span></a></td><td><a href="#'+type+'-boundary">先齐次化<span>修正初值</span></a></td><td><a href="#'+type+'-both">两步合起来<span>先改边界，再投影</span></a></td></tr>';
}
const btns=[["heat-boundary","端点非零"],["wave-source","弦有外力"],["poisson-rectangle","有源稳定场"],["heat-fourier","全直线热传导"],["legendre-series","勒让德递推"],["test-mean","零假设检验"]];
const list=cards.map((c,i)=>'<li data-result="'+c.id+'"><a href="#'+c.id+'"'+(!i?' aria-current="true"':'')+'><span class="item-title">'+esc(c.title)+'</span><small>'+esc(eq[c.type]+' · '+areas[c.area])+'</small></a></li>').join("");
const html='<!doctype html>'+
'<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>解题流程库 · 课程笔记</title><meta name="description" content="按方程、定义域、边界和源项查找期末题型的解题步骤。"><link rel="stylesheet" href="../equations.css"><link rel="stylesheet" href="flow.css"><script src="flow.js" defer></script></head><body>'+
'<a class="skip" href="#content">跳到题型内容</a><header class="top"><div class="top-inner"><nav aria-label="主导航"><a href="../">课程笔记库</a><span aria-hidden="true">/</span><strong aria-current="page">解题流程库</strong></nav><span class="top-tag">考前复习</span></div></header>'+
'<main id="content" class="wrap"><header class="page-title"><p class="label">按条件找题型</p><h1>解题流程库</h1><p>判断题目给了什么条件，再看第一步该做什么。每张卡都有推导入口、最小例题和易错点。</p></header>'+
'<section class="lookup" aria-label="筛选题型"><div class="search-row"><label for="q">用题目条件搜索</label><input type="search" id="q" autocomplete="off" placeholder="例如：全直线 热方程；零假设 检验"><button type="button" id="reset" class="secondary">清空</button></div>'+
'<div class="quick"><span>直接看题型</span>'+btns.map(([id,t])=>'<a href="#'+id+'">'+t+'</a>').join("")+'</div>'+
'<div class="filters"><label>题型<select id="equation"><option value="">全部题型</option>'+options(eq)+'</select></label><label>定义域<select id="domain"><option value="">不限制</option>'+options(areas)+'</select></label><label>边界<select id="boundary"><option value="">不限制</option>'+options(borders)+'</select></label><label>方程右端<select id="source"><option value="">不限制</option>'+options(sources)+'</select></label></div></section>'+
'<details class="compare"><summary aria-label="对照有限区间的四种情况">对照表：有限区间的四种情况</summary><p>边界是给在端点上的条件，源项是方程右边。先把这两件事分开判断。这里的端点条件指 Dirichlet（给函数值）。</p><div class="table-frame" tabindex="0" role="region" aria-label="波动和热传导解法对照"><table><thead><tr><th scope="col">方程</th><th scope="col">边界零<br>源项零</th><th scope="col">边界零<br>有源项</th><th scope="col">边界非零<br>源项零</th><th scope="col">边界非零<br>有源项</th></tr></thead><tbody>'+matrix("heat","热传导")+matrix("wave","波动")+'</tbody></table></div></details>'+
'<div class="body-grid"><aside class="results"><div class="results-head"><strong>题型列表</strong><span id="count" role="status" aria-live="polite">'+cards.length+' 个题型</span></div><label for="card-select" class="mobile-select">切换题型</label><select class="mobile-select" id="card-select" aria-label="切换题型"></select><ul id="result-list">'+list+'</ul></aside><div class="card-slot" id="card-slot">'+cards.map(card).join("")+'<section id="empty" class="empty" hidden><h2>没有符合这些条件的题型</h2><p>可以先减少一个筛选条件，或搜「热传导」「泊松」「零假设」这样的关键词。</p><button id="empty-reset" type="button" class="secondary">清空条件</button></section></div></div>'+
'<footer class="foot"><span>第一版 · 题型与例题为复习示范，不是考试范围承诺</span><a href="../">回课程笔记库</a></footer>'+
'<script type="application/json" id="flow-data">'+JSON.stringify(cards.map(c=>({id:c.id,title:c.title,type:c.type,area:c.area,bc:c.bc,src:c.src,search:[c.tags,c.title,eq[c.type],areas[c.area],borders[c.bc],sources[c.src],c.match].join(" ")}))).replace(/</g,"\\u003c")+'</script></main></body></html>';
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
 }
 fs.writeFileSync(f,dest);links++;
}
if(links<1)throw Error("No archive navigation links installed");
console.log(cards.length+" reviewed workflow cards; added navigation to "+links+" archive pages");
