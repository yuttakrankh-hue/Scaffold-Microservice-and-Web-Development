<script lang="ts">
  type CatalogItem = {
    id: string;
    name: string;
    unitPriceSatang: number;
  };

  const catalogUrl = "/week5/catalog.json";

  async function loadCatalog(): Promise<void> {
    const result = document.querySelector("#catalog-result");
    if (result === null) return;
    result.textContent = "กำลังโหลดข้อมูลจำลอง...";
    try {
      const response = await fetch(catalogUrl);
      if (!response.ok) {
        result.textContent = "HTTP error: " + response.status;
        return;
      }
      const items = (await response.json()) as CatalogItem[];
      if (items.length === 0) {
        result.textContent = "ไม่มีรายการใน mock";
        return;
      }
      result.textContent = items
        .map((item) => item.name + ": " + item.unitPriceSatang + " สตางค์")
        .join("\n");
    } catch {
      result.textContent = "ไม่มี HTTP response หรืออ่าน JSON ไม่ได้; ตรวจ Network panel";
    }
  }
</script>

<main>
  <h1>โหลด catalog mock</h1>
  <p>ข้อมูลนี้เป็น fixture ของ Web สำหรับฝึก ไม่ใช่ Microservice API</p>
  <button type="button" onclick={loadCatalog}>โหลดข้อมูลจำลอง</button>
  <pre id="catalog-result" aria-live="polite">กดปุ่มเพื่อโหลดข้อมูล</pre>
</main>