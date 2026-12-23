<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { PhArrowRight, PhLockSimple, PhDownloadSimple } from '@phosphor-icons/vue'
import ExamplePreview from '../components/ExamplePreview.vue'
import GuideLinks from '../components/GuideLinks.vue'
import type guides from '../lib/workflowExamples.json'

const samples = [
  { label: 'Document', slug: 'document-redaction-before-ai' },
  { label: 'Log', slug: 'remove-secrets-from-logs' },
  { label: 'AI prompt', slug: 'anonymise-text-before-chatgpt' },
] as const
const selected = ref<keyof typeof guides>(samples[0].slug)
</script>

<template>
  <main class="home">
    <section class="hero">
      <div class="intro">
        <p class="eyebrow">Free text anonymiser</p>
        <h1>Redact personal data <span>before using AI.</span></h1>
        <p class="lead">
          SanitiseAI replaces names, emails, IDs and secrets with readable labels. Paste text or open a PDF,
          review what changed and copy the parts you need.
        </p>
        <div class="actions">
          <RouterLink class="btn btn--primary" to="/tool"
            >Start sanitising <PhArrowRight :size="17" weight="bold" aria-hidden="true"
          /></RouterLink>
          <RouterLink class="btn btn--secondary" to="/#use-cases">Browse examples</RouterLink>
        </div>
        <p class="notice">
          <PhLockSimple :size="18" weight="bold" aria-hidden="true" />
          <span
            >No account needed. Text is sent to the SanitiseAI API over HTTPS.
            <RouterLink to="/privacy">How we handle data</RouterLink></span
          >
        </p>
      </div>
      <div class="visual">
        <div class="switch" role="group" aria-label="Choose a fictional redaction example">
          <button
            v-for="item in samples"
            :key="item.slug"
            type="button"
            :aria-pressed="item.slug === selected"
            @click="selected = item.slug"
          >
            {{ item.label }}
          </button>
        </div>
        <div aria-live="polite"><ExamplePreview :slug="selected" /></div>
      </div>
    </section>

    <section id="use-cases" tabindex="-1" aria-labelledby="guides-title">
      <p class="eyebrow">Redaction examples</p>
      <h2 id="guides-title">What are you sharing?</h2>
      <GuideLinks />
    </section>

    <section id="how-it-works" class="questions" aria-labelledby="review-title">
      <div>
        <p class="eyebrow">How it works</p>
        <h2 id="review-title">Check what changed.<br />Read what remains.</h2>
        <a class="download" href="/redaction-checklist.txt" download>
          <PhDownloadSimple :size="20" aria-hidden="true" /> Redaction checklist (.txt)
        </a>
      </div>
      <div class="answers">
        <article>
          <h3>What counts as personal information?</h3>
          <p>
            A phone number or email can identify someone directly. A job title, location and unusual event can
            identify them together. Check those combinations as well as highlighted labels.
            <RouterLink to="/use-cases/pii-redaction-tool">See a PII example</RouterLink>.
          </p>
        </article>
        <article>
          <h3>Does the tool edit my PDF?</h3>
          <p>
            The browser extracts text from the PDF. Check columns, line breaks and the reading order before
            sending text for processing. You can download a plain-text result. The original file stays
            unchanged.
          </p>
        </article>
        <article>
          <h3>What can automatic redaction miss?</h3>
          <p>
            Unusual names, split identifiers and credentials in prose can slip through. Ordinary words can
            also be replaced by mistake. Compare the result with your source before sharing.
            <RouterLink to="/security#evaluation">Review the test results and limits</RouterLink>.
          </p>
        </article>
      </div>
    </section>

    <section class="closing">
      <h2>Try it with sample text.</h2>
      <div class="actions">
        <RouterLink class="btn btn--primary" to="/tool"
          >Open the sanitiser <PhArrowRight :size="17" aria-hidden="true"
        /></RouterLink>
        <RouterLink to="/integrations">Browser extension</RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped lang="scss">
.home {
  width: min(1180px, calc(100% - 3rem));
  margin: 0 auto;
  --gutter: clamp(2.5rem, 6vw, 5.5rem);
  section {
    scroll-margin-top: calc(var(--header-h) + 1.75rem);
  }
  p {
    margin: 0;
    line-height: 1.7;
    color: var(--text-2);
  }
  .eyebrow {
    margin-bottom: 0.875rem;
    font:
      700 0.75rem 'Space Grotesk',
      sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.16em;
    color: var(--accent-1);
  }
  h1,
  h2,
  h3 {
    font-family: Manrope, sans-serif;
    font-weight: 800;
  }
  h2 {
    font-size: clamp(1.8rem, 3.2vw, 2.6rem);
    line-height: 1.16;
    letter-spacing: -0.045em;
  }
  a:not(.btn) {
    color: var(--accent-1);
    font-weight: 700;
    text-underline-offset: 0.18em;
  }
}
.hero,
.questions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: var(--gutter);
  padding: var(--gutter) 0;
}
.intro {
  h1 {
    font-size: clamp(2.65rem, 4.2vw, 3.58rem);
    letter-spacing: -0.058em;
    line-height: 1.04;
    text-wrap: balance;
    span {
      color: var(--accent-1);
      display: block;
    }
  }
  .lead {
    margin: 1.5rem 0 1.8rem;
    font-size: clamp(1rem, 1.4vw, 1.16rem);
    max-width: 47ch;
  }
  .notice {
    display: flex;
    gap: 0.5rem;
    margin-top: 1.3rem;
    max-width: 50ch;
    font-size: 0.825rem;
    svg {
      flex: none;
      margin: 0.15rem 0;
      color: var(--accent-1);
    }
  }
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  .btn {
    min-height: 50px;
    padding-inline: 1.35rem;
    border-radius: 12px;
  }
}
.visual {
  position: relative;
  isolation: isolate;
  &::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 5rem -1% 0;
    background: linear-gradient(145deg, var(--accent-soft), #8db0ff60);
    border-radius: 26px;
    transform: rotate(-3deg);
  }
}
.switch {
  display: flex;
  width: fit-content;
  margin: 0 auto 0.9rem;
  padding: 0.25rem;
  background: var(--surface-3);
  border-radius: 14px;
  button {
    min-height: 44px;
    border-radius: 10px;
    background: transparent;
    border: none;
    color: var(--text-2);
    font-weight: 750;
    font-size: 0.85rem;
    cursor: pointer;
    padding-inline: clamp(0.7rem, 1.6vw, 1.25rem);
    &[aria-pressed='true'] {
      color: var(--accent-1);
      background: var(--surface-0);
      box-shadow: var(--shadow-xs);
    }
  }
}
.questions {
  align-items: start;
  .download {
    display: inline-flex;
    gap: 0.55rem;
    align-items: center;
    margin-top: 1.5rem;
    font-size: 0.9rem;
  }
  .answers {
    display: grid;
    gap: 1.7rem;
    h3 {
      letter-spacing: -0.02em;
      margin-bottom: 0.5rem;
    }
    p {
      font-size: 0.95rem;
    }
  }
}
.closing {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: clamp(1.5rem, 4.5vw, 3.5rem);
  background: radial-gradient(ellipse at top right, #17376a, transparent 75%), #0b1733;
  border-radius: 24px;
  h2,
  .actions a:not(.btn) {
    color: #fff;
  }
  .actions {
    gap: 1.5rem;
    font-size: 0.9rem;
  }
}
@media (max-width: 880px) {
  .home {
    width: min(620px, calc(100% - 2rem));
  }
  .hero,
  .questions {
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  .intro h1 {
    font-size: clamp(2.15rem, 9.15vw, 3.45rem);
  }
  .closing {
    flex-direction: column;
    align-items: start;
  }
}
@media (max-width: 480px) {
  .intro .actions .btn {
    flex: 1 1 auto;
    padding-inline: 0.7rem;
    font-size: 0.825rem;
  }
}
</style>
