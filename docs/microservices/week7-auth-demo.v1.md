# Week 7 Authentication Demo Contract
Status: PROPOSED — local teaching fixture only

## Endpoint: GET /api/v1/week7/demo/product

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า  |
| unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า  |
| week7-test-buyer | buyer-01 / buyer | 200 | {"data":[{"id":"notebok","name":"Book"},{"id":"Pencil","name":"Pen"}]} | ข้อมูล admin audit |
| week7-test-admin | admin-01 / admin | 200 | {"data":[{"id":"notebok","name":"Book"},{"id":"Pencil","name":"Pen"}]} | ข้อมูล admin audit |

---

## Endpoint: GET /api/v1/week7/demo/admin/audit

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin   |
| unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin   |
| week7-test-buyer | buyer-01 / buyer | 403 | {"error":{"code":"FORBIDDEN"}} | ข้อมูล admin   |
| week7-test-admin | admin-01 / admin | 200 | {"data":{"allowed":true}} | ข้อมูลลับอื่นนอกขอบเขต |

## คำอธิบายรายบุคคล

เป็นข้อเสนอ demo เท่านั้น ยังไม่ได้รับรอง ไม่ใช่ระบบ login จริง และไม่มีการส่ง contract นี้ให้ Web ใช้

**อธิบายว่าข้อมูลสมมติและ PROPOSED ไม่ใช่หลักฐานว่าระบบทำงานจริง** 