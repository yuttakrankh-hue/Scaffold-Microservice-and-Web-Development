# Week 9: Service boundary map

> **ขอบเขต Action 1:** เอกสารนี้เป็นแผนขอบเขต Service และเกณฑ์ตรวจสำหรับ Action 2–3 เท่านั้น **ยังไม่มีการย้ายโค้ด แก้ไขโค้ด หรือย้ายข้อมูลจริง**

## สภาพปัจจุบัน (ก่อนแยกใน Action 2)
- Entry point, schema, migration และ DB client ยังรวมอยู่ที่ `microservices/`:
  - `microservices/src/index.ts` (default port `3000`)
  - `microservices/src/db/schema.ts` (รวม `products`, `resources`, `orders`, `order_items`)
  - `microservices/src/db/client.ts` (default `DATABASE_PATH=./data/catalog.sqlite`, มี `microservices/data/week8-orders-fresh.sqlite` อยู่เดิม)
  - `microservices/drizzle/` (migration เดียวร่วมกัน)
- จุดผูกมัดข้ามโดเมนที่ต้องแยกออกใน Action 2–3 / Week 10:
  - `order_items.product_id` มี foreign key `.references(() => products.id)` ใน `microservices/src/db/schema.ts`
  - `createOrder` ใน `microservices/src/orders.ts` query ตาราง `products` โดยตรงภายใน transaction เดียวกัน

## Catalog Service
- **หน้าที่และตาราง/fields:** ดูแลข้อมูลสินค้า รายการสินค้า และราคาปัจจุบัน (source of truth ของข้อมูลสินค้า)
  - ตาราง `products`: `id` (PK), `sku` (unique), `name`, `priceCents` (`price_cents`), `createdAt` (`created_at`)
  - หมายเหตุตาราง `resources` (`id`, `code`, `name`, `isActive`, `createdAt`): เป็นตาราง starter/demo เดิม ไม่ใช่ความรับผิดชอบของ Order Service (คงไว้ฝั่ง starter หรือย้ายมาฝั่ง Catalog หากต้องใช้งานต่อ)
- **Entry point:** `microservices/services/catalog/src/index.ts`
- **Config:** `microservices/services/catalog/src/config.ts` (อ่าน `PORT`, `DATABASE_PATH` แยกของ Catalog เอง)
- **Schema:** `microservices/services/catalog/src/db/schema.ts` (มีเฉพาะตารางที่ Catalog เป็นเจ้าของ ไม่มี `orders`/`order_items`)
- **Migration folder:** `microservices/services/catalog/drizzle/`
- **SQLite path:** `microservices/services/catalog/data/catalog.sqlite`
- **Port และ health URL:** `3101`, `http://localhost:3101/health` (ตอบ `200` พร้อม `{ "status": "ok" }`)

## Order Service
- **หน้าที่และตาราง/fields:** ดูแลคำสั่งซื้อ ความเป็นเจ้าของ สถานะคำสั่งซื้อ และข้อมูล snapshot ชื่อสินค้า/ราคา ณ เวลาสั่งซื้อ
  - ตาราง `orders`: `id` (PK), `ownerId` (`owner_id`), `status` (`pending` | `confirmed` | `cancelled`), `createdAt` (`created_at`)
  - ตาราง `order_items`: `id` (PK), `orderId` (`order_id`, FK → `orders.id` `ON DELETE CASCADE` ภายใน DB เดียวกัน), `productId` (`product_id` — เก็บเป็น **logical reference** ไม่มี FK ข้ามไปยัง `products.id`), `productNameSnapshot` (`product_name_snapshot`), `unitPriceCents` (`unit_price_cents`), `quantity`
- **Entry point:** `microservices/services/orders/src/index.ts`
- **Config:** `microservices/services/orders/src/config.ts` (อ่าน `PORT`, `DATABASE_PATH` แยกของ Order เอง)
- **Schema:** `microservices/services/orders/src/db/schema.ts` (มีเฉพาะ `orders` และ `order_items` ไม่มี `products`/`resources`)
- **Migration folder:** `microservices/services/orders/drizzle/`
- **SQLite path:** `microservices/services/orders/data/orders.sqlite`
- **Port และ health URL:** `3102`, `http://localhost:3102/health` (ตอบ `200` พร้อม `{ "status": "ok" }`)

## Dependency ที่อนุญาตและที่ห้าม
- **อนุญาต/แผน Week 10:**
  - Web หรือ client เรียก API ของแต่ละ Service ผ่าน HTTP ตาม contract ที่ตกลงกัน
  - แต่ละ Service จัดการ config, schema, migration และไฟล์ SQLite ของตนเองอย่างเป็นอิสระ
  - การให้ Order Service ตรวจสอบสินค้าและดึงราคาปัจจุบันจาก Catalog Service ผ่าน HTTP (แทนการ query ตาราง `products` โดยตรงใน `orders.ts`) เป็นแผนสำหรับ **Week 10** ยังไม่สร้างการเรียกข้าม Service ในสัปดาห์นี้
- **ห้าม:**
  - ห้าม import `schema`, `db`, `sqlite` หรือ module ภายในของอีก Service โดยตรง
  - ห้ามเปิดไฟล์ SQLite หรืออ่าน/เขียนฐานข้อมูลของอีก Service โดยตรง
  - ห้ามใช้ `DATABASE_PATH` ชี้ไปที่ไฟล์เดียวกันระหว่าง Catalog และ Order
  - ห้ามสร้าง foreign key ข้ามฐานข้อมูลหรือผูก `order_items.product_id` ไปยัง `products.id` ของ Catalog Service
  - ห้ามใช้ migration folder เดียวกันร่วมระหว่างสอง Service

## Trade-off
- **ประโยชน์:** แยกความรับผิดชอบและเจ้าของข้อมูลชัดเจน แก้ schema/migration หรือ deploy/restart Catalog กับ Order แยกจากกันได้ และบังคับใช้ขอบเขตไม่ให้เกิด coupling ระดับฐานข้อมูล
- **ต้นทุน:** ต้องดูแลหลาย process, หลาย config, หลาย migration folder และแยกการสำรองข้อมูล/การเชื่อมต่อมากขึ้น รวมถึงเสียความสามารถในการ join/foreign key และ ACID transaction ข้าม `products` กับ `orders` ในฐานข้อมูลเดียว (ต้องชดเชยด้วย snapshot และ HTTP integration + error handling ใน Week 10)

## Acceptance cases (สำหรับตรวจใน Action ถัดไป)
| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| --- | --- | --- | --- |
| ฐานข้อมูลแยกไฟล์ | Catalog ใช้ `microservices/services/catalog/data/catalog.sqlite` และ Order ใช้ `microservices/services/orders/data/orders.sqlite` (คนละไฟล์) | | |
| Migration และ Schema แยกชุด | Catalog migration มีเฉพาะ `products` (ไม่มี `orders`/`order_items`); Order migration มีเฉพาะ `orders` และ `order_items` (ไม่มี `products` และไม่มี FK ข้าม Service) | | |
| Port | Catalog รันที่ port `3101` และ Order รันที่ port `3102` โดยไม่ชนกัน | | |
| Health endpoint | `GET http://localhost:3101/health` และ `GET http://localhost:3102/health` ตอบ HTTP `200` (`{ "status": "ok" }`) | | |
| ขอบเขตการ import และ DB | ค้นหาโค้ดใน `services/catalog/` และ `services/orders/` แล้วไม่พบการ import schema/client ข้าม Service หรือเปิดไฟล์ SQLite ของอีกฝ่าย | | |
| Config แยกต่อ Service | แต่ละ Service มี `src/config.ts` และรองรับ override `PORT`/`DATABASE_PATH` โดยไม่กระทบอีก Service | | |
| Failure isolation พื้นฐาน | เมื่อปิด Catalog Service แล้ว `GET http://localhost:3102/health` ของ Order Service ยังตอบ `200` ได้ปกติ (และในทางกลับกัน) | | |
