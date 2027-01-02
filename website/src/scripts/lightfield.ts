export function lightfield() {
  const sky = document.createElement('div');
  sky.className = 'embers';
  sky.setAttribute('aria-hidden','true');
  const pool = Array.from({length:24},()=>{
    const point = document.createElement('i');
    point.style.left = (4+92*Math.random())+'%';
    point.style.top = (7+86*Math.random())+'%';
    point.style.width = (1+2.4*Math.random())+'px';
    point.style.animationDuration = (8+10*Math.random())+'s';
    point.style.animationDelay = (-30*Math.random())+'s';
    sky.append(point);
    return point;
  });
  document.body.append(sky);
  const stopPointer = celestialPointer(pool);

  const headings = document.querySelectorAll<HTMLElement>('.heading h2,.inner:not(.study) > h1,#the-northern-star');
  const flights = new Map<HTMLElement,Flight>();
  let writing:ReturnType<typeof prepare>|undefined;
  let frame = 0;
  let disposed = false;
  let recovery = 0;
  // Rebase paused lights if their viewport-relative drift anchors move.
  function rebase() {
    if (writing) writing.dirty = true;
    for (const [point,f] of flights) {
      if (f.release) continue;
      const rect = point.getBoundingClientRect();
      f.x = rect.left-f.dx;
      f.y = rect.top-f.dy;
    }
  }
  window.addEventListener('resize',rebase);
  const resize = new ResizeObserver(()=>{ if (writing) writing.dirty = true; });

  function finish() {
    if (!writing) return;
    clearTimeout(recovery);
    const {heading,original} = writing;
    resize.unobserve(heading);
    heading.replaceChildren(...original);
    heading.removeAttribute('data-writing');
    if (writing.label===null) heading.removeAttribute('aria-label');
    else heading.setAttribute('aria-label',writing.label);
    writing = undefined;
    for (const trip of flights.values()) trip.release ||= performance.now();
  }

  function gather(letter:Letter, box:DOMRect, now:number) {
    const x = box.left+letter.x, y = box.top+letter.y;
    // Sample free lights only at dispatch, before any frame writes.
    const free = pool.filter(p=>!flights.has(p)).map(point=>{
      const rect = point.getBoundingClientRect();
      const dx = x-rect.left, dy = y-rect.top;
      return {point,rect,dx,dy,distance:dx*dx+dy*dy};
    }).sort((a,b)=>a.distance-b.distance);
    // Approach from opposite sides when the pool allows it.
    const first = free[0];
    const other = free.find(p=>p.dx*first.dx+p.dy*first.dy<0) ?? free[1];
    for (const {point,rect} of [first,other]) {
      const jitter = ()=>Math.random()-.5;
      flights.set(point,{letter,start:now,duration:405+Math.random()*80,
        x:rect.left+jitter()*7,y:rect.top+jitter()*12,bend:jitter()*110,
        dx:0,dy:0,release:0});
      point.style.animationPlayState = 'paused';
      point.classList.remove('near');
      point.dataset.phase = 'attracted';
    }
  }

  function tick(now:number) {
    frame = 0;
    const box = writing?.heading.getBoundingClientRect();
    if (writing && box) {
      const w = writing;
      if (w.dirty) {
        for (const letter of w.letters) {
          const r = letter.node.getBoundingClientRect();
          letter.x = r.left-box.left+r.width/2;
          letter.y = r.top-box.top+r.height/2;
        }
        w.dirty = false;
      }
      if (box.bottom<0 || box.top>innerHeight) finish();
      else if (now>=w.next && w.index<w.letters.length && flights.size<=pool.length-6) {
        gather(w.letters[w.index++],box,now);
        w.next = Math.max(now+90,w.next+w.interval);
      }
    }
    // After a delayed frame, keep converged lights in place until their letter's turn.
    const nextLetter = writing?.letters[writing.formed];
    for (const [point,f] of flights) {
      const age = now-f.start;
      if (!f.release && box) {
        const t = Math.min(1,age/f.duration);
        const u = t*t*(3-2*t);
        f.dx = (box.left+f.letter.x-f.x)*u+Math.sin(Math.PI*u)*f.bend;
        f.dy = (box.top+f.letter.y-f.y)*u-Math.sin(Math.PI*u)*30;
        if (age>=f.duration && point.dataset.phase==='attracted') {
          point.dataset.phase = 'inscription';
          f.letter.arrivals++;
        }
        if (writing && f.letter===nextLetter && !f.letter.formed && f.letter.arrivals===2) {
          f.letter.formed = now;
          f.letter.node.classList.add('formed');
          if (++writing.formed===writing.letters.length) writing.end = now+300;
        }
        if (f.letter.formed && now-f.letter.formed>=60 && age>=f.duration) f.release = now;
      }
      const t = f.release ? Math.min(1,(now-f.release)/480) : 0;
      if (t===1) {
        point.style.removeProperty('translate');
        point.style.removeProperty('animation-play-state');
        delete point.dataset.phase;
        flights.delete(point);
      } else {
        if (t>0 && point.dataset.phase!=='release') point.dataset.phase = 'release';
        const weight = 1-t*t*(3-2*t);
        point.style.translate = (f.dx*weight-Math.sin(weight*Math.PI)*f.bend)+'px '+f.dy*weight+'px';
      }
    }
    if (writing?.end && now>=writing.end) finish();
    if (writing || flights.size) frame = requestAnimationFrame(tick);
  }

  function showFocused(event:Event) {
    if (writing && event.target instanceof Element &&
        writing.heading.closest('section,article,main')?.contains(event.target)) finish();
  }
  document.addEventListener('focusin',showFocused);
  document.addEventListener('pointerdown',showFocused);
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const heading = entry.target as HTMLElement;
      if (!entry.isIntersecting && entry.boundingClientRect.bottom>0) continue;
      observer.unobserve(heading);
      heading.removeAttribute('data-awaiting');
      completed.add(heading);
      if (!entry.isIntersecting || entry.boundingClientRect.top < 0 ||
          heading.closest(':target:not(body)') || heading.matches(':focus-within')) continue;
      finish();
      writing = prepare(heading);
      recovery = window.setTimeout(finish,6000);
      resize.observe(heading);
      if (!frame) frame = requestAnimationFrame(tick);
    }
  },{rootMargin:'0px 0px -24% 0px'});
  // Transfer the pre-paint guard to the individual headings synchronously.
  for (const heading of headings) {
    if (!completed.has(heading) && heading.textContent?.trim() && !heading.closest(':target:not(body)')) {
      heading.setAttribute('data-awaiting','');
    }
  }
  document.documentElement.removeAttribute('data-priming');
  void document.fonts.ready.then(()=>{
    if (disposed) return;
    for (const heading of headings) {
      if (heading.hasAttribute('data-awaiting')) observer.observe(heading);
    }
  }).catch(()=>headings.forEach(h=>h.removeAttribute('data-awaiting')));
  return ()=>{
    disposed = true;
    cancelAnimationFrame(frame);
    finish();
    document.removeEventListener('focusin',showFocused);
    document.removeEventListener('pointerdown',showFocused);
    window.removeEventListener('resize',rebase);
    resize.disconnect();
    observer.disconnect();
    headings.forEach(h=>h.removeAttribute('data-awaiting'));
    stopPointer();
    sky.remove();
  };
}

const completed = new WeakSet<Element>();
type Letter = {node:HTMLElement,x:number,y:number,arrivals:number,formed:number};
type Flight = {
  letter:Letter,start:number,duration:number,x:number,y:number,bend:number,
  dx:number,dy:number,release:number
};

function prepare(heading:HTMLElement) {
  const original = Array.from(heading.childNodes);
  const label = heading.getAttribute('aria-label');
  const letters:Letter[] = [];
  const nodes = Array.from(heading.textContent ?? '',char=>{
    if (!char.trim()) return char;
    const node = document.createElement('span');
    node.textContent = char;
    letters.push({node,x:0,y:0,arrivals:0,formed:0});
    return node;
  });
  heading.setAttribute('aria-label',heading.textContent!);
  heading.setAttribute('data-writing','');
  heading.replaceChildren(...nodes);
  return {heading,original,label,letters,index:0,formed:0,next:performance.now(),end:0,dirty:true,
    interval:Math.max(90,Math.min(130,2100/letters.length))};
}

function celestialPointer(pool:HTMLElement[]) {
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const halo = document.createElement('div');
  halo.className = 'halo';
  halo.setAttribute('aria-hidden','true');
  let idle = 0;
  let pending:PointerEvent|null = null;
  let frame = 0;
  let next = 0;
  let nearby:HTMLElement[] = [];
  let art:HTMLElement|null = null;
  let bounds:DOMRect;
  let offset = 0;
  function resetArt() {
    art?.style.removeProperty('translate');
    art = null;
  }
  function hide() {
    cancelAnimationFrame(frame);
    pending = null;
    resetArt();
    clearTimeout(idle);
    halo.style.opacity = '0';
    nearby.forEach(p=>p.classList.remove('near'));
    nearby = [];
  }
  function displacement(position:number,size:number) {
    return Math.max(-6,Math.min(6,12*position/size-6));
  }
  function move(event:PointerEvent) {
    if (event.pointerType==='touch') return hide();
    if (!pending) frame = requestAnimationFrame(render);
    pending = event;
  }
  function render() {
    const event = pending!;
    pending = null;
    const {clientX:x,clientY:y,timeStamp:now} = event;
    const target = event.target instanceof Element ? event.target : null;
    const scene = target?.closest('.hero,#wanderer figure');
    const layer = scene ? scene.querySelector<HTMLElement>(':scope > .mist,:scope > img:not(.landscape)') : null;
    if (layer!==art || (art && offset!==scrollY)) {
      if (scene && layer) bounds = scene.getBoundingClientRect();
      offset = scrollY;
      if (layer!==art) resetArt();
      art = layer;
    }
    if (art) {
      const dx = displacement(x-bounds.left,bounds.width);
      const dy = displacement(y-bounds.top,bounds.height);
      art.style.translate = `${dx}px ${dy}px`;
    }
    if (now>=next) {
      next = now+180;
      // Approximate proximity from drift anchors without measuring animated layout.
      const points = pool.filter(p=>!p.dataset.phase &&
        Math.hypot(parseFloat(p.style.left)*innerWidth/100-x,parseFloat(p.style.top)*innerHeight/100-y)<150).slice(0,3);
      for (const p of nearby) if (!points.includes(p)) p.classList.remove('near');
      for (const p of points) if (!nearby.includes(p)) p.classList.add('near');
      nearby = points;
    }
    halo.style.transform = `translate(${x}px,${y}px)`;
    halo.style.opacity = target?.closest('a,button,summary,select') ? '.12' : '.08';
    clearTimeout(idle);
    idle = window.setTimeout(hide,600);
  }
  function stop() {
    hide();
    halo.remove();
    document.removeEventListener('pointermove',move);
    document.removeEventListener('pointerleave',hide);
    window.removeEventListener('resize',resetArt);
    window.removeEventListener('blur',hide);
    window.removeEventListener('pageswap',hide);
  }
  function sync() {
    if (!fine.matches) return stop();
    document.body.append(halo);
    document.addEventListener('pointermove',move,{passive:true});
    document.addEventListener('pointerleave',hide);
    window.addEventListener('resize',resetArt);
    window.addEventListener('blur',hide);
    window.addEventListener('pageswap',hide);
  }
  sync();
  fine.addEventListener('change',sync);
  return ()=>{ fine.removeEventListener('change',sync); stop(); };
}
