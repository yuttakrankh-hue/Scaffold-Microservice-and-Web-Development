<script lang="ts">
  import { tick } from 'svelte';
  import {
    MOCK_PRODUCT_OPTIONS,
    ORDER_QUANTITY_MAX,
    ORDER_QUANTITY_MIN,
    WEEK8_MOCK_CONTRACT_VERSION,
    formatBahtFromSatang,
    formatSatang,
    isMockOrderErrorResponse,
    isMockOrderResponse,
    validateOrderFormInput,
    type CreateMockOrderRequest,
    type MockOrderResponse,
    type OrderFieldErrors
  } from '../../lib/week8/mockCatalog';

  type FormStatus =
    | 'idle'
    | 'pending'
    | 'success'
    | 'validation-error'
    | 'http-error'
    | 'network-error';

  const ORDER_API_PATH = '/api/week8/orders';

  let productId = $state('');
  let quantityInput = $state('1');
  let status = $state<FormStatus>('idle');
  let fieldErrors = $state<OrderFieldErrors>({});
  let errorMessage = $state('');
  let createdOrder = $state<MockOrderResponse | null>(null);
  let errorAlertEl = $state<HTMLDivElement | null>(null);
  let quantityInputEl = $state<HTMLInputElement | null>(null);

  const isPending = $derived(status === 'pending');
  const hasError = $derived(
    status === 'validation-error' || status === 'http-error' || status === 'network-error'
  );

  async function focusErrorSummary(): Promise<void> {
    await tick();
    errorAlertEl?.focus();
  }

  function clearFieldError(field: keyof OrderFieldErrors): void {
    if (!fieldErrors[field]) return;
    const nextErrors: OrderFieldErrors = { ...fieldErrors };
    delete nextErrors[field];
    fieldErrors = nextErrors;
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (status === 'pending') {
      return;
    }

    errorMessage = '';
    createdOrder = null;
    fieldErrors = {};

    const hasBadNumberInput = quantityInputEl?.validity.badInput ?? false;
    const validation = validateOrderFormInput(productId, quantityInput, hasBadNumberInput);

    if (!validation.ok) {
      status = 'validation-error';
      fieldErrors = validation.fieldErrors;
      errorMessage = validation.message;
      await focusErrorSummary();
      return;
    }

    // Browser sends productId and quantity only (never price, total, ownerId, or status).
    const requestBody: CreateMockOrderRequest = {
      productId: validation.data.productId,
      quantity: validation.data.quantity
    };

    status = 'pending';

    try {
      const response = await fetch(ORDER_API_PATH, {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (response.status === 422) {
        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        status = 'validation-error';
        if (isMockOrderErrorResponse(payload)) {
          fieldErrors = payload.fieldErrors;
          errorMessage = payload.message || payload.error;
        } else {
          errorMessage = 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง หรือไม่พบสินค้าที่เลือก';
        }
        await focusErrorSummary();
        return;
      }

      if (!response.ok) {
        status = 'http-error';
        if (response.status >= 500) {
          errorMessage = `เกิดข้อผิดพลาดที่ระบบ กรุณาลองใหม่อีกครั้ง (HTTP ${response.status})`;
        } else {
          errorMessage = `ไม่สามารถส่งคำสั่งซื้อได้ (HTTP ${response.status}) กรุณาลองใหม่อีกครั้ง`;
        }
        await focusErrorSummary();
        return;
      }

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        status = 'http-error';
        errorMessage = 'ข้อมูลตอบกลับจากเซิร์ฟเวอร์ไม่ตรงรูปแบบ กรุณาลองใหม่อีกครั้ง';
        await focusErrorSummary();
        return;
      }

      if (!isMockOrderResponse(payload)) {
        status = 'http-error';
        errorMessage = 'ข้อมูลตอบกลับจากเซิร์ฟเวอร์ไม่ตรงรูปแบบ กรุณาลองใหม่อีกครั้ง';
        await focusErrorSummary();
        return;
      }

      status = 'success';
      createdOrder = payload;
    } catch {
      status = 'network-error';
      errorMessage = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
      await focusErrorSummary();
    }
  }
</script>

<svelte:head>
  <title>Week 8 — แบบฟอร์มสั่งซื้อสินค้าจำลอง</title>
</svelte:head>

<main class="page">
  <div class="card">
    <header class="header">
      <p class="eyebrow">Week 8 • {WEEK8_MOCK_CONTRACT_VERSION}</p>
      <h1>สั่งซื้อสินค้าจำลอง</h1>
      <p class="subtitle">
        ส่งเฉพาะ <code>productId</code> และ <code>quantity</code> ไปยัง Web mock
        <code>POST {ORDER_API_PATH}</code> ไม่เรียก Microservice และไม่บันทึกข้อมูลถาวร
      </p>
    </header>

    <form novalidate aria-busy={isPending} onsubmit={handleSubmit}>
      <div class="field">
        <label for="product">สินค้า</label>
        <select
          id="product"
          name="productId"
          required
          aria-required="true"
          aria-invalid={fieldErrors.productId ? 'true' : undefined}
          aria-describedby={fieldErrors.productId ? 'product-error' : undefined}
          disabled={isPending}
          bind:value={productId}
          onchange={() => clearFieldError('productId')}
        >
          <option value="">-- เลือกสินค้า --</option>
          {#each MOCK_PRODUCT_OPTIONS as product (product.id)}
            <option value={product.id}>{product.name}</option>
          {/each}
        </select>
        {#if fieldErrors.productId}
          <p id="product-error" class="field-error">{fieldErrors.productId}</p>
        {/if}
      </div>

      <div class="field">
        <label for="quantity">จำนวน</label>
        <input
          bind:this={quantityInputEl}
          id="quantity"
          name="quantity"
          type="number"
          inputmode="numeric"
          min={ORDER_QUANTITY_MIN}
          max={ORDER_QUANTITY_MAX}
          step="1"
          required
          aria-required="true"
          aria-invalid={fieldErrors.quantity ? 'true' : undefined}
          aria-describedby={fieldErrors.quantity ? 'quantity-hint quantity-error' : 'quantity-hint'}
          disabled={isPending}
          value={quantityInput}
          oninput={(event) => {
            quantityInput = event.currentTarget.value;
            clearFieldError('quantity');
          }}
        />
        <p id="quantity-hint" class="hint">
          ระบุจำนวนเต็มตั้งแต่ {ORDER_QUANTITY_MIN} ถึง {ORDER_QUANTITY_MAX}
        </p>
        {#if fieldErrors.quantity}
          <p id="quantity-error" class="field-error">{fieldErrors.quantity}</p>
        {/if}
      </div>

      <button type="submit" disabled={isPending}>
        {#if isPending}
          <span class="spinner" aria-hidden="true"></span>
          กำลังส่ง...
        {:else}
          ส่งคำสั่งซื้อ
        {/if}
      </button>
    </form>

    {#if isPending}
      <div class="notice pending" role="status" aria-live="polite" aria-busy="true">
        <p>กำลังส่งคำสั่งซื้อ...</p>
      </div>
    {/if}

    {#if hasError}
      <div
        bind:this={errorAlertEl}
        class="notice error"
        role="alert"
        aria-live="assertive"
        tabindex="-1"
      >
        <p class="notice-title">
          {#if status === 'validation-error'}
            ข้อมูลคำสั่งซื้อไม่ถูกต้อง
          {:else if status === 'http-error'}
            เกิดข้อผิดพลาดในการส่งคำสั่งซื้อ
          {:else}
            การเชื่อมต่อล้มเหลว
          {/if}
        </p>
        {#if fieldErrors.productId || fieldErrors.quantity}
          <p>กรุณาแก้ไขข้อมูลในช่องที่ระบุไว้ด้านบนแล้วลองใหม่อีกครั้ง</p>
          <ul class="error-list">
            {#if fieldErrors.productId}
              <li><a href="#product">ไปยังช่องสินค้า</a></li>
            {/if}
            {#if fieldErrors.quantity}
              <li><a href="#quantity">ไปยังช่องจำนวน</a></li>
            {/if}
          </ul>
        {:else}
          <p>{errorMessage}</p>
        {/if}
      </div>
    {/if}

    {#if status === 'success' && createdOrder}
      <section class="notice success" role="status" aria-live="polite" aria-label="สรุปคำสั่งซื้อ">
        <p class="notice-title">ส่งคำสั่งซื้อสำเร็จ (mock)</p>
        <dl class="summary">
          <div>
            <dt>สินค้า</dt>
            <dd>{createdOrder.item.productName} (<code>{createdOrder.item.productId}</code>)</dd>
          </div>
          <div>
            <dt>จำนวน</dt>
            <dd>{createdOrder.item.quantity}</dd>
          </div>
          <div>
            <dt>ราคาต่อหน่วย (จาก mock)</dt>
            <dd>
              {formatBahtFromSatang(createdOrder.item.unitPriceSatang)}
              <span class="sub-amount">({formatSatang(createdOrder.item.unitPriceSatang)})</span>
            </dd>
          </div>
          <div>
            <dt>ยอดรวมรายการ</dt>
            <dd>
              {formatBahtFromSatang(createdOrder.item.lineTotalSatang)}
              <span class="sub-amount">({formatSatang(createdOrder.item.lineTotalSatang)})</span>
            </dd>
          </div>
          <div class="summary-total">
            <dt>ยอดรวมทั้งหมด</dt>
            <dd>
              {formatBahtFromSatang(createdOrder.totalSatang)}
              <span class="sub-amount">({formatSatang(createdOrder.totalSatang)})</span>
            </dd>
          </div>
        </dl>
        <p class="summary-note">
          ราคาและยอดรวมมาจาก response ของ Web mock เท่านั้น ไม่ใช่ราคาจาก browser และไม่ได้บันทึกคำสั่งซื้อถาวร
        </p>
      </section>
    {/if}
  </div>
</main>
