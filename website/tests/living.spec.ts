import { test, expect } from '@playwright/test';

test.beforeEach(async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('./#top');
  await page.getByLabel('Motion').selectOption('full');
});

test('sacred feedback shares one burst across keyboard and pointer',async({page})=>{
  const action = page.locator('summary').first();
  await action.hover();
  await expect(action).toHaveCSS('color','rgb(255, 231, 163)');
  await action.press('Enter');
  await expect(page.locator('details[open]').first()).toBeVisible();
  await expect(page.locator('.spark')).toHaveCount(7);
  await action.click();
  await expect(page.locator('.spark')).toHaveCount(7);
  await page.getByLabel('Motion').selectOption('off');
  await expect(page.locator('.spark')).toHaveCount(0);
});

test('halo settles and fades without consuming inscription lights',async({page})=>{
  await page.mouse.move(150,300);
  const halo = page.locator('.halo');
  await expect(halo).toHaveCount(1);
  await page.mouse.move(650,320);
  await expect.poll(async()=>Math.round((await halo.boundingBox())!.x)).toBe(570);
  await expect(halo).toHaveCSS('opacity','0');
  await page.mouse.move(500,320);
  await page.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerleave')));
  await expect(halo).toHaveCSS('opacity','0');
  await expect(page.locator('.embers i')).toHaveCount(24);
  await page.getByLabel('Motion').selectOption('reduced');
  await expect(halo).toHaveCount(0);
});

test('artwork moves within its frame and settles on exit',async({page})=>{
  const art=page.locator('#wanderer figure img');
  await page.locator('#wanderer figure').hover({position:{x:120,y:150}});
  await expect.poll(()=>art.evaluate(el=>parseFloat(getComputedStyle(el).translate))).toBeLessThan(-1);
  expect(await art.evaluate(el=>Math.abs(parseFloat(getComputedStyle(el).translate)))).toBeLessThanOrEqual(6);
  await page.mouse.move(5,5);
  await expect(art).toHaveCSS('translate','none');
});

test('chapters track anchors and reserve the desktop gutter',async({page})=>{
  const rail=page.getByRole('navigation',{name:'Chapters'});
  await expect(rail).toBeHidden();
  await page.goto('./#craft');
  await expect(rail.locator('a')).toHaveCount(7);
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href','#craft');
  expect((await rail.boundingBox())!.x).toBeGreaterThan(await page.locator('#wanderer figure').evaluate(el=>el.getBoundingClientRect().right));
  await rail.locator('[href="#arsenal"]').press('Enter');
  await expect(page).toHaveURL(/#arsenal$/);
  await expect(page.locator('#tools-title')).toBeFocused();
  await expect(page.locator('#tools-title')).toBeInViewport();
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href','#arsenal');
  // A pending hero resize must not interrupt the next chapter scroll.
  await page.setViewportSize({width:1441,height:900});
  await rail.locator('[href="#craft"]').press('Enter');
  await expect(page).toHaveURL(/#craft$/);
  await expect(page.locator('#craft-title')).toBeFocused();
  await expect(page.locator('#craft-title')).toBeInViewport();
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href','#craft');
  await page.setViewportSize({width:1024,height:768});
  await expect(rail).toBeHidden();
});

test('horizon returns focus without a new entrance',async({page})=>{
  await expect(page.locator('footer p')).toContainText('I forge systems that endure.');
  const back = page.getByRole('link',{name:/Return to the Beginning/});
  await back.scrollIntoViewIfNeeded();
  expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(0);
  await back.press('Enter');
  await expect(page.locator('.spark')).toHaveCount(7);
  await expect(page.locator('main')).toBeFocused();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await expect(page.locator('dialog')).toBeHidden();
  for (const mode of ['full','reduced','off']) {
    await page.getByLabel('Motion').selectOption(mode);
    await page.evaluate(()=>history.replaceState(history.state,'','#summoning'));
    await back.click();
    await expect(page).toHaveURL(/#top$/);
    await expect(page.locator('main')).toBeFocused();
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
    await expect(page.locator('dialog')).toBeHidden();
  }
});

test('touch activation uses a single burst without pointer motion',async({browser,baseURL})=>{
  const page = await browser.newPage({baseURL,hasTouch:true,viewport:{width:390,height:844}});
  await page.goto('./#craft');
  await page.getByLabel('Motion').selectOption('full');
  const summary = page.locator('.steps summary').nth(1);
  await summary.tap();
  await expect(page.locator('.steps details[open]')).toHaveCount(1);
  await expect(page.locator('.spark')).toHaveCount(7);
  await expect(page.locator('.halo')).toHaveCount(0);
  await page.getByLabel('Motion').selectOption('reduced');
  await summary.tap();
  await expect(page.locator('.steps details[open],.spark,.halo')).toHaveCount(0);
  await page.close();
});

test('pointer proximity leaves assigned lights and the reserve alone',async({page})=>{
  await page.locator('#mastery').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await page.waitForSelector('.embers [data-phase=attracted]');
  await page.mouse.move(740,250,{steps:12});
  await expect(page.locator('.embers [data-phase].near')).toHaveCount(0);
  expect(await page.locator('.embers .near').count()).toBeLessThanOrEqual(3);
  expect(await page.locator('.embers i:not([data-phase])').count()).toBeGreaterThanOrEqual(4);
  await expect(page.locator('#focus-title')).not.toHaveAttribute('data-writing','',{timeout:7000});
});

test('early passage defers the first light pool until arrival finishes',async({page})=>{
  await page.addInitScript(()=>{
    let finish!:()=>void;
    const finished = new Promise<void>(resolve=>{finish=resolve});
    if (location.hash==='#top') Object.defineProperty(window,'kirArrival',{configurable:true,
      get:()=>({ready:Promise.resolve(),finished,skipTransition:finish}),set:()=>{}
    });
    window.addEventListener('finish-test',finish);
    new MutationObserver(records=>{
      for (const record of records) for (const node of record.addedNodes) {
        if (node instanceof Element && node.matches('.embers')) {
          const root = document.documentElement;
          root.dataset.pools = String(Number(root.dataset.pools || 0)+1);
        }
      }
    }).observe(document,{childList:true,subtree:true});
  });
  await page.reload();
  await expect(page.locator('.embers')).toHaveCount(0);
  await page.evaluate(()=>window.dispatchEvent(new Event('finish-test')));
  await expect(page.locator('.embers i')).toHaveCount(24);
  await expect(page.locator('html')).toHaveAttribute('data-pools','1');
  await page.locator('#navigation a').nth(2).click();
  await expect(page).toHaveURL(/journey\/$/);
  await expect(page.locator('.inner h1 .formed').first()).toBeAttached();
  await expect(page.locator('.embers i')).toHaveCount(24);
  await expect(page.locator('html')).toHaveAttribute('data-pools','1');
});

test('pointer bursts commit only the latest artwork position per frame',async({page})=>{
  const writes = await page.locator('.hero').evaluate(async hero=>{
    const mist = hero.querySelector('.mist')!;
    let count = 0;
    const observer = new MutationObserver(records=>{ count+=records.length; });
    observer.observe(mist,{attributes:true,attributeFilter:['style']});
    for (let x=100;x<=500;x+=10) hero.dispatchEvent(new PointerEvent('pointermove',{
      bubbles:true,clientX:x,clientY:300,pointerType:'mouse'
    }));
    await new Promise(requestAnimationFrame);
    observer.disconnect();
    return count;
  });
  expect(writes).toBe(1);
});
