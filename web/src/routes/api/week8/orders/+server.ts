import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
  validateServerOrderPayload,
  type MockOrderErrorResponse,
  type MockOrderResponse
} from '../../../../lib/week8/mockCatalog';

function invalidOrderResponse(
  message: string,
  fieldErrors: MockOrderErrorResponse['fieldErrors'] = {}
) {
  const body: MockOrderErrorResponse = {
    error: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง',
    message,
    fieldErrors
  };
  return json(body, { status: 422 });
}

export const POST: RequestHandler = async ({ request }) => {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return invalidOrderResponse('ไม่สามารถอ่านข้อมูล JSON ได้');
  }

  // Re-validate strictly in the server mock; ignore any client-supplied price, total, ownerId, or status.
  const validation = validateServerOrderPayload(payload);
  if (!validation.ok) {
    return invalidOrderResponse(validation.message, validation.fieldErrors);
  }

  const { product, quantity } = validation.data;
  const unitPriceSatang = product.unitPriceSatang;
  const lineTotalSatang = unitPriceSatang * quantity;

  const responseBody: MockOrderResponse = {
    orderId: `week8-order-${crypto.randomUUID().slice(0, 8)}`,
    orderStatus: 'placed',
    paymentStatus: 'unpaid',
    item: {
      productId: product.id,
      productName: product.name,
      unitPriceSatang,
      quantity,
      lineTotalSatang
    },
    totalSatang: lineTotalSatang
  };

  return json(responseBody, { status: 201 });
};
