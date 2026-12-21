# Week 8 — Checkpoint record
- ผู้เรียน: [กรอกชื่อหรือ aka]
- Branch: [กรอกชื่อ branch จาก `git rev-parse --abbrev-ref HEAD`]
- สภาพแวดล้อม: Bun v1.5.0, PowerShell (Windows), SQLite in-memory / Drizzle ORM
- คำสั่ง: `bun check` (`bun run lint && bun run typecheck && bun run test`)
- ผลจริง: `eslint .` และ `tsc --noEmit` ผ่านไม่มี error; `bun test` ผ่าน 29 tests across 6 files (57 expect() calls) ใน 118.00ms
- จำนวน tests: 29 | ผ่าน: 29 | ไม่ผ่าน: 0

## กรณีที่ตรวจ
| กรณี | ข้อมูลเข้า | ผลที่คาด | ผลจริง | ผ่าน/ไม่ผ่าน |
|---|---|---|---|---|
| สร้างคำสั่งซื้อและเก็บ snapshot | `productId: "pen-01"`, `quantity: 2`, แนบ `priceCents: 1` และ `ownerId: "attacker"` | สร้าง `pending`, ใช้ `actorId` และราคา snapshot จาก DB | ผ่าน (`test\orders.test.ts` — creates pending order with snapshot and ignores extra client price fields) | ผ่าน |
| ตรวจจำนวนที่สั่ง | `quantity` เป็น `0`, `6`, `1.5` (และเคส `1`, `5`, `-1` ตามกฎ) | ปฏิเสธด้วย `OrderError` และไม่สร้าง order | ผ่าน (`test\orders.test.ts` — rejects invalid quantities (0, 6, 1.5)) | ผ่าน |
| ไม่พบสินค้า | `productId: "missing-01"`, `quantity: 1` | ปฏิเสธและไม่เหลือ `orders` หรือ `order_items` ค้าง | ผ่าน (`test\orders.test.ts` — does not create order when product is missing) | ผ่าน |
| ราคาเปลี่ยนหลังซื้อ | แก้ `products.priceCents` เป็น `14900` หลังสร้าง order | `order_items` ยังเก็บราคา snapshot เดิม (`12900`) | ผ่าน (`test\orders.test.ts` — keeps snapshot price after product price changes) | ผ่าน |
| ผู้ใช้อื่นยกเลิกคำสั่งซื้อ | B ขอให้ยกเลิก order ของ A ที่ `pending` | ปฏิเสธและสถานะไม่เปลี่ยน | ผ่าน (`test\orders.test.ts` — allows owner to cancel pending order, blocks others and non-pending) | ผ่าน |
| ยกเลิกซ้ำ / สถานะไม่ใช่ pending | เจ้าของสั่งยกเลิก order ที่ `cancelled` ซ้ำ | ปฏิเสธด้วย `OrderError` | ผ่าน (รวมอยู่ในเคสยกเลิกของ `test\orders.test.ts`) | ผ่าน |
| Rollback และ cascade delete | บันทึกรายการสินค้าไม่สำเร็จใน transaction (`quantity: 99`) และลบ order แม่ | rollback ไม่มี order ค้าง; ลบ order แม่แล้วลบ `order_items` ตาม | ผ่าน (`test\orders.test.ts` — rolls back order when inserting order_items fails and cascades delete) | ผ่าน |

## ข้อจำกัด
ผลตรวจครอบคลุม service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ยืนยัน API หรือการเข้าสู่ระบบจริง
