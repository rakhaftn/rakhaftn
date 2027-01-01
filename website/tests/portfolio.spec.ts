import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320,390,768,1024,1440,1920]) {
  test('production layout at '+width, async ({page})=>{
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',r=>{ if(r.status()>=400) errors.push(r.url()); });
    await page.setViewportSize({width,height:900});
    await page.goto('./');
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>{ i.loading='eager';return i.decode(); }));
    });
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('.tools li')).toHaveCount(11);
    await expect(page.locator('.projects article')).toHaveCount(4);
    expect(await page.evaluate(()=>[...document.links].filter(a=>a.hash&&!document.getElementById(a.hash.slice(1))).length)).toBe(0);
    if(width<951) await page.getByRole('button',{name:'Menu'}).click();
    await page.getByRole('link',{name:'Process'}).click();
    await page.locator('summary').nth(2).press('Enter');
    await expect(page.locator('details[open] p')).toContainText('incrementally');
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
