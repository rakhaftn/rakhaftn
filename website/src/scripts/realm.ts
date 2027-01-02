import { goldenFlow } from './gold';
const menu = document.querySelector<HTMLButtonElement>('.menu')!;
const nav = document.querySelector('nav')!;
function close() { menu.setAttribute('aria-expanded','false'); }
menu.onclick = () => {
  if (menu.getAttribute('aria-expanded') === 'true') return close();
  menu.setAttribute('aria-expanded','true');
  nav.querySelector('a')?.focus();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    close();
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target as Node)) close();
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target as Node) && event.target !== menu) close();
});

const picker = document.querySelector('select')!;
const system = matchMedia('(prefers-reduced-motion: reduce)');
const limited = navigator.hardwareConcurrency <= 2 ||
  (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
let saved = document.documentElement.dataset.motion || 'reduced';
const hero = document.querySelector<HTMLElement>('.hero');
const root = document.documentElement;
let cleanup: (()=>void) | undefined;
let version = 0;
const gate = document.querySelector<HTMLDialogElement>('#awakening');
if (!gate) {
  try { sessionStorage.setItem('kir-visited','1'); } catch {}
}
let arriving = false;
let stopGold: (()=>void) | undefined;
function syncGold() {
  stopGold?.();
  stopGold = undefined;
  if (!arriving && !document.hidden && root.dataset.motion === 'full' && !gate?.classList.contains('entering')) {
    try {
      stopGold = goldenFlow(gate);
    } catch (error) {
      root.removeAttribute('data-priming');
      console.warn('Lighting unavailable',error);
    }
  }
}
gate?.querySelector('button')?.addEventListener('click',syncGold);
gate?.addEventListener('close',syncGold);
async function apply() {
  const current = ++version;
  cleanup?.();
  cleanup = undefined;
  picker.value = saved;
  const active = !document.hidden && picker.value === 'full' && !system.matches;
  root.dataset.motion = active ? 'full' : picker.value === 'off' ? 'off' : 'reduced';
  if (system.matches && picker.value === "full") picker.value = "reduced";
  if (gate?.open && picker.value !== 'full') gate.close();
  syncGold();
  if (!active || !hero || arriving) return;
  if (gate?.open) {
    // The dialog shares the landscape. Decode it before the two layers overlap.
    for (const image of hero.querySelectorAll('img')) void image.decode().catch(()=>{});
  }
  if (limited) return;
  try {
    const { start } = await import('./light');
    if (version === current) cleanup = start(hero);
  } catch (error) {
    console.warn('Ambient motion unavailable',error);
  }
}
picker.disabled = false;
picker.onchange = () => {
  saved = picker.value;
  try { localStorage.setItem('kir-motion',saved); } catch {}
  void apply();
};
system.addEventListener('change',apply);
document.addEventListener('visibilitychange',apply);
if (hero) chapters();

const early = window as Window & {kirArrival?:ViewTransition|null};
window.onpagereveal = event => arrive(event.viewTransition);
if (early.kirArrival) arrive(early.kirArrival);
else {
  // pagereveal runs before the first frame and may start a passage itself.
  requestAnimationFrame(()=>{ if (!version) void apply(); });
}
delete early.kirArrival;

function arrive(viewTransition:ViewTransition|null) {
  if (!viewTransition) return;
  // If the browser cannot capture a snapshot, show the live destination.
  void viewTransition.ready.catch(() => viewTransition.skipTransition());
  if (root.dataset.motion === 'off') {
    viewTransition.skipTransition();
    return void apply();
  }
  arriving = true;
  if (root.dataset.motion === 'full') root.setAttribute('data-priming','');
  void apply();
  const interrupt = () => viewTransition.skipTransition();
  const controller = new AbortController();
  for (const type of ['pointerdown','keydown','wheel']) {
    window.addEventListener(type, interrupt, {signal:controller.signal, passive:true});
  }
  function finish() {
    controller.abort();
    delete root.dataset.direction;
    arriving = false;
    if (hero) void apply();
    else syncGold();
  }
  void viewTransition.finished.then(finish,finish);
}

function chapters() {
  const rail = document.createElement('nav');
  rail.className = 'chapters';
  rail.setAttribute('aria-label','Chapters');
  const sections = Array.from(document.querySelectorAll<HTMLElement>('section.chapter[id]'));
  const links = sections.map(section=>{
    const title = section.querySelector('h2')!;
    const link = document.createElement('a');
    link.href = '#'+section.id;
    const label = section.querySelector('.ornament')!.textContent+' — '+title.textContent;
    link.setAttribute('aria-label',label);
    link.onclick = event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(history.state,'',link.hash);
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
    };
    rail.append(link);
    return link;
  });
  document.body.append(rail);
  const wide = matchMedia('(min-width:1360px) and (min-height:520px)');
  let active = -1;
  let tops:number[] = [];
  let bottom = 0;
  function update() {
    const line = scrollY+innerHeight*.32;
    const last = scrollY+innerHeight >= bottom-2;
    const index = last ? links.length-1 : tops.filter(top=>top<=line).length-1;
    if (active===index) return;
    active = index;
    rail.toggleAttribute('data-visible',index>=0);
    links.forEach((link,i)=>{
      if (i===index) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
      link.classList.toggle('read',i<index);
    });
  }
  function measure() {
    bottom = document.body.scrollHeight;
    tops = sections.map(section=>section.offsetTop);
    update();
  }
  const observer = new ResizeObserver(measure);
  function sync() {
    if (wide.matches) {
      observer.observe(document.body);
      sections.forEach(section=>observer.observe(section));
      window.addEventListener('scroll',update);
      measure();
    } else {
      observer.disconnect();
      window.removeEventListener('scroll',update);
    }
  }
  wide.addEventListener('change',sync);
  sync();
}

document.querySelector<HTMLAnchorElement>('footer a[href="#top"]')?.addEventListener('click',event=>{
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== '#top') history.pushState(history.state,'','#top');
  document.querySelector('main')?.focus({preventScroll:true});
  window.scrollTo({top:0});
});
