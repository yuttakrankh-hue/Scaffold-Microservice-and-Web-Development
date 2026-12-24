# Ownership map



- **Page และ state:** `web/src/routes/week8/+page.svelte`
  - เป็นเจ้าของ UI ของฟอร์มสั่งซื้อและการเข้าถึง (`<label>`, `aria-required`, `aria-invalid`, `aria-describedby`, `role="status"`, `role="alert"`, การย้าย focus)
  - เป็นเจ้าของ state ของหน้า ได้แก่ ค่าฟอร์ม (`productId`, `quantityInput`), สถานะการทำงาน (`idle`, `pending`, `success`, `validation-error`, `http-error`, `network-error`), `fieldErrors`, `errorMessage` และ `createdOrder`
  - ทำ client-side validation ด้วย `validateOrderFormInput` ก่อนเรียก API client เพื่อบล็อกข้อมูลผิดใน browser และไม่ล้างค่าฟอร์มเมื่อส่งไม่ผ่าน
  - ตั้งสถานะ `pending` และปิดปุ่มส่ง (`disabled`) ระหว่างรอผลลัพธ์ แล้วรับผลลัพธ์ที่แปลงแล้วจาก API client ไปอัปเดตหน้าจอ (ไม่เรียก `fetch` หรือแกะ raw HTTP response ในหน้า page โดยตรง)
- **API client:** `web/src/lib/week9/orderClient.ts` *(path ที่วางแผนสำหรับแยกใน Action 2)*
  - รับผิดชอบเรียก `POST /api/week8/orders` ด้วย `fetch` (ส่งเฉพาะ `{ productId, quantity }`), ตรวจ `Content-Type`/JSON และแปลง response เป็นผลลัพธ์ที่มีโครงสร้างชัดเจนให้ page
  - แยกประเภทผลลัพธ์ให้ page ได้แก่ `success` (`201` และผ่าน `isMockOrderResponse`), `http-error` (มี HTTP response กลับมา เช่น `422` พร้อม `fieldErrors`/`message`, `500`, หรือ response `2xx` ที่รูปแบบผิด), และ `network-error` (ไม่มี HTTP response เช่น `fetch` throw / ออฟไลน์ / ตัดการเชื่อมต่อ)
  - ไม่ถือ state ของ UI (`pending`, ค่าฟอร์ม หรือ DOM ref) และไม่คำนวณหรือเติมราคา/`ownerId`/สถานะแทนฝั่ง server mock
  - หมายเหตุโค้ดเดิม: ปัจจุบัน logic ส่วนนี้ยังฝังอยู่ใน `handleSubmit` ของ `web/src/routes/week8/+page.svelte`
- **Web mock:** `web/src/routes/api/week8/orders/+server.ts` (ใช้ข้อมูลและ validator จาก `web/src/lib/week8/mockCatalog.ts`)
  - รับ `POST /api/week8/orders`
  - ตรวจ JSON และ `productId`/`quantity` (จำนวนเต็ม `1–99`) ซ้ำฝั่ง server ด้วย `validateServerOrderPayload`
  - ละเว้นฟิลด์ที่ client ไม่ควรกำหนดเอง (ราคา, ยอดรวม, `ownerId`, สถานะ)
  - คำนวณ `unitPriceSatang`, `lineTotalSatang` และ `totalSatang` จาก `MOCK_PRODUCTS` แล้วตอบ `201` (ข้อมูลถูกต้อง) หรือ `422` (ข้อมูลผิด/สินค้าไม่พบหรือไม่พร้อมใช้งาน) โดยไม่เรียก Microservice และไม่บันทึกข้อมูลถาวร
- **Component:** ยังไม่แยกเพิ่ม
  - เหตุผล: ฟอร์มสั่งซื้อใช้งานเพียงหน้าเดียว (`/week8`) การแยกเฉพาะ API client ใน Action 2 ช่วยลดความซับซ้อนของ page และแยก boundary การสื่อสารได้ตรงจุดโดยไม่ต้องสร้าง prop/event wiring เกินความจำเป็น
- **Request body:** JSON ส่งเฉพาะ 2 ฟิลด์เท่านั้น (ไม่ส่งราคา, ยอดรวม, `ownerId` หรือสถานะจาก browser)
  - `productId`: `string` (รหัสสินค้าที่เลือก เช่น `"notebook"`, `"pen"`)
  - `quantity`: `number` (จำนวนเต็มช่วง `1–99` เช่น `2`)
- **Response และข้อผิดพลาด:** ตาม contract ชั่วคราว `week8-web-mock-v1`
  - **Success (`201 Created`):** API client ตรวจรูปแบบด้วย `isMockOrderResponse` และคืนข้อมูล:
    ```json
    {
      "orderId": "week8-order-...",
      "orderStatus": "placed",
      "paymentStatus": "unpaid",
      "item": {
        "productId": "notebook",
        "productName": "สมุด",
        "unitPriceSatang": 12900,
        "quantity": 2,
        "lineTotalSatang": 25800
      },
      "totalSatang": 25800
    }
    ```
    *(หมายเหตุข้อสังเกตปัจจุบัน: โค้ด `web/src/routes/week8/+page.svelte` บน disk ยังไม่ได้แสดงแถว `orderId`, `orderStatus`, `paymentStatus` ซึ่งต้องตรวจใน Action 2/3)*
  - **HTTP error (`422 Unprocessable Entity`):** API client ตรวจด้วย `isMockOrderErrorResponse` แยกเป็นผล `http-error` (พร้อม `status: 422`, `error`, `message`, `fieldErrors`) ให้ page แสดงข้อความแจ้งแก้ไขและคงค่าฟอร์มไว้
  - **HTTP error (`500` หรือ status อื่นที่ไม่ใช่ `2xx` / response `2xx` ผิดรูปแบบ):** API client แยกเป็นผล `http-error` (พร้อม `status` และข้อความเหมาะสม เช่น `"เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP 500)"`) ให้ page แสดง `role="alert"` และคงค่าฟอร์มไว้
  - **Network error (ไม่มี HTTP response):** เมื่อ `fetch` โยน exception (ออฟไลน์/timeout/abort) API client จับใน `catch` และคืนผล `network-error` ให้ page แสดงข้อความ `"ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"` และคงค่าฟอร์มไว้

# Acceptance cases

| กรณี | ข้อมูลเข้า | ส่ง request หรือไม่ | ผลที่คาดบนหน้าจอ |
| --- | --- | --- | --- |
| ข้อมูลถูกต้อง (ตัวอย่าง) | `productId = "notebook"`, `quantity = 2` (mock ตอบ `201`) | ส่ง (`POST /api/week8/orders` เฉพาะ `productId`, `quantity`) | แสดงสถานะ `pending` ชั่วคราว (ปุ่ม `"กำลังส่ง..."` `disabled`) จากนั้นแสดงผลสำเร็จจาก response (`สมุด`, จำนวน `2`, `12,900 สตางค์`, `25,800 สตางค์` / `258 บาท` พร้อม `orderId`, `placed`, `unpaid`) |
| ข้อมูลถูกต้อง (ค่าขอบ `1`, `99`) | `productId = "notebook"`, `quantity = 1` และ `quantity = 99` (mock ตอบ `201`) | ส่ง | แสดงสรุปคำสั่งซื้อจาก mock: `129 บาท (12,900 สตางค์)` และ `12,771 บาท (1,277,100 สตางค์)` |
| ไม่ผ่าน client validation (ค่า `0`, `100`, `1.5`) | `productId = "notebook"`, `quantity = 0` / `100` / `1.5` (หรือ `productId` ว่าง) | ไม่ส่ง | ไม่เรียก API client; แสดงข้อความแจ้งแก้ไขใต้ช่องกรอก (`aria-invalid="true"`), ย้าย focus ไป `role="alert"` และคงค่าฟอร์มเดิมไว้ |
| ระหว่างรอ (`pending` / กันกดซ้ำ) | ข้อมูลถูกต้อง กดส่งซ้ำขณะรอ response | ส่ง (1 ครั้งเท่านั้น) | Page แสดง `"กำลังส่งคำสั่งซื้อ..."` (`role="status"`, `aria-live="polite"`) ปิดปุ่มส่งชั่วคราว และเปิดกลับเมื่อได้รับผลหรือ error |
| ไม่ผ่าน mock validation (`422`) | ข้อมูลหลุดถึง mock หรือสินค้าไม่รู้จัก/ปิดใช้งาน เช่น `productId = "unknown"` หรือ `eraser` (mock ตอบ `422`) | ส่ง | API client แยกเป็น `http-error` (`status = 422`); Page แสดงข้อความข้อผิดพลาดจาก response (`role="alert"`), เปิดปุ่มส่งกลับ และคงค่าฟอร์มเดิมไว้ |
| Mock ตอบ `500` | mock ตอบ `500 Internal Server Error` | ส่ง | API client แยกเป็น `http-error` (`status = 500`); Page แสดง `"เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP 500)"` (`role="alert"`), เปิดปุ่มส่งกลับ และคงค่าฟอร์มเดิมไว้ |
| Response `2xx` ผิดรูปแบบ | mock ตอบ `201` แต่ JSON เสียหรือขาด field ตาม schema | ส่ง | API client แยกเป็น `http-error`; Page แสดง `"ข้อมูลตอบกลับจากเซิร์ฟเวอร์ไม่ตรงรูปแบบ กรุณาลองใหม่อีกครั้ง"` (`role="alert"`) และคงค่าฟอร์มเดิมไว้ |
| การเชื่อมต่อล้มเหลว (`network error`) | `fetch` ถูก abort / ออฟไลน์ / ไม่ได้รับ HTTP response | ไม่สำเร็จ (ไม่มี HTTP response) | API client คืน `network-error`; Page แสดง `"ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"` (`role="alert"`), เปิดปุ่มส่งกลับ และคงค่าฟอร์มเดิมไว้ |

# Contract และ changeover

- **ปลายทาง mock:** `POST /api/week8/orders` (Web-owned mock ภายใน SvelteKit, เวอร์ชัน `week8-web-mock-v1`, ไม่บันทึกถาวร และไม่เรียก Microservice)
- **Contract จริง:** **ยังไม่ accepted** — อ้างอิง `docs/contracts/index.md` ยังไม่มี product/order/auth API contract ที่ยืนยันร่วมกับ Microservices (และใน Week 9 Order Service มีเฉพาะ `GET /health` ยังไม่มี endpoint สร้างคำสั่งซื้อ)
- **หลักฐานที่ต้องมีก่อนเปลี่ยนไปใช้ Service จริง:**
  1. เอกสาร API contract ที่accepted ร่วมกับเจ้าของ service ระบุ URL/method, request schema, response schema, status codes, error shape, auth/authorization และ version
  2. Fixture และ test ของ contract (รวมถึงกรณี `201`, `422`, `500` และ network error) ที่ผ่านการตรวจจากทั้งผู้ให้บริการและ Web consumer
  3. ตรวจสอบขอบเขตข้อมูลที่ client ส่ง (`productId`, `quantity` เท่านั้น; ไม่อาศัยราคาหรือ `ownerId` จาก browser) และยืนยันผ่านการเปลี่ยน base URL/adapter ใน API client โดยไม่ต้องแก้โครงสร้างฟอร์มใน page
  4. หมายเหตุข้อแตกต่างที่ต้องตกลงก่อน changeover: ขอบเขตจำนวน (`Web mock` ปัจจุบันใช้ `1–99` ส่วนกฎ `microservices/src/orders.ts` เดิมใช้ `1–5`), รูปแบบชื่อ field ราคา (`unitPriceSatang`/`totalSatang` vs `unitPriceCents`/`totalCents`) และชื่อสถานะ (`placed` vs `pending`)

# Checklist ทบทวนแผน
- [x] ระบุหน้าที่ของ Page, API client, Web mock และเจ้าของ state ครบถ้วน
- [x] ระบุ request body (`productId`, `quantity` เท่านั้น) และรูปแบบ response/ข้อผิดพลาดตาม `week8-web-mock-v1`
- [x] ระบุเหตุผลที่ยังไม่แยก Component เพิ่ม
- [x] ระบุ acceptance cases ครบทุกกรณีพร้อมข้อมูลเข้า การส่ง request และผลที่คาดบนหน้าจอ
- [x] ระบุสถานะ contract จริงและหลักฐานที่ต้องมีก่อน changeover
