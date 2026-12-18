import { IDENTITY } from "../data/character-fields.js";
import { total, trained } from "./character-utils.js";


const LIMIT=1800;
const noteSafe=s=>String(s).replace(/[\[\]{}<>;:~]/g,c=>({'[':'［',']':'］','{':'｛','}':'｝','<':'＜','>':'＞',';':'；',':':'：','~':'～'}[c])).replace(/\r\n|\r|\n/g,' ／ ').replace(/[\x00-\x1f]/g,' ');
function commandName(c){let n=c.name.trim();if(!n||n.length>120||/[\[\]{}<>;:~\x00-\x1f]/.test(n))throw Error('角色姓名为空、过长或含有 HKTRPG 保留字符，请修改。');return n;}
function buildCommands(c){
 const name=commandName(c),groups=[],states=[],rolls=[],notes=[];
 for(const [k,v] of Object.entries(c.stats)){if(['HP上限','MP上限'].includes(k))continue;if(k==='DB'&&!/^[+-]?(?:\d+|\d+[dD]\d+)$/.test(String(v).trim()))throw Error('DB 格式不正确，例如 0、-1 或 1D4');if(typeof v==='number'&&(!Number.isInteger(v)||Math.abs(v)>9999))throw Error(k+' 数值无效');states.push([k,k==='HP'||k==='MP'?v+'/'+c.stats[k+'上限']:String(v)]);}
 for(const s of c.skills){if(![s.base,s.job,s.interest,s.growth].every(v=>Number.isInteger(v)&&Math.abs(v)<=9999))throw Error(s.name+' 点数无效');states.push(['st'+s.name,total(s)]);if(trained(s))rolls.push([s.name,'cc {st'+s.name+'} '+s.name]);}
 for(const [k,label] of Object.entries(IDENTITY))if(c.identity[k].trim())notes.push([label,c.identity[k]]);
 for(const n of c.notes)if(n.value.trim())notes.push([n.label,n.value]);
 let result=[];const group=(kind,label,entries,splitNotes=false)=>{
 if(!entries.length){groups.push({label,empty:true});return;}
 let xs=[],usedKeys=new Set();
 const make=(arr)=>'.char '+(result.length?'edit':'add')+' name['+name+']~ '+kind+'['+arr.join(';')+';]~';
 const flush=()=>{if(xs.length){let command=make(xs);result.push({label,kind,command});xs=[];}};
 function append(item){if(make([...xs,item]).length>LIMIT)flush();if(make([item]).length>LIMIT)throw Error('字段超出单条消息限制：'+item.slice(0,60));xs.push(item);}
 for(const [rawKey,rawValue] of entries){let key=splitNotes?noteSafe(rawKey).replace(/\s+/g,'').slice(0,100):rawKey;let start=key||'备注',i=2;key=start;while(usedKeys.has(key))key=start+'_'+i++;usedKeys.add(key);let value=splitNotes?noteSafe(rawValue):String(rawValue);
 if(!splitNotes){append(key+':'+value);continue;}
 if(make([key+':'+value]).length<=LIMIT){append(key+':'+value);continue;}
 let chars=Array.from(value),pos=0,part=1;while(pos<chars.length){let sub=key+'（'+part+++'）';while(usedKeys.has(sub))sub+='·';usedKeys.add(sub);let avail=LIMIT-make([sub+':']).length,buf='';while(pos<chars.length&&buf.length+chars[pos].length<=avail){buf+=chars[pos++];}if(!buf)throw Error('备注字段名太长');append(sub+':'+buf);}
 }
 flush();groups.push({label,empty:false});
 };
 group('state','第一段 · 角色属性与技能数值',states);
 group('roll','第二段 · Roll 点技能设置',rolls);
 group('notes','第三段 · 角色备注',notes,true);
 return {result,groups,name};
}

export { LIMIT, buildCommands };
