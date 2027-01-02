const skies = '.hero, #wanderer, #mastery, #summoning, footer';
const artifacts = [
  skies, '.crest', '.hero h1', '.chapter:not(#arsenal) .heading h2', '.inner h1',
  '.pillars li', '.steps summary', '.creed li', '.projects article', '.folio',
  '.chronicle', '#viewer', '#the-northern-star'
].join(',');

// Small composited points replace the full-size canvas and its repaint loop.
function embers(host:Element) {
  const sky = document.createElement('div');
  sky.className = 'embers';
  sky.setAttribute('aria-hidden','true');
  const count = host.matches('.hero') ? 12 : 6;
  for (let i=0; i<count; i++) {
    const point = document.createElement('i');
    point.style.left = (5 + (i*37)%90)+'%';
    point.style.width = (1 + i%4)+'px';
    point.style.animationDuration = (9 + (i*7)%10)+'s';
    point.style.animationDelay = (-2.3*i)+'s';
    sky.append(point);
  }
  host.append(sky);
}

export function goldenFlow(gate:HTMLDialogElement|null) {
  const order = gate?.open
    ? ['.gate-seal','.welcome','.invitation','p'].map(selector=>gate.querySelector(selector)!)
    : Array.from(document.querySelectorAll('.tools li'));
  const visible = new Set<Element>();
  let timer = 0;
  let last:Element|undefined;
  function next() {
    const items = order.filter(item=>visible.has(item));
    if (!items.length) return;
    const index = last ? (items.indexOf(last)+1) % items.length : 0;
    last = items[index];
    last.setAttribute('data-gold','');
    timer = window.setTimeout(next, index === items.length-1 ? 1500 + 1800 : 900);
  }
  function deactivate(item:Element) {
    item.removeAttribute('data-gold');
    item.removeAttribute('data-celestial');
    if (item.matches(skies)) {
      item.classList.remove('visible-scene');
      item.querySelector(':scope > .embers')?.remove();
    }
  }
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) {
        visible.delete(target);
        deactivate(target);
      } else if (!visible.has(target)) {
        visible.add(target);
        if (order.includes(target)) continue;
        target.setAttribute(target.matches('.crest') ? 'data-gold' : 'data-celestial','');
        if (target.matches(skies)) {
          target.classList.add('visible-scene');
          embers(target);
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
  return ()=>{
    observer.disconnect();
    clearTimeout(timer);
    document.removeEventListener('animationend',faded);
    visible.forEach(deactivate);
  };
}
