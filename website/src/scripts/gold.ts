// Each group follows DOM order, except the explicit order for the gate.
const groups = [
  '.hero .crest, .hero h1, .hero .role, .hero .ornament, .actions .plaque:first-child',
  '#wanderer .ornament, #wanderer h2, #wanderer figure, #wanderer .link',
  '.tools li', '.pillars li', '.steps summary', '.creed summary',
  '.inner h1', '.inner .study h2, .inner.study h2, .flow', '.tool h4',
  '.projects article', '.chronicle li', '.folio',
  '#viewer, #buttons button',
  '#summoning .ornament, #summoning h2, #summoning a',
  'footer .horizon, footer a'
];

export function goldenFlow(gate:HTMLDialogElement|null) {
  const sequences = gate?.open
    ? [['.gate-seal','.welcome','.invitation','p'].map(selector=>gate.querySelector(selector)!)]
    : groups.map(selector=>Array.from(document.querySelectorAll(selector)));
  const order = sequences.flat();
  const visible = new Set<Element>();
  let timer = 0;
  let last:Element|undefined;

  function next() {
    const items = order.filter(item=>visible.has(item));
    if (!items.length) return;
    const index = last ? (items.indexOf(last)+1) % items.length : 0;
    const item = items[index];
    last = item;
    item.setAttribute('data-gold','');
    const end = !sequences.find(group=>group.includes(item))?.includes(items[index+1]);
    // The single horizon SVG has three lighting positions.
    const steps = item.matches('.horizon') ? 3 : 1;
    timer = window.setTimeout(next, 900 * (steps - 1) + (end ? 1500 + 1800 : 900));
  }
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const item = entry.target;
      if (entry.isIntersecting) visible.add(item);
      else {
        visible.delete(item);
        item.removeAttribute('data-gold');
      }
    }
    if (!last || !visible.has(last)) {
      clearTimeout(timer);
      last = undefined;
      next();
    }
  });
  for (const item of order) observer.observe(item);
  function faded(event:AnimationEvent) {
    if (event.animationName.startsWith('gold-')) (event.target as Element).removeAttribute('data-gold');
  }
  document.addEventListener('animationend',faded);
  return ()=>{
    observer.disconnect();
    clearTimeout(timer);
    document.removeEventListener('animationend',faded);
    for (const item of visible) item.removeAttribute('data-gold');
  };
}
