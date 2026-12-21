import { beforeEach, describe, expect, it } from "bun:test";
import { Database } from "bun:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "../src/db/schema";
import { orderItems, orders, products } from "../src/db/schema";
import {
  cancelOrder,
  createOrder,
  type CreateOrderInput,
  OrderError,
} from "../src/orders";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE orders (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
      created_at INTEGER NOT NULL
    );

    CREATE TABLE order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      product_name_snapshot TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 5)
    );
  `);

  const db = drizzle(sqlite, { schema });
  db.insert(products)
    .values({
      id: "pen-01",
      sku: "SKU-PEN-01",
      name: "Gel Pen",
      priceCents: 12900,
      createdAt: new Date(),
    })
    .run();

  return { db, sqlite };
}

describe("orders service", () => {
  let db: ReturnType<typeof createTestDb>["db"];
  let sqlite: ReturnType<typeof createTestDb>["sqlite"];

  beforeEach(() => {
    ({ db, sqlite } = createTestDb());
  });

  it("creates pending order with snapshot and ignores extra client price fields", () => {
    const forgedInput: CreateOrderInput & Record<string, unknown> = {
      productId: "pen-01",
      quantity: 2,
      priceCents: 1,
      ownerId: "attacker",
    };

    const result = createOrder(db, "user-1", forgedInput);

    expect(result.status).toBe("pending");
    expect(result.ownerId).toBe("user-1");
    expect(result.item.unitPriceCents).toBe(12900);
    expect(result.item.totalCents).toBe(25800);
  });

  it("rejects invalid quantities (0, 6, 1.5)", () => {
    for (const qty of [0, 6, 1.5]) {
      expect(() =>
        createOrder(db, "user-1", { productId: "pen-01", quantity: qty })
      ).toThrow(OrderError);
    }
    expect(db.select().from(orders).all()).toHaveLength(0);
  });

  it("does not create order when product is missing", () => {
    expect(() =>
      createOrder(db, "user-1", { productId: "missing-01", quantity: 1 })
    ).toThrow(OrderError);

    expect(db.select().from(orders).all()).toHaveLength(0);
    expect(db.select().from(orderItems).all()).toHaveLength(0);
  });

  it("keeps snapshot price after product price changes", () => {
    const created = createOrder(db, "user-1", {
      productId: "pen-01",
      quantity: 2,
    });

    db.update(products)
      .set({ priceCents: 14900, name: "Gel Pen Pro" })
      .where(eq(products.id, "pen-01"))
      .run();

    const item = db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, created.orderId))
      .get();

    expect(item?.unitPriceCents).toBe(12900);
    expect(item?.productNameSnapshot).toBe("Gel Pen");
  });

  it("allows owner to cancel pending order, blocks others and non-pending", () => {
    const created = createOrder(db, "user-1", {
      productId: "pen-01",
      quantity: 1,
    });

    expect(() =>
      cancelOrder(db, "user-2", created.orderId)
    ).toThrow(OrderError);

    const cancelled = cancelOrder(db, "user-1", created.orderId);
    expect(cancelled.status).toBe("cancelled");

    expect(() =>
      cancelOrder(db, "user-1", created.orderId)
    ).toThrow(OrderError);
  });

  it("rolls back order when inserting order_items fails and cascades delete", () => {
    expect(() => {
      db.transaction((tx) => {
        tx.insert(orders)
          .values({
            id: "ord-fail",
            ownerId: "user-1",
            status: "pending",
            createdAt: new Date(),
          })
          .run();

        tx.insert(orderItems)
          .values({
            id: "item-fail",
            orderId: "ord-fail",
            productId: "pen-01",
            productNameSnapshot: "Gel Pen",
            unitPriceCents: 12900,
            quantity: 99,
          })
          .run();
      });
    }).toThrow();

    expect(db.select().from(orders).all()).toHaveLength(0);
    expect(db.select().from(orderItems).all()).toHaveLength(0);

    const created = createOrder(db, "user-1", {
      productId: "pen-01",
      quantity: 1,
    });
    sqlite.exec(`DELETE FROM orders WHERE id = '${created.orderId}';`);
    expect(
      db.select().from(orderItems).where(eq(orderItems.orderId, created.orderId)).all()
    ).toHaveLength(0);
  });
});