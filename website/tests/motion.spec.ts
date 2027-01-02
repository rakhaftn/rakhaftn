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
  await expect(page.locator('main')).toBeFocused();
  await expect(page.locator('#awakening')).toBeHidden();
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
    a instanceof CSSAnimation && ['depart','arrive','focus-realm','drift'].includes(a.animationName)))).toBe(false);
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

test('slow-frame fallback keeps the scale and fade until cleanup',async({page})=>{
  await page.goto('./about/');
  await page.getByLabel('Motion').selectOption('full');
  await page.evaluate(()=>sessionStorage.setItem('kir-slow-focus','1'));
  await page.locator('nav a').nth(1).click();
  await page.waitForFunction(()=>{
    const names = document.getAnimations().map(a=>(a as CSSAnimation).animationName);
    return names.includes('drift') && names.includes('arrive') && !names.includes('focus-realm');
  },undefined,{timeout:5000});
  await expect(page.locator('html')).not.toHaveAttribute('data-light-focus','');
  await expect(page.locator('.projects')).toBeVisible();
});
