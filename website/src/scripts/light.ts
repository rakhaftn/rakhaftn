import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function start(hero:HTMLElement, limited:boolean) {
  gsap.registerPlugin(ScrollTrigger);
  const effects = gsap.context(()=>{
    if (!limited) {
      const scrub = Number(getComputedStyle(hero).getPropertyValue('--scroll-scrub'));
      // Half the overscan covers the downward drift, including on reverse scroll.
      gsap.to('.landscape',{ yPercent:1.2, scale:1.025, ease:'none',
        scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub} });
    }
  });
  ScrollTrigger.refresh();
  return ()=>effects.revert();
}
