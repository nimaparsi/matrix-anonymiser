import { getStore } from '@netlify/blobs'

export const STORE_NAME = 'sanitise-web-daily'

// Only the allowlisted source and UTC day reach storage. No request-level records.
export async function incrementDay(
  source,
  day,
  store = getStore({ name: STORE_NAME, consistency: 'strong' }),
) {
  if (source !== 'web-tool' && source !== 'web-example') return false
  const key = day + '/' + source
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await store.getWithMetadata(key, { type: 'json' })
    if (row && (!row.etag || !Number.isSafeInteger(row.data) || row.data < 0)) return false
    const condition = row ? { onlyIfMatch: row.etag } : { onlyIfNew: true }
    const saved = await store.setJSON(key, (row?.data ?? 0) + 1, condition)
    if (saved.modified) return true
  }
  return false
}

export function countCompletion(source, context) {
  if (source !== 'web-tool' && source !== 'web-example') return
  const day = new Date().toISOString().slice(0, 10)
  const warn = () => console.warn('Daily completion count unavailable')
  try {
    context.waitUntil(
      incrementDay(source, day)
        .then((saved) => {
          if (!saved) warn()
        })
        .catch(warn),
    )
  } catch {
    // Storage and runtime failures must never interfere with a successful response.
    warn()
  }
}
