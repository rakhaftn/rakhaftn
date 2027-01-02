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
async function apply() {
  const current = ++version;
  cleanup?.();
  cleanup = undefined;
  picker.value = saved;
  const active = !document.hidden && picker.value === 'full' && !system.matches;
  root.dataset.motion = active ? 'full' : picker.value === 'off' ? 'off' : 'reduced';
  if (system.matches && picker.value === "full") picker.value = "reduced";
  if (gate?.open && picker.value !== 'full') gate.close();
  if (!active || !hero || arriving) return;
  if (gate?.open) {
    // The dialog shares the landscape. Decode it before the two layers overlap.
    for (const image of hero.querySelectorAll('img')) void image.decode().catch(()=>{});
  }
  try {
    const { start } = await import('./light');
    if (version === current) cleanup = start(hero, Boolean(limited), gate);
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
void apply();

const early = window as Window & {kirArrival?:ViewTransition|null};
window.onpagereveal = event => arrive(event.viewTransition);
if (early.kirArrival) arrive(early.kirArrival);
delete early.kirArrival;

function arrive(viewTransition:ViewTransition|null) {
  if (!viewTransition) {
    delete root.dataset.lightFocus;
    return;
  }
  // A second navigation can invalidate the snapshots before first paint.
  void viewTransition.ready.catch(() => {});
  if (root.dataset.motion === 'off') {
    delete root.dataset.lightFocus;
    return viewTransition.skipTransition();
  }
  arriving = true;
  if (hero) void apply();
  const interrupt = () => viewTransition.skipTransition();
  const controller = new AbortController();
  for (const type of ['pointerdown','keydown','wheel']) {
    window.addEventListener(type, interrupt, {signal:controller.signal, passive:true});
  }
  const stop = monitorFrames();
  function finish() {
    stop?.();
    delete root.dataset.lightFocus;
    controller.abort();
    arriving = false;
    if (hero) void apply();
  }
  void viewTransition.finished.then(finish,finish);
}

function monitorFrames() {
  if (root.dataset.motion !== 'full' || root.hasAttribute('data-light-focus')) return;
  let frame = 0, last = 0, slow = 0;
  function sample(now:number) {
    slow = last && now-last > 28 ? slow+1 : 0;
    last = now;
    // Choose the cheaper filter on the next navigation, never halfway through a fade.
    if (slow >= 5) {
      try { sessionStorage.setItem('kir-slow-focus','1'); } catch {}
    } else frame = requestAnimationFrame(sample);
  }
  frame = requestAnimationFrame(sample);
  return () => cancelAnimationFrame(frame);
}
gate?.querySelector('button')?.addEventListener('click',()=>{
  const stop = monitorFrames();
  if (stop) gate.addEventListener('close',stop,{once:true});
},{once:true});
