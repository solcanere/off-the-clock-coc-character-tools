import { ATTRS, IDENTITY, STORY, ASSET, WEAPON, EXTRAS } from "../data/character-fields.js";
import { total, trained, fmt, hasText, int, labelSkill, myth } from "./character-utils.js";


function budgetFrom(d,type){let aliases=type==='job'?['job','occupation','professional','profession','jobPoints','occupationPoints','professionalPoints','jobTotal','jobBudget','occupationBudget','proPoint','职业','职业点数','职业技能点']:['interest','personal','hobby','interestPoints','personalPoints','interestTotal','interestBudget','personalBudget','兴趣','兴趣点数','兴趣技能点'];for(const src of [d.pointValues,d.skillPoints,d.budgets,d.allocatedPoints,d]){if(!src||typeof src!=='object'||Array.isArray(src))continue;for(const key of aliases){if(src===d&&['job','occupation','interest','personal'].includes(key))continue;let v=src[key];if(v&&typeof v==='object')v=v.total??v.allocated??v.budget??v.max;if(v!==''&&v!=null&&/^\d+$/.test(String(v))&&Number(v)<=9999)return Number(v);}}return null;}
function parse(d){
 if(!d||typeof d.name!=='string'||!d.attributes||!d.deriveAttributes||!d.skillGroups||Array.isArray(d.skillGroups))throw Error('未找到 Cthulhu Craft 角色卡所需的 name、attributes、deriveAttributes、skillGroups。');
 const c={name:d.name,identity:{},stats:{},skills:[],notes:[],warnings:[],jobBudget:budgetFrom(d,'job'),interestBudget:budgetFrom(d,'interest')};
 for(const [key,val] of Object.entries(IDENTITY))c.identity[key]=fmt(d[key]);
 for(const [k,code,cn] of ATTRS)c.stats[code]=int(d.attributes[k],cn);
 c.stats['幸运']=int(d.attributes.luc??d.attributes.luck,'幸运');
 for(const [k,code] of [['hp','HP'],['mp','MP'],['sanity','SAN']]){let x=d.deriveAttributes[k];if(!x)throw Error('缺少 '+code);c.stats[code]=int(x.current,code);c.stats[code+'上限']=int(x.max,code+'上限');if(k==='sanity'&&x.start!=null&&x.start!=='')c.stats['SAN初始']=int(x.start,'初始理智');}
 const a=d.battleAttributes||{};if(a.db!=null&&a.db!=='')c.stats.DB=fmt(a.db);if(a.build!=null&&a.build!=='')c.stats.Build=int(a.build,'体格',false,true);if(a.mov!=null&&a.mov!=='')c.stats.MOV=int(a.mov,'移动力');
 const used=new Set(Object.keys(c.stats));let omitted=0;
 for(const group of Object.values(d.skillGroups)){if(!Array.isArray(group))throw Error('技能组格式异常。');for(const s of group){if(!s||typeof s!=='object')throw Error('无效技能记录');let row={originalName:fmt(s.name),base:int(s.base,fmt(s.name)+'基础值'),job:int(s.job,fmt(s.name)+'职业点',true),interest:int(s.interest,fmt(s.name)+'兴趣点',true),growth:int(s.growth,fmt(s.name)+'成长点',true,true)};let name=labelSkill(s.name,trained(row));if(!name){omitted++;continue;}let start=name,i=2;while(used.has(name)||used.has('st'+name))name=start+'_'+i++;if(name!==start)c.warnings.push('重复技能名 '+start+' 已改为 '+name);if(name.includes('未命名'))c.warnings.push(name+' 请核对专业化名称');used.add(name);used.add('st'+name);row.name=name;c.skills.push(row);}}
 if(omitted)c.warnings.push('省略 '+omitted+' 项未命名且未加点的专业化占位技能。');
 const m=myth(c);if(m&&total(m)>0&&total(m)<=99&&c.stats['SAN上限']===99){c.stats['SAN上限']=99-total(m);c.fix='导入时已自动修正：理智上限 99 → '+c.stats['SAN上限']+'（99 − 神话 '+total(m)+'）。当前理智保持原值。';}
 const add=(label,value)=>{if(hasText(value)||typeof value==='number')c.notes.push({label,value:fmt(value)});};
 function walk(v,label,mapping={}){if(v==null)return;if(typeof v==='string'||typeof v==='number'){add(label,v);return;}if(Array.isArray(v)){v.forEach((x,i)=>walk(x,label+' '+(i+1),mapping));return;}if(typeof v==='object')for(const [k,x] of Object.entries(v))walk(x,label?label+' · '+(mapping[k]||k):(mapping[k]||k),mapping);}
 for(const [k,v] of Object.entries(d.stories||{}))walk(v,STORY[k]||k);
 for(const [k,v] of Object.entries(d.assets||{}))walk(v,ASSET[k]||k);
 (Array.isArray(d.weapons)?d.weapons:[]).forEach((w,i)=>{let t=Object.entries(w||{}).filter(([k,v])=>hasText(v)||typeof v==='number').map(([k,v])=>(WEAPON[k]||k)+'：'+v).join('\n');if(t)add('武器／攻击 '+(i+1),t);});
 for(const [k,v] of Object.entries(d.characterStatus||{}))walk(v,EXTRAS[k]||k);
 for(const [k,v] of Object.entries(d.battleAttributes||{}))if(!['db','build','mov'].includes(k))walk(v,EXTRAS[k]||k);
 const known=new Set(['name','avatar','attributes','deriveAttributes','battleAttributes','skillGroups','stories','assets','weapons','characterStatus','pointValues','skillPoints','proSkills','isEditable','budgets','allocatedPoints',...Object.keys(IDENTITY)]);
 for(const [k,v] of Object.entries(d))if(!known.has(k))walk(v,EXTRAS[k]||k);
 // Preserve textual metadata within the known structures, excluding fields already represented as stats/skills.
 for(const [k,v] of Object.entries(d.attributes))if(![...ATTRS.map(a=>a[0]),'luc','luck'].includes(k))walk(v,'属性 · '+k);
 for(const [k,v] of Object.entries(d.deriveAttributes))for(const [sub,val] of Object.entries(v||{}))if(!['current','max','start'].includes(sub))walk(val,'派生属性 · '+k+' · '+sub);
 for(const key of ['pointValues','skillPoints','proSkills'])if(d[key]&&Object.keys(d[key]).length)walk(d[key],key);
 for(const group of Object.values(d.skillGroups))for(const s of group)for(const [k,v] of Object.entries(s))if(!['name','base','job','interest','growth','isProfessional'].includes(k))walk(v,fmt(s.name)+' · '+k);
 return c;
}

function check(c){
 const problems=[],suggestions=[],job=c.skills.reduce((n,s)=>n+s.job,0),interest=c.skills.reduce((n,s)=>n+s.interest,0),m=myth(c),cm=m?total(m):null,expected=cm==null?null:99-cm;
 if(c.jobBudget==null)problems.push('尚未确认职业点数预算；请查看职业公式并填写。');else if(job!==c.jobBudget)problems.push('职业点数'+(job>c.jobBudget?'超出':'剩余')+' '+Math.abs(job-c.jobBudget)+' 点（已用 '+job+' / '+c.jobBudget+'）。');
 if(c.interestBudget==null)problems.push('尚未确认兴趣预算。');else if(interest!==c.interestBudget)problems.push('兴趣点数'+(interest>c.interestBudget?'超出':'剩余')+' '+Math.abs(interest-c.interestBudget)+' 点（已用 '+interest+' / '+c.interestBudget+'）。');
 if(cm==null)problems.push('没有找到克苏鲁神话技能，无法核对理智上限。');else if(cm<0||cm>99)problems.push('克苏鲁神话数值超出 0–99。');else if(c.stats['SAN上限']!==expected)problems.push('理智上限应为 '+expected+'，目前为 '+c.stats['SAN上限']+'。');
 for(const k of ['HP','MP','SAN'])if(c.stats[k]>c.stats[k+'上限'])problems.push(k+' 当前值超过上限。');
 for(const s of c.skills){if(s.job<0||s.interest<0||s.base<0||total(s)<0)problems.push(s.name+' 存在负数点值，请核对。');if(total(s)>99)suggestions.push(s.name+' 超过 99，请核对房规或成长。');}
 if(!c.name.trim())problems.push('角色姓名不能为空。');
 return {job,interest,cm,expected,problems,suggestions};
}

export { parse, check };
