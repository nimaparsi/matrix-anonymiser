import { countCompletion } from './_lib/completions.mjs'
import { anonymizeText, getLanguageWarning } from './_lib/anonymize-engine.mjs'
import { checkAndIncrementUsage, makeUsageKey } from './_lib/usage.mjs'
import { getClientIp, json, parseBody, parseCookies, verifyToken } from './_lib/common.mjs'
import { hasProAccess } from './_lib/pro-access.mjs'
import { adaptiveAnalyze } from './_lib/adaptive-engine.mjs'

const SUPPORTED = new Set(['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'ORG', 'DATE', 'URL', 'IP_ADDRESS', 'USERNAME', 'COORDINATE', 'FILE_PATH', 'API_KEY', 'CRYPTO_WALLET', 'CREDIT_CARD', 'GOVERNMENT_ID', 'BANK_ACCOUNT', 'PRIVATE_KEY', 'COMPANY_REGISTRATION_NUMBER', 'INVOICE_NUMBER', 'EMPLOYEE_ID', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'TRANSACTION_ID'])
const TYPE_ALIASES = {
  IP: 'IP_ADDRESS',
  IPADDRESS: 'IP_ADDRESS',
  'IP ADDRESS': 'IP_ADDRESS',
  APIKEY: 'API_KEY',
  'API KEY': 'API_KEY',
  API_KEYS: 'API_KEY',
  'API KEYS': 'API_KEY',
}

function normalizeEntityType(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const upper = raw.toUpperCase()
  return TYPE_ALIASES[upper] || upper
}

export default async function anonymize(request, context) {
  const headers = Object.fromEntries(request.headers)
  if (context.ip) headers['x-nf-client-connection-ip'] = context.ip
  const event = {
    httpMethod: request.method,
    headers,
    body: request.method === 'POST' ? await request.text() : '',
  }
  const response = await processRequest(event)
  if (response.statusCode === 200 && headers.origin === 'https://sanitiseai.com' &&
      new URL(request.url).origin === headers.origin) {
    countCompletion(response.source, context)
  }
  return new Response(response.body, { status: response.statusCode, headers: response.headers })
}

async function processRequest(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' })

  const started = Date.now()
  const body = parseBody(event)
  if (!body) return json(400, { detail: 'Invalid JSON body' })

  const text = String(body.text || '')
  const maxChars = Number(process.env.MAX_INPUT_CHARS || 50000)
  if (!text.trim()) return json(400, { detail: 'Text is required' })
  if (text.length > maxChars) return json(413, { detail: 'Input exceeds character limit' })

  const cookies = parseCookies(event.headers.cookie || '')
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me'
  const payload = cookies.pro_token ? verifyToken(cookies.pro_token, secret) : null
  const cookiePro = payload?.tier === 'pro'
  const fallbackPro = cookiePro ? false : await hasProAccess(event)
  const isPro = cookiePro || fallbackPro

  const usageKey = makeUsageKey(getClientIp(event), event.headers['user-agent'] || 'unknown', isPro)
  const usage = await checkAndIncrementUsage(usageKey, isPro)
  if (!usage.allowed) {
    return json(429, {
      detail: {
        code: 'USAGE_LIMIT_EXCEEDED',
        message: 'Daily limit reached',
        used: usage.used,
        limit: usage.limit,
      },
    })
  }

  const threshold = Number(process.env.BOT_CHALLENGE_THRESHOLD || 20)
  const challengeSecret = process.env.BOT_CHALLENGE_SECRET || ''
  if (usage.used > threshold && challengeSecret) {
    if ((event.headers['x-bot-challenge'] || '') !== challengeSecret) {
      return json(403, { detail: { code: 'BOT_CHALLENGE_REQUIRED', message: 'Bot challenge failed' } })
    }
  }

  const requested = Array.isArray(body.entity_types) ? body.entity_types : ['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'ORG', 'DATE', 'URL', 'API_KEY', 'CRYPTO_WALLET', 'CREDIT_CARD', 'GOVERNMENT_ID', 'BANK_ACCOUNT', 'PRIVATE_KEY', 'COMPANY_REGISTRATION_NUMBER', 'INVOICE_NUMBER', 'EMPLOYEE_ID', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'TRANSACTION_ID', 'IP_ADDRESS', 'USERNAME', 'COORDINATE', 'FILE_PATH']
  const selected = [...new Set(requested.map((x) => normalizeEntityType(x)).filter((x) => SUPPORTED.has(x)))]
  if (selected.length === 0) return json(400, { detail: 'No valid entity types selected' })

  const tagStyle = body.tag_style === 'emoji' ? 'emoji' : 'standard'
  const reversePronouns = body.reversePronouns === true || body.reverse_pronouns === true
  const taskContext = String(body.task_context || body.taskContext || 'ai_prompt')
  const taskDescription = String(body.task_description || body.taskDescription || '').trim()
  const researchPreview = body.research_preview === true || body.researchPreview === true
  const language = getLanguageWarning(text)
  const out = anonymizeText(text, selected, {
    tokenStyle: tagStyle,
    reversePronouns,
    taskContext,
  })

  const adaptive = researchPreview || taskDescription
    ? adaptiveAnalyze(text, out.entities, { taskDescription, purpose: taskContext, destination: String(body.destination || 'external') })
    : null

  const response = json(200, {
    anonymized_text: out.anonymized_text,
    entities: out.entities,
    counts: out.counts,
    warning: language.warning,
    cta_visaprep: out.cta_visaprep,
    analysis: out.analysis,
    adaptive,
    meta: {
      processing_ms: Date.now() - started,
      version: 'v1-netlify',
      token_style: tagStyle,
      reverse_pronouns: reversePronouns,
      reversePronouns,
      task_context: taskContext,
      task_description_used: Boolean(taskDescription),
      research_preview: Boolean(adaptive),
      nlp_used: false,
      usage_used: usage.used,
      usage_limit: usage.limit,
      tier: isPro ? 'pro' : 'free',
      tier_source: cookiePro ? 'cookie' : fallbackPro ? 'ip' : 'none',
      supported_language: language.supported_language,
      detected_language: language.detected_language,
    },
  })
  return { ...response, source: body.source }
}
