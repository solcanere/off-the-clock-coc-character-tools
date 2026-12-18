const $=id=>document.getElementById(id);
function node(tag,text,cls){let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
async function copyText(value,el){try{await navigator.clipboard.writeText(value);el.textContent='已复制';}catch(_){let ta=node('textarea');ta.value=value;document.body.append(ta);ta.select();let success=false;try{success=document.execCommand('copy')}catch(_){}ta.remove();el.textContent=success?'已复制':'复制失败，请手动选中复制';}}

export { $, node, copyText };
