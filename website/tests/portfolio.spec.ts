import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Runs in the page. Keep the live DOM for local anchors and read each linked page once.
async function brokenFragments() {
  const route = (url: URL) => url.pathname.replace(/\/$/, '') + url.search;
  const pages = new Map([[route(new URL(location.href)), document]]);
  const broken: string[] = [];
  for (const link of document.links) {
    const url = new URL(link.href);
    if (!url.hash || !['http:', 'https:'].includes(url.protocol) || url.origin !== location.origin) continue;

    const key = route(url);
    let target = pages.get(key);
    if (!target) {
      url.hash = '';
      const response = await fetch(url);
      if (!response.ok || route(new URL(response.url)) !== key) {
        broken.push(link.href);
        continue;
      }
      target = new DOMParser().parseFromString(await response.text(), 'text/html');
      pages.set(key, target);
    }
    if (!target.getElementById(decodeURIComponent(link.hash.slice(1)))) broken.push(link.href);
  }
  return broken;
}

test('fragment IDs belong to their destination document', async ({page})=>{
  await page.goto('./');
  await page.evaluate(()=>{
    document.body.insertAdjacentHTML('beforeend', `
      <a href="#ma%69n">Valid here</a>
      <a href="./about/#%72ust">Valid on About</a>
      <a href="#rust">Missing here</a>
      <a href="./about#craft">Missing on About</a>
      <a href="https://example.org/#external">External</a>
      <a href="mailto:example@example.org#other">Mail</a>`);
  });
  expect(await page.evaluate(brokenFragments)).toEqual([
    new URL('#rust', page.url()).href,
    new URL('./about#craft', page.url()).href,
  ]);
});

for (const width of [320,390,768,1024,1440,1920]) {
  test('production layout at '+width, async ({page})=>{
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',r=>{ if(r.status()>=400) errors.push(r.url()); });
    await page.setViewportSize({width,height:900});
    await page.goto('./');
    if (await page.locator('#awakening[open]').count()) await page.keyboard.press('Escape');
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>{ i.loading='eager';return i.decode(); }));
    });
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('.tools li')).toHaveCount(11);
    const gap = await page.evaluate(()=>{
      const top = document.querySelector('#mastery .ornament')!.getBoundingClientRect().top;
      return top-document.querySelector('.tools')!.getBoundingClientRect().bottom;
    });
    const [min,max] = width<700 ? [36,48] : width<951 ? [48,64] : [64,80];
    expect(gap).toBeGreaterThanOrEqual(min);
    expect(gap).toBeLessThanOrEqual(max);
    await expect(page.locator('.projects article')).toHaveCount(4);
    expect(await page.evaluate(brokenFragments)).toEqual([]);
    if(width<951) await page.getByRole('banner').getByRole('button',{name:'Menu',exact:true}).click();
    await page.getByRole('link',{name:'Journey',exact:true}).click();
    await expect(page.locator('.chronicle')).toBeVisible();
    await page.goto('./#craft');
    await page.locator('.steps summary').nth(2).press('Enter');
    await expect(page.locator('.steps details[open] p')).toContainText('incrementally');
    expect(errors).toEqual([]);
  });
}
test('motion, keyboard and accessibility',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.getByLabel('Motion').selectOption('off');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
});

test('catalog, direct refresh, breadcrumbs and supporting detail', async ({page})=>{
  await page.goto('./projects/');
  await expect(page.locator('.projects article')).toHaveCount(6);
  for (const id of ['be-ready','bmn-peminjaman','gema','hapiyo','nextock']) {
    await page.locator('#'+id+' a').first().click();
    await page.reload();
    await expect(page).toHaveURL(new RegExp('/projects/'+id+'/$'));
    await expect(page.locator('figure ol li')).toHaveCount(4);
    await page.locator('.crumbs').getByText('Projects').click();
  }
  await page.goto('./');
  await page.locator('.tools a').first().press('Enter');
  await expect(page.locator('.tool:target')).toBeVisible();
  await page.goto('./');
  for (const selector of ['.pillars','.creed']) {
    await page.locator(selector+' summary').first().press('Enter');
    await expect(page.locator(selector+' details[open] p').first()).toBeVisible();
  }
});

test('archive controls and reading paths',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('./architecture/');
  await page.locator('a[href$="/architecture/checkout/"]').click();
  await page.reload();
  await page.getByText('Full size',{exact:true}).press('Enter');
  const pan=page.locator('#pan');
  await expect(page.locator('output')).toHaveText('100%');

  await pan.press('ArrowRight');
  await expect.poll(()=>pan.evaluate(p=>p.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button',{name:'Reset'}).press('Enter');
  await expect.poll(()=>pan.evaluate(p=>p.scrollWidth-p.clientWidth)).toBe(0);
  await page.locator('a[href$="/knowledge/closing/"]').click();
  await page.locator('.crumbs').getByText('Knowledge').click();
  await expect(page.locator('.shelf')).toHaveCount(3);
});

test('navigation remains available without scripts', async ({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:640}});
  await page.goto('./about/');
  await expect(page.locator('#navigation')).toBeVisible();
  await page.locator('#navigation a[href$="/projects/"]').click();
  await expect(page.locator('h1')).toHaveText('The Expeditions');
  await page.close();
});

test('landscape menu keeps the final link in reach',async({page})=>{
  await page.setViewportSize({width:667,height:320});
  await page.goto('./');
  if (await page.locator('#awakening[open]').count()) await page.keyboard.press('Escape');
  await page.locator('.menu').click();
  const last=page.locator('#navigation a').last();
  await last.focus();
  await expect(last).toBeInViewport({ratio:1});
});

for (const width of [390,1440]) {
  test('project cover requests and decoding at '+width, async ({page,baseURL})=>{
    await page.setViewportSize({width,height:900});
    const failures:string[] = [];
    page.on('response',response=>{
      if (response.status() >= 400) failures.push(response.status()+' '+response.url());
    });
    page.on('requestfailed',request=>{
      if (['image','font','stylesheet','script'].includes(request.resourceType())) failures.push(request.url());
    });
    const check = async ()=>{
      const covers = page.locator('.projects article > img');
      await expect(covers).toHaveCount(4);
      for (const id of ['gema','hapiyo','nextock','ai-central']) {
        const cover = page.locator('#'+id+' > img');
        await expect(cover).toHaveAttribute('src',new URL('covers/'+id+'.svg',baseURL).pathname);
        expect(await cover.evaluate(async (image:HTMLImageElement)=>{
          image.loading='eager';
          await image.decode();
          return image.naturalWidth>0 && image.naturalHeight>0;
        })).toBe(true);
      }
      expect(failures).toEqual([]);
    };
    await page.goto('./projects/');
    await check();
    await page.reload();
    await check();
    await page.goto('./about/');
    if (width < 951) await page.locator('.menu').click();
    await page.locator('nav a[href$="/projects/"]').click();
    await check();
    await page.goBack();
    await page.goForward();
    await check();
  });
}
