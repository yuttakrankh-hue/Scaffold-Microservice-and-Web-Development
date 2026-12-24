<script lang="ts">
  let cartCount = $state(0);

  function addSampleItem(): void {
    cartCount += 1;
  }
</script>

<svelte:head>
  <title>Mini Ecommerce</title>
</svelte:head>

<main>
  <header>
    <h1>Mini Ecommerce</h1>
    <nav aria-label="Primary navigation">
      <a href="#catalog">Catalog</a>
    </nav>
  </header>

  <section id="catalog" aria-labelledby="catalog-heading">
    <h2 id="catalog-heading">รายการสินค้า</h2>
    <article>
      <h3>สมุดบันทึก</h3>
      <p>฿129.00</p>
      <button type="button" onclick={addSampleItem}>เพิ่มสินค้าตัวอย่าง</button>
    </article>
  </section>

  <section aria-labelledby="cart-heading">
    <h2 id="cart-heading">ตะกร้าตัวอย่าง</h2>
    <p role="status">จำนวนในตะกร้า: {cartCount}</p>
  </section>
</main>
