import { lightfield } from './lightfield';

const skies = '.hero, #wanderer, #mastery, #summoning, footer';
const revealed = new WeakSet<Element>();
const content = [
  '.heading .ornament','.chapter > .sub','#wanderer p','#wanderer .link','#wanderer figure',
  '.tools li','.pillars li','.steps summary','.creed li','.projects article','.folio',
  '.chronicle li','#viewer','#summoning a','#the-northern-star + p','footer p','footer a'
].join(',');
const artifacts = [
  skies, content, '.crest', '.hero h1', '.chapter:not(#arsenal) .heading h2', '.inner h1',
  '.chronicle', '#the-northern-star'
].join(',');

export function goldenFlow(gate:HTMLDialogElement|null) {
  const stopField = gate?.open ? undefined : lightfield();
  const stopInteraction = gate?.open ? undefined : interaction();
  const order = gate?.open
    ? ['.gate-seal','.welcome','.invitation','p'].map(selector=>gate.querySelector(selector)!)
    : Array.from(document.querySelectorAll('.tools li'));
  const visible = new Set<Element>();
  const entrances = new Map<Element,Animation>();
  let timer = 0;
  let last:Element|undefined;
  function next() {
    const items = order.filter(item=>visible.has(item));
    if (!items.length || (!last && items.some(item=>entrances.has(item)))) return;
    const index = last ? (items.indexOf(last)+1) % items.length : 0;
    last = items[index];
    last.setAttribute('data-gold','');
    timer = window.setTimeout(next, index === items.length-1 ? 1500 + 1800 : 900);
  }
  function complete(item:Element) {
    entrances.get(item)?.cancel();
    entrances.delete(item);
  }
  function focus(event:FocusEvent) {
    if (!(event.target instanceof Element)) return;
    const item = event.target.closest(content);
    if (item) {
      revealed.add(item);
      complete(item);
      if (!last) next();
    }
  }
  function reveal(item:Element,position:number) {
    if (revealed.has(item) || item.closest(':target:not(body)') || item.matches(':focus-within')) return;
    revealed.add(item);
    const pair = item.matches('.creed li') && matchMedia('(min-width:768px)').matches;
    const step = pair ? Math.floor(position/2) : position;
    const x = item.matches('#wanderer figure') ? 20 : item.matches('#wanderer p,#wanderer .link') ? -20 : 0;
    const animation = item.animate([
      {opacity:.45,translate:x+'px 18px'}, {opacity:1,translate:'0px 0px'}
    ],{duration:740,delay:Math.min(step,10)*90,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
    entrances.set(item,animation);
    animation.onfinish = ()=>{
      entrances.delete(item);
      if (!last && order.includes(item)) next();
    };
  }
  function deactivate(item:Element) {
    complete(item);
    item.removeAttribute('data-gold');
    item.removeAttribute('data-celestial');
    if (item.matches(skies)) {
      item.classList.remove('visible-scene');
    }
  }
  const observer = new IntersectionObserver(entries=>{
    const positions = new Map<Element,number>();
    for (const {target,isIntersecting,boundingClientRect} of entries) {
      if (!isIntersecting) {
        visible.delete(target);
        deactivate(target);
      } else if (!visible.has(target)) {
        visible.add(target);
        if (target.matches(content) && boundingClientRect.top >= 0) {
          const group = target.closest('.steps') || target.parentElement!;
          const index = positions.get(group) ?? 0;
          positions.set(group,index+1);
          reveal(target,index);
        }
        if (order.includes(target)) continue;
        target.setAttribute(target.matches('.crest') ? 'data-gold' : 'data-celestial','');
        if (target.matches(skies)) {
          target.classList.add('visible-scene');
        }
      }
    }
    if (!last || !visible.has(last)) {
      clearTimeout(timer);
      last = undefined;
      next();
    }
  });
  for (const item of order) observer.observe(item);
  if (!gate?.open) document.querySelectorAll(artifacts).forEach(item=>observer.observe(item));
  function faded(event:AnimationEvent) {
    if (event.animationName.startsWith('gold-')) (event.target as Element).removeAttribute('data-gold');
  }
  document.addEventListener('animationend',faded);
  document.addEventListener('focusin',focus);
  return ()=>{
    observer.disconnect();
    stopField?.();
    stopInteraction?.();
    clearTimeout(timer);
    document.removeEventListener('animationend',faded);
    document.removeEventListener('focusin',focus);
    visible.forEach(deactivate);
  };
}

const controls = 'a[href],button,summary';

function interaction() {
  const sparks:HTMLElement[] = [];
  let press:Animation|undefined;
  function activate(event:MouseEvent) {
    const control = event.target instanceof Element && event.target.closest(controls);
    if (!control || (event.defaultPrevented && !control.matches('footer a[href="#top"]'))) return;
    const box = event.detail ? null : control.getBoundingClientRect();
    const x = box ? box.left+box.width/2 : event.clientX;
    const y = box ? box.top+box.height/2 : event.clientY;
    press?.cancel();
    press = control.animate([
      {scale:1},{scale:.97,color:'var(--light)',textShadow:'0 0 10px #ffd87599',offset:.2},{scale:1}
    ],{duration:500,easing:'ease-out'});
    for (let i=0;i<7;i++) {
      if (!sparks[i]) {
        const spark = document.createElement('i');
        spark.className = 'spark';
        spark.setAttribute('aria-hidden','true');
        document.body.append(spark);
        sparks.push(spark);
      }
      const spark = sparks[i];
      for (const animation of spark.getAnimations()) animation.cancel();
      spark.animate([
        {transform:`translate(${x}px,${y}px)`,opacity:.85},
        {transform:`translate(${x+(i-3)*7}px,${y-12-Math.random()*28}px)`,opacity:0}
      ],{duration:520+Math.random()*260,easing:'ease-out'});
    }
  }
  document.addEventListener('click',activate);
  return ()=>{
    document.removeEventListener('click',activate);
    press?.cancel();
    sparks.forEach(s=>s.remove());
  };
}
