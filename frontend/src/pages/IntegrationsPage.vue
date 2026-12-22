<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PhArrowRight, PhBrowsers, PhCode, PhDeviceMobile, PhRocketLaunch, PhRows } from '@phosphor-icons/vue'


const extensionUrl = String(import.meta.env.VITE_CHROME_EXTENSION_URL || '').trim()
const hasExtensionUrl = computed(() => /^https:\/\/(chromewebstore\.google\.com|microsoftedge\.microsoft\.com)\//i.test(extensionUrl))

const ecosystem = [
  {
    title: 'AI prompt prep',
    detail: 'Sanitise prompts before pasting them into assistants, coding tools, or document workflows.',
    badge: 'Web app',
    tone: 'active',
    glyph: 'AI',
  },
  {
    title: 'Support logs',
    detail: 'Clean ticket transcripts and escalation notes before sharing them across teams.',
    badge: 'Web app',
    tone: 'active',
    glyph: 'SL',
  },
  {
    title: 'Document upload',
    detail: 'Extract text from supported files and sanitise the contents in one workflow.',
    badge: 'Web app',
    tone: 'active',
    glyph: 'DU',
  },
  {
    title: 'VS Code',
    detail: 'Editor-first sanitisation for snippets, prompts, and incident notes.',
    badge: 'Planned',
    tone: 'plan',
    glyph: 'VS',
  },
  {
    title: 'Google Workspace',
    detail: 'Sanitise drafts and tables before external collaboration.',
    badge: 'Planned',
    tone: 'plan',
    glyph: 'GW',
  },
  {
    title: 'Outlook',
    detail: 'Clean emails and attachment text before forwarding or escalation.',
    badge: 'Researching',
    tone: 'research',
    glyph: 'OL',
  },
  {
    title: 'Suggest More',
    detail: 'We build based on user demand.',
    badge: '',
    tone: 'empty',
    glyph: '+',
    href: '/contact?topic=general-enquiry',
  },
]
</script>

<template>
  <main class="integrations-page">
    <section class="integrations-page__hero">
      <p class="integrations-page__eyebrow">Integrations</p>
      <h1>
        SanitiseAI for the web<br />
        <span>and your browser.</span>
      </h1>
      <p>
        Use the web tool for documents and longer text, or the Chrome extension for prompts. Both send the text you choose to the SanitiseAI API over HTTPS.
      </p>

      <div class="integrations-page__hero-actions">
        <RouterLink class="btn btn--primary" to="/tool">
          <PhRocketLaunch :size="16" weight="fill" aria-hidden="true" />
          <span>Open sanitiser</span>
        </RouterLink>
      </div>
    </section>

    <h2 class="integrations-page__group-title">Available now</h2>
    <section class="integrations-page__platform-grid" aria-label="Available now">
      <article class="integrations-page__card integrations-page__card--wide">
        <div class="integrations-page__card-head">
          <span class="integrations-page__icon"><PhRows :size="18" weight="duotone" /></span>
          <h2>Web App</h2>
        </div>
        <p>
          Paste text or upload supported files in the browser, then copy or export structured anonymised output.
        </p>
        <div class="integrations-page__chips">
          <span>Text upload</span>
          <span>Structured output</span>
        </div>
        <RouterLink class="btn btn--primary integrations-page__card-action" to="/tool">Try web app</RouterLink>
      </article>

      <article class="integrations-page__card">
        <div class="integrations-page__card-head">
          <span class="integrations-page__icon"><PhBrowsers :size="18" weight="duotone" /></span>
          <h2>Chrome &amp; Edge</h2>
        </div>
        <p>Use Quick sanitise in the popup or the button in supported ChatGPT, Claude, Gemini and Perplexity editors. Automatic mode is off by default.</p>
        <a
          v-if="hasExtensionUrl"
          class="integrations-page__text-link"
          :href="extensionUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          Add to browser
          <PhArrowRight :size="14" weight="bold" aria-hidden="true" />
        </a>
        <a v-else class="integrations-page__text-link" href="/downloads/sanitiseai-chrome.zip" download>
          Download extension (.zip)
          <PhArrowRight :size="14" weight="bold" aria-hidden="true" />
        </a>
        <details v-if="!hasExtensionUrl" class="integrations-page__install-help">
          <summary>How to install before store publication</summary>
          <p>Unzip the download. Open chrome://extensions (or edge://extensions), enable Developer mode, choose Load unpacked, and select the extracted folder. Reload your AI page and click in its prompt editor.</p>
          <p>Try a fictional example first. A site may already see anything typed directly into its editor. Use the popup before pasting if you need to keep the original text off the chat site.</p>
        </details>
      </article>



      <article class="integrations-page__card integrations-page__card--small integrations-page__card--wide">
        <div class="integrations-page__card-head">
          <span class="integrations-page__icon"><PhCode :size="18" weight="duotone" /></span>
          <h2>API Integration</h2>
        </div>
        <p>Contact us to discuss your workflow, access requirements and processing limits. Public self-service API keys are unavailable.</p>
        <RouterLink class="integrations-page__text-link" to="/contact?topic=enterprise-contact">Discuss API access</RouterLink>
      </article>
    </section>

    <h2 class="integrations-page__group-title">Coming soon</h2>
    <p>Planned integrations are not available to install. No release dates are promised.</p>
    <section class="integrations-page__platform-grid" aria-label="Coming soon">
      <article class="integrations-page__card integrations-page__card--small">
        <div class="integrations-page__card-head">
          <span class="integrations-page__icon"><PhDeviceMobile :size="18" weight="duotone" /></span>
          <h2>iOS App</h2>
        </div>
        <p>Mobile workflows are planned around secure copy-paste and share-sheet sanitisation for text on the go.</p>
        <button class="btn btn--secondary integrations-page__ghost-btn" type="button" disabled>
          Planned
        </button>
      </article>
    </section>
    <section class="integrations-page__ecosystem">
      <header>
        <h3>Planned connections</h3>
        <p>Practical workflow targets for the product roadmap.</p>
      </header>

      <ul>
        <li v-for="item in ecosystem.filter(item => item.tone !== 'active')" :key="item.title" class="integrations-page__eco-card">
          <template v-if="item.href">
            <RouterLink :to="item.href" class="integrations-page__eco-link">
              <span class="integrations-page__eco-glyph" :class="`integrations-page__eco-glyph--${item.tone}`">{{ item.glyph }}</span>
              <h4>{{ item.title }}</h4>
              <p>{{ item.detail }}</p>
            </RouterLink>
          </template>
          <template v-else>
            <span class="integrations-page__eco-glyph" :class="`integrations-page__eco-glyph--${item.tone}`">{{ item.glyph }}</span>
            <h4>{{ item.title }}</h4>
            <p>{{ item.detail }}</p>
          </template>
          <small v-if="item.badge" :class="`integrations-page__eco-badge integrations-page__eco-badge--${item.tone}`">
            {{ item.badge }}
          </small>
        </li>
      </ul>
    </section>

    <section class="integrations-page__final-cta">
      <h2>Ready to prepare text safely?</h2>
      <p>Use the web sanitiser now, or contact us about a specific workflow.</p>
      <div class="integrations-page__cta-actions">
        <RouterLink class="btn btn--secondary" to="/tool">Open sanitiser</RouterLink>
        <RouterLink class="btn btn--ghost" :to="{ path: '/contact', query: { topic: 'enterprise-contact' } }">
          Contact us
        </RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped lang="scss">
.integrations-page__group-title { margin-top: 3rem; font-size: 1.5rem; }
.integrations-page__install-help { margin-top: 1rem; font-size: .85rem; line-height: 1.6; }
.integrations-page__install-help summary { cursor: pointer; color: var(--accent-1); }
.integrations-page {
    width: min(1180px, calc(100% - 2.4rem));
  margin: 0 auto;
  padding-top: 2.1rem;

  &__hero {
    max-width: 78ch;
  }

  &__eyebrow {
    margin: 0;
    color: var(--accent-1);
    font-size: 0.66rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    font-weight: 760;
  }

  h1 {
    margin-top: 0.8rem;
    font-size: clamp(2.8rem, 6vw, 4.8rem);
    line-height: 0.95;
    letter-spacing: 0;
    font-family: Manrope, Inter, sans-serif;

    span {
      color: var(--accent-1);
    }
  }

  &__hero p {
    margin: 1.1rem 0 0;
    max-width: 47ch;
    color: var(--text-2);
    font-size: 1rem;
    line-height: 1.62;
  }

  &__hero-actions {
    margin-top: 1.3rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;

    .btn {
      min-height: 50px;
      padding-inline: 1.2rem;
    }
  }

  &__platform-grid {
    margin-top: 2rem;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 0.84rem;
  }

  &__card {
    grid-column: span 4;
    border-radius: var(--radius-lg);
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 24%);
    background: color-mix(in srgb, var(--surface-0), var(--surface-1) 32%);
    box-shadow: var(--shadow-xs);
    padding: 1.2rem;
    min-height: 246px;
    display: flex;
    flex-direction: column;

    h2 {
      margin: 0;
      font-size: 2rem;
      letter-spacing: 0;
      line-height: 1;
      font-family: Manrope, Inter, sans-serif;
    }

    p {
      margin: 0.85rem 0 0;
      color: var(--text-2);
      font-size: 0.91rem;
      line-height: 1.58;
      max-width: 48ch;
    }
  }

  &__card--wide {
    grid-column: span 8;
  }

  &__card--small {
    min-height: 210px;
  }

  &__card-head {
    display: flex;
    align-items: center;
    gap: 0.56rem;
  }

  &__icon {
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    display: grid;
    place-items: center;
    color: var(--accent-1);
    background: color-mix(in srgb, var(--accent-soft), white 38%);
    flex-shrink: 0;
  }

  &__chips {
    margin-top: 0.82rem;
    display: inline-flex;
    gap: 0.4rem;
    flex-wrap: wrap;

    span {
      border-radius: 999px;
      background: color-mix(in srgb, var(--surface-2), white 10%);
      color: var(--text-3);
      font-size: 0.62rem;
      letter-spacing: 0.06em;
      font-weight: 740;
      text-transform: uppercase;
      padding: 0.28rem 0.54rem;
    }
  }

  &__card-action {
    margin-top: auto;
    width: fit-content;
  }

  &__text-link {
    margin-top: auto;
    width: fit-content;
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    color: var(--accent-1);
    text-decoration: none;
    font-size: 0.82rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  &__ghost-btn {
    margin-top: auto;
    width: 100%;
    justify-content: center;
  }

  &__card-note {
    margin-top: auto;
    color: var(--text-3);
    font-size: 0.74rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    font-weight: 740;
  }

  &__ecosystem {
    margin-top: 2.2rem;

    h3 {
      margin: 0;
      font-size: clamp(1.9rem, 4vw, 2.8rem);
      letter-spacing: -0.03em;
      line-height: 1.06;
    }

    p {
      margin: 0.55rem 0 0;
      color: var(--text-2);
      font-size: 0.95rem;
    }

    ul {
      margin: 1rem 0 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 0.84rem;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  &__eco-card {
    border-radius: var(--radius-lg);
    padding: 1rem;
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 32%);
    background: color-mix(in srgb, var(--surface-0), var(--surface-1) 42%);
    box-shadow: var(--shadow-xs);

    h4 {
      margin: 0.54rem 0 0;
      font-size: 0.96rem;
      line-height: 1.2;
      letter-spacing: -0.01em;
    }

    p {
      margin: 0.64rem 0 0;
      font-size: 0.78rem;
      color: var(--text-3);
      line-height: 1.48;
      min-height: 2.36rem;
    }
  }

  &__eco-link {
    display: block;
    color: inherit;
    text-decoration: none;
  }

  &__eco-glyph {
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    display: grid;
    place-items: center;
    font-size: 0.6rem;
    font-weight: 760;
    letter-spacing: 0.02em;
    color: var(--text-1);
    background: color-mix(in srgb, var(--surface-2), white 8%);
  }

  &__eco-glyph--active {
    color: #065f46;
    background: #d1fae5;
  }

  &__eco-glyph--plan {
    color: var(--accent-3);
    background: color-mix(in srgb, var(--accent-soft), white 22%);
  }

  &__eco-glyph--research {
    color: #6b7280;
    background: #e5e7eb;
  }

  &__eco-glyph--empty {
    color: var(--accent-1);
    background: color-mix(in srgb, var(--accent-soft), white 36%);
  }

  &__eco-badge {
    margin-top: 0.66rem;
    display: inline-flex;
    border-radius: 999px;
    padding: 0.22rem 0.5rem;
    font-size: 0.6rem;
    font-weight: 740;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  &__eco-badge--active {
    color: #166534;
    background: #dcfce7;
  }

  &__eco-badge--plan {
    color: var(--accent-3);
    background: color-mix(in srgb, var(--accent-soft), white 12%);
  }

  &__eco-badge--research {
    color: #4b5563;
    background: #e5e7eb;
  }

  &__final-cta {
    margin-top: 2.2rem;
    border-radius: var(--radius-xl);
    background: linear-gradient(180deg, #406ff7, #2f62f5);
    color: white;
    text-align: center;
    padding: clamp(2rem, 5vw, 3.1rem);

    h2 {
      margin: 0;
      font-size: clamp(2rem, 4vw, 3rem);
      line-height: 1.02;
      letter-spacing: 0;
      color: inherit;
    }

    p {
      margin: 0.94rem auto 0;
      max-width: 54ch;
      color: color-mix(in srgb, white, transparent 16%);
      font-size: 0.96rem;
      line-height: 1.58;
    }
  }

  &__cta-actions {
    margin-top: 1rem;
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;

    .btn {
      min-width: 190px;
    }

    .btn--secondary {
      border-color: color-mix(in srgb, white, transparent 56%);
      background: white;
      color: var(--accent-3);
      box-shadow: none;
    }

    .btn--ghost {
      color: white;
      border-color: color-mix(in srgb, white, transparent 56%);
      background: transparent;
    }
  }
}

@media (max-width: 1080px) {
  .integrations-page {
    width: min(1200px, calc(100% - 1rem));

    &__card,
    &__card--wide {
      grid-column: span 12;
    }

    &__ecosystem ul {
      grid-template-columns: 1fr 1fr;
    }
  }
}

@media (max-width: 680px) {
  .integrations-page {
    &__ecosystem ul {
      grid-template-columns: 1fr;
    }
  }
}
</style>
