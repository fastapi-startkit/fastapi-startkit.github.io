<script setup lang="ts">
const props = defineProps<{
  caption: string
  highlight: string
  servers: string[]
  tests: { name: string; values: number[] }[]
}>()

const max = Math.max(...props.tests.flatMap((test) => test.values))
</script>

<template>
  <figure class="benchmark">
    <figcaption>{{ caption }}</figcaption>
    <section v-for="test in tests" :key="test.name">
      <p class="test">{{ test.name }}</p>
      <ul>
        <li v-for="(server, i) in servers" :key="server" :class="{ highlight: server === highlight }">
          <span class="server">{{ server }}</span>
          <span class="track" aria-hidden="true">
            <span class="bar" :style="{ width: `${(test.values[i] / max) * 100}%` }" />
          </span>
          <span class="value" :class="{ best: test.values[i] === Math.max(...test.values) }">{{ test.values[i].toLocaleString('en-US') }}</span>
        </li>
      </ul>
    </section>
  </figure>
</template>

<style scoped>
.benchmark {
  --bar: #948d81;
  margin: 24px 0;
  padding: 20px;
  border: 1.5px solid var(--site-line-soft);
  background: var(--site-card);
  font-size: 14px;
  line-height: 20px;
}
.dark .benchmark { --bar: #7d766c; }
figcaption { color: var(--site-ink); font-weight: 600; }
.test { margin: 16px 0 6px; color: var(--site-ink-soft); }
.benchmark ul { margin: 0; padding: 0; list-style: none; }
.benchmark li {
  display: grid;
  grid-template-columns: 150px 1fr 60px;
  gap: 10px;
  align-items: center;
  margin: 0;
  padding: 2px 0;
  color: var(--site-ink-soft);
}
.best { color: var(--site-ink); font-weight: 600; }
.bar { display: block; height: 14px; border-radius: 0 4px 4px 0; background: var(--bar); }
.highlight .bar { background: var(--site-orange); }
.value { text-align: right; font-variant-numeric: tabular-nums; }
@media (max-width: 480px) {
  .benchmark { padding: 14px; font-size: 13px; }
  .benchmark li { grid-template-columns: 96px 1fr 54px; gap: 8px; }
}
@media (forced-colors: active) {
  .bar { background: CanvasText; }
  .highlight .bar { background: Highlight; }
  .bar { forced-color-adjust: none; }
}
</style>
