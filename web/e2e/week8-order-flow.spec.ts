import { expect, test } from '@playwright/test';

const ORDER_PATH = '/api/week8/orders';

test('rejects quantity zero before sending', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === ORDER_PATH) {
      requests += 1;
    }
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('จำนวน').fill('0');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99')).toBeVisible();
  expect(requests).toBe(0);
});

test('rejects quantity 100 and 1.5 before sending and preserves form values', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === ORDER_PATH) {
      requests += 1;
    }
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');

  await page.getByLabel('จำนวน').fill('100');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();
  await expect(page.locator('#quantity-error')).toHaveText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
  await expect(page.getByLabel('จำนวน')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('100');

  await page.getByLabel('จำนวน').fill('1.5');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();
  await expect(page.locator('#quantity-error')).toHaveText('กรุณาระบุจำนวนเป็นจำนวนเต็ม');
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('1.5');

  expect(requests).toBe(0);
});

test('submits productId and quantity only for notebook x 2 and shows mock summary', async ({
  page
}) => {
  const sentBodies: unknown[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === ORDER_PATH) {
      sentBodies.push(request.postDataJSON());
    }
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('2');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  const summary = page.getByRole('status');
  await expect(summary).toContainText('ส่งคำสั่งซื้อสำเร็จ (mock)');
  await expect(summary).toContainText('placed');
  await expect(summary).toContainText('unpaid');
  await expect(summary).toContainText('สมุด');
  await expect(summary).toContainText('12,900 สตางค์');
  await expect(summary).toContainText('25,800 สตางค์');
  await expect(summary).toContainText('258 บาท');

  expect(sentBodies).toEqual([{ productId: 'notebook', quantity: 2 }]);
  expect(Object.keys(sentBodies[0] as Record<string, unknown>).sort()).toEqual([
    'productId',
    'quantity'
  ]);
});

test('accepts boundary quantities 1 and 99', async ({ page }) => {
  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');

  await page.getByLabel('จำนวน').fill('1');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();
  await expect(page.getByRole('status')).toContainText('129 บาท');
  await expect(page.getByRole('status')).toContainText('12,900 สตางค์');

  await page.getByLabel('จำนวน').fill('99');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();
  await expect(page.getByRole('status')).toContainText('12,771 บาท');
  await expect(page.getByRole('status')).toContainText('1,277,100 สตางค์');
});

test('shows pending state and disables submit button while waiting', async ({ page }) => {
  let requests = 0;
  let releaseRequest: (() => void) | undefined;

  await page.route(`**${ORDER_PATH}`, async (route) => {
    requests += 1;
    await new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    await route.continue();
  });

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('2');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByRole('status')).toContainText('กำลังส่งคำสั่งซื้อ...');
  const pendingButton = page.getByRole('button', { name: 'กำลังส่ง...' });
  await expect(pendingButton).toBeDisabled();
  expect(requests).toBe(1);

  releaseRequest?.();

  await expect(page.getByRole('status')).toContainText('258 บาท');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('shows validation error on 422 response and preserves form values', async ({ page }) => {
  await page.route(`**${ORDER_PATH}`, (route) =>
    route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง',
        message: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก',
        fieldErrors: {
          productId: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก'
        }
      })
    })
  );

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('3');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.locator('#product-error')).toHaveText(
    'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก'
  );
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('3');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('shows HTTP 500 error and preserves form values', async ({ page }) => {
  await page.route(`**${ORDER_PATH}`, (route) =>
    route.fulfill({ status: 500, contentType: 'text/plain', body: 'server error' })
  );

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('3');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByRole('alert')).toContainText(
    'เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP 500)'
  );
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('3');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('shows network error when request is aborted and preserves form values', async ({ page }) => {
  await page.route(`**${ORDER_PATH}`, (route) => route.abort('failed'));

  await page.goto('/week8', { waitUntil: 'networkidle' });
  await page.getByLabel('สินค้า').selectOption('notebook');
  await page.getByLabel('จำนวน').fill('3');
  await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

  await expect(page.getByRole('alert')).toContainText(
    'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'
  );
  await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
  await expect(page.getByLabel('จำนวน')).toHaveValue('3');
  await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
});

test('server mock returns 422 for invalid payloads and ignores client price or owner', async ({
  request
}) => {
  const invalidPayloads = [
    { productId: 'unknown', quantity: 1 },
    { productId: 'eraser', quantity: 1 },
    { productId: 'notebook', quantity: 0 },
    { productId: 'notebook', quantity: 100 },
    { productId: 'notebook', quantity: 1.5 }
  ];

  for (const body of invalidPayloads) {
    const response = await request.post(ORDER_PATH, { data: body });
    expect(response.status()).toBe(422);
  }

  const validResponse = await request.post(ORDER_PATH, {
    data: {
      productId: 'notebook',
      quantity: 2,
      unitPriceSatang: 1,
      totalSatang: 2,
      ownerId: 'spoofed-owner',
      orderStatus: 'paid',
      paymentStatus: 'paid'
    }
  });
  expect(validResponse.status()).toBe(201);

  const json = await validResponse.json();
  expect(json.orderStatus).toBe('placed');
  expect(json.paymentStatus).toBe('unpaid');
  expect(json.item.unitPriceSatang).toBe(12900);
  expect(json.item.lineTotalSatang).toBe(25800);
  expect(json.totalSatang).toBe(25800);
  expect('ownerId' in json).toBe(false);
});
