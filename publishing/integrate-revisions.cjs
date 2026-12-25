"use strict";
const fs=require('node:fs'), path=require('node:path'), {load}=require('cheerio');
const {teacherGroups,statsHTML}=require('./thematic-revisions.cjs');
const numbered={
 'methods-classification':['n1-03','1–7:2|8–24:11|25–50:25|51–67:39|68–97:43|98–102:67'],
 'methods-separation':['n1-02','1–10:4|11–16:8|17–22:14|23–33:20|34–49:27|50–59:39|60–72:45|73–75:58|76–79:55'],
 'methods-fourier':['n1-04','1–20:2|21–24:17|25–30:20|31–40:26|41–60:43|61–79:52|80–89:59'],
 'methods-forced':['n1-05','1–24:3|25–54:11|55–69:23|70–94:24|95–108:35'],
 'methods-orthogonal':['n1-06','1–9:2|10–17:9|18–19:15|20–27:19|28–30:28|31–36:33|37–42:42|43–54:40|55–60:49|61–63:54'],
 'methods-series':['n1-07','1–3:3|4–6:5|7–13:10|14–19:15|20–30:39|31–49:21|50–54:27|55–58:31|59–64:49|65–68:32|69–76:35|77–93:44'],
 'optics-interface':['n2-01','1–11:5|12–22:21|23–29:42|30–36:49|37–44:64|45–51:71|52–55:79'],
 'optics-superposition':['n2-02','1–11:2|12–24:10|25–27:23|28–34:29|35–40:37|41–43:48'],
 'optics-interference':['n2-03','1–15:1|16–39:7|40–45:58|46–50:20|51–54:23|55–59:35|60–62:53|63–76:46|77–88:65|89–91:53|92–101:70'],
 'optics-geometry-1':['n2-04','1–6:2|7–20:10|21–29:20|30–40:29|41–52:39'],
 'optics-geometry-2':['n2-04','1–15:40|16–24:44|25–34:49|35–47:51|48–64:55'],
 'optics-geometry-3':['n2-04','1–18:59|19–26:69|27–35:73|36–45:76|46–51:81|52–58:91'],
 'optics-diffraction':['n2-05','1–9:2|10–12:8|13–19:16|20–27:19|28–30:29|31–34:32'],
 'optics-fresnel':['n2-05','1–6:38|7–14:42|15–17:48|18:53'],
 'atomic-alkali':['n3-01','1–24:1|25–55:2|56–69:12|70–71:18|72–105:24|106–108:28|109–121:24|122–126:35|127–132:42|133:49|134–136:42|137–148:24|149–151:35|152–162:42'],
 'atomic-multi':['n3-02','1–9:1|10–39:14|40–54:14|55–74:42|75–85:65|86–94:14|95–98:42|99–107:65'],
 'atomic-magnetic-1':['n3-03','1–11:2|12–17:20|18–23:24|24–26:31|27–31:35|32–38:40|39–44:51|45–47:63|48–51:68|52–56:74'],
 'atomic-magnetic-2':['n3-03','1–6:2|7–11:19|12–13:40|14–19:51|20–22:63|23–26:68|27–30:74'],
 'complex-functions-integrals':['n4-01','1–29:3|30–53:28|54–65:41|66–82:n4-02:1|83–92:n4-02:9|93–105:n4-02:10|106–110:n4-02:15'],
 'complex-series-residues':['n4-02','111–113:18|114–121:20|122–137:24|138–141:28|142–150:31|151–163:35|164–172:27|173–177:24|178–185:41|186–191:42|192–194:44|195–198:49|199–228:50|229–231:53|232–234:54|235–255:57'],
 'ai-foundations':['n6-01','1–5:1|6–98:5|99–144:12|145–294:20'],
 'ai-ml':['n6-02','295–326:2|327–378:10|379–434:16'],
 'ai-dl':['n6-03','435–479:2|480–500:2|501–514:2|515–592:16|593–635:28|636–662:38'],
 'ai-nlp':['n6-04','663–718:2|719–766:9']
};
const stats={
 'stats-foundation':['n5-01',[[16,44,1],[45,75,23],[76,105,47],[106,135,56],[136,145,69]]],
 'stats-inference':['n5-02',[[146,165,2],[166,181,18],[182,190,39],[191,196,40],[197,211,41],[212,216,53],[217,225,54],[226,235,55],[236,245,57],[246,255,64],[256,281,67]]],
 'stats-process':['n5-03',[[282,297,2],[298,322,16],[323,337,25],[338,351,39],[352,371,55],[372,389,65]]],
 'stats-appendix':['n5-04',[[390,443,2]]]
};
const notable={
 'methods-separation:73':'原例勘误：绝热杆保留第四余弦模',
 'methods-series:50':'证明与原例：正交性、模平方和勒让德展开',
 'methods-series:59':'定理、误差与算例：高斯–勒让德求积',
 'methods-forced:25':'原课件推导：非齐次波动和逐模常数变易',
 'methods-fourier:21':'课件定义：正、逆变换都用对称归一化',
 'methods-orthogonal:20':'逐步求梯度、散度与拉普拉斯算符',
 'atomic-magnetic-1:45':'镉谱例题：九条允许跃迁，三种频移',
 'atomic-magnetic-2:20':'补看原图：镉跃迁的能级与偏振',
 'ai-dl:480':'原手写推导：反向传播的前传、误差和链式求导',
 'complex-series-residues:199':'围线计算：大、小弧估计、主值和原题'
};
const open=new Set(['methods-separation:73','methods-series:50','methods-series:59','methods-fourier:21','atomic-magnetic-1:45','ai-dl:480']);
const handoffs={
 'n1-02':[[58,'58', '课件第74–75页的初温为 sin²(2πx/l)，所以只含常数模与第四余弦模。以下以原题推导为准。']],
 'n1-04':[[17,null,'本课件采用对称归一化：正、逆变换的系数都是 1/√(2π)。旧笔记使用的是另一套自洽约定，不能与下列课件公式混算。普通卷积与归一化卷积也必须分开。']],
 'n2-04':[[36,null,'牛顿公式有两套方向约定。原课件沿同一光轴取有向坐标，所以 x₁x₂=−f²；下文若用分别朝物侧和像侧为正的距离，则写成 xx′=f²。'],[53,null,'矩阵式 B=L/n 是两参考面都在空气中的空气—玻璃—空气等效板，且采用 (y,θ)。如果两参考面都在玻璃内部，同一变量下自由传播给 B=L。']],
 'n3-01':[[28,'28','按量子角动量点积，同一例 l=1、s=1/2 时，j=3/2 对应 65.9°，j=1/2 对应 144.7°；原图的 35.3°是三角形内角，不是两矢量夹角。'],[49,'49','2S₁/₂ 与 2P₁/₂ 的兰姆位移按 1058 MHz 换算约 0.0353 cm⁻¹，不能与课件同时出现的 0.033 cm⁻¹ 当成精确等式。']],
 'n3-03':[[63,'63-67','镉例下能级 J=1，上能级 J=2，只能在各自允许的 M 上逐条枚举；原笔记的表以这里的九支枚举为准。']],
 'n5-02':[[39,'39','教材比例区间由得分不等式反解，是 Wilson 区间；旧式是 Wald 近似，不是此处教材算例的算法。'],[53,'53','本节原题用功效曲线同时指定第一、二类错误来选样本量；置信区间半宽是另一个设计问题。']]
};
module.exports=function integrate(site){
 const read=f=>load(fs.readFileSync(path.join(site,f),'utf8'));
 const write=(f,$)=>fs.writeFileSync(path.join(site,f),typeof $==='function'?$.html():$);
 const index='search.json', rec=JSON.parse(fs.readFileSync(path.join(site,index),'utf8'));
 const specs={...numbered,...stats}, revisions=new Set(Object.keys(specs).map(k=>'revised-'+k+'.html'));
 const present=rec.filter(r=>revisions.has(r.path)); if(!present.length)return;
 if(present.length!==revisions.size)throw Error('Incomplete integrated revision inputs: '+present.length);
 const targets=new Map(), moved=new Map();let teacher=0;
 const get=key=>{if(!/^n[1-6]-\d\d$/.test(key))throw Error(key);if(!targets.has(key))targets.set(key,read(key+'.html'));return targets.get(key);};
 const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 function panel(k,sec,html,tag,title,isOpen){
  const $=get(k), h=$('#sec-'+sec);
  if(h.length!==1)throw Error('Cannot match '+k+'#sec-'+sec);
  const ids=$(html).find('[id]').toArray().map(e=>e.attribs.id);
  // Attach immediately within the matched textbook section, retaining its heading and old deep link.
  const el=$('<details class="study-panel integrated-proof" data-study-section="bridge"><summary class="study-panel-title"></summary><div class="integrated-content"></div></details>').attr('id',tag);
  if(isOpen)el.attr('open','');el.find('summary').text(title);el.find('.integrated-content').html(html);
  h.after(el);return ids;
 }
 function split($,isTeacher){
  const kids=$('.article-body').children().toArray().filter(e=>!$(e).hasClass('mobile-toc'));
  const parts=[]; let r=null;
  for(const n of kids){
   const t=$(n).text().trim(), m=isTeacher?t.match(/^第 (\d+) 页｜/):null;
   if(/^h[2-6]$/.test(n.name)&&(m||!isTeacher)){
    r={title:t,p:m?+m[1]:0,html:'',old:$(n).attr('id')};parts.push(r);
   }
   if(r)r.html+=$.html(n);
  }
  return parts;
 }
 function clean(s,key,oldId){
  const $=load(s,{},false);$('h1,h2,h3,h4,h5,h6').first().attr('id','integrated-'+key+'-'+oldId).attr('class','integrated-subheading').each((_,e)=>{e.name='h4';e.tagName='h4'});
  return $.html();
 }
 for(const [key,[dest, rules]] of Object.entries(numbered)){
  const $=read('revised-'+key+'.html'),parts=split($,true), covered=new Set();
  if(!parts.length)throw Error('No pages in '+key);
  let first;
  for(const rule of rules.split('|')){
   const [range,q,v]=rule.split(':'),[a,b=a]=range.split('–').map(Number);const target=v?q:dest,sec=v||q;
   const chosen=parts.filter(x=>x.p>=a&&x.p<=b);
   if(chosen.length!==b-a+1)throw Error(key+': wrong range '+range+' '+chosen.length);
   const tag='proof-'+key+'-'+a;
   for(const x of chosen){if(covered.has(x.p))throw Error(key+' duplicate '+x.p);covered.add(x.p);}
   const grouped=teacherGroups(key,chosen);
   panel(target,sec,grouped.html,tag,notable[key+':'+a]||grouped.label,open.has(key+':'+a));
   if(!first)first=target+'.html#'+tag;
  }
  if(covered.size!==parts.length)throw Error(key+' missing pages '+parts.filter(x=>!covered.has(x.p)).map(x=>x.p));
  teacher+=covered.size;moved.set('revised-'+key+'.html',first);
 }
 if(teacher!==2335)throw Error('Unexpected physical page count '+teacher);
 for(const [key,[target, rules]] of Object.entries(stats)){
  const $=read('revised-'+key+'.html'),parts=split($,false), bins=new Map();let sec=rules[0][2];
  for(const x of parts){
   const m=x.title.match(/^(?:PDF\s*第?\s*|pp?\s*)?(\d{2,3})(?:\s*[–—、，：页（/]|$)/i);
   const printed=x.title.match(/^书\s*(\d{2,3})/);
   const n=m?+m[1]:printed?+printed[1]+15:0;
   const bin=rules.find(([a,b])=>n>=a&&n<=b);
   if(bin)sec=bin[2];
   if(!bins.has(sec))bins.set(sec,[]);
   bins.get(sec).push(x);
  }
  let first;
  for(const [id,chunks] of bins){
   const tag='proof-'+key+'-'+id;
   panel(target,id,statsHTML(key,chunks,clean),tag,'知识专题：教材原例、完整步骤与校勘',false);
   if(!first)first=target+'.html#'+tag;
  }
  moved.set('revised-'+key+'.html',first);
 }
 for(const [target,eds] of Object.entries(handoffs)){
  const $=get(target);
  for(const [sec,replace,text] of eds){
   const h=$('#sec-'+sec);
   if(!h.length)throw Error(target+' missing correction section '+sec);
   if(replace){
    const nums=replace.split('-').map(Number),stop=(nums[1]||nums[0])+1;
    const range=h.nextUntil('#sec-'+stop);
    // Original headings and their anchors remain available; only superseded prose is collapsed.
    range.filter((_,x)=>!$(x).is('.integrated-proof, figure, [id^=sec-]') && !$(x).closest('.integrated-proof').length).each((i,x)=>{
      const e=$(x); if(e.is('[data-study-section]'))return;
      // Remove contradicted old material from the default body; it remains in the Original tab.
      e.remove();
    });
   }
   h.after($('<section class="study-panel" data-study-section="correction"><h4 class="study-panel-title">以本段校勘为准</h4><p></p></section>').find('p').text(text).end());
  }
 }
 // Hide the older internally consistent but differently scaled formulas, instead of silently
 // presenting them under the newer convention. They still have their own original-version link.
 const ff=get('n1-04');
 for(const sec of [17,35,38,52,59,71]){
  const h=ff('#sec-'+sec);
  const body=h.nextUntil('h2[id],h3[id],h4[id],h5[id]').filter((_,e)=>!ff(e).is('.integrated-proof, [data-study-section="correction"], figure'));
  if(body.length){
   const alt=ff('<details class="study-panel integrated-older"><summary>旧版的另一套归一化写法，仅供对照</summary></details>');
   h.after(alt);alt.append(body);
  }
 }
 // The original edition remains accessible through its existing explicit button, not as parallel corrected entries.
 function prune($){
  $('a[href]').each((_,e)=>{const v=($(e).attr('href')||'').replace(/^\.\//,'').split('#')[0];if(revisions.has(v))$(e).remove();});
  $('.home-card').each((_,e)=>{if(!$(e).find('nav a').length){const h=$(e).find('h2').attr('id');if(h)$('.mobile-toc a,#outline a').filter((_,a)=>$(a).attr('href')==='#'+h).remove();$(e).remove();}});
  $('.sidebar details.nav-group').each((_,e)=>{if(!$(e).find('a.entry').length)$(e).remove();});
 }
 const kept=rec.filter(x=>!revisions.has(x.path));
 const newIndex=new Map(kept.map(x=>[x.path,x]));
 const style='<style>.integrated-proof{margin:.8rem 0 1rem}.integrated-proof summary{cursor:pointer}.integrated-proof[open] summary{margin-bottom:1rem}.integrated-proof .integrated-content{min-width:0;overflow-wrap:anywhere}.integrated-subheading{font-size:1.02rem;margin:1.5rem 0 .45rem}.integrated-proof pre{overflow-x:auto}.thematic-unit+.thematic-unit{margin-top:2rem;border-top:1px solid var(--line,#ddd);padding-top:1rem}.thematic-bridge{border-left:3px solid #5288ab;padding-left:.85rem;color:inherit;font-weight:500}.thematic-sources{font-size:.82rem;margin-top:.9rem;opacity:.86}.thematic-sources nav{display:flex;gap:.5rem;flex-wrap:wrap}.thematic-reference{font-size:.8rem;opacity:.72}.source-anchor{display:block;scroll-margin-top:5rem}.integrated-proof .math-block{max-width:100%;overflow-x:auto}</style>';
 const names=['index.html',...kept.filter(r=>typeof r.path==='string'&&/^[a-z0-9-]+\.html$/.test(r.path)).map(r=>r.path)];
 names.push(...fs.readdirSync(site).filter(f=>/^n[1-8]-[0-9]{2}-original\.html$/.test(f)));
 for(const f of new Set(names)){
  const candidate=path.join(site,f);if(!fs.existsSync(candidate))continue;
  const $=targets.get(f.replace(/\.html$/,''))||read(f);
  prune($);$('.sidebar small').text(kept.length+' 篇笔记 · '+new Set(kept.map(r=>r.subject)).size+' 个学科');
  if(f==='index.html'){
   $('.page-header .example-label').text(kept.length+' 篇笔记');
   $('.study-home p').first().text('知识概念、推导证明和原例已按主题融入原笔记。课件对应位置仅用于溯源，原版仍可从笔记内打开。');
  }
  if(targets.has(f.replace(/\.html$/,''))){
   $('head').append(style);
   const row=newIndex.get(f);if(row){
    const a=$('.article-body').clone();a.find('.katex-html').remove();
    row.text=a.text().replace(/\s+/g,' ').trim();
   }
  }
  write(f,$);
 }
 for(const [from,to] of moved){
  write(from,'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="'+esc(to.split('#')[0])+'"><meta http-equiv="refresh" content="0;url='+esc(to)+'"><title>已并入原课程笔记</title><p>这部分已并入<a href="'+esc(to)+'">原课程笔记</a>。</p></html>');
 }
 fs.writeFileSync(path.join(site,index),JSON.stringify(kept));
 console.log('Merged '+present.length+' revision inputs, '+teacher+' source pages covered by conceptual topics, into '+targets.size+' original notes without parallel entries.');
};
