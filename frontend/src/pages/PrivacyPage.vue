<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { PhArrowRight, PhCheckCircle, PhDetective, PhFingerprint, PhLock, PhShieldCheck, PhTarget } from '@phosphor-icons/vue'

const reliabilityCards = [
  {
    title: 'Multi-layered masking',
    body: 'Pattern heuristics and entity-based detection work together to reduce sensitive value leakage.',
    points: ['Consistent tokenization', 'Format-preserving substitution'],
    icon: PhShieldCheck,
  },
  {
    title: 'Entity-aware detection',
    body: 'Entity detection improves identification in unstructured notes, contracts, and support transcripts.',
    points: ['Context heuristics', 'Alias consistency checks'],
    icon: PhDetective,
  },
  {
    title: 'Consistency checks',
    body: 'Post-processing checks reduce duplicate placeholders and obvious formatting leaks in anonymised output.',
    points: ['Placeholder cleanup', 'Conservative fallbacks'],
    icon: PhTarget,
  },
]

const lifecycle = [
  {
    title: 'Data ingestion',
    body: 'Input arrives through encrypted transport and is handled in active request memory.',
    icon: PhFingerprint,
  },
  {
    title: 'In-memory masking',
    body: 'Detection and anonymisation run in transient request scope without saving the raw document.',
    icon: PhShieldCheck,
  },
  {
    title: 'Secure output',
    body: 'Review the returned text for missed identifiers and check that important facts still make sense.',
    icon: PhLock,
  },
  {
    title: 'After processing',
    body: 'The API does not save your submitted text as a document or prompt history. Clear your editor and manage any downloaded copies separately.',
    icon: PhCheckCircle,
  },
]

const compliance = ['Request-scoped processing', 'No raw text storage', 'Usage limits', 'Operational review']

const rights = [
  {
    title: 'Access',
    body: 'Ask what contact or support records we hold about you.',
  },
  {
    title: 'Rectification',
    body: 'Ask us to correct contact details submitted through support or enquiry forms.',
  },
  {
    title: 'Erasure',
    body: 'Request deletion of contact or support records where operational and legal retention allows.',
  },
  {
    title: 'Portability',
    body: 'Request export of contact or support records in standard formats when applicable.',
  },
]
</script>

<template>
  <main class="privacy-page">
    <section class="privacy-page__hero">
      <div class="privacy-page__hero-copy">
        <p class="privacy-page__eyebrow">
          <PhCheckCircle :size="12" weight="fill" aria-hidden="true" />
          Privacy-first workflow
        </p>

        <h1>
          Privacy &amp;<br />
          <span>Data Handling</span>
        </h1>

        <p>
          Opening a document extracts text in your browser. When you choose Sanitise, the tool sends the text to our API over HTTPS and returns a copy with detected values replaced. Check the result before sharing.
        </p>

        <div class="privacy-page__hero-actions">
          <RouterLink class="btn btn--primary" :to="{ path: '/contact', query: { topic: 'security-review' } }">
            <span>Request security brief</span>
            <PhArrowRight :size="14" weight="bold" aria-hidden="true" />
          </RouterLink>
          <RouterLink class="btn btn--secondary" to="/security">View security page</RouterLink>
        </div>
      </div>

      <aside class="privacy-page__hero-media" aria-label="Privacy infrastructure visual">
        <div class="privacy-page__hero-frame">
          <img src="/privacy-right-panel.webp" alt="Privacy infrastructure" />
        </div>
        <article class="privacy-page__status-card">
          <strong>
            <PhCheckCircle :size="14" weight="fill" aria-hidden="true" />
            Request-scoped processing
          </strong>
          <p>Content is sanitised during active request handling and raw input is not stored.</p>
        </article>
      </aside>
    </section>

    <section class="privacy-page__extension" aria-labelledby="extension-data-heading">
      <header><p class="privacy-page__extension-label">Browser extension</p><h2 id="extension-data-heading">What happens to your text?</h2><p>One focused action, with clear boundaries around processing and storage.</p></header>
      <div class="privacy-page__extension-grid">
        <article><span class="privacy-page__extension-number">01 / Processing</span><h3>Sent securely to our API</h3><p>The text you choose is sent over HTTPS when you click Sanitise, use the selected-text action, or enable automatic sanitisation for a supported form submission.</p><p>Text may include personal details or credentials. Processing happens on our server. A chat site can see what you type into its editor before you press Send. To avoid entering the original there, sanitise in the extension popup first.</p></article>
        <article><span class="privacy-page__extension-number">02 / Storage</span><h3>Preferences, not prompt history</h3><p>The extension stores its automatic-mode preference in browser storage. It does not keep a prompt history or include analytics or advertising scripts.</p><p>The info control shows detected categories and counts so you can understand what changed.</p></article>
      </div>
      <aside class="privacy-page__extension-note"><PhCheckCircle :size="20" aria-hidden="true" /><p><strong>Review before you share.</strong> Detection can miss sensitive information. Leave automatic mode off to review before sending. When enabled, supported forms can send immediately after sanitisation. Other send controls can bypass the extension.</p></aside>
    </section>

    <section class="privacy-page__reliability">
      <header>
        <p>Core technology</p>
          <h2>Practical sanitisation controls</h2>
      </header>

      <div class="privacy-page__reliability-grid">
        <article v-for="card in reliabilityCards" :key="card.title" class="privacy-page__reliability-card">
          <span class="privacy-page__card-icon">
            <component :is="card.icon" :size="18" weight="duotone" aria-hidden="true" />
          </span>
          <h3>{{ card.title }}</h3>
          <p>{{ card.body }}</p>
          <ul>
            <li v-for="point in card.points" :key="point">
              <PhCheckCircle :size="12" weight="fill" aria-hidden="true" />
              <span>{{ point }}</span>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <section id="website-analytics" class="privacy-page__lifecycle">
      <h2>Tool usage counts</h2>
      <p>Our server counts successful web tool requests per day. It counts unedited built-in examples separately. Each counter stores a number, with no text, results, file names, IP addresses or visitor IDs. These operational counts are separate from optional Google Analytics.</p>
      <p>To enforce usage limits, the API separately uses a daily hash based on IP address and browser information. These limits apply whether you accept or reject analytics.</p>
      <h2>Optional website analytics</h2>
      <p>With your permission, we load Google Analytics on public information pages to measure visits. It is not loaded on the sanitiser or contact form, or on URLs containing query strings or fragments. Our page-view events exclude uploaded files, source text, sanitised results and contact messages.</p>
      <p>Google receives technical connection information when its tag loads and may set analytics cookies. Advertising storage, advertising personalisation and Google signals are disabled in our tag configuration. We remember your choice in this browser for up to 180 days. Rejecting analytics does not affect the tool. Change or withdraw your choice using Analytics preferences in the footer; withdrawing also reloads the page to unload the tag.</p>
      <p><a href="https://policies.google.com/privacy" rel="noopener noreferrer" target="_blank">Google Privacy Policy</a></p>
    </section>

    <section class="privacy-page__lifecycle">
      <header>
        <h2>Secure Data Lifecycle</h2>
        <p>From ingestion to cleanup, privacy controls are applied across the full request lifecycle.</p>
      </header>

      <ol class="privacy-page__lifecycle-grid">
        <li v-for="step in lifecycle" :key="step.title">
          <span class="privacy-page__step-icon">
            <component :is="step.icon" :size="15" weight="duotone" aria-hidden="true" />
          </span>
          <h3>{{ step.title }}</h3>
          <p>{{ step.body }}</p>
        </li>
      </ol>
    </section>

    <section class="privacy-page__compliance-band">
      <div class="privacy-page__compliance-copy">
        <h2>Data-handling controls</h2>
        <p>
          SanitiseAI supports safer handling of sensitive text through practical controls, documented behaviour, and
          reviewable operational safeguards.
        </p>
        <div class="privacy-page__compliance-pills">
          <span>HTTPS transport</span>
          <span>Rate limiting</span>
          <span>Controlled operations</span>
        </div>
      </div>

      <ul class="privacy-page__compliance-grid">
        <li v-for="item in compliance" :key="item">{{ item }}</li>
      </ul>
    </section>

    <section class="privacy-page__rights">
      <header>
        <h2>Your Rights (GDPR &amp; CCPA)</h2>
        <RouterLink class="privacy-page__rights-link" :to="{ path: '/contact', query: { topic: 'support-request' } }">
          Request privacy assistance
          <PhArrowRight :size="13" weight="bold" aria-hidden="true" />
        </RouterLink>
      </header>

      <div class="privacy-page__rights-grid">
        <article v-for="right in rights" :key="right.title">
          <h3>{{ right.title }}</h3>
          <p>{{ right.body }}</p>
        </article>
      </div>
    </section>

    <section class="privacy-page__cta">
      <h2>Ready to sanitise sensitive text?</h2>
      <p>Run SanitiseAI on real content, then contact us for rollout and policy guidance.</p>
      <div>
        <RouterLink class="btn btn--secondary" to="/tool">Open sanitiser</RouterLink>
        <RouterLink class="btn btn--primary" :to="{ path: '/contact', query: { topic: 'security-review' } }">
          Contact us
        </RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped lang="scss">
.privacy-page__extension {
  margin: clamp(3rem,6vw,5rem) 0; padding: clamp(1.5rem,3vw,2.5rem); background: var(--surface-0); border-radius: var(--radius-xl);
  header { max-width: 65ch; margin-bottom: 2rem; }
  h2 { margin: .75rem 0 1rem; font-size: clamp(1.75rem,3vw,2.5rem); line-height: 1.2; letter-spacing: -.035em; }
  p { margin: 0 0 1rem; color: var(--text-2); font-size: .9375rem; line-height: 1.75; font-weight: 400; letter-spacing: normal; text-transform: none; }
  &-label, &-number { font-family: 'Space Grotesk',sans-serif; font-size: .6875rem !important; text-transform: uppercase !important; letter-spacing: .12em !important; color: var(--accent-1) !important; font-weight: 600 !important; }
  &-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1.5rem; article { padding: 1.5rem; background: var(--surface-1); border-radius: var(--radius-lg); } h3 { font-size: 1.125rem; line-height: 1.4; margin: 1rem 0; } p:last-child { margin-bottom: 0; } }
  &-note { display: flex; align-items: start; gap: .75rem; padding: 1.25rem 1.5rem; margin-top: 1.5rem; background: var(--accent-soft); border-radius: var(--radius-lg); svg { flex-shrink: 0; color: var(--accent-1); margin-top: .2rem; } p { margin: 0; } strong { color: var(--text-1); font-weight: 600; } }
}
@media(max-width:640px) { .privacy-page__extension-grid { grid-template-columns: 1fr; } }

.privacy-page {
    width: min(1180px, calc(100% - 2.4rem));
  margin: 0 auto;
  padding-top: 2.1rem;
  padding-bottom: 0.8rem;

  &__hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(320px, 0.95fr);
    gap: 1.1rem;
    align-items: center;
  }

  &__hero-copy {
    h1 {
      margin: 0.62rem 0 0;
      font-size: clamp(2.9rem, 6vw, 5.1rem);
      line-height: 0.92;
      letter-spacing: 0;
      font-family: Manrope, Inter, sans-serif;

      span {
        color: var(--accent-1);
      }
    }

    p {
      margin: 0.98rem 0 0;
      max-width: 49ch;
      color: var(--text-2);
      font-size: 1.02rem;
      line-height: 1.65;
    }
  }

  &__eyebrow {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 0.33rem;
    border-radius: 999px;
    padding: 0.28rem 0.72rem;
    background: color-mix(in srgb, var(--accent-soft), white 36%);
    color: color-mix(in srgb, var(--accent-3), var(--accent-1) 30%);
    border: 1px solid color-mix(in srgb, var(--accent-1), transparent 76%);
    font-size: 0.58rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    font-weight: 780;
  }

  &__hero-actions {
    margin-top: 1.2rem;
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.58rem;

    .btn {
      min-height: 48px;
      padding-inline: 1rem;
    }
  }

  &__hero-media {
    position: relative;
    border-radius: 20px;
    background: color-mix(in srgb, var(--surface-0), var(--surface-1) 34%);
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 24%);
    box-shadow: var(--shadow-sm);
    padding: 0.86rem;
  }

  &__hero-frame {
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 30%);
    background: #0f172a;

    img {
      display: block;
      width: 100%;
      height: 290px;
      object-fit: cover;
    }
  }

  &__status-card {
    position: absolute;
    right: -0.2rem;
    bottom: -0.6rem;
    width: min(230px, calc(100% - 2rem));
    border-radius: 12px;
    background: color-mix(in srgb, var(--surface-0), transparent 10%);
    backdrop-filter: blur(18px) saturate(130%);
    -webkit-backdrop-filter: blur(18px) saturate(130%);
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 18%);
    box-shadow: var(--shadow-md);
    padding: 0.7rem;

    strong {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.78rem;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--accent-3);
    }

    p {
      margin: 0.4rem 0 0;
      color: var(--text-2);
      font-size: 0.76rem;
      line-height: 1.45;
    }
  }

  &__reliability {
    margin-top: 2.8rem;

    header {
      p {
        margin: 0;
        color: var(--accent-1);
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 0.6rem;
        font-weight: 760;
      }

      h2 {
        margin: 0.56rem 0 0;
        font-size: clamp(2rem, 4vw, 3rem);
        letter-spacing: -0.04em;
        line-height: 1.03;
      }
    }
  }

  &__reliability-grid {
    margin-top: 1rem;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.8rem;
  }

  &__reliability-card {
    border-radius: 16px;
    background: color-mix(in srgb, var(--surface-0), var(--surface-1) 42%);
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 22%);
    box-shadow: var(--shadow-xs);
    padding: 0.95rem;

    h3 {
      margin: 0.64rem 0 0;
      font-size: 1.28rem;
      letter-spacing: -0.03em;
      line-height: 1.1;
    }

    p {
      margin: 0.56rem 0 0;
      color: var(--text-2);
      font-size: 0.9rem;
      line-height: 1.56;
    }

    ul {
      margin: 0.7rem 0 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 0.34rem;
    }

    li {
      display: inline-flex;
      align-items: center;
      gap: 0.34rem;
      color: var(--text-2);
      font-size: 0.77rem;
      line-height: 1.4;
    }
  }

  &__card-icon {
    width: 40px;
    height: 40px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--accent-soft), white 34%);
    color: var(--accent-1);
    border: 1px solid color-mix(in srgb, var(--accent-1), transparent 78%);
  }

  #website-analytics {
    padding: clamp(1.35rem, 4vw, 3rem);
    scroll-margin-top: calc(var(--header-h) + 1rem);
    h2, p { max-width: 740px; margin: 0 auto; }
    h2 { font: 800 1.5rem/1.2 Manrope, sans-serif; letter-spacing: -.03em; }
    p { margin-top: .85rem; line-height: 1.7; color: var(--text-2); }
    p + h2 { margin-top: 2rem; }
    a { color: var(--accent-1); }
  }

  &__lifecycle {
    margin-top: 2.8rem;
    border-radius: 18px;
    background: color-mix(in srgb, var(--surface-1), white 8%);
    border: 1px solid color-mix(in srgb, var(--border-1), transparent 25%);
    padding: 1rem;

    header {
      text-align: center;

      h2 {
        margin: 0;
        font-size: clamp(1.8rem, 4vw, 2.6rem);
        letter-spacing: -0.035em;
      }

      p {
        margin: 0.5rem auto 0;
        max-width: 66ch;
        color: var(--text-2);
        font-size: 0.9rem;
        line-height: 1.6;
      }
    }
  }

  &__lifecycle-grid {
    margin: 1rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.66rem;

    li {
      border-radius: 14px;
      background: var(--surface-0);
      border: 1px solid color-mix(in srgb, var(--border-1), transparent 20%);
      padding: 0.78rem;
      text-align: center;
    }

    h3 {
      margin: 0.54rem 0 0;
      font-size: 1rem;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    p {
      margin: 0.4rem 0 0;
      color: var(--text-2);
      font-size: 0.77rem;
      line-height: 1.48;
    }
  }

  &__step-icon {
    width: 38px;
    height: 38px;
    border-radius: 999px;
    display: inline-grid;
    place-items: center;
    background: color-mix(in srgb, var(--accent-soft), white 30%);
    color: var(--accent-1);
    border: 1px solid color-mix(in srgb, var(--accent-1), transparent 78%);
  }

  &__compliance-band {
    margin-top: 2.8rem;
    border-radius: 18px;
    background: linear-gradient(135deg, #0d1730 0%, #0a1230 54%, #08102b 100%);
    color: #eef4ff;
    border: 1px solid color-mix(in srgb, #a9c3ff, transparent 82%);
    padding: 1.05rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1rem;
  }

  &__compliance-copy {
    h2 {
      margin: 0;
      color: #f5f8ff;
      font-size: clamp(1.8rem, 4vw, 2.5rem);
      letter-spacing: -0.03em;
      line-height: 1.05;
    }

    p {
      margin: 0.6rem 0 0;
      max-width: 60ch;
      color: color-mix(in srgb, #dbe7ff, #9cb6e8 30%);
      font-size: 0.92rem;
      line-height: 1.55;
    }
  }

  &__compliance-pills {
    margin-top: 0.68rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.44rem;

    span {
      border-radius: 999px;
      padding: 0.34rem 0.58rem;
      font-size: 0.62rem;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      font-weight: 760;
      color: #c7d8ff;
      border: 1px solid color-mix(in srgb, #a9c3ff, transparent 72%);
      background: color-mix(in srgb, #1b2f5f, #0f1f45 42%);
    }
  }

  &__compliance-grid {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.55rem;
    align-content: center;

    li {
      min-width: 152px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, #a9c3ff, transparent 78%);
      background: color-mix(in srgb, #1a2b58, #12234f 55%);
      padding: 0.54rem 0.64rem;
      font-size: 0.66rem;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      font-weight: 760;
      color: #dce8ff;
      text-align: center;
    }
  }

  &__rights {
    margin-top: 2.8rem;

    header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;

      h2 {
        margin: 0;
        font-size: clamp(1.9rem, 4vw, 2.8rem);
        letter-spacing: -0.04em;
        line-height: 1.05;
      }
    }
  }

  &__rights-link {
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--accent-1);
    font-size: 0.76rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 760;
  }

  &__rights-grid {
    margin-top: 0.8rem;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.54rem;

    article {
      border-radius: 14px;
      background: color-mix(in srgb, var(--surface-0), var(--surface-1) 45%);
      border: 1px solid color-mix(in srgb, var(--border-1), transparent 20%);
      padding: 0.78rem;
    }

    h3 {
      margin: 0;
      font-size: 1.02rem;
      letter-spacing: -0.02em;
    }

    p {
      margin: 0.45rem 0 0;
      color: var(--text-2);
      font-size: 0.78rem;
      line-height: 1.48;
    }
  }

  &__cta {
    margin-top: 2.8rem;
    border-radius: 20px;
    background: linear-gradient(160deg, #2457f5 0%, #1f4edf 100%);
    border: 1px solid color-mix(in srgb, #2759f4, transparent 36%);
    color: #f4f8ff;
    padding: 1.5rem;
    text-align: center;
    box-shadow: 0 18px 36px color-mix(in srgb, #2457f5, transparent 72%);

    h2 {
      margin: 0;
      color: #f8fbff;
      font-size: clamp(2rem, 4vw, 3.1rem);
      letter-spacing: -0.04em;
      line-height: 1.02;
    }

    p {
      margin: 0.68rem auto 0;
      max-width: 64ch;
      color: color-mix(in srgb, #e7efff, #afc6f3 22%);
      font-size: 0.95rem;
      line-height: 1.58;
    }

    div {
      margin-top: 1rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.56rem;
      flex-wrap: wrap;
    }

    .btn--secondary {
      --btn-bg: #f8fbff;
      --btn-color: #1f48cc;
      --btn-border: color-mix(in srgb, white, transparent 30%);
    }

    .btn--primary {
      --btn-bg: color-mix(in srgb, #2f67ff, #1642c2 44%);
      --btn-color: #f4f8ff;
      --btn-border: color-mix(in srgb, #2f67ff, transparent 22%);
      --btn-shadow: 0 12px 26px color-mix(in srgb, #2f67ff, transparent 68%);
    }
  }
}

@media (max-width: 1100px) {
  .privacy-page {
    &__hero,
    &__reliability-grid,
    &__lifecycle-grid,
    &__rights-grid {
      grid-template-columns: 1fr 1fr;
    }

    &__compliance-band {
      grid-template-columns: 1fr;
    }

    &__status-card {
      position: static;
      width: 100%;
      margin-top: 0.66rem;
    }
  }
}

@media (max-width: 760px) {
  .privacy-page {
    width: min(1200px, calc(100% - 1rem));

    &__hero,
    &__reliability-grid,
    &__lifecycle-grid,
    &__rights-grid {
      grid-template-columns: 1fr;
    }

    &__hero-frame img {
      height: 220px;
    }

    &__hero-copy h1 {
      font-size: clamp(2.3rem, 13vw, 3.2rem);
    }

    &__rights header {
      align-items: flex-start;
      flex-direction: column;
    }

    &__compliance-grid {
      grid-template-columns: 1fr;
    }

    &__cta {
      text-align: left;

      div {
        justify-content: flex-start;
      }
    }
  }
}
</style>
