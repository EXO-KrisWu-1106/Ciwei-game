import { t } from './story-text.js?v=garden-fireworks';
import { createStarTheatre } from './star-theatre.js?v=burst-audio';

const wishKey = 'leafkeep-winter-letter-stars-v1';
const get = id => document.getElementById(id);
function readWishes() {
  try {
    const saved=JSON.parse(localStorage.getItem(wishKey)||'[]');
    return Array.isArray(saved)?saved.filter(s=>typeof s==='string'&&s.trim()):[];
  } catch {return [];}
}

export function victoryCelebration(renderer,scene,view,gardenCenter,onFinish,syncSound) {
  const panel=get('starFinale'), skip=get('starSkip');
  const letter=get('starLetter'), words=get('starWords'), message=get('starMessage'), wishButton=get('starWish');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let stage, elapsed=0, last=0;
  function close(){
    panel.dataset.phase='closed';panel.hidden=true;document.body.classList.remove('celebrating');
    letter.hidden=true;message.hidden=true;words.value='';wishButton.setAttribute('aria-expanded','false');
    syncSound();
    stage?.dispose();stage=null;
  }
  function finish(){
    if(!stage)return;
    close();onFinish();
  }
  function open(){
    close();
    stage=createStarTheatre(renderer,scene,view,gardenCenter);
    elapsed=0;last=performance.now();panel.dataset.phase='sky';
    panel.hidden=false;document.body.classList.add('celebrating');
  }
  function tick(now){
    if(!stage)return;
    if(document.hidden){last=now;return;}
    elapsed+=Math.max(0,Math.min(.6,(now-last)/1000));
    last=now;
    if(elapsed>=stage.duration){finish();return;}
    syncSound(elapsed,stage);
    stage.paint(elapsed,reduce.matches);
  }
  skip.onclick=finish;
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)syncSound();});
  wishButton.onclick=()=>{
    letter.hidden=!letter.hidden;message.hidden=true;
    wishButton.setAttribute('aria-expanded',String(!letter.hidden));
    if(letter.hidden)return;
    const list=get('savedWishes'),wishes=readWishes();
    list.replaceChildren(...wishes.map(text=>{const item=document.createElement('li');item.textContent=text;return item;}));
    list.hidden=!wishes.length;
    words.focus();
  };
  letter.onsubmit=e=>{
    e.preventDefault();
    const text=words.value.trim().slice(0,80);if(!text)return;
    const wishes=readWishes();wishes.push(text);
    try{localStorage.setItem(wishKey,JSON.stringify(wishes));}catch{}
    words.value='';letter.hidden=true;wishButton.setAttribute('aria-expanded','false');
    message.textContent=t('你的鼓励已经收好啦。');message.hidden=false;wishButton.focus();
  };
  return {open,close,tick,get active(){return Boolean(stage);}};
}
