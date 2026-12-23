import guides from '../lib/workflowExamples.json'
import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router'
const HomePage = () => import('../pages/HomePage.vue')
const ToolPage = () => import('../pages/ToolPage.vue')
const IntegrationsPage = () => import('../pages/IntegrationsPage.vue')
const PrivacyPage = () => import('../pages/PrivacyPage.vue')
const SecurityPage = () => import('../pages/SecurityPage.vue')
const TermsPage = () => import('../pages/TermsPage.vue')
const ContactPage = () => import('../pages/ContactPage.vue')
const UseCasePage = () => import('../pages/UseCasePage.vue')

const SITE_URL = 'https://sanitiseai.com'

type RouteMetaConfig = {
  title: string
  description: string
  canonical: string
}

const defaultMeta: RouteMetaConfig = {
  title: 'SanitiseAI | Redact Personal Data Before Using AI',
  description:
    'Remove names, emails, IDs and secrets from prompts, documents and logs. Compare real redaction examples, then try the free text anonymiser without an account.',
  canonical: SITE_URL + '/',
}

export function pageSchema(name: unknown) {
  const site = { '@context': 'https://schema.org', name: 'SanitiseAI' }
  if (name === 'home')
    return {
      ...site,
      '@type': 'WebSite',
      alternateName: 'Sanitise AI',
      url: SITE_URL + '/',
      publisher: {
        '@type': 'Organization',
        name: site.name,
        url: SITE_URL + '/',
        logo: SITE_URL + '/sanitise-ai-face-512.png',
      },
    }
  if (name === 'tool')
    return {
      ...site,
      '@type': 'WebApplication',
      url: SITE_URL + '/tool',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web browser',
      description: 'Replace detected personal information and secrets with readable labels in plain text.',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'GBP' },
    }
  return null
}

function applyRouteMeta(meta: RouteMetaConfig) {
  if (typeof document === 'undefined') return
  document.title = meta.title

  const updateMeta = (selector: string, content: string) => {
    const node = document.querySelector<HTMLMetaElement>(selector)
    if (node) node.setAttribute('content', content)
  }

  let canonical = document.querySelector<HTMLLinkElement>('#canonical-link')
  if (!meta.canonical) canonical?.remove()
  else {
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.id = 'canonical-link'
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = meta.canonical
  }

  updateMeta('#meta-description', meta.description)
  updateMeta('#meta-og-title', meta.title)
  updateMeta('#meta-og-description', meta.description)
  updateMeta('#meta-og-url', meta.canonical)
  updateMeta('#meta-twitter-title', meta.title)
  updateMeta('#meta-twitter-description', meta.description)
}

export function makeRouter() {
  const router = createRouter({
    history: typeof window === 'undefined' ? createMemoryHistory() : createWebHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: HomePage,
        meta: defaultMeta,
      },
      {
        path: '/tool',
        name: 'tool',
        component: ToolPage,
        meta: {
          title: 'Free Text Anonymiser and PII Redaction Tool | SanitiseAI',
          description:
            'Paste text or open a PDF in the free text anonymizer. Check names, emails, phone numbers and secrets, then copy or download the reviewed text.',
          canonical: `${SITE_URL}/tool`,
        } satisfies RouteMetaConfig,
      },
      {
        path: '/integrations',
        name: 'integrations',
        component: IntegrationsPage,
        meta: {
          title: 'SanitiseAI Chrome Extension and Integrations',
          description:
            'Download the SanitiseAI Chrome extension for supported AI chat sites, review how it processes text and see which integrations are planned.',
          canonical: `${SITE_URL}/integrations`,
        } satisfies RouteMetaConfig,
      },
      {
        path: '/privacy',
        name: 'privacy',
        component: PrivacyPage,
        meta: {
          title: 'Privacy | How SanitiseAI Handles Sensitive Text',
          description:
            'Understand how SanitiseAI approaches request-scoped processing, privacy controls, and handling of sensitive text before downstream sharing.',
          canonical: `${SITE_URL}/privacy`,
        } satisfies RouteMetaConfig,
      },
      {
        path: '/security',
        name: 'security',
        component: SecurityPage,
        meta: {
          title: 'Security | Controls for Sensitive Text Processing',
          description:
            'Review SanitiseAI security controls, encrypted transport, controlled updates, and operational safeguards for sanitising sensitive text.',
          canonical: `${SITE_URL}/security`,
        } satisfies RouteMetaConfig,
      },

      {
        path: '/use-cases/:slug',
        name: 'use-case',
        component: UseCasePage,
      },
      {
        path: '/terms',
        name: 'terms',
        component: TermsPage,
        meta: {
          title: 'Terms | SanitiseAI',
          description:
            'Read the current terms governing use of SanitiseAI and its text sanitisation workflow.',
          canonical: `${SITE_URL}/terms`,
        } satisfies RouteMetaConfig,
      },
      {
        path: '/contact',
        name: 'contact',
        component: ContactPage,
        meta: {
          title: 'Contact | Speak With SanitiseAI',
          description:
            'Contact SanitiseAI for product questions, rollout support, and security-related enquiries about sensitive text workflows.',
          canonical: `${SITE_URL}/contact`,
        } satisfies RouteMetaConfig,
      },
      { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../pages/NotFoundPage.vue') },
    ],
    scrollBehavior(to, from, savedPosition) {
      if (savedPosition) return savedPosition
      if (!to.hash || (to.name === 'tool' && to.hash.startsWith('#example-'))) return { top: 0 }

      const target = document.getElementById(to.hash.slice(1))
      if (!target) return false
      if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true })
      // Use the section's sticky-header offset and the site's reduced-motion preference.
      target.scrollIntoView({ block: 'start' })
      return false
    },
  })

  router.beforeEach((to) => {
    if (to.name === 'use-case' && !Object.prototype.hasOwnProperty.call(useCaseMeta, String(to.params.slug)))
      return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') }, replace: true }
    if ('demo' in to.query) {
      const { demo: _demo, ...query } = to.query
      return { path: to.path, query, hash: to.hash, replace: true }
    }
  })

  router.afterEach((to, from, failure) => {
    if (failure || (from.matched.length && to.path === from.path)) return
    if (typeof document !== 'undefined') {
      document
        .querySelector('meta[name=robots]')
        ?.setAttribute('content', to.name === 'not-found' ? 'noindex, follow' : 'index, follow')
      document.querySelectorAll('script[data-page-schema]').forEach((node) => node.remove())
      const schema = pageSchema(to.name)
      if (schema) {
        const node = document.createElement('script')
        node.type = 'application/ld+json'
        node.dataset.pageSchema = ''
        node.textContent = JSON.stringify(schema)
        document.head.appendChild(node)
      }
    }
    applyRouteMeta(resolveMeta(to))
  })
  return router
}

const useCaseMeta: Record<string, RouteMetaConfig> = Object.fromEntries(
  Object.entries(guides).map(([slug, { title, description }]) => [
    slug,
    { title, description, canonical: SITE_URL + '/use-cases/' + slug },
  ]),
)

export function resolveMeta(to: any): RouteMetaConfig {
  if (to.name === 'not-found')
    return {
      title: 'Page not found | SanitiseAI',
      description: 'This page does not exist. Open the sanitiser or return to the homepage.',
      canonical: '',
    }
  const meta = (to.meta as Partial<RouteMetaConfig>) || {}
  const routeMeta = to.name === 'use-case' ? useCaseMeta[String(to.params.slug)] : undefined
  return {
    title: routeMeta?.title || meta.title || defaultMeta.title,
    description: routeMeta?.description || meta.description || defaultMeta.description,
    canonical: routeMeta?.canonical || meta.canonical || defaultMeta.canonical,
  }
}

export default makeRouter()
