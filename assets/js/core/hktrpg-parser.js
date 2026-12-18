import { ATTRS } from "../data/character-fields.js";
import { GROWTH_STAT_KEYS, GROWTH_ALIASES } from "../data/growth-defaults.js";
import { int } from "./character-utils.js";


const normKey=s=>String(s??'').normalize('NFKC').replace(/\s+/g,'');
function statKey(s){let k=normKey(s),u=k.toUpperCase();if(GROWTH_ALIASES[k]||GROWTH_ALIASES[u])return GROWTH_ALIASES[k]||GROWTH_ALIASES[u];return GROWTH_STAT_KEYS.includes(u)?u:k;}
function skillKey(s){let k=normKey(s);return GROWTH_ALIASES[k]||k;}
function tidyBot(s){return String(s).replace(/\uFE0F/g,'').replace(/^\*\*|\*\*$/g,'').trim();}
function parseShowall(text){
 if(typeof text!=='string'||!text.trim())throw Error('请先粘贴 .ch showall 的完整回复。');
 if(text.length>500000)throw Error('粘贴内容超过 50 万字符，请确认只复制了角色卡。');
 let name='',stats=Object.create(null),skills=new Map(),rolls=new Set(),notes=[],warnings=[],stateSeen=false,separatorCount=0,lastWasSep=false,section='head',lastNote=null;
 const color=/[🟥🟧🟨🟫🟩🟦🟪⬛⬜]/gu,rollColor=/[🔵🟤🟣🟢🟡🟠🔴⚪⚫]/gu;
 function addState(k,v){
  k=tidyBot(k);v=tidyBot(v);if(/^st.+/i.test(k)&&!GROWTH_STAT_KEYS.includes(statKey(k))){let label=k.slice(2).trim(),n=int(v,label);if(!label)return;const normalized=skillKey(label);if(skills.has(normalized)&&skills.get(normalized).value!==n)warnings.push('重复技能 '+label+'：采用最后出现的数值。');skills.set(normalized,{name:label,value:n});return true;}
  const key=statKey(k);if(!GROWTH_STAT_KEYS.includes(key))return false;
  if(['HP','MP'].includes(key)&&/^[0-9]+\s*\/\s*[0-9]+$/.test(v)){const [cur,max]=v.split('/').map(x=>int(x.trim(),key));stats[key]=cur;stats[key+'上限']=max;}
  else if(key==='DB'){if(!/^[+-]?(?:\d+|\d+[dD]\d+)$/.test(v))throw Error('DB 格式无法识别：'+v);stats[key]=v;}
  else stats[key]=int(v,key,false,key==='Build');
  return true;
 }
 function pairs(line,marker){return line.split(marker).slice(1).map(part=>{let m=part.trim().match(/^([^:：]+)[:：]\s*([\s\S]*)$/);return m?[m[1],m[2]]:null;}).filter(Boolean);}
 for(let raw of text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n')){
  let line=raw.replace(/\uFE0F/g,'').trim();if(!line||/^```(?:\w+)?$/.test(line))continue;
  line=line.replace(/^<@!?\d+>\s*/,'').trim();if(!line||/^@[^\s]+$/.test(line))continue;
  if(/^[-─━—–_＝=]{3,}$/.test(line)){separatorCount++;lastWasSep=true;if(section==='state')section='roll';else if(section==='roll')section='notes';lastNote=null;continue;}
  lastWasSep=false;
  if(/[🟥🟧🟨🟫🟩🟦🟪⬛⬜]/u.test(line)&&section!=='notes'){
   const ps=pairs(line,color);let count=0;for(const [key,value] of ps)if(addState(key,value))count++;if(count){section='state';stateSeen=true;lastNote=null;continue;}
  }
  if(/[🔵🟤🟣🟢🟡🟠🔴⚪⚫]/u.test(line)&&/\bcc\s/i.test(line)&&section!=='notes'){
   for(const [key,value] of pairs(line,rollColor)){const match=value.match(/\{st([^}]+)\}/i);rolls.add(skillKey(match?match[1]:tidyBot(key)));}section='roll';lastNote=null;continue;
  }
  let pair=line.match(/^([^:：]{1,180})[:：]\s*(.*)$/);
  if(!stateSeen&&pair&&addState(pair[1],pair[2])){section='state';stateSeen=true;continue;}
  if(section==='state'&&pair&&addState(pair[1],pair[2]))continue;
  if(section==='head'){if(!name&&!/^@|^\.ch\s/i.test(line))name=tidyBot(line);continue;}
  if(pair&&stateSeen){
   if(/^cc\s/i.test(pair[2])){const match=pair[2].match(/\{st([^}]+)\}/i);rolls.add(skillKey(match?match[1]:tidyBot(pair[1])));section='roll';continue;}
   section='notes';lastNote={label:tidyBot(pair[1]),value:pair[2].trim()};notes.push(lastNote);continue;
  }
  if(section==='notes'&&lastNote)lastNote.value+='\n'+line;
 }
 if(!stateSeen||!skills.size)throw Error('未识别到角色属性和 st 技能字段，请使用 .ch showall，复制 Bot 完整回复。');
 if(!name)throw Error('未识别到调查员姓名，请保留回复开头的角色名。');
 const required=[...ATTRS.map(x=>x[1]),'幸运','HP','MP','SAN','SAN上限'];
 const missing=required.filter(k=>!(k in stats));if(missing.length)throw Error('回复缺少必要属性：'+missing.join('、')+'。请重新复制完整内容。');
 if(!skills.has('克苏鲁神话'))throw Error('回复没有 st克苏鲁神话，无法核对最大 SAN。');
 for(const k of ['HP','MP'])if(!(k+'上限' in stats))throw Error(k+' 缺少当前值 / 上限格式。请复制完整回复。');
 const parts=new Map(),merged=[];
 for(const n of notes){const m=n.label.match(/^(.*?)[（(](\d+)[）)](?:·*)$/);if(m){let base=m[1],i=Number(m[2]);if(!parts.has(base))parts.set(base,{position:merged.length,blocks:new Map()});let p=parts.get(base);p.blocks.set(i,n.value);if(p.position===merged.length)merged.push({label:base,value:'',split:p});}else merged.push({...n});}
 for(const n of merged)if(n.split){let seq=[...n.split.blocks].sort((a,b)=>a[0]-b[0]);if(seq.some(([i],j)=>i!==j+1))warnings.push('备注「'+n.label+'」存在缺失分段，请检查。');n.value=seq.map(x=>x[1]).join('');delete n.split;}
 for(const n of merged)n.value=n.value.replace(/\s+／\s+/g,'\n');
 const truncated=merged.length>0&&/／\s*$/.test(merged[merged.length-1].value);
 if(truncated)warnings.push('最后一项备注疑似截断（以 ／ 结尾）。请检查 Discord 是否还有后续消息，或手动补全。');
 else if(!lastWasSep)warnings.push('未检测到回复末尾分隔符。若 Discord 还有后续消息，请一并复制。');
 if(!merged.length)warnings.push('没有读到角色备注；请确认已复制 .ch showall 的完整回复。');
 return {name,stats,skills,rolls,notes:merged,warnings,truncated,lastNote:truncated?merged[merged.length-1].label:null};
}

export { normKey, skillKey, parseShowall };
