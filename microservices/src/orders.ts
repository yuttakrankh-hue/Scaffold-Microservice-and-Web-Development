import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import * as schema from "./db/schema";
import { orderItems, orders, products } from "./db/schema";

export type OrderDb = BunSQLiteDatabase<typeof schema>;
type OrderTx = Parameters<Parameters<OrderDb["transaction"]>[0]>[0];

export type CreateOrderInput = {
  productId: string;
  quantity: number;
};

export class OrderError extends Error {
  constructor(
    public readonly code:
      | "INVALID_QUANTITY"
      | "PRODUCT_NOT_FOUND"
      | "ORDER_NOT_FOUND"
      | "FORBIDDEN"
      | "INVALID_STATUS",
    message: string
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export function createOrder(
  db: OrderDb,
  actorId: string,
  input: CreateOrderInput
) {
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 5
  ) {
    throw new OrderError(
      "INVALID_QUANTITY",
      "quantity must be an integer between 1 and 5"
    );
  }

  return db.transaction((tx: OrderTx) => {
    const product = tx
      .select()
      .from(products)
      .where(eq(products.id, input.productId))
      .get();

    if (!product) {
      throw new OrderError("PRODUCT_NOT_FOUND", "Product not found");
    }

    const orderId = crypto.randomUUID();
    const itemId = crypto.randomUUID();
    const createdAt = new Date();

    tx.insert(orders)
      .values({
        id: orderId,
        ownerId: actorId,
        status: "pending",
        createdAt,
      })
      .run();

    tx.insert(orderItems)
      .values({
        id: itemId,
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: input.quantity,
      })
      .run();

    return {
      orderId,
      ownerId: actorId,
      status: "pending" as const,
      createdAt,
      item: {
        id: itemId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: input.quantity,
        totalCents: product.priceCents * input.quantity,
      },
    };
  });
}

export function cancelOrder(db: OrderDb, actorId: string, orderId: string) {
  return db.transaction((tx: OrderTx) => {
    const order = tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .get();

    if (!order) {
      throw new OrderError("ORDER_NOT_FOUND", "Order not found");
    }

    if (order.ownerId !== actorId) {
      throw new OrderError("FORBIDDEN", "Only the owner can cancel this order");
    }

    if (order.status !== "pending") {
      throw new OrderError(
        "INVALID_STATUS",
        "Only pending orders can be cancelled"
      );
    }

    const updatedRows = tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
      .returning({ id: orders.id })
      .all();

    if (updatedRows.length === 0) {
      throw new OrderError(
        "INVALID_STATUS",
        "Only pending orders can be cancelled"
      );
    }

    return {
      ...order,
      status: "cancelled" as const,
    };
  });
}