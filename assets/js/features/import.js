import { $, node, copyText } from "../core/dom.js";
import { ATTRS, IDENTITY } from "../data/character-fields.js";
import { total, trained, fmt } from "../core/character-utils.js";
import { parse, check } from "../core/craft-import.js";
import { LIMIT, buildCommands } from "../core/hktrpg-commands.js";
import { renderPNG, randomFilename, dataUrlToBlob } from "../core/png-export.js";


let card=null, original=null, formula='', interestAuto=true, avatarImage=null;
function recalc(){if(!card)return;if(formula){let edu=card.stats.EDU;card.jobBudget=formula==='edu4'?edu*4:edu*2+card.stats[formula.toUpperCase()]*2;$('jobBudget').value=card.jobBudget;}if(interestAuto){card.interestBudget=card.stats.INT*2;$('interestBudget').value=card.interestBudget;}}
function refresh(){if(!card)return;recalc();const r=check(card);$('jobUsed').textContent='已用 '+r.job;$('interestUsed').textContent='已用 '+r.interest;$('sanInfo').textContent=card.stats['SAN上限']+' / '+(r.cm??'未知');$('checkTag').textContent=r.problems.length?'需核对':'核对通过';$('checkTag').style.background=r.problems.length?'#f4ca8d':'';for(const id of ['checks','liveChecks']){let el=$(id);el.replaceChildren();if(r.problems.length)el.append(node('div',r.problems.join('\n'),'alert'));else el.append(node('div','职业、兴趣点数与理智上限均一致。','ok'));if(id==='checks'&&(card.warnings.length||r.suggestions.length))el.append(node('div',[...card.warnings,...r.suggestions].join('\n'),'notice'));}
 $('jobBudget').classList.toggle('bad-field',card.jobBudget==null||r.job!==card.jobBudget);$('interestBudget').classList.toggle('bad-field',card.interestBudget==null||r.interest!==card.interestBudget);
 const san=$('stat-SAN上限');if(san)san.classList.toggle('bad-field',r.expected==null||card.stats['SAN上限']!==r.expected);
}
function dirty(){clearPngPreview();$('output').hidden=true;$('p3').classList.remove('active');refresh();}
function field(parent,id,label,value,cb,kind='text'){const wrapper=node('div',null,'field');let l=node('label',label);l.htmlFor=id;let input=node('input');input.id=id;input.type=kind;input.value=value;if(kind==='number'){input.step='1';input.max='9999';input.min=id==='stat-Build'?'-9999':'0';}else input.maxLength=180;input.addEventListener('input',()=>{if(kind==='number'){if(input.value===''||!Number.isInteger(Number(input.value)))return;cb(Number(input.value));}else cb(input.value);dirty();});wrapper.append(l,input);parent.append(wrapper);return input;}
function renderSkillRows(){const tb=$('skillRows');tb.replaceChildren();for(const s of card.skills){if(!$('allSkills').checked&&!trained(s))continue;let tr=node('tr'), name=node('td',s.name);tr.append(name);let sum=node('td',total(s));for(const prop of ['base','job','interest','growth']){let td=node('td'), inp=node('input');inp.type='number';inp.min=prop==='growth'?'-9999':'0';inp.max='9999';inp.step='1';inp.value=s[prop];inp.setAttribute('aria-label',s.name+' '+prop);inp.addEventListener('input',()=>{if(inp.value===''||!Number.isInteger(Number(inp.value)))return;s[prop]=Number(inp.value);sum.textContent=total(s);dirty();});td.append(inp);tr.append(td);}tr.append(sum);tb.append(tr);}}
function renderEditor(){
 $('name').value=card.name;$('identity').replaceChildren();$('stats').replaceChildren();$('notes').replaceChildren();
 for(const [k,label] of Object.entries(IDENTITY))field($('identity'),'id-'+k,label,card.identity[k],v=>card.identity[k]=v);
 const order=[...ATTRS.map(a=>a[1]),'幸运','HP','HP上限','MP','MP上限','SAN','SAN上限','SAN初始','DB','Build','MOV'];
 const labels=Object.fromEntries(ATTRS.map(a=>[a[1],a[1]+' '+a[2]]));
 for(const k of order)if(k in card.stats)field($('stats'),'stat-'+k,labels[k]||k,card.stats[k],v=>card.stats[k]=v,k==='DB'?'text':'number');
 for(let [i,n] of card.notes.entries()){let wrap=node('div',null,'note-field field'),l=node('label',n.label),ta=node('textarea');ta.id='note-'+i;l.htmlFor=ta.id;ta.value=n.value;ta.rows=Math.min(8,Math.max(2,Math.ceil(n.value.length/65)));ta.addEventListener('input',()=>{n.value=ta.value;dirty();});wrap.append(l,ta);$('notes').append(wrap);}
 renderSkillRows();refresh();
}
async function loadFile(file){if(!file)return;clearPngPreview();card=null;avatarImage=null;$('avatar').hidden=true;for(const id of ['verify','editor','output','error'])$(id).hidden=true;for(const id of ['p2','p3'])$(id).classList.remove('active');try{if(file.size>20*1024*1024)throw Error('文件超过 20 MB');original=JSON.parse((await file.text()).replace(/^\uFEFF/,''));card=parse(original);formula='';interestAuto=card.interestBudget==null;$('jobFormula').value='';$('jobBudget').value=card.jobBudget??'';$('interestBudget').value=card.interestBudget??card.stats.INT*2;$('jobSource').textContent=card.jobBudget==null?'JSON 未提供职业预算，请按职业规则选择公式或手动填写。':'已读取 JSON 中的预算，可调整。';$('interestSource').textContent=interestAuto?'JSON 未提供预算，采用 INT × 2；可手动更改。':'已读取 JSON 中的预算，可调整。';$('filename').textContent=file.name+' · '+card.name;$('autoFix').hidden=!card.fix;$('autoFix').textContent=card.fix||'';$('verify').hidden=false;if(typeof original.avatar==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(original.avatar)){const image=new Image();image.onload=()=>{if(card&&original.avatar===image.src){avatarImage=image;$('avatar').src=image.src;$('avatar').hidden=false;}};image.src=original.avatar;}recalc();refresh();$('verify').scrollIntoView({behavior:'smooth',block:'start'});}catch(e){$('error').textContent='读取失败：'+e.message;$('error').hidden=false;$('filename').textContent='重新选择 JSON 文件';}}
$('file').addEventListener('change',e=>loadFile(e.target.files[0]));
$('drop').addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('drag');});$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('drag'));$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('drag');loadFile(e.dataTransfer.files[0]);});
$('jobBudget').addEventListener('input',()=>{if(!card)return;formula='';$('jobFormula').value='';card.jobBudget=$('jobBudget').value===''?null:Number($('jobBudget').value);dirty();});
$('interestBudget').addEventListener('input',()=>{if(!card)return;interestAuto=false;card.interestBudget=$('interestBudget').value===''?null:Number($('interestBudget').value);dirty();});
$('jobFormula').addEventListener('change',()=>{formula=$('jobFormula').value;dirty();});
$('openEditor').addEventListener('click',()=>{$('editor').hidden=false;$('p2').classList.add('active');$('allSkills').checked=false;renderEditor();$('editor').scrollIntoView({behavior:'smooth'});});
$('allSkills').addEventListener('change',renderSkillRows);$('name').addEventListener('input',()=>{if(card){card.name=$('name').value;dirty();}});
$('confirm').addEventListener('click',()=>{try{const r=buildCommands(card);let checks=check(card);if(checks.problems.length&&!window.confirm('目前仍有以下核对提示：\n'+checks.problems.join('\n')+'\n\n确认按当前数值生成指令？'))return;const out=$('segments');out.replaceChildren();for(const group of r.groups){const entries=r.result.filter(s=>s.label===group.label);if(group.empty){const div=node('div',null,'segment');div.append(node('h3',group.label),node('p','没有需要导入的项目，可跳过。','muted'));out.append(div);continue;}entries.forEach((s,i)=>{const div=node('div',null,'segment'),head=node('div',null,'section-head'),title=node('h3',s.label+(entries.length>1?'（'+(i+1)+'/'+entries.length+'）':'')),count=node('span',s.command.length+' / '+LIMIT+' 字符','fine'),ta=node('textarea'),bar=node('div',null,'section-head'),btn=node('button','复制此段','secondary'),status=node('span','','fine');status.setAttribute('role','status');head.append(title,count);ta.readOnly=true;ta.spellcheck=false;ta.value=s.command;ta.setAttribute('aria-label',title.textContent);btn.addEventListener('click',()=>copyText(ta.value,status));bar.append(btn,status);div.append(head,ta,bar);out.append(div);});}
 $('cmdCount').textContent=r.result.length+' 条消息';$('useCmd').textContent='.char use '+r.name;$('output').hidden=false;$('p3').classList.add('active');$('output').scrollIntoView({behavior:'smooth'});}catch(e){window.alert(e.message);}});
$('copyUse').addEventListener('click',()=>copyText($('useCmd').textContent,$('copyUse')));
let pngObjectUrl=null,pngBlob=null,pngDataUrl=null;
function clearPngPreview(){
 if(pngObjectUrl)URL.revokeObjectURL(pngObjectUrl);
 pngObjectUrl=null;pngBlob=null;pngDataUrl=null;
 $('pngPreview').hidden=true;$('rawPng').hidden=true;$('pngImage').removeAttribute('src');$('downloadPng').removeAttribute('href');
 $('pngStatus').textContent='';$('pngActionStatus').textContent='';
}
$('png').addEventListener('click',()=>{
 clearPngPreview();if(!card)return;
 try{
  const canvas=renderPNG(card,avatarImage);
  // A synchronous PNG snapshot produces a real image in the page, regardless of whether
  // the host iframe permits programmatic file downloads.
  const dataUrl=canvas.toDataURL('image/png');
  if(!dataUrl.startsWith('data:image/png;base64,'))throw Error('浏览器未能编码图片，请尝试使用独立浏览器。');
  pngBlob=dataUrlToBlob(dataUrl);if(!pngBlob.size)throw Error('生成的图片为空，请重试。');
  const width=canvas.width,height=canvas.height,filename=randomFilename();
  // The named File also provides a filename hint to object URL downloads.
  try{pngBlob=new File([pngBlob],filename,{type:'image/png'});}catch(_){}
  try{pngObjectUrl=URL.createObjectURL(pngBlob);}catch(_){pngObjectUrl=null;}
  pngDataUrl=dataUrl;
  $('pngImage').src=pngObjectUrl||dataUrl;$('downloadPng').href=pngObjectUrl||dataUrl;
  $('rawPng').hidden=!pngObjectUrl;
  $('downloadPng').download=filename;
  $('pngSize').textContent=filename+' · '+width+' × '+height+' 像素 · '+(pngBlob.size/1024/1024).toFixed(2)+' MB';
  $('pngPreview').hidden=false;$('pngStatus').textContent='图片已生成，可下载或右键另存。';
  canvas.width=1;canvas.height=1;
  $('pngPreview').scrollIntoView({behavior:'smooth',block:'nearest'});
 }catch(e){clearPngPreview();$('pngStatus').textContent='图片生成失败：'+(e.message||String(e));}
});
$('rawPng').addEventListener('click',()=>{
 if(pngDataUrl){$('pngImage').src=pngDataUrl;$('rawPng').hidden=true;}
});
$('pngImage').addEventListener('error',()=>{
 if(pngDataUrl&&$('pngImage').getAttribute('src')!==pngDataUrl){$('pngImage').src=pngDataUrl;$('rawPng').hidden=true;}
});
$('closePng').addEventListener('click',()=>{clearPngPreview();$('png').focus();});
$('downloadPng').addEventListener('click',()=>{$('pngActionStatus').textContent='已请求下载。如果浏览器未出现文件，请右键图片另存或使用复制图片。';});
$('copyPng').addEventListener('click',async()=>{
 if(!pngBlob)return;
 try{
  if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('浏览器不支持');
  await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob})]);
  $('pngActionStatus').textContent='已复制图片，可直接粘贴到 Discord。';
 }catch(_){$('pngActionStatus').textContent='浏览器限制了图片剪贴板权限。请右键图片复制或另存，也可在独立浏览器中打开本站。';}
});
