# Week 9 checkpoint
- Branch: `week-9-ip`
- OS / runtime version: `Microsoft Windows NT 10.0.19044.0` / Bun `1.5.0`
- Working directory และคำสั่งที่ใช้:
  - จาก `microservices/`:
    - `bun services/catalog/src/index.ts` (เปิดไว้ขณะตรวจแล้วหยุดหลังตรวจเสร็จ)
    - `bun services/orders/src/index.ts` (เปิดไว้ขณะตรวจแล้วหยุดหลังตรวจเสร็จ)
    - `curl.exe -sS -i http://localhost:3101/health`
    - `curl.exe -sS -i http://localhost:3102/health`
    - `bun run check`
    - `bunx drizzle-kit generate --config=services/catalog/drizzle.config.ts` / `migrate` (รันในรอบ Action 2)
    - `bunx drizzle-kit generate --config=services/orders/drizzle.config.ts` / `migrate` (รันในรอบ Action 2)
  - จาก repository root:
    - `git status -s`
    - `git diff --stat`
- ผู้ตรวจ / วันที่: กาย / `24/12/2026`

## ผลตรวจร่วม
| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| --- | --- | --- | --- |
| Catalog health | HTTP 200 และชื่อ Catalog กับฐานข้อมูลตรง config | `HTTP/1.1 200 OK` body: `{"status":"ok","service":"catalog","database":"ok","databaseName":"catalog.sqlite"}` (`CAT_CURL_EXIT=0`) | ผ่าน |
| Order health | HTTP 200 และชื่อ Order กับฐานข้อมูลตรง config | `HTTP/1.1 200 OK` body: `{"status":"ok","service":"orders","database":"ok","databaseName":"orders.sqlite"}` (`ORD_CURL_EXIT=0`) | ผ่าน |
| Failure isolation พื้นฐาน (หยุด Catalog แล้วตรวจ Order) | Order ยังตอบ HTTP 200 | หลังหยุด process ของ Catalog แล้ว `curl.exe -sS -i http://localhost:3102/health` ยังได้ `HTTP/1.1 200 OK` body: `{"status":"ok","service":"orders","database":"ok","databaseName":"orders.sqlite"}` (`ORD_ISO_EXIT=0`) | ผ่าน |
| migration / check | ตรวจ output จริงของ migration และ `bun run check` | `drizzle-kit generate`/`migrate` ของทั้งสอง Service ผ่าน (Action 2); `catalog.sqlite` มีเฉพาะ `["products"]`, `orders.sqlite` มีเฉพาะ `["order_items","orders"]` (`order_items` มี FK เดียวไป `orders.id`); `bun run check` ผ่าน: `eslint .` exit `0`, `tsc --noEmit` exit `0`, `bun test` **29 pass, 0 fail** (57 expect calls, 6 files, `CHECK_EXIT=0`) | ผ่าน |
| ขอบเขต DB / imports | ไม่เข้าถึงข้าม Service โดยตรง | ตรวจทุกไฟล์ `.ts` ใน `services/catalog/` และ `services/orders/` (ทั้ง `drizzle.config.ts`, `src/index.ts`, `src/app.ts`, `src/config.ts`, `src/db/client.ts`, `src/db/migrate.ts`, `src/db/schema.ts`): แต่ละไฟล์ import เฉพาะ package มาตรฐาน (`node:path`, `node:fs`, `bun:sqlite`, `elysia`, `drizzle-orm`, `drizzle-kit`) และ module ภายใน Service ตนเอง (`./app`, `./config`, `./db/client`, `./schema`); Catalog เปิดเฉพาะ `catalog.sqlite` (`port 3101`), Order เปิดเฉพาะ `orders.sqlite` (`port 3102`); ไม่พบการ import ข้าม Service, ไม่มี `fetch(` ข้าม Service และไม่มี FK ข้ามฐานข้อมูล | ผ่าน |
| Git status / diff | เฉพาะไฟล์ใน scope; ไม่ stage SQLite ทดสอบ | `git status -s` แสดงเฉพาะ `A` (intent-to-add จาก `git add -N`) 21 ไฟล์ใน `docs/microservices/week9-boundary-map.md`, `microservices/services/catalog/**`, `microservices/services/orders/**` (634 insertions); ไม่พบไฟล์ `.sqlite` ถูก stage หรือ tracked และไม่แตะ `microservices/src/**`, package files หรือ lockfiles (หมายเหตุ: `docs/microservices/week9-checkpoint-record.md` สร้างเพิ่มในขั้นตอนบันทึกผลนี้) | ผ่าน |

- **ข้อผิดพลาดหรือสิ่งที่ยังไม่ได้ตรวจ:**
  - Health check ที่ผ่านพิสูจน์เพียงว่าแต่ละ Service รับคำขอ HTTP และรัน `SELECT 1` บนฐานข้อมูลของตนได้ ยังไม่ได้พิสูจน์ business endpoint การสั่งซื้อ การบันทึกข้อมูลจริง หรือการสื่อสารข้าม Service (แผน Week 10)
  - ยังไม่ได้ตรวจการ override `PORT`/`DATABASE_PATH` ผ่าน process จริงตอนรัน server (ตรวจเฉพาะค่าเริ่มต้น `3101`/`3102` และ `catalog.sqlite`/`orders.sqlite`)
  - ยังไม่ได้ตรวจการหยุด Order แล้วเช็ก Catalog (ตรวจเฉพาะหยุด Catalog แล้วเช็ก Order)
  - ยังไม่ได้ตรวจกรณี DB เสีย/ถูกลบผ่าน HTTP process จริง (ตรวจ `503` ผ่าน `app.handle` หลังปิด `Database` ในรอบ Action 2 แล้วเท่านั้น)
  - `bun run check` (`tsc --noEmit` ของ baseline) ตรวจเฉพาะ `include` ใน `microservices/tsconfig.json` (ซึ่งไม่รวม `services/**`); ส่วน typecheck ของ `services/**` รันแยกด้วย `tsc --ignoreConfig --noEmit` ผ่านแล้วในรอบ Action 2
- **แนวทางแก้และผลตรวจซ้ำ:**
  - ระหว่าง Action 2 พบว่า `drizzle.config.ts` ที่ใช้ relative path `./data/...` และ `./drizzle` ทำให้ `drizzle-kit` สร้างไฟล์ผิดตำแหน่งที่ `microservices/data/` เมื่อรันด้วย `--config=services/...` จากโฟลเดอร์ `microservices/` — แก้ไขให้ใช้ `./services/catalog/...` และ `./services/orders/...`, ลบไฟล์ชั่วคราว `microservices/data/catalog.sqlite` และ `microservices/data/orders.sqlite` ออกแล้ว และรัน `drizzle-kit generate/migrate` ซ้ำผ่านเรียบร้อย
  - เพิ่มฟิลด์ `databaseName` ใน `GET /health` ของทั้งสอง Service เพื่อให้ response ระบุทั้งชื่อ Service และชื่อฐานข้อมูลตรงกับ config โดยไม่เปิดเผย full path หรือข้อมูลลับ

## คำตอบรายบุคคล
- ชื่อผู้เรียน: กาย
- คำถาม / คำตอบด้วยตนเอง:
  - **คำถาม 1:** จุดใดในโค้ด/schema ที่ยืนยันว่า Catalog และ Order ไม่ได้ผูกฐานข้อมูลข้ามกัน?
    - **คำตอบ:** Catalog กับ Order ใช้คนละ config.ts, คนละไฟล์ SQLite (catalog.sqlite / orders.sqlite), คนละ drizzle.config.ts/migration และไม่มีการ import ข้าม Service รวมถึงใน orders/src/db/schema.ts ฟิลด์ productId เป็นเพียง text อ้างอิงธรรมดา ไม่มี foreign key ชี้ไปที่ products.id และเก็บ snapshot ชื่อ/ราคาไว้แทน
- Feedback / สิ่งที่ต้องตรวจซ้ำ:
  - ทั้งการแยก `config.ts`, ไฟล์ SQLite (`catalog.sqlite` / `orders.sqlite`), `drizzle.config.ts`/migration, การไม่ import ข้าม Service และการใช้ `productId` เป็น logical reference คู่กับ snapshot แทน foreign key ข้าม DB
  - ข้อเสนอแนะเพิ่มเติม: สามารถอ้างอิงผลตรวจจริงร่วมด้วยได้ เช่น `PRAGMA foreign_key_list(order_items)` ที่มี FK เดียวไปยัง `orders` และผล `GET /health` ที่คืน `databaseName` แยกกันของแต่ละ Service
  - สิ่งที่ควรตรวจซ้ำก่อนส่ง:
    1. ตรวจ `git status` อีกครั้งก่อน commit/push เพื่อไม่ให้ไฟล์ `.sqlite` ทดสอบถูก add เข้าไปด้วย
    1. ลองตรวจ override `PORT`/`DATABASE_PATH` ผ่าน process จริง และหยุด Order แล้วเช็ก Catalog (ตอนนี้ตรวจเฉพาะหยุด Catalog แล้วเช็ก Order)
