import { node } from "../core/dom.js";
import { replies, characteristics, presets } from "../data/guide-content.js";


(()=>{
  const $=id=>document.getElementById(id), slides=[...$('guideDeck').querySelectorAll('.guide-slide')], jump=$('guideJump');
  let current=0;
  slides.forEach((slide,i)=>{
    const opt=node('option',String(i+1).padStart(2,'0')+' · '+slide.dataset.short);
    opt.value=i; jump.append(opt);
  });
  function showGuide(index, scroll=false) {
    current=Math.max(0,Math.min(slides.length-1,index));
    slides.forEach((slide,i)=>slide.hidden=i!==current);
    jump.value=String(current);
    $('guideCount').textContent='第 '+(current+1)+' / '+slides.length+' 页';
    $('guidePageLabel').textContent=slides[current].dataset.chapter;
    $('guideProgress').setAttribute('aria-valuemax',slides.length);
    $('guideProgress').setAttribute('aria-valuenow',current+1);
    $('guideProgressBar').style.width=((current+1)/slides.length*100)+'%';
    $('guidePrev').disabled=current===0;
    $('guideNext').textContent=current===slides.length-1?'进入第二步':'下一页';
    if(scroll){slides[current].querySelector('h2').focus({preventScroll:true});$('guideDeck').scrollIntoView({behavior:'auto',block:'start'});}
  }
  $('guidePrev').addEventListener('click',()=>showGuide(current-1,true));
  $('guideNext').addEventListener('click',()=>{if(current===slides.length-1)location.hash='import';else showGuide(current+1,true);});
  jump.addEventListener('change',()=>showGuide(Number(jump.value),true));
  showGuide(0);
  const practice=[...document.querySelectorAll('.guide-practice')];
  practice.forEach(button=>{button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>{
    practice.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    $('guidePracticeReply').textContent=replies[button.dataset.action];$('guidePracticeReply').hidden=false;
  });});
  function renderValues(container, values){
    container.replaceChildren();
    characteristics.forEach(([abbr,cn])=>{
      const item=values[abbr],card=node('div',null,'guide-die');
      card.append(node('span',abbr+' '+cn),node('strong',typeof item==='number'?item:item.value));
      if(typeof item!=='number')card.append(node('small',item.detail));
      container.append(card);
    });
  }
  function renderPreset(){renderValues($('guideFixedValues'),presets[$('guidePreset').value]||presets.investigation);}
  $('guidePreset').addEventListener('change',renderPreset);renderPreset();
  function setMethod(method){
    for(const [name,panelId,buttonId] of [['fixed','guideFixedPanel','guideFixedMethod'],['dice','guideDicePanel','guideDiceMethod'],['buy','guideBuyPanel','guideBuyMethod']]){
      const selected=method===name;
      $(panelId).hidden=!selected;
      $(buttonId).classList.toggle('selected',selected);
      $(buttonId).setAttribute('aria-pressed',String(selected));
    }
  }
  $('guideFixedMethod').addEventListener('click',()=>setMethod('fixed'));
  $('guideDiceMethod').addEventListener('click',()=>setMethod('dice'));
  $('guideBuyMethod').addEventListener('click',()=>setMethod('buy'));
  const d6=()=>Math.floor(Math.random()*6)+1,sum=arr=>arr.reduce((a,b)=>a+b,0);
  let rolled=false;
  $('guideRollAttributes').addEventListener('click',()=>{
    if(rolled&&!window.confirm('请先确认 KP 允许重掷。要丢弃上一组结果吗？'))return;
    const values={};characteristics.forEach(([abbr])=>{
      const extra=['SIZ','INT','EDU'].includes(abbr),dice=Array.from({length:extra?2:3},d6);
      values[abbr]={value:(sum(dice)+(extra?6:0))*5,detail:'('+dice.join(' + ')+(extra?' + 6':'')+') × 5'};
    });
    renderValues($('guideDiceValues'),values);rolled=true;$('guideRollAttributes').textContent='重新掷一组（需 KP 同意）';
  });
  const luckResults=[];
  $('guideLuckRoll').addEventListener('click',()=>{
    if(luckResults.length===2)luckResults.length=0;
    const dice=Array.from({length:3},d6);
    luckResults.push('('+dice.join(' + ')+') × 5 = '+sum(dice)*5);
    $('guideLuckResult').textContent=luckResults.join('；');
  });
  $('guideRollSkill').addEventListener('click',()=>{
    const result=Math.floor(Math.random()*100)+1,degree=result===1?'大成功':result===100?'大失败':result<=12?'极难成功':result<=30?'困难成功':result<=60?'普通成功':'失败';
    $('guideSkillResult').textContent='掷出 '+result+' · '+degree;$('guideSkillResult').hidden=false;
  });
})();
