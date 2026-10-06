<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { computed } from 'vue'
import { marketingPage, readConsent, saveConsent } from '../../lib/analytics'
const route = useRoute()
const ready = ref(false)
const choice = ref<string | null>(null)
const editing = ref(false)
const marketing = computed(() => Boolean(marketingPage('https://sanitiseai.com' + route.fullPath)))
const visible = computed(() => ready.value && (editing.value || (marketing.value && !choice.value)))
function open() { editing.value = true }
function choose(value: 'granted' | 'denied') {
  choice.value = value
  editing.value = false
  saveConsent(value)
}
onMounted(() => {
  choice.value = readConsent()
  ready.value = true
  window.addEventListener('analytics-preferences', open)
})
onBeforeUnmount(() => window.removeEventListener('analytics-preferences', open))
</script>
<template>
  <section v-if="visible" class="analytics-consent" aria-labelledby="analytics-consent-title" aria-label="Analytics preferences">
    <div>
      <h2 id="analytics-consent-title">Optional website analytics</h2>
      <p>Allow Google Analytics cookies to measure visits to our public information pages? Analytics is off on the sanitiser and contact form. Your text, files and results are not included in our analytics events. <RouterLink to="/privacy#website-analytics">Learn more</RouterLink>.</p>
    </div>
    <div class="analytics-consent__actions">
      <button class="btn btn--secondary" type="button" @click="choose('denied')">Reject analytics</button>
      <button class="btn btn--secondary" type="button" @click="choose('granted')">Allow analytics</button>
      <button v-if="editing && choice" class="btn btn--secondary" type="button" @click="editing = false">Close</button>
    </div>
  </section>
</template>
<style scoped>
.analytics-consent { position: fixed; z-index: 1000; bottom: max(1rem, env(safe-area-inset-bottom)); left: 1rem; right: 1rem; margin: auto; max-width: 960px; padding: 1.25rem; border-radius: 16px; background: var(--surface-1, #fff); color: var(--text-1, #1b1c1c); border: 1px solid var(--border-1, #dae2f8); box-shadow: 0 12px 48px #0049db18; max-height: 70dvh; overflow: auto; }
.analytics-consent h2 { font: 700 1rem Manrope, sans-serif; margin: 0 0 .5rem; }
.analytics-consent p { font-size: .875rem; line-height: 1.6; margin: 0; }
.analytics-consent a { color: var(--accent-1, #0049db); text-decoration: underline; }
.analytics-consent__actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1rem; }
.analytics-consent button { min-height: 44px; }
@media(max-width: 480px) { .analytics-consent { left: .5rem; right: .5rem; padding: 1rem; } .analytics-consent__actions button { flex: 1 1 auto; } }
</style>
