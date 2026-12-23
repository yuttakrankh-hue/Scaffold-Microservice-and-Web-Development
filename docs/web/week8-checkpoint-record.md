# Week 8 Checkpoint Record

- ชื่อผู้เรียน: *(กรอกชื่อผู้เรียน)*
- Branch: `week-8-md`
- สภาพแวดล้อม: Microsoft Windows NT 10.0.19044.0, Bun `1.5.0`, `@playwright/test` `1.64.0` (Chromium)
- วันที่ตรวจ: `24/12/2026`

## คำสั่งและผลที่รันจริง
- คำสั่ง (จากโฟลเดอร์ `web/`):
  - `bun run lint`
  - `bun run typecheck`
  - `bun run test:e2e -- e2e/week8-order-flow.spec.ts`
  - `bun run check` *(รันก่อนแก้ไข `+page.svelte` รอบล่าสุด)*
- Output จริง:
  - `bun run lint` → exit code `0` (0 errors, 0 warnings)
  - `bun run typecheck` → exit code `0` (`svelte-check found 0 errors and 0 warnings`)
  - `bun run test:e2e -- e2e/week8-order-flow.spec.ts` (รอบหลังเพิ่ม `orderId`/`orderStatus`/`paymentStatus` ใน `+page.svelte`) → exit code `0`:
    ```text
    Running 9 tests using 2 workers
      ok 1 [chromium] › e2e\week8-order-flow.spec.ts:5:1 › rejects quantity zero before sending (395ms)
      ok 2 [chromium] › e2e\week8-order-flow.spec.ts:21:1 › rejects quantity 100 and 1.5 before sending and preserves form values (571ms)
      ok 3 [chromium] › e2e\week8-order-flow.spec.ts:49:1 › submits productId and quantity only for notebook x 2 and shows mock summary (368ms)
      ok 4 [chromium] › e2e\week8-order-flow.spec.ts:80:1 › accepts boundary quantities 1 and 99 (494ms)
      ok 5 [chromium] › e2e\week8-order-flow.spec.ts:95:1 › shows pending state and disables submit button while waiting (430ms)
      ok 6 [chromium] › e2e\week8-order-flow.spec.ts:123:1 › shows validation error on 422 response and preserves form values (351ms)
      ok 7 [chromium] › e2e\week8-order-flow.spec.ts:152:1 › shows HTTP 500 error and preserves form values (386ms)
      ok 8 [chromium] › e2e\week8-order-flow.spec.ts:170:1 › shows network error when request is aborted and preserves form values (315ms)
      ok 9 [chromium] › e2e\week8-order-flow.spec.ts:186:1 › server mock returns 422 for invalid payloads and ignores client price or owner (41ms)

      9 passed (3.0s)
    ```
  - `bun run check` (รอบก่อนแก้ไข `+page.svelte`) → exit code `1`: `lint` และ `typecheck` ผ่าน, Playwright ทั้งหมด `22 passed, 5 failed` (Week 8 ล้มเหลว 1 test และ test เดิมที่ไม่เกี่ยวกับ Week 8 ล้มเหลว 4 tests: `starter.spec.ts` 3 tests กับ `week3-layout.spec.ts` 1 test)

## ผลการทดสอบ
| กรณี | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| --- | --- | --- | --- |
| Browser validation: จำนวน `0` | แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99` และไม่ส่ง `POST /api/week8/orders` | แสดงข้อความถูกต้อง และจำนวน `POST` เท่ากับ `0` (`395ms`) | ผ่าน |
| Browser validation: จำนวน `100` และ `1.5` | แจ้งให้แก้ (`aria-invalid="true"`, focus ที่ `role="alert"`), คงค่าฟอร์ม และไม่ส่ง `POST` | แสดงข้อความถูกต้องทั้ง `100` และ `1.5` คงค่า `notebook` และจำนวนไว้ (`POST` = `0`, `571ms`) | ผ่าน |
| ส่งสำเร็จ: `notebook × 2` | ส่งเฉพาะ `{ productId, quantity }` และแสดง `orderId`, `placed`, `unpaid`, `สมุด`, `12,900 สตางค์`, `25,800 สตางค์`, `258 บาท` | ส่งเฉพาะ `productId` กับ `quantity` และแสดงสรุปจาก mock ครบในรอบหลังเพิ่มแถวสถานะ (`368ms`) | ผ่าน *(ต้องตรวจซ้ำหลังดูไฟล์ `+page.svelte` ปัจจุบัน)* |
| ค่าขอบล่าง/บน: `1` และ `99` | แสดง `129 บาท (12,900 สตางค์)` และ `12,771 บาท (1,277,100 สตางค์)` | แสดงยอดรวมตรงตามผลตอบกลับจาก mock (`494ms`) | ผ่าน |
| ระหว่างรอ (`pending`) | แสดง `"กำลังส่งคำสั่งซื้อ..."` ปุ่ม `"กำลังส่ง..."` `disabled`, ส่งเพียง 1 request และกลับเป็นปุ่มปกติเมื่อจบ | แสดงสถานะรอ ปิดปุ่มชั่วคราว ส่ง 1 request และจบด้วยสรุป `258 บาท` (`430ms`) | ผ่าน |
| mock ตอบ `422` | แสดง error ใต้ช่องสินค้า (`#product-error`), focus ที่ `role="alert"`, คงค่าฟอร์ม และเปิดปุ่มส่งกลับ | แสดงข้อความ error คงค่า `notebook` และ `3` ไว้ เปิดปุ่มส่งกลับ (`351ms`) | ผ่าน |
| mock ตอบ `500` | แสดง `"เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP 500)"`, คงค่าฟอร์ม และเปิดปุ่มส่งกลับ | แสดงข้อความถูกต้อง คงค่า `notebook` และ `3` ไว้ เปิดปุ่มส่งกลับ (`386ms`) | ผ่าน |
| network error (`route.abort`) | แสดง `"ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"`, คงค่าฟอร์ม และเปิดปุ่มส่งกลับ | แสดงข้อความถูกต้อง คงค่า `notebook` และ `3` ไว้ เปิดปุ่มส่งกลับ (`315ms`) | ผ่าน |
| Server mock ตรวจซ้ำและกันปลอมข้อมูล | ตอบ `422` สำหรับ `unknown`, `eraser`, `0`, `100`, `1.5` และตอบ `201` โดยละเว้นราคา/`ownerId`/สถานะปลอม | ผ่านทั้ง 5 payload ที่ผิด (`422`) และ payload ปลอมที่ได้ราคา `12,900` / `25,800` สตางค์, `placed`, `unpaid` และไม่มี `ownerId` (`41ms`) | ผ่าน |

## ตรวจความเข้าใจรายบุคคล
- กรณีสำเร็จ พร้อมชี้ code/test:
  - Browser สร้าง payload ที่มีเฉพาะ `productId` และ `quantity` ใน `handleSubmit` ที่ [web/src/routes/week8/+page.svelte](../../web/src/routes/week8/+page.svelte#L76-L80) และส่งไปยัง `POST /api/week8/orders`
  - Server mock ใน [web/src/routes/api/week8/orders/+server.ts](../../web/src/routes/api/week8/orders/+server.ts) ตรวจข้อมูลซ้ำด้วย `validateServerOrderPayload` จาก [web/src/lib/week8/mockCatalog.ts](../../web/src/lib/week8/mockCatalog.ts) คำนวณ `unitPriceSatang` / `lineTotalSatang` / `totalSatang` จาก `MOCK_PRODUCTS` แล้วตอบ `201` พร้อม `orderId`, `orderStatus: "placed"`, `paymentStatus: "unpaid"`
  - ทดสอบใน [web/e2e/week8-order-flow.spec.ts](../../web/e2e/week8-order-flow.spec.ts#L49-L93) (`notebook × 2`, `1`, `99`) และสถานะรอ/กันกดซ้ำในบรรทัดที่ `95–121`
- กรณีผิดพลาด พร้อมชี้ code/test:
  - Browser validation ตรวจด้วย `validateOrderFormInput` ใน [web/src/lib/week8/mockCatalog.ts](../../web/src/lib/week8/mockCatalog.ts) ก่อน `fetch` ทำให้ `0`, `100`, `1.5` ไม่ส่ง request (`POST = 0`), ตั้ง `aria-invalid="true"`, และย้าย focus ไปยัง `role="alert"` (ทดสอบใน [web/e2e/week8-order-flow.spec.ts](../../web/e2e/week8-order-flow.spec.ts#L5-L47))
  - แยก HTTP response error (`422` และ `500`) ออกจาก network error (ไม่มี HTTP response ใน `catch`) ที่ [web/src/routes/week8/+page.svelte](../../web/src/routes/week8/+page.svelte#L93-L148) โดยคงค่า `productId` และ `quantityInput` ไว้ในทุกกรณี (ทดสอบใน [web/e2e/week8-order-flow.spec.ts](../../web/e2e/week8-order-flow.spec.ts#L123-L184)) และตรวจ server mock โดยตรงในบรรทัดที่ `186–218`
- Feedback และสิ่งที่ต้องตรวจซ้ำ:
  - พบว่าขณะบันทึกไฟล์นี้ [web/src/routes/week8/+page.svelte](../../web/src/routes/week8/+page.svelte#L266-L307) **บน disk ยังไม่มีแถวแสดง `orderId`, `orderStatus` (`placed`) และ `paymentStatus` (`unpaid`)** (คล้ายไฟล์ถูกย้อนกลับ/ยังไม่ได้บันทึกเวอร์ชันที่แก้แล้ว) ต้องตรวจไฟล์นี้แล้วรัน `bun run test:e2e -- e2e/week8-order-flow.spec.ts` ซ้ำก่อนส่งงาน
  - ยังไม่ได้รัน `bun run check` ทั้งชุดซ้ำหลังการแก้ไขล่าสุด และ test เดิมที่ไม่เกี่ยวกับ Week 8 (`starter.spec.ts` 3 tests, `week3-layout.spec.ts` 1 test) ยังไม่ผ่านในรอบก่อน
  - *(ผู้เรียนตรวจทานและเติมชื่อผู้เรียน / สรุปด้วยคำพูดตนเองเพิ่มเติมก่อนส่ง)*

## ข้อจำกัด
- เป็นการทดสอบเฉพาะหน้าเว็บ `/week8` กับ Web mock (`POST /api/week8/orders` ตาม `week8-web-mock-v1`) เท่านั้น **ไม่ใช่** Microservice integration
- ไม่มีการบันทึกคำสั่งซื้อถาวร (no persistence / ไม่มีฐานข้อมูล) และการทดสอบ `422` / `500` / network error บนหน้า UI ใช้ `page.route` จำลองคำตอบ
- ทดสอบเฉพาะเบราว์เซอร์ Chromium บนเครื่องพัฒนา ไม่ได้ทดสอบ Firefox, WebKit, screen reader จริง หรือการตรวจสอบหน้าตา/contrast ด้วยสายตา
- ไฟล์ว่างเดิม [web/src/routes/api/week8/+server.ts](../../web/src/routes/api/week8/+server.ts) และ test อื่นที่ไม่เกี่ยวกับ Week 8 ไม่ได้ถูกแก้ไข
