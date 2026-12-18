const total=s=>s.base+s.job+s.interest+s.growth, trained=s=>s.job!==0||s.interest!==0||s.growth!==0;
const fmt=v=>v==null?'':String(v);
const hasText=v=>typeof v==='string'&&v.trim()&&!/^data:(image|application)\//i.test(v);
function int(v,label,opt=false,signed=false){if(opt&&(v==null||v===''))return 0;if(!/^-?\d+$/.test(String(v ?? '').trim())||!Number.isSafeInteger(Number(v))||Math.abs(Number(v))>9999||(!signed&&Number(v)<0))throw Error(label+'：需要有效整数');return Number(v);}
function clean(s,spaces=false){return String(s).trim().replace(/[\[\]{}<>;:~\r\n\x00-\x1f]/g,'·').replace(spaces?/\s+/g:/\s+/g,spaces?' ':'');}
function labelSkill(name,positive){let raw=String(name??'').trim();let [parent,...spec]=raw.split(/[:：]/);if(spec.length){let suffix=spec.join('·').trim();if(suffix)raw=parent+'（'+suffix+'）';else if(['母语','母語'].includes(parent))raw=parent;else if(positive)raw=(parent||'自定义技能')+'（未命名）';else return null;}if(!raw)return positive?'自定义技能（未命名）':null;return clean(raw).slice(0,100);}
function myth(c){return c.skills.find(s=>/^(克苏鲁神话|克蘇魯神話|CthulhuMythos)$/i.test(s.originalName.replace(/\s/g,'')));}

export { total, trained, fmt, hasText, int, clean, labelSkill, myth };
