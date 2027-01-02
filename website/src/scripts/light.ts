import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function start(hero:HTMLElement, limited:boolean) {
  gsap.registerPlugin(ScrollTrigger);
  // Global refresh resets window scroll mid-navigation. Measure only the hero.
  ScrollTrigger.config({autoRefreshEvents:'none'});
  const effects = gsap.context(()=>{
    if (!limited) {
      const scrub = Number(getComputedStyle(hero).getPropertyValue('--scroll-scrub'));
      // Half the overscan covers the downward drift, including on reverse scroll.
      const landscape = gsap.to('.landscape',{ yPercent:1.2, scale:1.025, ease:'none',
        scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub} });
      const resize = new ResizeObserver(()=>landscape.scrollTrigger?.refresh());
      resize.observe(hero);
      return ()=>resize.disconnect();
    }
  });
  return ()=>effects.revert();
}
