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
let saved = '';
try { saved = localStorage.getItem('kir-motion') || ''; } catch {}
const hero = document.querySelector<HTMLElement>('.hero');
const root = document.documentElement;
let cleanup: (()=>void) | undefined;
let version = 0;
async function apply() {
  const current = ++version;
  cleanup?.();
  cleanup = undefined;
  picker.value = ['off','reduced','full'].includes(saved) ? saved : system.matches || limited ? 'reduced' : 'full';
  const active = !document.hidden && picker.value === 'full' && !system.matches;
  root.dataset.motion = active ? 'full' : picker.value === 'off' ? 'off' : 'reduced';
  if (system.matches && picker.value === "full") picker.value = "reduced";
  if (!active || !hero) return;
  const { start } = await import('./light');
  if (version === current) cleanup = start(hero, Boolean(limited));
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
