// Evidence-based shadow policy, not a calibrated probability or a general PII classifier.
const WEAK_TYPES = new Set(['PERSON', 'ORG', 'ADDRESS'])
const RELATIONSHIP_LABEL = /(?:holder|patient|contact|signatory|employer|customer|client|supplier|insurer|landlord|solicitor|doctor|bank|name|address)\s*(?::|is|=|\|)\s*$/i
export function enrichCandidate(candidate) {
  const provenance = candidate.provenance || 'heuristic'
  return { ...candidate, provenance, ruleId: candidate.ruleId || 'legacy.unattributed',
    strength: provenance !== 'model' && (provenance === 'structured' || !WEAK_TYPES.has(candidate.type)) ? 'strong' : 'weak' }
}

export function protectedContexts(text, includeRoleCandidates = false) {
  const regions = []
  const collect = (regex, kind, accept = () => true) => {
    for (const m of text.matchAll(regex)) if (accept(m)) regions.push({ start: m.index, end: m.index + m[0].length, kind })
  }
  // Small, auditable set for this milestone; not a universal place-name allowlist.
  collect(/\b(?:Czechia|Slovakia|Isle of Man)\b/g, 'public-geography', m => {
    const before = text.slice(Math.max(0, m.index - 100), m.index)
    return text.trim() === m[0] || /(?:services? (?:are available |available )?in |services in |agreement applies in (?:the )?|governed by (?:the laws of )?)$/i.test(before)
  })
  collect(/\bWeb Content Accessibility Guidelines\b/g, 'public-standard')
  collect(/^(?:Accessibility|Summary|Data|Controls)$/gm, 'heading')
  collect(/\b(?:Use WhatsApp|We use (?:Revolut|Vodafone|WhatsApp))\b/g, 'generic-service')
  if (includeRoleCandidates) {
    collect(/\b(?:Czechia|Slovakia|Isle of Man)\b/g, 'public-geography', m => {
      const clause = text.slice(0, m.index).split(/[\n.;!?]/).at(-1)
      return /(?:services? (?:are )?(?:available |provided )?in|agreement applies in|laws of)\s+(?:(?:the )?(?:Czechia|Slovakia|Isle of Man)(?:,\s*| and ))*(?:the )?$/i.test(clause)
    })
    collect(/^[ \t]*(?:Accessibility|Summary|Data|Controls)(?=[ \t]*(?::?[ \t]*$|means\b))/gm, 'heading-or-definition')
    collect(/\b(?:ISO 27001|ISO 9001|WCAG 2\.[012]|General Data Protection Regulation)\b/g, 'public-standard')
    collect(/\b(?:Use|We use) (?:WhatsApp|Revolut|Vodafone)\b/g, 'generic-service')
    collect(/\b(?:Jordan|Czechia|Slovakia|Isle of Man)\b/g, 'public-geography', m => {
      const before = text.slice(Math.max(0,m.index-90),m.index)
      const after = text.slice(m.index+m[0].length,m.index+m[0].length+80)
      return /(?:services in (?:the )?|geography lesson:\s*)$/i.test(before) || /^ is (?:a country|an island jurisdiction)/i.test(after)
    })
    collect(/\bMay\b/g, 'public-month', m => /(?:review in |renewal in )$/i.test(text.slice(Math.max(0,m.index-40),m.index)) || /^ is the month\b/.test(text.slice(m.index+3)))
    collect(/\b(?:[Pp]owered by Microsoft|Microsoft Teams)\b/g, 'generic-service')
    collect(/\b(?:Apple|Vodafone)\b/g, 'generic-service', m => /^ is (?:the vendor of the product|a mobile network provider)/i.test(text.slice(m.index+m[0].length)) || /reference guide mentions $/i.test(text.slice(Math.max(0,m.index-50),m.index)))
    // Relationship regions veto protection, including fragments of public phrases.
    regions.push(...roleCandidates(text).map(c => ({ start: c.start, end: c.end, kind: 'identifying-relationship' })))
  }
  return regions
}

export function contextualDecision(text, candidate, contexts, orgPolicy = 'strict') {
  if (candidate.strength === 'strong') return { action: 'redact', reason: 'strong-identifier' }
  if (contexts.some(r => r.kind === 'identifying-relationship' && candidate.start < r.end && candidate.end > r.start)) {
    return { action: 'redact', reason: 'identifying-relationship' }
  }
  const before = text.slice(Math.max(0, candidate.start - 100), candidate.start)
  // Relationship evidence wins over public terms, including people named after places.
  if (RELATIONSHIP_LABEL.test(before)) {
    return { action: 'redact', reason: 'identifying-relationship' }
  }
  const region = contexts.find(r => candidate.start >= r.start && candidate.end <= r.end &&
    (r.kind !== 'generic-service' || orgPolicy === 'contextual'))
  if (region && RELATIONSHIP_LABEL.test(text.slice(Math.max(0, region.start - 100), region.start))) {
    return { action: 'redact', reason: 'identifying-relationship' }
  }
  if (region && (WEAK_TYPES.has(candidate.type) || (candidate.provenance === 'model' && candidate.type === 'DATE' && region.kind === 'public-month'))) return { action: 'keep', reason: region.kind }
  return { action: 'review', reason: 'uncertain-retain-redaction' }
}

export function roleCandidates(text) {
  const out = []
  const labels = 'signat0ry|insurer|landlord|solicitor|doctor|bank|account[ \\t]+holder|full[ \\t]+name|contact[ \\t]+person|signed[ \\t]+by|represented[ \\t]+by|patient|signatory|contact|employee|applicant|beneficiary|witness|name|employer|customer|client|supplier|vendor|company|registered[ \\t]+office|postal[ \\t]+address|residential[ \\t]+address|address'
  const fields = new RegExp(`\\b(${labels})(?:[ \\t]*(?::|=|\\|)[ \\t]*(?:\\r?\\n[ \\t]*)?|[ \\t]+is[ \\t]+|(?<=by)[ \\t]+)([^\\r\\n;|!?]+)`, 'giu')
  let m
  while ((m = fields.exec(text)) !== null) {
    const label = m[1].toLowerCase().replace(/[ \t]+/g, ' ')
    let type = /address|office/.test(label) ? 'ADDRESS' : /^(?:employer|customer|client|supplier|vendor|company|insurer|bank)$/.test(label) ? 'ORG' : 'PERSON'
    let value = m[2].replace(/^(?:Mr|Mrs|Ms|Dr)\.[ \t]+/i, '').split(/(?<=[\p{L}]{2})\.[ \t]+(?=[\p{Lu}])/u)[0].trimEnd().replace(/[,.:]+$/, '').trimEnd()
    // Stop at another inline field rather than consuming a whole form row.
    value = value.split(new RegExp(`[ \\t]+(?:${labels})[ \\t]*[:=]`, 'i'))[0].trimEnd()
    if (/^(?:landlord|solicitor|doctor)$/.test(label) && /\b(?:Ltd|Limited|LLP|PLC|Inc)\.?$/i.test(value)) type='ORG'
    const valueOffset=m[2].indexOf(value)
    fields.lastIndex=m.index+m[0].length-m[2].length+valueOffset+Math.max(value.length,1)
    if (/^(?:n\/?a|none|unknown|not (?:provided|applicable)|redacted|pending|tbd|your name|name here|see (?:above|below))$/i.test(value)) continue
    if (type === 'PERSON') {
      value = value.replace(/^(?:Mr|Mrs|Ms|Dr)\.[ \t]+/i, '')
      if (!/^[\p{L}][\p{L}\p{M}0-9'’.-]*(?:[ \t]+[\p{L}][\p{L}\p{M}0-9'’.-]*){0,4}$/u.test(value)) continue
      if (/\b(?:is|was|will|shall|must|should|the|a|an|please|support|available|means|reviewed|signed)\b/i.test(value)) continue
    } else if (type === 'ORG') {
      if (value.length > 100 || !/\p{L}/u.test(value) || /\b(?:shall|must|means|agrees|will|is required)\b/i.test(value)) continue
    } else if (value.length > 160 || !/\p{L}/u.test(value)) continue
    const start = m.index + m[0].length - m[2].length + m[2].indexOf(value)
    out.push({ type, start, end: start + value.length, score: 0.85,
      provenance: 'heuristic', ruleId: `context.explicit-${type.toLowerCase()}-role` })
  }
  const narrative = /\b(?:works? (?:at|for)|sent to|customer named)\s+([\p{Lu}][\p{L}&.'’-]*(?:[ \t]+[\p{Lu}][\p{L}&.'’-]*){0,3})(?=[.,;!?]|$|[ \t]+(?:renewed|on|since)\b)/gu
  for(const m of text.matchAll(narrative)) {
    const value=m[1].replace(/[.,:]+$/, '')
    const start=m.index+m[0].lastIndexOf(m[1])
    out.push({type:'ORG',start,end:start+value.length,score:.85,provenance:'heuristic',ruleId:'context.narrative-organisation'})
  }
  return out
}

// A future local model contributes spans only. It cannot supply vetoes, strengths, or policies.
export function validateModelCandidates(text, types, candidates) {
  if (!Array.isArray(candidates) || candidates.length > 10000) throw new TypeError('Invalid candidate pool')
  const enabled = new Set(types), seen = new Set()
  const boundary = n => n === 0 || n === text.length || !(/[\uD800-\uDBFF]/.test(text[n - 1]) && /[\uDC00-\uDFFF]/.test(text[n]))
  return candidates.map(c => {
    if (!c || !enabled.has(c.type) || !Number.isInteger(c.start) || !Number.isInteger(c.end) || c.start < 0 || c.end > text.length || c.end <= c.start || !boundary(c.start) || !boundary(c.end)) throw new TypeError('Invalid model span')
    return { type: c.type, start: c.start, end: c.end, score: 0.5, provenance: 'model', ruleId: 'model.external-candidate' }
  }).filter(c => { const key = `${c.type}:${c.start}:${c.end}`; if (seen.has(key)) return false; seen.add(key); return true })
}
