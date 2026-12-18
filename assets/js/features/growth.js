import { $, node } from "../core/dom.js";
import { ATTRS, IDENTITY } from "../data/character-fields.js";
import { GROWTH_STAT_KEYS } from "../data/growth-defaults.js";
import { total, trained } from "../core/character-utils.js";
import { parseShowall } from "../core/hktrpg-parser.js";
import { makeGrowthCard, growthCheck, growthJSON } from "../core/growth-model.js";
import { renderPNG, randomFilename, dataUrlToBlob } from "../core/png-export.js";


const G=$;
let growthParsed=null,growthOriginal=null,growthCard=null,growthAvatar=null,growthPngUrl=null,growthPngBlob=null,growthPngData=null,growthJsonUrl=null;
function clearGrowthPng(){if(growthPngUrl)URL.revokeObjectURL(growthPngUrl);growthPngUrl=null;growthPngBlob=null;growthPngData=null;G('gPngPreview').hidden=true;G('gPngImage').removeAttribute('src');G('gDownloadPng').removeAttribute('href');G('gPngStatus').textContent='';G('gPngAction').textContent='';}
function clearGrowthJson(){if(growthJsonUrl)URL.revokeObjectURL(growthJsonUrl);growthJsonUrl=null;G('gDownloadJson').removeAttribute('href');G('gJsonPanel').hidden=true;G('gP3').classList.remove('active');}
function growthDirty(){clearGrowthPng();clearGrowthJson();refreshGrowth();}
function refreshGrowth(){
 if(!growthCard)return;let r=growthCheck(growthCard);G('gSanValue').textContent=growthCard.stats['SAN上限'];G('gMythValue').textContent=r.cm??'未知';G('gExpectedValue').textContent=r.expected??'未知';G('gCheckTag').textContent=r.problems.length?'需核对':'核对通过';G('gCheckTag').style.background=r.problems.length?'#f4ca8d':'';
 for(const id of ['gChecks','gLiveChecks']){let el=G(id);el.replaceChildren(node('div',r.problems.length?r.problems.join('\n'):'理智上限与克苏鲁神话一致。',r.problems.length?'alert':'ok'));}
 G('gFixSan').hidden=!(r.problems.length&&r.expected>=0&&r.expected<=99);G('gFixSanEditor').hidden=G('gFixSan').hidden;
 G('gstat-SAN上限')?.classList.toggle('bad-field',r.problems.length>0);
}
function fixGrowthSan(){if(!growthCard)return;const r=growthCheck(growthCard);if(r.expected!=null&&r.expected>=0&&r.expected<=99){growthCard.stats['SAN上限']=r.expected;const f=G('gstat-SAN上限');if(f)f.value=r.expected;growthDirty();}}
function gField(parent,id,label,value,cb,kind='text'){
 let wrap=node('div',null,'field'),l=node('label',label),inp=node('input');inp.id=id;l.htmlFor=id;inp.type=kind;inp.value=value??'';
 if(kind==='number'){inp.step='1';inp.min=id==='gstat-Build'?'-9999':'0';inp.max='9999';}
 inp.addEventListener('input',()=>{if(kind==='number'){if(inp.value===''||!Number.isInteger(Number(inp.value)))return;cb(Number(inp.value));}else cb(inp.value);growthDirty();});wrap.append(l,inp);parent.append(wrap);
}
function renderGrowthSkills(){
 const tbody=G('gSkillRows');tbody.replaceChildren();
 for(const s of growthCard.skills){if(!G('gAllSkills').checked&&!s.show&&!trained(s))continue;const tr=node('tr'),label=node('td',s.name),base=node('td',s.base),job=node('td',s.job),interest=node('td',s.interest),grow=node('td',s.growth),td=node('td'),inp=node('input');inp.type='number';inp.min='0';inp.max='9999';inp.step='1';inp.value=total(s);inp.setAttribute('aria-label',s.name+' 总值');inp.addEventListener('input',()=>{if(inp.value===''||!Number.isInteger(Number(inp.value))||Number(inp.value)<0||Number(inp.value)>9999)return;s.growth=Number(inp.value)-s.base-s.job-s.interest;s.show=s.show||trained(s);grow.textContent=s.growth;growthDirty();});td.append(inp);tr.append(label,base,job,interest,grow,td);tbody.append(tr);}
}
function renderGrowthEditor(){
 G('gName').value=growthCard.name;G('gIdentity').replaceChildren();G('gStats').replaceChildren();G('gNotes').replaceChildren();
 for(const [k,label] of Object.entries(IDENTITY))gField(G('gIdentity'),'gid-'+k,label,growthCard.identity[k],v=>growthCard.identity[k]=v);
 const labels=Object.fromEntries(ATTRS.map(a=>[a[1],a[1]+' '+a[2]]));
 for(const k of GROWTH_STAT_KEYS)if(k in growthCard.stats)gField(G('gStats'),'gstat-'+k,labels[k]||k,growthCard.stats[k],v=>growthCard.stats[k]=v,k==='DB'?'text':'number');
 for(let [i,n] of growthCard.notes.entries()){let wrap=node('div',null,'note-field field'),l=node('label',n.label),ta=node('textarea');ta.id='gnote-'+i;l.htmlFor=ta.id;ta.value=n.value;ta.rows=Math.min(7,Math.max(2,Math.ceil(n.value.length/65)));ta.addEventListener('input',()=>{n.value=ta.value;growthDirty();});wrap.append(l,ta);G('gNotes').append(wrap);}
 renderGrowthSkills();refreshGrowth();
}
function initializeGrowth(parsed,source){
 const next=makeGrowthCard(parsed,source);
 // Selecting/removing an optional original file must not reset a SAN limit
 // already confirmed or manually edited for this same pasted snapshot.
 if(growthParsed===parsed&&growthCard)next.stats['SAN上限']=growthCard.stats['SAN上限'];
 growthCard=next;growthParsed=parsed;growthOriginal=source;growthAvatar=null;G('gAvatar').hidden=true;G('gAvatar').removeAttribute('src');clearGrowthPng();clearGrowthJson();G('gEditor').hidden=true;G('gP2').classList.remove('active');G('gVerify').hidden=false;
 G('gImportSummary').textContent=parsed.name+' · '+parsed.skills.size+' 个技能 · '+parsed.notes.length+' 条备注';
 G('gSourceInfo').textContent=source?'已结合原始 JSON，保留原有职业／兴趣分配、头像与未出现的字段。':'未选择原始 JSON：按 COC 基础技能模板重建，技能差额记入成长点。';
 const w=G('gWarnings');w.replaceChildren();if(next.warnings.length)w.append(node('div',next.warnings.join('\n'),'notice'));
 if(source&&typeof source.avatar==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(source.avatar)){let image=new Image();image.onload=()=>{if(growthCard===next){growthAvatar=image;G('gAvatar').src=image.src;G('gAvatar').hidden=false;}};image.src=source.avatar;}
 refreshGrowth();
}
G('gText').addEventListener('input',()=>{if(!growthParsed)return;growthParsed=null;growthCard=null;growthOriginal=null;G('gOriginal').value='';G('gOriginalName').textContent='未选择原始 JSON';G('gVerify').hidden=true;G('gEditor').hidden=true;G('gP2').classList.remove('active');clearGrowthPng();clearGrowthJson();});
G('gParse').addEventListener('click',()=>{
 try{G('gError').hidden=true;const parsed=parseShowall(G('gText').value);initializeGrowth(parsed,growthOriginal);G('gVerify').scrollIntoView({behavior:'smooth',block:'start'});}
 catch(e){G('gError').textContent='解析失败：'+e.message;G('gError').hidden=false;}
});
G('gOriginal').addEventListener('change',async e=>{
 const f=e.target.files[0];if(!f||!growthParsed)return;
 try{if(f.size>20*1024*1024)throw Error('原始 JSON 超过 20 MB。');let d=JSON.parse((await f.text()).replace(/^\uFEFF/,''));initializeGrowth(growthParsed,d);G('gOriginalError').hidden=true;G('gOriginalName').textContent=f.name;}
 catch(err){G('gOriginalError').textContent=err.message;G('gOriginalError').hidden=false;e.target.value='';}
});
G('gRemoveOriginal').addEventListener('click',()=>{
 if(!growthParsed)return;
 G('gOriginal').value='';
 G('gOriginalError').hidden=true;
 G('gOriginalName').textContent='未选择原始 JSON';
 initializeGrowth(growthParsed,null);
});
G('gFixSan').addEventListener('click',fixGrowthSan);G('gFixSanEditor').addEventListener('click',fixGrowthSan);
G('gOpenEditor').addEventListener('click',()=>{G('gEditor').hidden=false;G('gP2').classList.add('active');G('gAllSkills').checked=false;renderGrowthEditor();G('gEditor').scrollIntoView({behavior:'smooth'});});
G('gAllSkills').addEventListener('change',renderGrowthSkills);G('gName').addEventListener('input',e=>{growthCard.name=e.target.value;growthDirty();});
G('gPng').addEventListener('click',()=>{
 clearGrowthPng();if(!growthCard)return;
 try{const canvas=renderPNG(growthCard,growthAvatar),data=canvas.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,'))throw Error('浏览器未能生成 PNG。');
 let file=dataUrlToBlob(data),filename=randomFilename();try{file=new File([file],filename,{type:'image/png'});}catch(_){}growthPngBlob=file;growthPngData=data;
 try{growthPngUrl=URL.createObjectURL(file);}catch(_){}G('gPngImage').src=growthPngUrl||data;G('gDownloadPng').href=growthPngUrl||data;G('gDownloadPng').download=filename;G('gRawPng').hidden=!growthPngUrl;
 G('gPngSize').textContent=filename+' · '+canvas.width+' × '+canvas.height+' 像素';G('gPngPreview').hidden=false;G('gPngStatus').textContent='图片已生成，可下载或另存。';canvas.width=1;canvas.height=1;G('gPngPreview').scrollIntoView({behavior:'smooth',block:'nearest'});}
 catch(e){clearGrowthPng();G('gPngStatus').textContent='图片生成失败：'+e.message;}
});
G('gRawPng').addEventListener('click',()=>{if(growthPngData){G('gPngImage').src=growthPngData;G('gRawPng').hidden=true;}});
G('gPngImage').addEventListener('error',()=>{if(growthPngData&&G('gPngImage').getAttribute('src')!==growthPngData){G('gPngImage').src=growthPngData;G('gRawPng').hidden=true;}});
G('gClosePng').addEventListener('click',clearGrowthPng);
G('gCopyPng').addEventListener('click',async()=>{if(!growthPngBlob)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':growthPngBlob})]);G('gPngAction').textContent='已复制图片。';}catch(_){G('gPngAction').textContent='浏览器限制了图片复制权限，请下载 PNG 或右键另存。';}});
G('gDownloadPng').addEventListener('click',()=>{G('gPngAction').textContent='已请求下载。如无文件出现，请右键图片另存。';});
G('gConfirm').addEventListener('click',()=>{
 try{
  G('gExportError').hidden=true;let r=growthCheck(growthCard);if(r.problems.length&&!window.confirm(r.problems.join('\n')+'\n\n仍按当前数值导出？'))return;
  const data=growthJSON(growthCard);clearGrowthJson();const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),filename=(growthCard.name.trim()||'investigator').replace(/[\\/:*?"<>|]/g,'_')+'-成长后.json';
  growthJsonUrl=URL.createObjectURL(blob);G('gDownloadJson').href=growthJsonUrl;G('gDownloadJson').download=filename;G('gJsonName').textContent=filename+' · '+Math.round(blob.size/1024)+' KB';G('gJsonPanel').hidden=false;G('gP3').classList.add('active');G('gJsonPanel').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){G('gExportError').textContent=e.message;G('gExportError').hidden=false;}
});
