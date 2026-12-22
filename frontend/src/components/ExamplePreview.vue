<script setup lang="ts">
import { computed } from 'vue'
import { PhArrowRight, PhFileText, PhShieldCheck } from '@phosphor-icons/vue'
import examples from '../lib/workflowExamples.json'

const props = defineProps<{ slug: keyof typeof examples }>()
const example = computed(() => examples[props.slug])
const output = computed(() => example.value.output.split(/(\[[\w ]+ \d+\])/g))
</script>

<template>
  <figure class="preview" aria-label="Fictional example, before and after redaction">
    <div class="sample">
      <strong><PhFileText :size="18" aria-hidden="true" /> Sample input</strong>
      <pre>{{ example.input }}</pre>
    </div>
    <div class="sample after">
      <strong><PhShieldCheck :size="18" weight="fill" aria-hidden="true" /> Sanitised text</strong>
      <pre><template v-for="(part, i) in output" :key="i"><mark v-if="i % 2">{{ part }}</mark><template v-else>{{ part }}</template></template></pre>
    </div>
    <figcaption>
      <a :href="'/tool#example-' + slug" rel="noreferrer">
        Open this example in the tool <PhArrowRight :size="17" weight="bold" aria-hidden="true" />
      </a>
    </figcaption>
  </figure>
</template>

<style scoped lang="scss">
.preview {
  min-width: 0;
  margin: 0;
  padding: 0.5rem;
  color: var(--text-1);
  background: var(--surface-0);
  border-radius: 22px;
  box-shadow:
    0 20px 54px #163a9a12,
    inset 0 0 0 1px #163a9a0d;
}
.sample {
  padding: 1.15rem clamp(0.875rem, 2vw, 1.5rem) 1.35rem;
  strong {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    color: var(--text-2);
    font:
      700 0.7rem 'Space Grotesk',
      sans-serif;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  pre {
    margin: 0;
    font:
      500 clamp(0.795rem, 1.1vw, 0.9rem)/1.75 'JetBrains Mono',
      monospace;
    letter-spacing: -0.025em;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}
.after {
  border-radius: 15px;
  background: radial-gradient(ellipse at top right, #193771, transparent 70%), #0a1735;
  color: #f1f5ff;
  strong {
    color: #a9c6ff;
  }
  mark {
    color: #c5f9ff;
    background: #1b4870;
    padding: 0.1em 0.2em;
    border-radius: 0.3rem;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
}
figcaption a {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.6rem;
  min-height: 46px;
  padding: 0.6rem 0.4rem 0.3rem;
  font-size: 0.875rem;
  font-weight: 750;
  text-decoration: none;
  color: var(--accent-1);
  border-radius: 10px;
  &:hover {
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }
}
</style>
