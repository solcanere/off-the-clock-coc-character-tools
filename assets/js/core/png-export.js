import { ATTRS, IDENTITY } from "../data/character-fields.js";
import { total, trained } from "./character-utils.js";
import { check } from "./craft-import.js";
import { growthCheck } from "./growth-model.js";


function clipNotes(c){let remaining=6000, clipped=false, n=[];for(const item of c.notes){if(!item.value.trim())continue;let chars=Array.from(item.value),max=Math.min(800,remaining);if(max<=0){clipped=true;break;}let part=chars.slice(0,max).join('');remaining-=Math.min(max,chars.length);if(chars.length>max){part+=' …［图片截断］';clipped=true;}n.push({label:item.label,value:part});}return {n,clipped};}
function renderPNG(c,portrait=null){
 const W=1500, pad=70, inner=W-pad*2, canvas=document.createElement('canvas');canvas.width=W;canvas.height=100;
 let ctx=canvas.getContext('2d');const ops=[];let y=pad;const paper='#f7f1e4',green='#344b3e',ink='#202b2a',muted='#577063',line='#b8beae';
 const font=(size,bold=false,serif=false)=> (bold?'600 ':'400 ')+size+'px '+(serif?'Georgia, "Songti SC", serif':'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif');
 const text=(s,x,top,size=26,color=ink,bold=false,serif=false)=>ops.push(g=>{g.font=font(size,bold,serif);g.fillStyle=color;g.textBaseline='top';g.fillText(String(s),x,top);});
 const rect=(x,top,w,h,color)=>ops.push(g=>{g.fillStyle=color;g.fillRect(x,top,w,h);});
 function lines(s,max,size,bold=false){ctx.font=font(size,bold);let out=[];for(const paragraph of String(s).split(/\r?\n/)){let buf='';for(const ch of Array.from(paragraph)){if(buf&&ctx.measureText(buf+ch).width>max){out.push(buf);buf=ch;}else buf+=ch;}out.push(buf);}return out;}
 function wrap(s,x,top,max,size=26,color=ink,bold=false){let rows=lines(s,max,size,bold);rows.forEach((row,i)=>text(row,x,top+i*(size+10),size,color,bold));return rows.length*(size+10);}
 function section(label){y+=18;text(label,pad,y,32,green,true);y+=52;rect(pad,y,inner,2,line);y+=20;}
 text('CALL OF CTHULHU  /  INVESTIGATOR RECORD',pad,y,23,muted,true);y+=52;
 y+=wrap(c.name||'未命名调查员',pad,y,portrait?inner-245:inner,48,ink,true);if(portrait){ops.push(g=>{const w=180,h=204,x=W-pad-w,top=54,ratio=Math.max(w/portrait.width,h/portrait.height);g.save();g.beginPath();g.rect(x,top,w,h);g.clip();g.drawImage(portrait,x+(w-portrait.width*ratio)/2,top+(h-portrait.height*ratio)/2,portrait.width*ratio,portrait.height*ratio);g.restore();});y=Math.max(y,270);}
 section('基本资料');
 const ident=Object.entries(IDENTITY).filter(([k])=>c.identity[k].trim());let cols=2,colW=(inner-30)/cols;for(let i=0;i<ident.length;i+=cols){let height=0;ident.slice(i,i+cols).forEach(([k,label],j)=>{let x=pad+j*(colW+30);text(label,x,y,21,muted,true);height=Math.max(height,wrap(c.identity[k],x,y+30,colW,27)+30);});y+=height+15;}
 section('属性与状态');let order=[...ATTRS.map(a=>a[1]),'幸运','HP','HP上限','MP','MP上限','SAN','SAN上限','SAN初始','DB','Build','MOV'].filter(k=>k in c.stats);let col=5,cw=(inner-4*12)/col;for(let i=0;i<order.length;i+=col){order.slice(i,i+col).forEach((k,j)=>{let x=pad+j*(cw+12);rect(x,y,cw,96,'#e8e6d8');text(k,x+12,y+10,21,muted,true);text(c.stats[k],x+12,y+42,32,ink,true);});y+=108;}
 let checks=c.growthMode?growthCheck(c):check(c);if(checks.problems.length){y+=8;y+=wrap('核对提示：'+checks.problems.join('；'),pad,y,inner,22,'#91531d')+8;}
 section('已加点技能');let skills=c.skills.filter(s=>trained(s)||(c.growthMode&&s.show));let widths=c.growthMode?[1120,240]:[550,160,160,160,160,170],head=c.growthMode?['技能','总值']:['技能','基础','职业','兴趣','成长','总值'];let x=pad;for(let i=0;i<head.length;i++){text(head[i],x,y,22,muted,true);x+=widths[i];}y+=42;
 for(let s of skills){let h=Math.max(43,lines(s.name,widths[0]-14,25).length*35+8);rect(pad,y+h-2,inner,1,line);wrap(s.name,pad,y,widths[0]-14,25);let xx=pad+widths[0];(c.growthMode?[total(s)]:[s.base,s.job,s.interest,s.growth,total(s)]).forEach((v,i)=>{let final=c.growthMode||i===4;text(v,xx,y,25,final?green:ink,final);xx+=widths[i+1];});y+=h;}
 if(!skills.length){text('暂无加点技能',pad,y,26,muted);y+=40;}
 section('背景与资料');let clipped=clipNotes(c);for(const n of clipped.n){y+=12;y+=wrap(n.label,pad,y,inner,24,green,true);y+=wrap(n.value,pad,y,inner,26,ink)+14;}
 if(clipped.clipped)y+=wrap('部分资料因篇幅超限而截断；请保留原始 JSON 或查看完整 Discord 备注。',pad,y,inner,23,'#91531d');
 y+=36;rect(pad,y,inner,2,line);y+=20;text('「非营业时间」 · COC 角色卡存档',pad,y,20,muted);y+=70;
 if(y>26000)throw Error('图片内容过长，请减少文字后再保存。');
 // Limit canvas backing-store size for mobile/Safari while retaining all content.
 const scale=Math.min(1,8192/y,Math.sqrt(12000000/(W*y)));
 canvas.width=Math.floor(W*scale);canvas.height=Math.ceil(y*scale);
 ctx=canvas.getContext('2d');if(!ctx)throw Error('浏览器无法创建图片画布，请尝试在独立浏览器中打开网页。');
 ctx.scale(scale,scale);ctx.fillStyle=paper;ctx.fillRect(0,0,W,y);for(const op of ops)op(ctx);return canvas;
}
const randomFilename=()=> 'charactersheet-'+Math.floor(1000+Math.random()*9000)+'.png';
function dataUrlToBlob(url){
 const base64=url.slice(url.indexOf(',')+1),raw=atob(base64),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Blob([bytes],{type:'image/png'});
}

export { renderPNG, randomFilename, dataUrlToBlob };
