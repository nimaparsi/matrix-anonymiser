import { getStore } from '@netlify/blobs'
import { STORE_NAME } from '../netlify/functions/_lib/completions.mjs'

const { NETLIFY_SITE_ID: siteID, NETLIFY_AUTH_TOKEN: token } = process.env
if (!siteID || !token) throw new Error('Provide NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN privately in the shell.')
const days = Number(process.argv[2] ?? 28)
if (!Number.isInteger(days) || days < 1 || days > 90) throw new Error('Use 1 to 90 days.')
const store = getStore({ name: STORE_NAME, siteID, token })
const today = Date.now()
const totals = { tool: 0, example: 0 }
console.log('UTC date,tool,example')
for (let i = days - 1; i >= 0; i--) {
  const day = new Date(today - i * 86400000).toISOString().slice(0, 10)
  const [tool, example] = await Promise.all(['web-tool', 'web-example'].map(source =>
    store.get(day + '/' + source, { type: 'json' })))
  totals.tool += tool ?? 0
  totals.example += example ?? 0
  console.log([day, tool, example].join(','))
}
console.log(['Total', totals.tool, totals.example].join(','))
