/**
 * Web-owned mock catalog and validation helpers for Week 8 (week8-web-mock-v1).
 *
 * This is a Web exercise mock — NOT an accepted Microservice API contract —
 * and performs no persistence or Microservice requests.
 *
 * Endpoint: POST /api/week8/orders
 * Request JSON (from browser): { productId: string, quantity: number (int 1..99) }
 * Extra fields such as price, total, ownerId, or status are ignored.
 *
 * 201 Created response:
 *   {
 *     orderId: string,
 *     orderStatus: "placed",
 *     paymentStatus: "unpaid",
 *     item: {
 *       productId: string,
 *       productName: string,
 *       unitPriceSatang: number,
 *       quantity: number,
 *       lineTotalSatang: number
 *     },
 *     totalSatang: number
 *   }
 *
 * 422 Unprocessable Entity response:
 *   {
 *     error: string,
 *     message: string,
 *     fieldErrors: { productId?: string, quantity?: string }
 *   }
 */

export const WEEK8_MOCK_CONTRACT_VERSION = 'week8-web-mock-v1' as const;
export const ORDER_QUANTITY_MIN = 1;
export const ORDER_QUANTITY_MAX = 99;

export type MockProduct = {
  id: string;
  name: string;
  unitPriceSatang: number;
  isActive: boolean;
};

export type MockProductOption = {
  id: string;
  name: string;
};

export type CreateMockOrderRequest = {
  productId: string;
  quantity: number;
};

export type MockOrderItem = {
  productId: string;
  productName: string;
  unitPriceSatang: number;
  quantity: number;
  lineTotalSatang: number;
};

export type MockOrderResponse = {
  orderId: string;
  orderStatus: 'placed';
  paymentStatus: 'unpaid';
  item: MockOrderItem;
  totalSatang: number;
};

export type OrderFieldErrors = {
  productId?: string;
  quantity?: string;
};

export type MockOrderErrorResponse = {
  error: string;
  message: string;
  fieldErrors: OrderFieldErrors;
};

export const MOCK_PRODUCTS: readonly MockProduct[] = [
  {
    id: 'notebook',
    name: 'สมุด',
    unitPriceSatang: 12900,
    isActive: true
  },
  {
    id: 'pen',
    name: 'ปากกา',
    unitPriceSatang: 2500,
    isActive: true
  },
  {
    id: 'eraser',
    name: 'ยางลบ',
    unitPriceSatang: 1500,
    isActive: false
  }
];

/**
 * Active product choices exposed to the browser form without prices so the
 * client never hardcodes or calculates unit/total prices.
 */
export const MOCK_PRODUCT_OPTIONS: readonly MockProductOption[] = MOCK_PRODUCTS.filter(
  (product) => product.isActive
).map(({ id, name }) => ({ id, name }));

export function findMockProduct(productId: string): MockProduct | undefined {
  return MOCK_PRODUCTS.find((product) => product.id === productId);
}

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors: OrderFieldErrors };

function validateQuantityNumber(value: number): string | undefined {
  if (!Number.isFinite(value)) {
    return `กรุณาระบุจำนวนตั้งแต่ ${ORDER_QUANTITY_MIN} ถึง ${ORDER_QUANTITY_MAX}`;
  }
  if (!Number.isInteger(value)) {
    return 'กรุณาระบุจำนวนเป็นจำนวนเต็ม';
  }
  if (value < ORDER_QUANTITY_MIN || value > ORDER_QUANTITY_MAX) {
    return `กรุณาระบุจำนวนตั้งแต่ ${ORDER_QUANTITY_MIN} ถึง ${ORDER_QUANTITY_MAX}`;
  }
  return undefined;
}

/**
 * Validates browser form string inputs before sending a POST request.
 */
export function validateOrderFormInput(
  productIdRaw: string,
  quantityRaw: string,
  hasBadNumberInput = false
): ValidationResult<CreateMockOrderRequest> {
  const fieldErrors: OrderFieldErrors = {};
  const productId = productIdRaw.trim();

  if (productId.length === 0) {
    fieldErrors.productId = 'กรุณาเลือกสินค้า';
  }

  let parsedQuantity = Number.NaN;
  const trimmedQuantity = quantityRaw.trim();

  if (hasBadNumberInput) {
    fieldErrors.quantity = 'กรุณาระบุจำนวนเป็นจำนวนเต็ม';
  } else if (trimmedQuantity.length === 0) {
    fieldErrors.quantity = `กรุณาระบุจำนวนตั้งแต่ ${ORDER_QUANTITY_MIN} ถึง ${ORDER_QUANTITY_MAX}`;
  } else if (!/^[+-]?\d+(\.\d+)?$/.test(trimmedQuantity)) {
    fieldErrors.quantity = 'กรุณาระบุจำนวนเป็นจำนวนเต็ม';
  } else {
    parsedQuantity = Number(trimmedQuantity);
    const quantityError = validateQuantityNumber(parsedQuantity);
    if (quantityError) {
      fieldErrors.quantity = quantityError;
    }
  }

  if (fieldErrors.productId || fieldErrors.quantity) {
    const messages = [fieldErrors.productId, fieldErrors.quantity].filter(
      (msg): msg is string => typeof msg === 'string'
    );
    return {
      ok: false,
      message: messages.join(' และ '),
      fieldErrors
    };
  }

  return {
    ok: true,
    data: {
      productId,
      quantity: parsedQuantity
    }
  };
}

/**
 * Re-validates incoming JSON payload in the server mock.
 * Ignores any client-supplied price, total, ownerId, or status fields.
 */
export function validateServerOrderPayload(
  payload: unknown
): ValidationResult<{ product: MockProduct; quantity: number }> {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return {
      ok: false,
      message: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง',
      fieldErrors: {
        productId: 'กรุณาเลือกสินค้า',
        quantity: `กรุณาระบุจำนวนตั้งแต่ ${ORDER_QUANTITY_MIN} ถึง ${ORDER_QUANTITY_MAX}`
      }
    };
  }

  const record = payload as Record<string, unknown>;
  const fieldErrors: OrderFieldErrors = {};
  let matchedProduct: MockProduct | undefined;

  if (typeof record.productId !== 'string' || record.productId.trim().length === 0) {
    fieldErrors.productId = 'กรุณาเลือกสินค้า';
  } else {
    const product = findMockProduct(record.productId);
    if (!product) {
      fieldErrors.productId = 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก';
    } else if (!product.isActive) {
      fieldErrors.productId = 'สินค้าที่เลือกไม่พร้อมใช้งาน';
    } else {
      matchedProduct = product;
    }
  }

  let quantity = Number.NaN;
  if (typeof record.quantity !== 'number') {
    fieldErrors.quantity = 'กรุณาระบุจำนวนเป็นจำนวนเต็ม';
  } else {
    quantity = record.quantity;
    const quantityError = validateQuantityNumber(quantity);
    if (quantityError) {
      fieldErrors.quantity = quantityError;
    }
  }

  if (fieldErrors.productId || fieldErrors.quantity || !matchedProduct) {
    const messages = [fieldErrors.productId, fieldErrors.quantity].filter(
      (msg): msg is string => typeof msg === 'string'
    );
    return {
      ok: false,
      message: messages.join(' และ '),
      fieldErrors
    };
  }

  return {
    ok: true,
    data: {
      product: matchedProduct,
      quantity
    }
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isMockOrderResponse(value: unknown): value is MockOrderResponse {
  if (!isRecord(value)) return false;
  if (
    typeof value.orderId !== 'string' ||
    value.orderStatus !== 'placed' ||
    value.paymentStatus !== 'unpaid' ||
    typeof value.totalSatang !== 'number' ||
    !Number.isFinite(value.totalSatang) ||
    !isRecord(value.item)
  ) {
    return false;
  }

  const { item } = value;
  return (
    typeof item.productId === 'string' &&
    typeof item.productName === 'string' &&
    typeof item.unitPriceSatang === 'number' &&
    Number.isFinite(item.unitPriceSatang) &&
    typeof item.quantity === 'number' &&
    Number.isInteger(item.quantity) &&
    typeof item.lineTotalSatang === 'number' &&
    Number.isFinite(item.lineTotalSatang)
  );
}

export function isMockOrderErrorResponse(value: unknown): value is MockOrderErrorResponse {
  if (!isRecord(value)) return false;
  if (typeof value.error !== 'string' || typeof value.message !== 'string') return false;
  if (!isRecord(value.fieldErrors)) return false;

  const { productId, quantity } = value.fieldErrors;
  return (
    (productId === undefined || typeof productId === 'string') &&
    (quantity === undefined || typeof quantity === 'string')
  );
}

export function formatSatang(satang: number): string {
  return `${new Intl.NumberFormat('th-TH').format(satang)} สตางค์`;
}

export function formatBahtFromSatang(satang: number): string {
  const baht = satang / 100;
  const formatted = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: Number.isInteger(baht) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(baht);
  return `${formatted} บาท`;
}
