import { expect, test } from "@playwright/test";

test("โหลดรายการจาก Web-owned mock", async ({ page }) => {
  await page.goto("/week5");
  await page.getByRole("button", { name: "โหลดข้อมูลจำลอง" }).click();
  await expect(page.locator("#catalog-result")).toContainText("น้ำ");
  await expect(page.locator("#catalog-result")).toContainText("700 สตางค์");
});
