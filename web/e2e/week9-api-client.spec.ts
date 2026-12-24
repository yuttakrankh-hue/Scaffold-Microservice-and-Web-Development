import { expect, test } from '@playwright/test';

const ORDER_PATH = '/api/week8/orders';

test('sends POST with productId and quantity only and renders 201 summary', async ({ page }) => {
  const requests: Array<{ method: string; path: string; body: unknown }> = [];

  await page.route(`**${ORDER_PATH}`, async (route) => {
    const request = route.request();
    requests.push({
      method: request.method(),
      path: new URL(request.url()).pathname,
      body: request.postDataJSON()
    });

    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        orderId: 'week8-order-1',
        orderStatus: 'placed',
        paymentStatus: 'unpaid',
        item: {
          productId: 'notebook',
          productName: 'สมุด',
          unitPriceSatang: 12900,
          quantity: 2,
          lineTotalSatang: 25800
        },
        totalSatang: 25800
      })
    });
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('2');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  const summary = page.getByRole('status');
  await expect(summary).toContainText('ส่งคำสั่งซื้อสำเร็จ (mock)');
  await expect(summary).toContainText('สมุด');
  await expect(summary).toContainText('12,900 สตางค์');
  await expect(summary).toContainText('25,800 สตางค์');
  await expect(summary).toContainText('258 บาท');

  expect(requests).toHaveLength(1);
  expect(requests[0]?.method).toBe('POST');
  expect(requests[0]?.path).toBe(ORDER_PATH);
  expect(requests[0]?.body).toEqual({ productId: 'notebook', quantity: 2 });
  expect(Object.keys(requests[0]?.body as Record<string, unknown>).sort()).toEqual([
    'productId',
    'quantity'
  ]);
});

test('shows pending state and disables submit button until client finishes', async ({ page }) => {
  let requests = 0;
  let releaseRoute: (() => void) | undefined;

  await page.route(`**${ORDER_PATH}`, async (route) => {
    requests += 1;
    await new Promise<void>((resolve) => {
      releaseRoute = resolve;
    });
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        orderId: 'week8-order-pending',
        orderStatus: 'placed',
        paymentStatus: 'unpaid',
        item: {
          productId: 'notebook',
          productName: 'สมุด',
          unitPriceSatang: 12900,
          quantity: 1,
          lineTotalSatang: 12900
        },
        totalSatang: 12900
      })
    });
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('1');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByRole('status')).toContainText('กำลังส่งคำสั่งซื้อ...');
  await expect(page.getByRole('button', { name: 'กำลังส่ง...' })).toBeDisabled();
  expect(requests).toBe(1);

  releaseRoute?.();

  await expect(page.getByRole('status')).toContainText('129 บาท');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('handles 422 HTTP error distinctly and preserves form values', async ({ page }) => {
  let capturedBody: unknown = null;

  await page.route(`**${ORDER_PATH}`, async (route) => {
    capturedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง',
        message: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก',
        fieldErrors: {
          productId: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก'
        }
      })
    });
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('3');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByRole('alert')).toContainText('ข้อมูลคำสั่งซื้อไม่ถูกต้อง');
  await expect(page.locator('#product-error')).toHaveText(
    'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก'
  );
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('3');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
  expect(capturedBody).toEqual({ productId: 'notebook', quantity: 3 });
});

test('handles 500 HTTP error distinctly and preserves form values', async ({ page }) => {
  await page.route(`**${ORDER_PATH}`, async (route) => {
    await route.fulfill({
      status: 500,
      contentType: 'text/plain',
      body: 'internal server error'
    });
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('4');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('เกิดข้อผิดพลาดในการส่งคำสั่งซื้อ');
  await expect(alert).toContainText('เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP 500)');
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('4');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('handles route.abort as network error distinctly and preserves form values', async ({
  page
}) => {
  await page.route(`**${ORDER_PATH}`, async (route) => {
    await route.abort('failed');
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('5');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('การเชื่อมต่อล้มเหลว');
  await expect(alert).toContainText(
    'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'
  );
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('5');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});
