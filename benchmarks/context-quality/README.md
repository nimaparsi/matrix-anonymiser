# Context and redaction quality benchmark

Synthetic fixtures only. No customer records, provider API calls, production changes or model downloads.

Run from repo root:

```sh
node benchmarks/context-quality/run.mjs
node --test benchmarks/context-quality/metrics.test.mjs
# Expected to fail until quality defects have been resolved:
node benchmarks/context-quality/run.mjs --strict
# Compare another local adapter exporting anonymizeText(text, types):
PII_ENGINE=/absolute/path/to/adapter.mjs node benchmarks/context-quality/run.mjs
```

The command writes baseline.json. Save/copy a baseline before comparing an adapter; the filename is reused. Run adapters in separate processes to avoid sharing model memory measurements. Predictions require UTF-16 start/end offsets into unchanged source, an entity type, and anonymized_text. The runner never sends source over a network; an adapter must honour that constraint too.

## Policy annotations

- `common`: actual PII must be replaced, geographic jurisdiction references/standards/headings must remain. Geography inside a home address is not an exception.
- `strict-org`: explicit employer organisation must be replaced.
- `contextual-org`: proposed policy, not a claim about the current engine. Public mentions of Revolut, Vodafone and WhatsApp can stay; identifying employer relationships must be replaced. Public organisations can still be commercially confidential, so strict remains the backward-compatible default until policy is approved.

Do not collapse the policy slices into a single marketing score. Full real contract surroundings were not supplied. Standalone Czechia/Slovakia and several headings do not reproduce the reported PERSON issue in this checkout; contextual failures are included instead.

## Metrics

- Coverage recall: all UTF-16 code units of a labelled sensitive span were covered by replacements, regardless of type. Partial masking is a miss.
- Typed exact recall/precision: exact boundaries AND matching type. Overextended predictions count as false positives, and the missed gold span counts as a false negative. No containment-match shortcut.
- Keep-span false-positive rate: fraction of explicitly labelled safe spans touched by any detection. This is not token-level classification FPR over the document.
- Non-sensitive character preservation: fraction of code units outside labelled sensitive spans not replaced. A utility proxy only; assess readability and preserved legal meaning manually too.
- Latency: module import, each first example call and warm p50/p95 across 10 repetitions per fixture. Local engine only; excludes networking, usage middleware, Netlify cold starts and rendering.
- Memory: process RSS and peak RSS, not isolated model allocation. Process includes Node and the test runner.
- Current model download: zero. No model has been evaluated. Never report an untested model as zero latency/memory.

Limitations: tiny adversarial corpus, English-biased, partly duplicate organisation cases across policy slices, no statistically reliable general accuracy claim. Add longer documents, PDF-extracted text, Czech/Slovak originals, diverse names, malformed inputs, coreference collisions and independently annotated held-out data before deployment.

The runner also measures five iterations of repeated synthetic 10k/50k-character documents. `maxOfFiveMs` is not reported as p95. These probes expose scaling costs; they do not carry gold annotations or contribute to accuracy scores.

## Shadow milestone

Run `node benchmarks/context-quality/compare.mjs` to compare production baseline,
contextual gate alone, and gate plus the separately enabled explicit-person-role
candidate. The comparison writes `comparison.json` and fails if any previously
covered sensitive span becomes uncovered. It contains only synthetic text.

The original 38 cases are retained as `originalCorpus`. Twelve additional safety
probes are a separate slice; these are development fixtures, NOT an independent
holdout or representative accuracy claim. Contextual organisation policy is used
only for the generic-service cases. Strict policy remains the default.

Run `node --test tests/contextual-gate.test.mjs benchmarks/context-quality/metrics.test.mjs`.
`production-golden.json` contains 44 full outputs generated from the unmodified
engine at commit 477977559e82c2ab70a0198760552bf473c9edff, including emoji,
pronoun reversal and disabled-type options. Do not regenerate it from the new
engine just to make a regression pass.

Latency uses rotated mode order, warm-up, 30 repetitions per short fixture and
five measurements of each repeated 10k/50k-character document. Long-document
numbers are median/max, not p95. Shadow latency is the simulated alternate run;
running baseline AND shadow costs approximately their sum. No API, network,
cold-start, model or mobile measurement is represented. Peak RSS is process-wide,
including all three variants and retained diagnostic reports, not per-request RAM.

## Internal interface

`anonymizeText(text, types, options)` is unchanged. It neither calls the gate nor
returns shadow diagnostics, even if callers pass shadow-like options. The HTTP
handler and extension are unchanged.

For OFFLINE synthetic evaluation only:

```js
import { shadowAnonymizeText } from '../../netlify/functions/_lib/anonymize-engine.mjs'
const simulation = shadowAnonymizeText(text, types, {
  orgPolicy: 'strict', // 'contextual' explicitly permits generic public-service mentions
  includeRoleCandidates: false, // independently measure candidate recall changes
  modelCandidates: [], // future locally generated { type, start, end } UTF-16 spans
})
```

`simulation.shadow.decisions` contains provenance, ruleId, strength, action and
reason for every candidate reaching a stage. `keep` excludes a weak candidate;
`review` STILL REDACTS. Strong candidates cannot be vetoed. Diagnostic rule IDs
are append-only emission identities; do not renumber when adding rules.

Each stage gates candidates before overlap resolution; coreference sees only
accepted seeds and its additions also pass the gate. Existing detector-internal
locks and stage priority remain in place; this milestone is NOT an exhaustive
candidate recall rewrite. Model spans join after native detector stages, before
coreference, so they cannot displace native strong identifiers. Invalid offsets,
split surrogate pairs and disabled types are rejected; duplicates are removed.
Model-provided scores, rule identities, strengths and vetoes are ignored.

No model is loaded, no raw-input cache is introduced, and no shadow result is
served in production. Shadow results contain text: do not log real user inputs
or expose this helper through the public handler without a separate privacy review.

## Expanded corpus and actual model comparison (milestone two)

The original `comparison.json` and earlier report are historical milestone-one
measurements. The current expanded experiment is `additive-comparison.json`:
280 cases, shadow-only relationship rules, and real CPU Tanaos/GLiNER predictions.
See `models/README.md` for the pinned offline protocol and reproduction steps.
`models/results/` contains candidate predictions and measurements, NOT weights.
`production-expanded-digests.json` records the unchanged production response
hashes for every expanded case, captured before milestone-two engine edits.

The existing `includeRoleCandidates: true` shadow option now enables the broader
relationship detector and its contextual protections. The production entry point
continues to ignore all shadow-specific options. Do not treat a high development
score as a deployment gate: read the separate evaluation split and regression
counts in the full report.
