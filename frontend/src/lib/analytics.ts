// Consent-gated marketing analytics only. Never import tool input or result state here.
export const MEASUREMENT_ID = 'G-ZW9TN4SG5T'
export const CONSENT_KEY = 'sanitiseai.analytics-consent.v1'
const MAX_AGE = 180 * 24 * 60 * 60 * 1000
const PAGES = new Map<string, string>([
  ['/', 'SanitiseAI'], ['/security', 'Security'], ['/privacy', 'Privacy'],
  ['/integrations', 'Integrations'], ['/terms', 'Terms'],
  ...['anonymise-text-before-chatgpt', 'pii-redaction-tool', 'anonymise-legal-documents',
    'remove-secrets-from-logs', 'medical-note-anonymiser', 'document-redaction-before-ai']
    .map((slug): [string, string] => [`/use-cases/${slug}`, `Use case: ${slug}`]),
])
export function marketingPage(url: string) {
  const parsed = new URL(url)
  if (parsed.origin !== 'https://sanitiseai.com' || parsed.search || parsed.hash) return null
  const title = PAGES.get(parsed.pathname)
  return title ? { page_location: parsed.origin + parsed.pathname, page_title: title, page_referrer: '' } : null
}
export function parseConsent(raw: string | null, now = Date.now()): 'granted' | 'denied' | null {
  try {
    const saved = JSON.parse(raw || 'null')
    if (!saved || !Number.isFinite(saved.at) || saved.at > now || now - saved.at >= MAX_AGE) return null
    return saved.choice === 'granted' || saved.choice === 'denied' ? saved.choice : null
  } catch { return null }
}
export function readConsent() {
  try { return parseConsent(localStorage.getItem(CONSENT_KEY)) } catch { return null }
}
let sessionChoice: 'granted' | 'denied' | null = null
let loaded = false
export function analyticsLoaded() { return loaded }
export function needsDocumentNavigation(origin: string, from: string, to: string, tagLoaded: boolean) {
  // Assigning a fragment cannot replace the document. Cancelling that navigation
  // makes the router undo the browser's scroll and can loop through history.
  if (from.split('#', 1)[0] === to.split('#', 1)[0]) return false
  return tagLoaded || Boolean(marketingPage(origin + from)) !== Boolean(marketingPage(origin + to))
}
function tag(...args: unknown[]) {
  const w = window as any
  w.dataLayer = w.dataLayer || []
  // Google expects an arguments object, not a nested array.
  w.dataLayer.push(arguments)
}
export function startAnalytics() {
  const page = marketingPage(window.location.href)
  if (loaded || !page || (sessionChoice || readConsent()) !== 'granted') return
  loaded = true
  ;(window as any)[`ga-disable-${MEASUREMENT_ID}`] = false
  ;(window as any).gtag = tag
  tag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
  tag('consent', 'update', { analytics_storage: 'granted' })
  tag('js', new Date())
  tag('config', MEASUREMENT_ID, {
    ...page, send_page_view: false, allow_google_signals: false,
    allow_ad_personalization_signals: false, ignore_referrer: true,
    cookie_domain: 'sanitiseai.com', cookie_expires: MAX_AGE / 1000,
  })
  tag('event', 'page_view', page)
  const script = document.createElement('script')
  script.id = 'sanitiseai-google-tag'
  script.async = true
  script.referrerPolicy = 'no-referrer'
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.appendChild(script)
}
function clearAnalyticsCookies() {
  for (const entry of document.cookie.split(';')) {
    const name = entry.trim().split('=')[0]
    if (name !== '_ga' && !name.startsWith('_ga_')) continue
    for (const domain of ['', '; Domain=sanitiseai.com', '; Domain=.sanitiseai.com'])
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}; SameSite=Lax; Secure`
  }
}
export function saveConsent(choice: 'granted' | 'denied') {
  sessionChoice = choice
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, at: Date.now() })) } catch { /* Session-only if storage is blocked. */ }
  if (choice === 'granted') startAnalytics()
  else {
    ;(window as any)[`ga-disable-${MEASUREMENT_ID}`] = true
    clearAnalyticsCookies()
    // Removing a script element does not unload its listeners. Destroy the document.
    if (loaded) window.location.reload()
  }
}
export function enforceStoredConsent() {
  if (loaded && readConsent() !== 'granted') {
    ;(window as any)[`ga-disable-${MEASUREMENT_ID}`] = true
    clearAnalyticsCookies()
    window.location.reload()
  }
}
