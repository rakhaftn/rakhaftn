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
  await expect(page.locator('#tools-title')).toBeFocused();
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href','#arsenal');
  await page.setViewportSize({width:1024,height:768});
  await expect(rail).toBeHidden();
});

test('horizon returns focus without a new entrance',async({page})=>{
  await expect(page.locator('footer p')).toContainText('I forge systems that endure.');
  await page.getByRole('link',{name:/Return to the Beginning/}).press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await expect(page.locator('dialog')).toBeHidden();
});
