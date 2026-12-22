import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { anonymizeText } from '../netlify/functions/_lib/anonymize-engine.mjs'
import { DETECTOR_TO_BACKEND_ENTITY, canonicalizeBackendTokens } from '../frontend/src/lib/toolTokens.ts'

const examples = JSON.parse(
  readFileSync(new URL('../frontend/src/lib/workflowExamples.json', import.meta.url)),
)
const types = Object.values(DETECTOR_TO_BACKEND_ENTITY).flat()
for (const [slug, example] of Object.entries(examples)) {
  const result = anonymizeText(example.input, types, { taskContext: 'ai_prompt', tokenStyle: 'standard' })
  assert.notEqual(example.input, example.output)
  assert.equal(canonicalizeBackendTokens(result.anonymized_text), example.output, slug)
  for (const related of example.related) assert(related !== slug && examples[related], slug)
  console.log('PASS', slug)
}
