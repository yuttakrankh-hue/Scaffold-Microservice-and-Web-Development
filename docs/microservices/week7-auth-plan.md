# Week 7 Authentication Plan
สถานะ: PROPOSED — local teaching fixture only

| Endpoint | Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน | เหตุผล |
| --- | --- | --- | --- | --- | --- | --- |
| GET /api/v1/week7/demo/product | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (product) | ยังยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/product | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (product) | ไม่พบ session |
| GET /api/v1/week7/demo/product | week7-test-buyer | buyer-01 / buyer | 200 | {"data":[{"id":"notebok","name":"Book"},{"id":"Pencil","name":"Pen"}]}
| GET /api/v1/week7/demo/product | week7-test-admin | admin-01 / admin | 200 | {"data":[{"id":"notebok","name":"Book"},{"id":"Pencil","name":"Pen"}]} | ข้อมูล admin audit จาก endpoint นี้ | มีสิทธิ์ดูรายการ |
| GET /api/v1/week7/demo/admin/audit | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/admin/audit | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ไม่พบ session |
| GET /api/v1/week7/demo/admin/audit | week7-test-buyer | buyer-01 / buyer | 403 | {"error":{"code":"FORBIDDEN"}} | ข้อมูล admin audit | รู้ตัวตนแล้วแต่ไม่มีสิทธิ์เข้าถึง |
| GET /api/v1/week7/demo/admin/audit | week7-test-admin | admin-01 / admin | 200 | {"data":{"allowed":true}} | ข้อมูลลับอื่นนอกขอบเขต | มีสิทธิ์ เข้าด้วยสถานะadmin |

