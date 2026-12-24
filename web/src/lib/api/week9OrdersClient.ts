/**
 * Week 9 API client for submitting orders to the existing Web-owned Week 8 mock.
 *
 * Contract: week8-web-mock-v1 (Web-owned mock; NOT an accepted Microservice contract).
 * Sends POST /api/week8/orders with only { productId, quantity }.
 * Does not hold UI state, call any Microservice, or persist orders.
 */
import {
  isMockOrderErrorResponse,
  isMockOrderResponse,
  type CreateMockOrderRequest,
  type MockOrderErrorResponse,
  type MockOrderResponse,
  type OrderFieldErrors
} from '../week8/mockCatalog';

export const WEEK9_ORDERS_MOCK_PATH = '/api/week8/orders' as const;

export type OrderSubmitSuccess = {
  kind: 'success';
  status: number;
  order: MockOrderResponse;
};

export type OrderSubmitHttpError = {
  kind: 'http-error';
  status: number;
  body: unknown;
  errorResponse?: MockOrderErrorResponse;
  message: string;
  fieldErrors: OrderFieldErrors;
};

export type OrderSubmitNetworkError = {
  kind: 'network-error';
  message: string;
};

export type OrderSubmitResult =
  | OrderSubmitSuccess
  | OrderSubmitHttpError
  | OrderSubmitNetworkError;

async function readJsonSafely(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function submitOrder(
  input: CreateMockOrderRequest,
  fetchImpl: typeof fetch = fetch
): Promise<OrderSubmitResult> {
  // Explicitly pick only productId and quantity; never send price, total, ownerId, or status.
  const requestBody: CreateMockOrderRequest = {
    productId: input.productId,
    quantity: input.quantity
  };

  let response: Response;
  try {
    response = await fetchImpl(WEEK9_ORDERS_MOCK_PATH, {
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
  } catch {
    return {
      kind: 'network-error',
      message: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'
    };
  }

  const body = await readJsonSafely(response);

  if (response.status === 422) {
    if (isMockOrderErrorResponse(body)) {
      return {
        kind: 'http-error',
        status: response.status,
        body,
        errorResponse: body,
        message: body.message || body.error,
        fieldErrors: body.fieldErrors
      };
    }

    return {
      kind: 'http-error',
      status: response.status,
      body,
      message: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก',
      fieldErrors: {}
    };
  }

  if (!response.ok) {
    const message =
      response.status >= 500
        ? `เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP ${response.status})`
        : `ไม่สามารถส่งคำสั่งซื้อได้ (HTTP ${response.status}) กรุณาลองใหม่อีกครั้ง`;

    return {
      kind: 'http-error',
      status: response.status,
      body,
      message,
      fieldErrors: {}
    };
  }

  if (!isMockOrderResponse(body)) {
    return {
      kind: 'http-error',
      status: response.status,
      body,
      message: 'ข้อมูลตอบกลับจากเซิร์ฟเวอร์ไม่ตรงรูปแบบ กรุณาลองใหม่อีกครั้ง',
      fieldErrors: {}
    };
  }

  return {
    kind: 'success',
    status: response.status,
    order: body
  };
}
