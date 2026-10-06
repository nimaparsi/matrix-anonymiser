import { createSSRApp, nextTick } from 'vue'
import App from './App.vue'
import router from './router'
import { analyticsLoaded, needsDocumentNavigation, startAnalytics, enforceStoredConsent, CONSENT_KEY } from './lib/analytics'

router.beforeEach((to, from) => {
  if (!from.matched.length || to.fullPath === from.fullPath) return
  // Never mount a sensitive page in a document that has hosted Google's script.
  // Keep clean marketing and private/query-bearing history entries in separate documents.
  if (needsDocumentNavigation(window.location.origin, from.fullPath, to.fullPath, analyticsLoaded())) {
    window.location.assign(to.fullPath)
    return false
  }
})
window.addEventListener('storage', event => {
  if (event.key === CONSENT_KEY || event.key === null) enforceStoredConsent()
})
window.addEventListener('pageshow', enforceStoredConsent)
window.addEventListener('focus', enforceStoredConsent)

const app = createSSRApp(App).use(router)
router.isReady().then(async () => {
  app.mount('#app')
  await nextTick()
  startAnalytics()
})
