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
  expect(settings).toEqual([expect.stringMatching(/^(2200ms|2[.]2s)$/),'11px','1.045']);
  await page.keyboard.press('Escape');
  await page.locator('nav a').first().click();
  await page.locator('nav a').nth(2).click();
  await expect(page).toHaveURL(/journey\/$/);
  await expect.poll(()=>page.evaluate(()=>document.getAnimations().some(a=>
    a instanceof CSSAnimation && ['arrive','focus-realm'].includes(a.animationName)))).toBe(false);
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
  await page.locator('nav a').last().click();
  await expect(page).toHaveURL(/#summoning$/);
  await expect(page.locator('#summoning')).toBeInViewport();
  await expect(page.locator('.ghost')).toHaveAttribute('href',/^https:\/\/github.com\//);
});

test('home remains usable without scripts',async({browser,baseURL})=>{
  const page = await browser.newPage({baseURL,javaScriptEnabled:false});
  await page.goto('./');
  await expect(page.locator('dialog')).toBeHidden();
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
    'animationName' in a && a.animationName === 'arrive' && a.effect?.getTiming().duration === 2200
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
    const samples = await page.evaluate(()=>{
      const animations = document.getAnimations() as CSSAnimation[];
      const focus = animations.find(a=>a.animationName === 'focus-realm')!;
      const fade = animations.find(a=>a.animationName === 'arrive')!;
      const root = document.documentElement;
      // Freeze both timelines so WebKit cannot advance between setting time and reading styles.
      focus.pause();
      fade.pause();
      const values = [0,550,1100,1650].map(time=>{
        focus.currentTime = fade.currentTime = time;
        const pair = getComputedStyle(root,'::view-transition-image-pair(root)');
        return {
          blur:parseFloat(pair.filter.slice(5)),
          scale:new DOMMatrix(pair.transform).a,
          opacity:Number(getComputedStyle(root,'::view-transition-new(root)').opacity)
        };
      });
      focus.play();
      fade.play();
      return values;
    });
    expect(samples.map(s=>s.blur)).toEqual([0,5.5,11,5.5]);
    expect(samples[2].scale).toBeCloseTo(1.045,3);
    expect(samples[2].opacity).toBeCloseTo(.5,2);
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
