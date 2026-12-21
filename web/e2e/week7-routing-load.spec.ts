import { expect, test } from '@playwright/test';

test('loads layout and resources from the Web mock', async ({ page }) => {
  await page.goto('/week7');

  await expect(
    page.getByRole('heading', { name: 'ทรัพยากรตัวอย่าง' })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'หน้าบัญชีตัวอย่าง' })
  ).toBeVisible();
  await expect(page.getByText('Notebook')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(
    'สถานะ UI: ยังไม่ได้เข้าสู่ระบบตัวอย่าง'
  );
});

test('demo login changes UI state and can sign out', async ({ page }) => {
  await page.goto('/week7');

  await page.getByRole('button', { name: 'เข้าสู่ระบบตัวอย่าง' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'สถานะ UI: เข้าระบบตัวอย่างในหน้านี้แล้ว'
  );

  await page.getByRole('button', { name: 'ออกจากระบบตัวอย่าง' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'สถานะ UI: ยังไม่ได้เข้าสู่ระบบตัวอย่าง'
  );
});

test('account preview is directly accessible and not protected', async ({ page }) => {
  await page.goto('/week7/account');

  await expect(
    page.getByRole('heading', { name: 'หน้า account preview' })
  ).toBeVisible();
  await expect(page.getByText('ไม่มี authorization check')).toBeVisible();
});

test('shows empty state from an empty fixture on client navigation', async ({ page }) => {
  await page.goto('/week7/account');
  await page.route('**/week7/resources.json', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  );
  await page.getByRole('link', { name: 'หน้าทรัพยากร' }).click();
  await expect(page.getByText('ไม่พบ resources ใน mock')).toBeVisible();
});

test('shows an HTTP error for a missing fixture response', async ({ page }) => {
  await page.goto('/week7/account');
  await page.route('**/week7/resources.json', route =>
    route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' })
  );
  await page.getByRole('link', { name: 'หน้าทรัพยากร' }).click();
  await expect(page.getByRole('alert')).toHaveText('HTTP 404');
});

test('shows a network error when the fixture request is aborted', async ({ page }) => {
  await page.goto('/week7/account');
  await page.route('**/week7/resources.json', route => route.abort());
  await page.getByRole('link', { name: 'หน้าทรัพยากร' }).click();
  await expect(page.getByRole('alert')).toHaveText('โหลดข้อมูลตัวอย่างไม่สำเร็จ');
});

test('rejects JSON with the wrong shape', async ({ page }) => {
  await page.goto('/week7/account');
  await page.route('**/week7/resources.json', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '[{"id":"bad","code":"BAD","name":"Broken","isActive":"yes"}]'
    })
  );
  await page.getByRole('link', { name: 'หน้าทรัพยากร' }).click();
  await expect(page.getByRole('alert')).toHaveText('ข้อมูลตัวอย่างไม่ตรงรูปแบบ');
  await expect(page.getByText('Broken')).toHaveCount(0);
});

test('shows empty state', async ({ page }) => {
  await page.goto('/week7/account');
  await page.route('**/week7/resources.json', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  );
  await page.getByRole('link', { name: 'หน้าทรัพยากร' }).click();
  await expect(page.getByText('ไม่พบ resources ใน mock')).toBeVisible();
});