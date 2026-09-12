# Contextual gate: shadow milestone, 12 September 2026

## Status

Implemented, NOT enabled in production. No neural model or external inference.
The HTTP handler still calls `anonymizeText`; no shadow result, trace, or altered
redaction is returned. The shadow helper must be explicitly imported for offline
analysis. It does not automatically process production requests in the background.

## Changes

- Candidate emissions have stable provenance and rule IDs. Shadow normalization
  adds conservative strong/weak strength, independent of hardcoded score values.
- A shared contextual policy runs before each stage's overlap resolution and on
  coreference additions. Only accepted names seed coreference.
- Narrow public-place, standard, heading and generic-service protections apply to
  weak candidates. Unknown decisions remain redacted; strong identifiers cannot
  be vetoed. Relationship labels take precedence over protected phrases.
- Strict organisation policy is default. Generic service mentions require explicit
  contextual policy. Employer/client organisations should still be protected.
- Explicit-person-role recovery is a SEPARATE opt-in shadow detector so improved
  recall is not falsely attributed to a gate that only removes candidates.
- Future model adapters can contribute validated UTF-16 spans. Candidates join
  the same staged pipeline after native detectors, before coreference. No model
  can override native strong identifiers or supply a trusted veto/strength.
- No input cache, model dependency, download, network call or API option added.

Files: `netlify/functions/_lib/contextual-gate.mjs`,
`netlify/functions/_lib/anonymize-engine.mjs`,
`tests/contextual-gate.test.mjs`, `benchmarks/context-quality/`.

## Results

Local Node 24.19.0, Apple M1. Synthetic developer fixtures, NOT an independent
holdout, production accuracy claim, or guarantee against false negatives.

### Original 38 cases (23 sensitive spans, 26 protected safe spans)

| Metric | Baseline | Gate only | Gate + role detector |
|---|---:|---:|---:|
| Sensitive-span recall | 22/23 (95.65%) | 22/23 (95.65%) | 23/23 (100%) |
| Typed exact precision | 22/28 (78.57%) | 22/22 (100%) | 23/23 (100%) |
| Safe-span corruption | 6/26 (23.08%) | 0/26 | 0/26 |
| Newly introduced false negatives | n/a | 0 | 0 |

All requested geography/standard/WhatsApp failures are included. WhatsApp uses
explicit contextual ORG policy in generic-service cases; strict policy remains
separate. Jordan is an existing missed candidate: gate alone does not fix it,
while the role detector does.

### Expanded 50 cases (35 sensitive spans, 27 protected safe spans)

| Metric | Baseline | Gate only | Gate + role detector |
|---|---:|---:|---:|
| Sensitive-span recall | 30/35 (85.71%) | 30/35 (85.71%) | 34/35 (97.14%) |
| Typed exact precision | 30/37 (81.08%) | 30/30 (100%) | 34/34 (100%) |
| Safe-span corruption | 7/27 (25.93%) | 0/27 | 0/27 |
| Safe-character preservation | 93.50% | 100% | 100% |
| Newly introduced false negatives | n/a | 0 | 0 |

Safety probes include place/month/heading-like personal names, credentials that
look like public words, a private island address, Unicode offsets, and client
organisations. Remaining known FN: `Client: Vodafone`. Both baseline and shadow
miss it. This is candidate recall debt, not a gate regression; it remains visible
rather than being removed from the evaluation.

Coverage recall requires every code unit in the gold sensitive span to be
redacted. Exact precision requires matching bounds AND entity type. Safe-span
corruption means any overlap with an explicitly annotated safe span. New FNs
compare individual gold spans, not just aggregate recall (which can hide swaps).

## Performance

Warm short-text p95: baseline 0.162 ms, gate-only 0.167 ms, gate + role 0.161 ms.
The gate-only difference is about +0.005 ms; do not interpret tiny differences
as robust speedups. Repeated 10k-character medians are approximately 79/78/77 ms;
50k-character medians 1764/1744/1742 ms. Five samples per long-document variant;
these are NOT p95 measurements. Modes are rotated to reduce ordering bias.

Running baseline AND a shadow simulation costs roughly their sum. This is why
shadow is offline and not silently enabled for every production request.
Process-wide peak RSS was about 202 MiB, including all modes and diagnostics;
this is not isolated request memory or a deployment sizing guarantee.
Model download: 0 bytes. Additional hosting service/fixed cost: none.
No Netlify cold-start, API latency, mobile or browser inference claim is made.
The existing long-document cost deserves separate optimisation before rollout.

## Verification and limitations

19 tests pass: eight existing tests, eight gate/parity tests, three metric tests.
The parity test compares 44 complete production responses captured from the
unmodified engine at 477977559e82c2ab70a0198760552bf473c9edff. It also verifies
that passing shadow-like options to the production entry point has no effect.
No frontend build was needed or run. Nothing was pushed or deployed this turn.

The context vocabulary is intentionally small. Existing detector-internal locks
and stage priority are preserved; this is not a global detector rewrite. Unknown
candidate contexts stay redacted, but a candidate that was never detected (such
as the client example) cannot be rescued by the gate. Long documents, PDF
extraction artefacts, multilingual names and realistic contracts need a much
larger blinded corpus before enabling any veto policy.

## Milestone two recommendation

Still no neural model deployment. First expand independently labelled contract,
medical and developer examples, repair demonstrated relationship-candidate gaps,
and keep the gate shadow-only until recall and precision hold on that corpus.
The measured false positives have a deterministic context explanation; this
small benchmark does not justify model download, latency and hosting costs yet.

GLiNER/Tanaos may be evaluated later as an offline additive candidate source if
unseen recall errors persist. No such model was benchmarked here, and there is
no evidence in this milestone to choose one or claim it would improve accuracy.
Do not make a model the authority for clearing strong identifiers.

Reproduce: `node --test tests/*.test.mjs benchmarks/context-quality/metrics.test.mjs`
and `node benchmarks/context-quality/compare.mjs`. Raw machine-readable results
and source SHA-256 hashes are in `benchmarks/context-quality/comparison.json`.
