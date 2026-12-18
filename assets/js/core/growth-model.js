import { ATTRS, IDENTITY, STORY, ASSET, WEAPON, EXTRAS } from "../data/character-fields.js";
import { GROWTH_STAT_KEYS, GROWTH_DEFAULTS } from "../data/growth-defaults.js";
import { total, trained, fmt, hasText, int, labelSkill, myth } from "./character-utils.js";
import { normKey, skillKey } from "./hktrpg-parser.js";


function freshCraft(s){
 const d={name:'',playerName:'',time:'',job:'',age:'',gender:'',location:'',hometown:'',avatar:'',attributes:{},deriveAttributes:{sanity:{current:'',start:'',max:''},hp:{current:'',max:''},mp:{current:'',max:''}},battleAttributes:{db:'',build:'',mov:'',movNote:''},characterStatus:{bodyStates:{},mentalStates:{}},pointValues:{},proSkills:[],skillPoints:[],weapons:Array.from({length:5},()=>Object.fromEntries(Object.keys(WEAPON).map(k=>[k,'']))),stories:Object.fromEntries(Object.keys(STORY).map(k=>[k,''])),assets:Object.fromEntries(Object.keys(ASSET).map(k=>[k,''])),experiencedModules:'',friends:'',skillGroups:{},era:'',isEditable:true};
 for(const [group,rows] of Object.entries(GROWTH_DEFAULTS))d.skillGroups[group]=rows.map(([name,base])=>({name,base:name==='母语:'?s.EDU:name==='闪避'?Math.floor(s.DEX/2):base,job:0,interest:0,growth:0,isProfessional:false}));
 return d;
}
const cloneData=d=>JSON.parse(JSON.stringify(d));
function namedSkillRows(d){
 const rows=[],used=new Set(GROWTH_STAT_KEYS);
 for(const [group,items] of Object.entries(d.skillGroups)){if(!Array.isArray(items))throw Error('原始 JSON 技能组格式异常。');for(const item of items){
  const s={base:int(item.base,item.name+'基础'),job:int(item.job,item.name+'职业',true),interest:int(item.interest,item.name+'兴趣',true),growth:int(item.growth,item.name+'成长',true,true)};let label=labelSkill(item.name,trained(s));if(!label)continue;
  let start=label,i=2;while(used.has(label)||used.has('st'+label))label=start+'_'+i++;used.add(label);used.add('st'+label);rows.push({group,item,name:label,originalName:fmt(item.name),...s});
 }}
 return rows;
}
function matchSkill(label,d,rows){
 let norm=skillKey(label), found=rows.find(r=>skillKey(r.name)===norm);if(found)return found;
 let name=label.replace(/^(.+?)（(.+)）$/,'$1:$2'); // reversible specialization
 if(name===label){const m=label.match(/^(.*?)\((.+)\)$/);if(m)name=m[1]+':'+m[2];}
 let parent=name.split(':')[0],group='other',base=0;
 for(const [g,items] of Object.entries(d.skillGroups)){let empty=items.find(x=>x.name===parent+':'&&parent!==''&&!x.job&&!x.interest&&!x.growth);if(empty&&name.includes(':')){base=int(empty.base,name+'基础');empty.name=name;return {group:g,item:empty,name:label,originalName:name,base,job:0,interest:0,growth:0};}}
 const family={'格斗':['combat',25],'射击':['combat',20],'外语':['social',1],'科学':['knowledge',1],'生存':['tech',5],'技艺':['tech',5],'驾驶':['drive',1],'母语':['social',0]};
 if(name.includes(':')&&family[parent]){[group,base]=family[parent];if(parent==='母语')base=d.attributes.edu||0;}
 if(!Array.isArray(d.skillGroups[group]))d.skillGroups[group]=[];
 const item={name,base,job:0,interest:0,growth:0,isProfessional:false};let blank=group==='other'?d.skillGroups[group].findIndex(x=>x.name===':'&&!x.job&&!x.interest&&!x.growth):-1;
 if(blank>=0)d.skillGroups[group][blank]=item;else d.skillGroups[group].push(item);return {group,item,name:label,originalName:name,base,job:0,interest:0,growth:0};
}
function getPath(obj,path){let t=obj;for(const k of path){if(t==null)return undefined;t=t[k];}return t;}
function setPath(obj,path,value){let t=obj;for(let i=0;i<path.length-1;i++){let k=path[i];if(!t[k]||typeof t[k]!=='object')t[k]=typeof path[i+1]==='number'?[]:{};t=t[k];}t[path[path.length-1]]=value;}
const GROWTH_NOTE_PATHS=[...Object.entries(STORY).map(([k,label])=>({label,path:['stories',k]})),...Object.entries(ASSET).map(([k,label])=>({label,path:['assets',k]})),{label:'经历过的模组',path:['experiencedModules']},{label:'同伴',path:['friends']},{label:'移动力备注',path:['battleAttributes','movNote']}];
function weaponText(w){return Object.entries(WEAPON).filter(([k])=>fmt(w?.[k]).trim()).map(([k,l])=>l+'：'+w[k]).join('\n');}
function writeWeapon(d,index,value,replace=false){
 d.weapons??=[];while(d.weapons.length<=index)d.weapons.push(Object.fromEntries(Object.keys(WEAPON).map(k=>[k,''])));
 let w=d.weapons[index],unclear=[];if(replace)for(const k of Object.keys(WEAPON))w[k]='';if(!value.trim()){for(const k of Object.keys(WEAPON))w[k]='';return;}
 for(const line of value.split('\n')){const m=line.match(/^([^:：]+)[:：]\s*(.*)$/);const key=m&&Object.keys(WEAPON).find(k=>WEAPON[k]===m[1].trim());if(key)w[key]=m[2];else if(line.trim())unclear.push(line);}
 if(unclear.length)w.note=[fmt(w.note),...unclear].filter(Boolean).join('\n');
}
function makeGrowthCard(parsed,source){
 let d=source?cloneData(source):freshCraft(parsed.stats);if(source){if(typeof d.name!=='string'||!d.attributes||!d.deriveAttributes||!d.skillGroups||Array.isArray(d.skillGroups))throw Error('原始 JSON 格式不符合 Cthulhu Craft 角色卡。');if(normKey(d.name)!==normKey(parsed.name))throw Error('原始 JSON 的角色名与 Bot 回复不同，避免误合并，请选择同一调查员的原卡。');}
 let c={growthMode:true,name:parsed.name,identity:{},stats:{},skills:[],notes:[],warnings:[...parsed.warnings],data:d,source:!!source};
 for(const [k,code] of ATTRS)d.attributes[k]=parsed.stats[code];
 d.attributes.luc=parsed.stats['幸运'];
 for(const [k,label] of [['hp','HP'],['mp','MP'],['sanity','SAN']]){d.deriveAttributes[k]??={};d.deriveAttributes[k].current=String(parsed.stats[label]);d.deriveAttributes[k].max=String(parsed.stats[label+'上限']);}
 if('SAN初始' in parsed.stats)d.deriveAttributes.sanity.start=String(parsed.stats['SAN初始']);else if(!fmt(d.deriveAttributes.sanity.start).trim()){d.deriveAttributes.sanity.start=String(parsed.stats.POW);c.warnings.push('Bot 未提供初始 SAN；新建 JSON 暂用 POW，可调整。');}
 d.battleAttributes??={};for(const [k,key] of [['DB','db'],['Build','build'],['MOV','mov']])if(k in parsed.stats)d.battleAttributes[key]=String(parsed.stats[k]);
 d.name=parsed.name;
 c.stats={...parsed.stats};if(!('SAN初始' in c.stats))c.stats['SAN初始']=int(d.deriveAttributes.sanity.start,'初始SAN');
 for(const [k,key] of [['DB','db'],['Build','build'],['MOV','mov']])if(!(k in c.stats)&&fmt(d.battleAttributes[key]).trim())c.stats[k]=k==='DB'?fmt(d.battleAttributes[key]):int(d.battleAttributes[key],k,false,k==='Build');
 const rows=namedSkillRows(d),seen=new Set();
 for(const b of parsed.skills.values()){const row=matchSkill(b.name,d,rows);if(!rows.includes(row))rows.push(row);seen.add(row);row.name=b.name;row.growth=b.value-row.base-row.job-row.interest;row.show=(parsed.rolls.has(skillKey(b.name))||trained(row));}
 for(const row of rows){if(!seen.has(row))row.show=trained(row);c.skills.push(row);}
 const missing=rows.filter(r=>!seen.has(r));if(missing.length)c.warnings.push('Bot 未列出 '+missing.length+' 个技能，'+(source?'保留原 JSON 的数值。':'按模板的基础值补齐。'));
 const extraNotes=[];
 for(const note of parsed.notes){
  const label=normKey(note.label),identity=Object.keys(IDENTITY).find(k=>normKey(IDENTITY[k])===label),target=GROWTH_NOTE_PATHS.find(n=>normKey(n.label)===label);
  const weapon=label.match(/^武器\/?攻击(\d+)$/);
  const knownPath=identity?[identity]:target?.path;
  if(parsed.truncated&&note.label===parsed.lastNote&&knownPath&&source&&fmt(getPath(d,knownPath)).trim()){extraNotes.push({label:'待核对截断片段 · '+note.label,value:note.value});c.warnings.push('已保留原 JSON 的完整「'+note.label+'」，Bot 的截断片段放到其他备注，供你合并。');continue;}
  if(knownPath)setPath(d,knownPath,note.value);
  else if(weapon&&Number(weapon[1])>=1&&Number(weapon[1])<=50)writeWeapon(d,Number(weapon[1])-1,note.value);
  else extraNotes.push({label:note.label,value:note.value});
 }
 for(const k of Object.keys(IDENTITY))c.identity[k]=fmt(d[k]);
 for(const entry of GROWTH_NOTE_PATHS)c.notes.push({...entry,value:fmt(getPath(d,entry.path))});
 for(let i=0;i<Math.max(5,d.weapons?.length||0);i++)c.notes.push({label:'武器／攻击 '+(i+1),weapon:i,value:weaponText(d.weapons?.[i])});
 c.notes.push(...extraNotes.map(n=>({...n,extra:true})));
 if(!source)c.warnings.push('没有原始 JSON：技能总值会用基础值＋成长点重建（职业／兴趣点为 0）；不能还原原来的分配、头像或未复制的内容。');
 return c;
}
function growthCheck(c){
 const problems=[],suggestions=[],m=c.skills.find(s=>skillKey(s.name)==='克苏鲁神话'),cm=m?total(m):null,expected=cm==null?null:99-cm;
 if(cm==null||cm<0||cm>99)problems.push('克苏鲁神话技能须在 0–99 范围内。');
 else if(c.stats['SAN上限']!==expected)problems.push('神话 '+cm+'，理智上限应为 '+expected+'，目前为 '+c.stats['SAN上限']+'。');
 return {cm,expected,problems,suggestions};
}
function growthJSON(c){
 if(!c.name.trim())throw Error('调查员姓名不能为空。');
 let d=cloneData(c.data);d.name=c.name.trim();for(const k of Object.keys(IDENTITY))d[k]=c.identity[k];
 for(const [k,code] of ATTRS)d.attributes[k]=int(c.stats[code],code);
 d.attributes.luc=int(c.stats['幸运'],'幸运');if('luck' in d.attributes)d.attributes.luck=d.attributes.luc;
 for(const [k,label] of [['hp','HP'],['mp','MP'],['sanity','SAN']]){d.deriveAttributes[k].current=String(int(c.stats[label],label));d.deriveAttributes[k].max=String(int(c.stats[label+'上限'],label+'上限'));}
 d.deriveAttributes.sanity.start=String(int(c.stats['SAN初始'],'初始SAN'));
 for(const [k,key] of [['DB','db'],['Build','build'],['MOV','mov']])if(k in c.stats){if(k==='DB'&&!/^[+-]?(?:\d+|\d+[dD]\d+)$/.test(String(c.stats[k]).trim()))throw Error('DB 格式不正确。');d.battleAttributes[key]=String(c.stats[k]);}
 for(const r of c.skills){const index=c.data.skillGroups[r.group].indexOf(r.item);const item=d.skillGroups[r.group][index];if(!item)throw Error('技能映射失败：'+r.name);if(!Number.isInteger(total(r))||total(r)<0||total(r)>9999)throw Error(r.name+'技能总值无效。');item.base=r.base;item.job=r.job;item.interest=r.interest;item.growth=r.growth;}
 const extras=[];for(const n of c.notes){if(n.path)setPath(d,n.path,n.value);else if(n.weapon!=null){if(n.value!==weaponText(c.data.weapons?.[n.weapon]))writeWeapon(d,n.weapon,n.value,true);}else if(n.extra&&n.value.trim())extras.push(n.label+'：'+n.value);}
 if(extras.length)d.stories.desc=[fmt(d.stories.desc),'【其他 HKTRPG 备注】\n'+extras.join('\n\n')].filter(Boolean).join('\n\n');
 return d;
}

export { makeGrowthCard, growthCheck, growthJSON };
