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
