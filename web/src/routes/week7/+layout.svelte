<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
  <title>Week 7 — Routing and data loading</title>
</svelte:head>

<nav aria-label="เมนูตัวอย่าง Week 7">
  <a href="/week7">หน้าทรัพยากร</a>
  <a href="/week7/account">หน้าบัญชีตัวอย่าง</a>
</nav>

{@render children()}
