<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  PhArrowUpRight,
  PhCode,
  PhFileText,
  PhFirstAidKit,
  PhGavel,
  PhRobot,
  PhShieldCheck,
} from '@phosphor-icons/vue'
import guides from '../lib/workflowExamples.json'

const props = defineProps<{ slugs?: string[] }>()
const icons = {
  'anonymise-text-before-chatgpt': PhRobot,
  'pii-redaction-tool': PhShieldCheck,
  'anonymise-legal-documents': PhGavel,
  'remove-secrets-from-logs': PhCode,
  'medical-note-anonymiser': PhFirstAidKit,
  'document-redaction-before-ai': PhFileText,
}
const links = computed(() =>
  (props.slugs || Object.keys(guides)).map((key) => {
    const slug = key as keyof typeof guides
    return { slug, icon: icons[slug], ...guides[slug] }
  }),
)
</script>

<template>
  <div class="guide-links">
    <RouterLink v-for="link in links" :key="link.slug" :to="'/use-cases/' + link.slug">
      <span class="guide-links__icon"
        ><component :is="link.icon" :size="24" weight="duotone" aria-hidden="true"
      /></span>
      <PhArrowUpRight class="arrow" :size="20" aria-hidden="true" />
      <h3>{{ link.label }}</h3>
      <p>{{ link.summary }}</p>
    </RouterLink>
  </div>
</template>

<style scoped lang="scss">
.guide-links {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1.75rem;
  a {
    position: relative;
    padding: clamp(1.25rem, 2.1vw, 1.75rem);
    text-decoration: none;
    background: var(--surface-0);
    border-radius: var(--radius-xl);
    transition: background 0.2s ease;
    &:hover,
    &:focus-visible {
      background: var(--accent-soft);
      .guide-links__icon {
        color: white;
        background: var(--accent-1);
      }
    }
  }
  &__icon {
    display: inline-grid;
    width: 44px;
    height: 44px;
    color: var(--accent-1);
    background: var(--accent-soft);
    place-items: center;
    border-radius: 12px;
  }
  .arrow {
    position: absolute;
    right: 1.5rem;
    top: 1.5rem;
    color: var(--accent-1);
  }
  h3 {
    font:
      800 1.125rem/1.3 Manrope,
      sans-serif;
    letter-spacing: -0.025em;
    margin: 1.3rem 0 0.5rem;
  }
  p {
    margin: 0;
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--text-2);
  }
  @media (max-width: 880px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 580px) {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}
</style>
