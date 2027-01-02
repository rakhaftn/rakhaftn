import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function start(hero:HTMLElement, limited:boolean) {
  gsap.registerPlugin(ScrollTrigger);
  const effects = gsap.context(()=>{
    for (const heading of document.querySelectorAll('.heading, .projects article, .folio')) {
      if (heading.getBoundingClientRect().top < innerHeight) continue;
      gsap.from(heading, { y:16, opacity:.8, duration:.8, clearProps:'transform,opacity', ease:'power2.out',
        scrollTrigger:{trigger:heading,start:'top 94%',once:true} });
    }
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
