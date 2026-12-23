<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { PhArrowRight, PhShieldCheck } from '@phosphor-icons/vue'
import ExamplePreview from '../components/ExamplePreview.vue'
import GuideLinks from '../components/GuideLinks.vue'
import guides from '../lib/workflowExamples.json'

const route = useRoute()
const slug = computed(() => route.params.slug as keyof typeof guides)
const page = computed(() => guides[slug.value])
</script>

<template>
  <main class="usecase-page">
    <nav class="usecase-page__breadcrumbs" aria-label="Breadcrumb">
      <ol itemscope itemtype="https://schema.org/BreadcrumbList">
        <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
          <RouterLink itemprop="item" to="/"><span itemprop="name">Home</span></RouterLink
          ><meta itemprop="position" content="1" />
        </li>
        <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
          <RouterLink itemprop="item" to="/#use-cases"><span itemprop="name">Use cases</span></RouterLink
          ><meta itemprop="position" content="2" />
        </li>
        <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
          <span itemprop="name" aria-current="page">{{ page.label }}</span
          ><meta itemprop="position" content="3" />
        </li>
      </ol>
    </nav>
    <section class="usecase-page__hero">
      <div>
        <p class="usecase-page__eyebrow">Redaction guide</p>
        <h1>
          {{ page.heading }} <span>{{ page.accent }}</span>
        </h1>
        <p>{{ page.intro }}</p>
        <div class="usecase-page__actions">
          <RouterLink class="btn btn--primary" to="/tool">
            Open sanitiser <PhArrowRight :size="16" weight="bold" aria-hidden="true" />
          </RouterLink>
          <RouterLink class="btn btn--secondary" to="#review">Review steps</RouterLink>
        </div>
      </div>
      <ExamplePreview :slug="slug" />
    </section>

    <section class="usecase-page__grid">
      <article>
        <h2>What changed in the example?</h2>
        <p>{{ page.observation }}</p>
      </article>
      <article>
        <h2>{{ page.question }}</h2>
        <p>{{ page.limit }}</p>
      </article>
    </section>

    <section id="review" tabindex="-1" class="usecase-page__answer">
      <p class="usecase-page__eyebrow">{{ page.label }}</p>
      <h2>Before you share</h2>
      <ol>
        <li v-for="step in page.steps" :key="step">{{ step }}</li>
      </ol>
      <aside class="usecase-page__review">
        <PhShieldCheck :size="26" weight="duotone" aria-hidden="true" />
        <div>
          <h3>One more check</h3>
          <p>{{ page.check }}</p>
          <p>
            Submitted text goes to the SanitiseAI API over HTTPS. Use the fictional example if you’re unsure
            about permissions.
          </p>
          <div class="usecase-page__actions">
            <RouterLink to="/privacy">Data handling</RouterLink>
            <RouterLink to="/security#evaluation">Detection limits</RouterLink>
            <a href="/redaction-checklist.txt" download>Download checklist (.txt)</a>
          </div>
        </div>
      </aside>
    </section>

    <section class="usecase-page__related" aria-labelledby="related-title">
      <h2 id="related-title">Related use cases</h2>
      <GuideLinks :slugs="page.related" />
    </section>
    <section class="usecase-page__cta">
      <div>
        <h2>Try the example yourself</h2>
        <p>The example opens in the editor. You choose when to run it.</p>
      </div>
      <a class="btn btn--primary" :href="'/tool#example-' + slug" rel="noreferrer">
        Load example <PhArrowRight :size="18" aria-hidden="true" />
      </a>
    </section>
  </main>
</template>

<style scoped lang="scss">
.usecase-page {
  --section-space: clamp(3rem, 6vw, 5rem);
  width: min(1180px, calc(100% - 3rem));
  margin: 0 auto;
  padding: 1.5rem 0 1rem;
  h1,
  h2,
  h3 {
    font-family: Manrope, sans-serif;
    font-weight: 800;
    color: var(--text-1);
  }
  h2 {
    font-size: clamp(1.75rem, 3vw, 2.5rem);
    line-height: 1.18;
    letter-spacing: -0.035em;
    margin: 0 0 1rem;
  }
  h3 {
    font-size: 1.125rem;
    line-height: 1.4;
    margin: 0 0 0.75rem;
  }
  p {
    color: var(--text-2);
    font-size: 1rem;
    line-height: 1.75;
    margin: 0 0 1.25rem;
    max-width: 72ch;
  }
  a:focus-visible {
    outline: 3px solid var(--accent-1);
    outline-offset: 5px;
  }
  &__breadcrumbs {
    margin-bottom: 2.5rem;
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 0.75rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    li {
      font-size: 0.8125rem;
      line-height: 1.6;
      color: var(--text-2);
    }
    li + li::before {
      content: '/';
      margin-right: 0.75rem;
      color: var(--text-3);
    }
    a {
      color: var(--text-2);
      text-underline-offset: 4px;
    }
  }
  &__hero {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(2rem, 5vw, 4rem);
    align-items: center;
  }
  h1 {
    font-size: clamp(2.5rem, 4.5vw, 3.5rem);
    line-height: 1.12;
    letter-spacing: -0.04em;
    margin: 1.25rem 0 1.5rem;
    text-wrap: balance;
    max-width: 19ch;
    span {
      color: var(--accent-1);
    }
  }
  &__eyebrow {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.6875rem !important;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--accent-1) !important;
    margin-bottom: 0.75rem !important;
  }
  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 1.75rem;
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem;
    margin: var(--section-space) 0;
    article {
      background: var(--surface-0);
      padding: 2rem;
      border-radius: var(--radius-xl);
    }
    h2 {
      font-size: 1.375rem;
    }
    p:last-child {
      margin-bottom: 0;
    }
  }
  &__answer {
    > h3 {
      margin-top: 2.5rem;
    }
    ol {
      list-style: none;
      counter-reset: steps;
      display: grid;
      gap: 1rem;
      padding: 0;
      margin: 1.5rem 0 2.5rem;
    }
    ol li {
      counter-increment: steps;
      display: flex;
      align-items: start;
      gap: 1rem;
      line-height: 1.75;
      color: var(--text-2);
    }
    ol li::before {
      content: counter(steps);
      display: grid;
      place-items: center;
      flex: 0 0 2rem;
      height: 2rem;
      background: var(--accent-soft);
      color: var(--accent-3);
      border-radius: 50%;
      font-weight: 700;
      font-size: 0.8125rem;
    }
  }
  &__review {
    display: flex;
    gap: 1rem;
    background: var(--surface-2);
    border-radius: var(--radius-xl);
    padding: 1.75rem;
    svg {
      flex-shrink: 0;
      color: var(--accent-1);
    }
    p {
      font-size: 0.9375rem;
    }
    a {
      font-size: 0.875rem;
      color: var(--accent-3);
      text-underline-offset: 4px;
    }
  }
  &__related {
    margin-top: var(--section-space);
  }
  &__cta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
    margin-top: var(--section-space);
    padding: clamp(1.5rem, 4vw, 3rem);
    background: var(--surface-2);
    border-radius: var(--radius-xl);
    h2 {
      font-size: clamp(1.5rem, 3vw, 2rem);
    }
    p {
      margin: 0;
    }
    .btn {
      flex-shrink: 0;
    }
  }
}
.usecase-page__answer {
  scroll-margin-top: calc(var(--header-h) + 1.75rem);
  max-width: 830px;
  margin-inline: auto;
}
@media (max-width: 820px) {
  .usecase-page {
    width: min(620px, calc(100% - 2rem));
    h1 {
      font-size: clamp(2.125rem, 9vw, 3rem);
    }
    &__hero,
    &__grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem;
    }
    &__grid article,
    &__review {
      padding: 1.25rem;
    }
    &__cta {
      flex-direction: column;
      align-items: start;
    }
    &__breadcrumbs {
      margin-bottom: 2rem;
    }
  }
}
</style>
