import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function start(hero:HTMLElement, limited:boolean, gate:HTMLDialogElement|null) {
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
  const canvas = hero.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  let frame=0, last=0, width=0, height=0;
  const motes=Array.from({length:limited ? 12 : innerWidth<700 ? 26 : 62},()=>({
    x:Math.random(), y:Math.random(), radius:.65+Math.random()*1.4,
    speed:.009+Math.random()*.022, phase:Math.random()*6.28
  }));
  const resize = new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;
    height=entry.contentRect.height;
    const ratio=Math.min(devicePixelRatio,limited ? 1 : 1.5);
    canvas.width=width*ratio;
    canvas.height=height*ratio;
    ctx?.setTransform(ratio,0,0,ratio,0,0);
  });
  resize.observe(canvas);
  function paint(now:number) {
    if (!ctx) return;
    frame=requestAnimationFrame(paint);
    if (now-last < (limited ? 65 : 32)) return;
    last=now;
    const t=now/1000;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#fff1bb';
    ctx.shadowColor='#ffbd41';
    ctx.shadowBlur=8;
    for (const m of motes) {
      const y=1-((m.y+t*m.speed)%1);
      const x=m.x*width+18*Math.sin(t*.43+m.phase);
      const middle=Math.abs(x-width/2)<Math.min(320,width*.38) && y>.32 && y<.85;
      ctx.globalAlpha=(middle ? .14 : .95)*Math.sin(Math.PI*y)*(.6+.4*Math.sin(t*.9+m.phase));
      ctx.beginPath();
      ctx.arc(x,y*height,m.radius,0,Math.PI*2);
      ctx.fill();
    }
  }
  function syncPaint() {
    cancelAnimationFrame(frame);
    if (!gate?.open && hero.classList.contains('visible-scene')) frame=requestAnimationFrame(paint);
  }
  if (gate?.open) gate.addEventListener('close',syncPaint,{once:true});
  const observer=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      entry.target.classList.toggle('visible-scene',entry.isIntersecting);
      if (entry.target===hero) syncPaint();
    }
  });
  observer.observe(hero);
  const about=document.querySelector('.about');
  if (about) observer.observe(about);
  return ()=>{
    cancelAnimationFrame(frame);
    gate?.removeEventListener('close',syncPaint);
    observer.disconnect();
    resize.disconnect();
    ctx?.clearRect(0,0,width,height);
    effects.revert();
  };
}
