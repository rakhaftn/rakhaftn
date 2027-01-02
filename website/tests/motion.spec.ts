import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Welcome is modal, keyboard accessible and session scoped', async ({page})=>{
  await page.goto('./');
  const button = page.getByRole('button',{name:/Welcome/i});
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName(/welcome.*enter kir’s portfolio/i);
  await expect(page.locator('#awakening')).not.toContainText(/click to enter/i);
  await page.keyboard.press('Tab');
  await expect(page.locator('header :focus')).toHaveCount(0);
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
  await button.press('Space');
  await expect(page.locator('.hero')).toHaveCSS('filter',/blur\([1-9]/);
  expect(await page.locator('.hero').evaluate(hero=>
    hero.getAnimations().find(a=>(a as CSSAnimation).animationName==='awaken')?.effect?.getTiming().duration
  )).toBe(1500);
  await expect(page.locator('main')).toBeFocused();
  await expect(page.locator('#awakening')).toBeHidden();
  await expect(page.locator('.hero')).toHaveCSS('filter','none');
  await expect(page.locator('#awakening')).not.toHaveClass(/entering/);
  await expect(page.locator('.hero')).toHaveClass(/visible-scene/);
  await page.reload();
  await expect(button).toBeHidden();
  await page.getByRole('link',{name:'About',exact:true}).click();
  await page.goBack();
  await expect(button).toBeHidden();
});

test('direct links bypass Welcome and preserve history',async({page})=>{
  await page.goto('./projects/gema/');
  await page.locator('.brand').click();
  await expect(page.locator('dialog')).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/projects\/gema\/$/);
  await page.goForward();
  await expect(page.locator('.hero')).toBeVisible();
});

test('full focus timing, interruption and rapid navigation', async ({page})=>{
  await page.goto('./about/');
  await page.getByLabel('Motion').selectOption('full');
  await page.getByRole('link',{name:'Projects',exact:true}).click();
  await expect(page).toHaveURL(/projects\/$/);
  const settings = await page.evaluate(()=>{
    const css = getComputedStyle(document.documentElement);
    return ['--focus-time','--focus-blur','--focus-scale'].map(key=>css.getPropertyValue(key).trim());
  });
  expect(settings).toEqual([expect.stringMatching(/^(1300ms|1[.]3s)$/),'11px','1.065']);
  await page.keyboard.press('Escape');
  await page.locator('nav a').first().click();
  await page.locator('nav a').nth(2).click();
  await expect(page).toHaveURL(/journey\/$/);
  await expect.poll(()=>page.evaluate(()=>document.getAnimations().some(a=>
    a instanceof CSSAnimation && ['depart','arrive','focus-realm','darken'].includes(a.animationName)))).toBe(false);
  await expect(page.locator('.chronicle')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-light-focus','');
});

test('native scroll, parallax and motion switching',async({page})=>{
  await page.goto('./#top');
  await page.getByLabel('Motion').selectOption('full');
  const art = page.locator('.landscape');
  await expect(page.locator('.hero')).toHaveClass(/visible-scene/);
  expect(await art.evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--scroll-scrub')))).toBe(1.2);
  await page.evaluate(()=>scrollTo({top:350,behavior:'instant'}));
  expect(await page.evaluate(()=>scrollY)).toBe(350);
  await expect.poll(()=>art.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBeGreaterThan(1);
  for (const mode of ['reduced','off']) {
    await page.getByLabel('Motion').selectOption(mode);
    await expect(page.locator('html')).toHaveAttribute('data-motion',mode);
    await expect(art).toHaveCSS('transform','none');
    await expect(page.locator('.heading').last()).toHaveCSS('opacity','1');
  }
  await page.locator('#navigation a').last().click();
  await expect(page).toHaveURL(/#summoning$/);
  await expect(page.locator('#summoning')).toBeInViewport();
  await expect(page.locator('.ghost')).toHaveAttribute('href',/^https:\/\/github.com\//);
});

test('home remains usable without scripts',async({browser,baseURL})=>{
  const page = await browser.newPage({baseURL,javaScriptEnabled:false});
  await page.goto('./');
  await expect(page.locator('dialog')).toBeHidden();
  await expect(page.getByRole('heading',{name:'The Pillars of Mastery'})).toHaveCSS('opacity','1');
  await expect(page.getByRole('heading',{name:'The Pillars of Mastery'})).toBeVisible();
  await expect(page.locator('.embers,[data-awaiting]')).toHaveCount(0);
  await page.locator('.actions a').first().click();
  await expect(page.locator('#wanderer')).toBeInViewport();
  await page.close();
});

test('storage and animation failures leave navigation available',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}}));
  await page.route('**/light*.js',route=>route.abort());
  await page.goto('./');
  await expect(page.locator('dialog')).toBeHidden();
  await page.locator('nav a').first().click();
  await expect(page).toHaveURL(/about\/$/);
});

test('browser runs the focus animation and respects Off', async ({page})=>{
  await page.setViewportSize({width:960,height:420});
  await page.goto('./about/');
  await page.getByLabel('Motion').selectOption('full');
  await page.locator('nav a').nth(1).click();
  await page.waitForFunction(()=>document.getAnimations().some(a=>
    'animationName' in a && a.animationName === 'arrive' && a.effect?.getTiming().duration === 1300
  ), undefined, {timeout:5000});
  await page.getByLabel('Motion').selectOption('off');
  await page.locator('nav a').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0);
});

test('Full retains blur, scale and fade across visits despite the old slow-frame flag',async({page})=>{
  await page.setViewportSize({width:960,height:540});
  await page.goto('./about/');
  await page.getByLabel('Motion').selectOption('full');
  await page.evaluate(()=>sessionStorage.setItem('kir-slow-focus','1'));
  const filter = () => page.evaluate(()=>
    getComputedStyle(document.documentElement,'::view-transition-image-pair(root)').filter);
  for (const destination of ['Projects','About','Journey']) {
    await page.getByRole('link',{name:destination,exact:true}).click();
    await page.waitForFunction(()=>document.getAnimations().some(a=>
      (a as CSSAnimation).animationName === 'focus-realm'),undefined,{timeout:5000});
    const reverse = destination === 'About';
    await expect(page.locator('html')).toHaveAttribute('data-direction',reverse?'reverse':'forward');
    const samples = await page.evaluate(()=>{
      const animations = document.getAnimations() as CSSAnimation[];
      if (document.querySelector("[data-celestial],.embers")) throw Error("Decorative motion active during passage");
      const tracks = animations.filter(a=>['depart','arrive','focus-realm','darken'].includes(a.animationName));
      // Freeze the common timeline while reading each snapshot's computed transform.
      tracks.forEach(a=>a.pause());
      const samples = [0,24,36,48,60,72,85,100].map(percent=>{
        tracks.forEach(a=>a.currentTime = percent * 13);
        const style = (part:string)=>getComputedStyle(document.documentElement,'::view-transition-'+part+'(root)');
        const filter = style('image-pair').filter;
        return {
          blur:filter==='none' ? 0 : parseFloat(filter.slice(5)),
          darkness:Number(getComputedStyle(document.documentElement,'::view-transition-group(passage)').opacity),
          outgoing:new DOMMatrix(style('old').transform).a,
          incoming:new DOMMatrix(style('new').transform).a,
          opacity:Number(style('new').opacity)
        };
      });
      tracks.forEach(a=>a.play());
      return samples;
    });
    const expectedBlur = [0,0,5.5,11,5.5,0,0,0];
    samples.forEach((sample,i)=>expect(sample.blur).toBeCloseTo(expectedBlur[i],3));
    expect(samples[3].darkness).toBeCloseTo(.45,3);
    expect(samples[0].darkness).toBe(0);
    expect(samples[7].darkness).toBe(0);
    expect(samples[3].opacity).toBeCloseTo(.5,2);
    expect(samples[0].outgoing).toBeCloseTo(1,3);
    expect(samples[5].outgoing).toBeCloseTo(reverse ? .935 : 1.065,3);
    expect(samples[0].incoming).toBeCloseTo(reverse ? 1.045 : .955,3);
    expect(samples[7].incoming).toBeCloseTo(1,3);
    for (let i=1;i<samples.length;i++) {
      const direction = reverse ? -1 : 1;
      expect(direction*(samples[i].incoming-samples[i-1].incoming)).toBeGreaterThan(0);
      expect(direction*(samples[i].outgoing-samples[i-1].outgoing)).toBeGreaterThanOrEqual(0);
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-direction');
    await expect.poll(filter).toBe('none');
    await expect(page.locator('html')).not.toHaveAttribute('data-light-focus','');
  }
});

test('Reduced navigation stays free of blur',async({page})=>{
  await page.goto('./about/');
  await page.getByLabel('Motion').selectOption('reduced');
  await page.locator('nav a').nth(1).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
  expect(await page.evaluate(()=>
    getComputedStyle(document.documentElement,'::view-transition-image-pair(root)').filter
  )).toBe('none');
  await expect(page.locator('.projects')).toBeVisible();
});

test('depth and history determine passage direction',async({page})=>{
  await page.goto('./projects/');
  await page.getByLabel('Motion').selectOption('full');
  async function passage(direction:string) {
    await expect(page.locator('html')).toHaveAttribute('data-direction',direction);
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).not.toHaveAttribute('data-direction');
  }
  await page.locator('#gema a').first().click();
  await passage('forward');
  await page.locator('.crumbs').getByText('Projects').click();
  await passage('reverse');
  await page.goBack();
  await passage('reverse');
  await page.goForward();
  await passage('forward');
});

test('gold follows visible Arsenal order and stops outside Full',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('kir-motion','full'));
  await page.goto('./#arsenal');
  await page.evaluate(()=>document.querySelector('#arsenal')!.scrollIntoView({behavior:'instant'}));
  await expect(page.locator(".tools li").first()).toHaveCSS("animation-name","gold-frame");
  await expect(page.locator(".tools img").first()).toHaveCSS("animation-duration","1.5s");
  for (const title of ['Rust','TypeScript','Python']) {
    await expect(page.locator('.tools [data-gold]').last()).toHaveText(title);
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await expect(page.locator('.tools [data-gold]')).toHaveCount(0);
  await expect(page.locator('.crest[data-gold]')).toBeAttached();
  for (const mode of ['reduced','off']) {
    await page.getByLabel('Motion').selectOption(mode);
    await expect(page.locator('[data-gold]')).toHaveCount(0);
  }
});

test('celestial light moves locally and stops offscreen or outside Full',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('kir-motion','full'));
  await page.goto('./#top');
  const spark = page.locator('.embers i').first();
  await expect(spark).toHaveCSS('animation-name','drift');
  const initial = await spark.evaluate(el=>getComputedStyle(el).transform);
  await expect.poll(()=>spark.evaluate(el=>getComputedStyle(el).transform)).not.toBe(initial);
  await expect(page.locator('.hero h1')).toHaveCSS('animation-name','astral');
  await expect(page.locator('.landscape')).toHaveAttribute('src','/rakhaftn/profile/gate.webp');
  for (const [selector,name] of [
    ['.pillars li','satellite'],['.steps summary','satellite'],
    ['.creed li','glint'],['.projects article','reflection']
  ]) {
    const item = page.locator(selector).first();
    await item.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await expect(spark).toBeAttached();
    await expect(page.locator('.hero')).not.toHaveClass(/visible-scene/);
    await expect(item).toHaveCSS('animation-name','none');
    await expect.poll(()=>item.evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe(name);
    const position = ()=>item.evaluate(el=>getComputedStyle(el,'::after').transform);
    const start = await position();
    await expect.poll(position).not.toBe(start);
  }
  await expect(page.locator('.pillars li[data-celestial]')).toHaveCount(0);
  await expect(page.locator('.steps img').first()).toHaveAttribute('src','/rakhaftn/profile/understand.svg');
  for (const mode of ['reduced','off']) {
    await page.getByLabel('Motion').selectOption(mode);
    await expect(page.locator('[data-celestial],.embers')).toHaveCount(0);
    await expect(page.locator('.projects article').first()).toHaveCSS('animation-name','none');
  }
});

test('inscription borrows existing lights, spells a wrapped heading and releases them',async({page})=>{
  await page.setViewportSize({width:320,height:800});
  await page.addInitScript(()=>localStorage.setItem('kir-motion','full'));
  await page.goto('./#top');
  const heading = page.locator('#focus-title');
  await expect(heading).toHaveAttribute('data-awaiting','');
  await expect(heading).toHaveCSS('opacity','0');
  await expect(heading).toHaveCSS('background-image','none');
  await expect(heading).toHaveCSS('text-shadow','none');
  await expect(page.getByRole('heading',{name:'The Pillars of Mastery'})).toHaveCount(1);
  await expect(page.locator('.embers')).toHaveAttribute('aria-hidden','true');
  const pool = await page.locator('.embers i').elementHandles();
  expect(pool).toHaveLength(24);
  await expect(page.locator(".embers")).toHaveCount(1);
  const result = await heading.evaluate(async title=>{
    const height = title.clientHeight;
    const points = [...document.querySelectorAll<HTMLElement>('.embers i')];
    const start = points.map(p=>p.getBoundingClientRect());
    const order:string[] = [];
    let ghost = false, premature = false, visibleLight = false;
    let jump = 0, released = false, free = points.length;
    const launched = new Set<Element>();
    const observer = new MutationObserver(()=>{
      const prefix = [...title.querySelectorAll('.formed')].map(n=>n.textContent).join('');
      if (prefix && prefix!==order.at(-1)) {
        if (points.filter(p=>p.dataset.phase==='inscription').length<2) premature = true;
        order.push(prefix);
      }
      for (const letter of title.querySelectorAll('span:not(.formed)')) {
        const style = getComputedStyle(letter);
        if (style.opacity!=='0' || style.textShadow!=='none' || style.backgroundImage!=='none') ghost = true;
      }
      points.forEach((p,i)=>{
        if (p.dataset.phase==='release') released = true;
        if (p.dataset.phase==='attracted' && !launched.has(p)) {
          if (!prefix && Number(getComputedStyle(p).opacity)>0) visibleLight = true;
          const r = p.getBoundingClientRect();
          if (launched.size<2) jump = Math.max(jump,Math.hypot(r.x-start[i].x,r.y-start[i].y));
          launched.add(p);
        }
      });
      free = Math.min(free,points.filter(p=>!p.dataset.phase).length);
    });
    observer.observe(title,{attributes:true,subtree:true});
    observer.observe(points[0].parentElement!,{attributes:true,attributeFilter:['data-phase'],subtree:true});
    scrollTo({top:title.getBoundingClientRect().top+scrollY-500,behavior:'instant'});
    await new Promise<void>(resolve=>{
      function settled() {
        if (released && !title.hasAttribute('data-writing') && points.every(p=>!p.dataset.phase)) resolve();
        else requestAnimationFrame(settled);
      }
      requestAnimationFrame(settled);
    });
    observer.disconnect();
    return {order,released,jump,free,height,final:title.clientHeight,ghost,premature,visibleLight};
  });
  const text = 'ThePillarsofMastery';
  expect(result.order).toEqual(Array.from(text,(_,i)=>text.slice(0,i+1)));
  expect(result).toMatchObject({ghost:false,premature:false,visibleLight:true});
  await expect(heading).toHaveCSS('opacity','1');
  await expect(heading.locator('span')).toHaveCount(0);
  expect(result.height).toBeGreaterThan(60);
  expect(result.height).toBe(result.final);
  expect(result.jump).toBeLessThan(16);
  expect(result.free).toBeGreaterThan(0);
  expect(result.released).toBe(true);
  await expect(page.locator('.embers [data-phase]')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'The Pillars of Mastery'})).toBeVisible();
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.setViewportSize({width:850,height:390});
  await heading.scrollIntoViewIfNeeded();
  await expect(heading.locator('span')).toHaveCount(0);
  expect(await pool[0].evaluate(p=>p===document.querySelector('.embers i'))).toBe(true);
});

test('inscription handles rapid scrolling, focus and motion cleanup',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('kir-motion','full'));
  await page.goto('./#top');
  const title = page.locator('#tools-title');
  await expect(title).toHaveAttribute('data-awaiting','');
  await title.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
  await expect(title).toHaveAttribute('data-writing','');
  await page.setViewportSize({width:390,height:844});
  await page.locator('.tools a').first().focus();
  await expect(page.locator('.tools li').first()).toHaveCSS('opacity','1');
  await expect(title).not.toHaveAttribute('data-writing');
  for(const id of ['#craft','#creed','#expeditions','#summoning']) {
    await page.locator(id).evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  }
  await expect(page.locator('[data-writing]')).toHaveCount(0);
  for(const mode of ['reduced','off','full']) {
    await page.getByLabel('Motion').selectOption(mode);
    await expect(page.locator('.embers')).toHaveCount(mode==='full'?1:0);
    if (mode!=='full') {
      await expect(page.locator('[data-awaiting],[data-writing]')).toHaveCount(0);
      await expect(page.locator('#focus-title')).toHaveCSS('opacity','1');
    }
  }
  await page.goto('./#craft');
  await expect(page.locator('#craft-title')).toHaveText('The Path of Craft');
  await expect(page.locator('#craft-title span')).toHaveCount(0);
});

test('inscription keeps the incoming title blank through navigation until convergence',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('kir-motion','full');
    if (!location.pathname.endsWith('/journey/')) return;
    function sample() {
      const h = document.querySelector('.inner h1');
      if (h?.querySelector('.formed')) return;
      if (h && h.getBoundingClientRect().height && getComputedStyle(h).opacity!=='0') {
        const letters = [...h.querySelectorAll('span')];
        if (!letters.length || letters.some(l=>getComputedStyle(l).opacity!=='0')) {
          document.documentElement.setAttribute('data-flash','');
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.goto('./about/');
  await page.getByRole('link',{name:'Journey',exact:true}).click();
  const title = page.getByRole('heading',{name:'The Chronicle',exact:true});
  await expect(title.locator('.formed').first()).toBeAttached();
  await expect(page.locator('[data-flash]')).toHaveCount(0);
  await expect(title).toHaveCount(1);
  await expect(title.locator('span')).toHaveCount(0);
  await expect(title).toHaveCSS('opacity','1');
});

test('inscription fails open if the application module cannot load',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('kir-motion','full'));
  await page.route('**/*',route=>route.request().resourceType()==='script' ? route.abort() : route.continue());
  await page.goto('./#top');
  await expect(page.locator('#tools-title')).toHaveCSS('opacity','1');
  await expect(page.locator('[data-priming],[data-awaiting],.embers')).toHaveCount(0);
});
