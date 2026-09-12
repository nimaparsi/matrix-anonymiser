# SanitiseAI contextual redaction decision

Date: 2026-09-12. Inspected checkout: 4779775, /Users/nima/Dev/anon. No production detector behaviour changed. All test text is synthetic; no raw customer text sent to a model vendor. Research inspected model documentation and file listings, not model inference.

## Decision

Improve the existing JavaScript rules with an explicit, auditable contextual policy layer on the existing Netlify server route. Choose **no neural model and no additional runtime library for milestone one**. Preserve strong identifier detection; allow only narrowly evidenced benign candidates to be dismissed. Uncertain candidates remain redacted and reviewable. Separate entity identity from disclosure sensitivity.

This is not “add every false positive to a stopword list”. It is candidate provenance + protected-context spans + one shared decision layer before overlap resolution and before coreference propagation. It addresses observed mechanisms, costs essentially no extra infrastructure, and keeps the same trusted processing boundary. A rule gate cannot guarantee recall, so release depends on paired regression/held-out evaluation.

Do not replace the pipeline with an LLM or require a model to confirm every regex/heuristic hit. A model miss must not become a release of raw PII. Do not call hosted inference APIs with source text.

## What actually runs

- frontend/src/pages/ToolPage.vue calls `/api/anonymize`; chrome-extension/background.js calls the same endpoint on sanitiseai.com.
- netlify.toml routes that URL to netlify/functions/anonymize.mjs, which calls `_lib/anonymize-engine.mjs`. It imposes a default 50,000-character limit, checks usage, then runs the JavaScript engine synchronously.
- The engine is roughly 2,770 lines of regex, structured field heuristics, multi-stage overlap handling, coreference and deterministic token replacement. It is not a loaded statistical NER model.
- backend/anonymizer.py has an optional Presidio path behind ENABLE_PRESIDIO_NLP, with Python dependencies in backend/requirements.txt. That service is not wired into the Netlify route. Improving it alone would not fix the current website or extension.
- ContextGuardDetector is presently a non-emitting placeholder. `recommended_action: replace_when_sensitive` is metadata; applyReplacements still replaces accepted ORG detections. The adaptive analysis path is not a general contextual NER validator, and the tool no longer requests its preview by default.

## Root causes and reproduction

1. `orgContextualSingle` at approximately anonymize-engine.mjs:1947 accepts a capitalised token after broad prepositions, including `of`. Hence `Isle of Man` becomes `Isle of [Organisation 1]` (the last word, not necessarily the whole phrase).
2. `detectLateLocationCues` around :2083 promotes `in/from/at + Capitalised` to ADDRESS at a fixed score of 0.69. `Services are available in Czechia and Slovakia.` loses Czechia as a Location. Fixing only PERSON/ORG leaves this defect alive.
3. Protected-jurisdiction coverage at :62 is a small hard-coded set that omits these countries/island. Generic location is not equivalent to a private address.
4. Capitalisation-based full-name matching around :1759 yields `[Person]` inside `The Web Content Accessibility Guidelines apply.` and treats `Use WhatsApp` as a name. Heading checks differ between a standalone line and prose.
5. Structured-person paths around :1490 intentionally bypass general validation for labelled values. That preserves actual names that resemble ordinary words but also needs explainable provenance, not a universal exclusion list.
6. Ranking resolves overlaps by entity priority, length and hard-coded scores (:2185). Those scores are not calibrated probabilities. Source metadata currently derives from entity type (:2350), not the exact emitting rule.
7. Accepted false PERSON spans can seed coreference (:2499). Validate before generating aliases and validate additions too. Do not discard alternative candidates prematurely.
8. Standalone Czechia, Slovakia, Accessibility, Summary, Data and Controls are kept on this checkout. Without the original contract surroundings/extracted text, their reported PERSON transformations cannot all be attributed precisely. Reproductions, rather than invented explanations, are in the harness.
9. Existing recall is not perfect: `The account holder is Jordan.` is left unchanged. Therefore merely increasing a global PERSON threshold would worsen the privacy outcome.

## Sensitivity policy

| Content | Default decision and reason |
| --- | --- |
| John Smith, personal email, phone, credentials, private address | Redact; never released because a model is silent |
| Czechia/Slovakia in territorial scope; Isle of Man in governing-law text | Keep as public geography, not PERSON/ORG/address |
| Geography inside an address or identifying personal profile | Protect the enclosing sensitive span; no country allowlist override |
| Web Content Accessibility Guidelines; ordinary headings | Keep when the complete phrase/structural role supports a benign interpretation |
| A person named May, Jordan or Alice Summary | Redact using personal-role evidence; dictionary membership alone is insufficient |
| Revolut/Vodafone/WhatsApp as generic service references | Proposed contextual-ORG mode: keep, with no private relationship disclosed |
| Named employer, private client, contractual counterparty | Redact ORG when enabled, including well-known brands |
| Ambiguous organisation reference | Redact and mark for review |

Preserve today's ORG-enabled strict behaviour as the compatibility default. Introduce `orgPolicy: "contextual"` explicitly only after product approval; do not silently change a user's privacy expectations. Even a public company name can reveal a confidential commercial relationship. `orgPolicy: "all"` means all valid ORG mentions, not all capitalised words. Disabling ORG remains an explicit user choice, not a fix for type mistakes.

## Architecture and interface

Pipeline:

`structured/regex candidates -> protected span context -> strong identifier locks -> PERSON/ORG/location candidates -> contextual decisions -> overlap resolution -> validated coreference -> deterministic replacements`

Existing high-recall collectors stay; strong email/secret/ID/address candidates cannot be vetoed by benign-word evidence. The existing collectors also have misses, so enrich personal-role coverage separately under tests. Reject a weak PERSON candidate for a protected geography span only if the candidate is wholly inside that span, the context actually expresses jurisdiction/geography, and there is no personal-role or strong-identifier conflict. Review residual ambiguous cases rather than blanket unmasking.

Proposed internal interface (new code, not implemented in this assessment):

```ts
type Candidate = {
  id: string; start: number; end: number; type: string;
  detector: string; ruleId: string;
  strength: 'strong' | 'heuristic'; heuristicScore?: number;
};
type ContextDecision = {
  candidateId: string;
  action: 'redact' | 'keep' | 'review';
  reasonCode: string;
  evidenceSpans: Array<{start: number; end: number}>;
};
validateCandidates(text, candidates, {orgPolicy, protectedSpans}): ContextDecision[];
// review means still redact in the actual output.
```

Keep the public response's anonymized_text/entities/counts unchanged. Add only versioned diagnostics such as `meta.detector_version`, `meta.org_policy`, `meta.review_count`; per-entity reasonCode can explain accepted spans. Debug candidate traces are local/synthetic only, not production raw-text logs. Never return removed original values accidentally in telemetry or exception messages.

No score cutoff is justified for the current hard-coded `confidence` values. Use rule evidence and explicit abstention. If a future model is tested, its span score is not a probability of safe disclosure: calibrate per label/domain on held-out data, measure coverage of all sensitive spans and retain uncertain candidates. Start model integration in shadow/additive mode, not suppression mode. Proposed acceptance thresholds below are product gates, not pre-chosen model confidence thresholds.

## File-level implementation plan

1. **Now, benchmark only:** benchmarks/context-quality/{fixtures.mjs,metrics.mjs,metrics.test.mjs,run.mjs,baseline.json,README.md}. Added by this task. Record both common and ORG policy slices; avoid changing existing baselines.
2. **Candidate provenance:** `_lib/anonymize-engine.mjs`: add ruleId/strength to emissions; split collection from final selection enough to prevent lost alternatives. Keep the anonymizeText export stable. Add provenance-based regression tests.
3. **Context module:** new `_lib/entity-context.mjs` pure JS, no browser or network dependencies. Produces sentence/line/field bounds, headings and protected complete phrases. New `_lib/entity-policy.mjs` applies explicit decisions, including coarse geography versus actual address.
4. **Reviewed lexicons:** `_lib/data/public-geography.mjs` and `public-terms.mjs`, versioned with provenance/licence and context restrictions. Begin with supported jurisdictions, not indiscriminate country/name exclusions; add vocabulary only with positive and negative fixtures.
5. **Stage placement:** integrate before PERSON/ORG overlap resolution and after late-location emission; validate before and after coreference. Preserve existing strong identifier priority and token consistency.
6. **API:** anonymize.mjs validates org_policy against an enum; default all. The preview endpoint must reuse the same approved policy rather than diverge. Missing/invalid context helper uses existing conservative detections; fail the request without output if the strong detector itself fails. Never return unchanged text as a success fallback.
7. **UI/extension:** ToolPage.vue, chrome-extension/{background,content,popup}. Only expose contextual ORG after validation and product sign-off. Explain review flags without a fake privacy percentage. Keep server-side disclosure accurate.
8. **Tests:** retain tests/*.test.mjs, historical 30-fixture benchmark and add independently labelled held-out contracts/admin/logs. Exact span/type checks alongside full-PII coverage; do not use today's permissive containment matching as a release gate.

Lexicons compile once at module scope for each warm Netlify isolate. Request-local context indexes avoid repeated full-document scans. No persistent text/hash/result cache. No new model to load, no initial download, no GPU.

## Model/library assessment

Sizes below are publisher repository artifact sizes observed on 12 September, not measured RAM, complete downloads or guarantees of ONNX/mobile support. Licence observations are technical due diligence, not a legal opinion; review pinned weights, tokenizer, code and training-data terms before shipping.

| Candidate | Commercial/licence; observed weights | Integration assessment and verdict |
| --- | --- | --- |
| Current JS + new context gate | Existing repo code; no extra weights | Best immediate fit: same Node/browser-compatible core, existing Netlify runtime, targeted explainable correction. No new dependency. |
| urchade/gliner_small-v2.1 | Apache-2.0; publisher lists 166M parameters; checkpoint 611 MB | Python GLiNER; CPU-capable encoder. ONNX export exists in the library, but JS tokenisation/span decoding still needs integration and parity tests. Generic entity semantics, not sensitivity. Useful later research comparator, not first fix. [card](https://huggingface.co/urchade/gliner_small-v2.1), [files](https://huggingface.co/urchade/gliner_small-v2.1/tree/main) |
| fastino/gliner2-base-v1 | Apache-2.0; about 205M; weights 834 MB plus tokenizer | CPU-oriented Python schema extraction; not a drop-in Transformers.js model. Community ONNX conversion describes itself as experimental. Added capability does not justify deployment before a benchmark. [card](https://huggingface.co/fastino/gliner2-base-v1), [files](https://huggingface.co/fastino/gliner2-base-v1/tree/main), [converter](https://github.com/lmoe/gliner2-onnx) |
| fastino/gliner2-privacy-filter-PII-multi | Apache-2.0; weights 1.23 GB plus 16 MB tokenizer | PII-specific, but its own card warns of common-noun/ORG/product-to-name false positives and reports low precision on its SPY evaluation. No basis to assume it fixes our precision problem. Do not pick solely from family name or parameter count. [card](https://huggingface.co/fastino/gliner2-privacy-filter-PII-multi), [files](https://huggingface.co/fastino/gliner2-privacy-filter-PII-multi/tree/main) |
| nvidia/gliner-PII | NVIDIA Open Model License; card explicitly allows commercial use subject to terms; checkpoint 1.78 GB | Broad PII span detector based on large GLiNER. Substantially heavier, Python-first, not automatic suitability for mobile or 1-GB function. Would require measured accuracy benefit and separate serving design. [card](https://huggingface.co/nvidia/gliner-PII), [files](https://huggingface.co/nvidia/gliner-PII/tree/main) |
| onnx-community/bert-base-NER-ONNX + @huggingface/transformers | Model MIT; Transformer.js Apache-2.0; quantized ONNX 109 MB, FP32 431 MB | Concrete JS/ONNX route; generic English CoNLL entities, not a privacy classifier. Could distinguish LOC/PER as a comparative experiment, but unsupported words and “no entity” cannot justify keeping PII. Browser version still adds download, runtime and mobile risk. [card](https://huggingface.co/onnx-community/bert-base-NER-ONNX), [files](https://huggingface.co/onnx-community/bert-base-NER-ONNX/tree/main/onnx), [runtime](https://huggingface.co/docs/transformers.js/en/index) |
| Presidio + spaCy | Presidio MIT; spaCy code MIT, model packages require separate licence checks | Detection/context framework, not one pretrained privacy solution. Existing optional Python path can support future self-hosting, but Node Netlify does not suddenly run it. Not a solution to ORG sensitivity policy by itself. [project](https://github.com/microsoft/presidio) |

No candidate model was run, so there is no claimed comparative accuracy, CPU latency or measured model RAM. Provisionally budget 2-4 GB process memory for small/medium Python encoders and more for larger models, then measure. Weights are only a lower bound: runtime, tokenizer, activations, chunking and concurrent requests matter.

### Browser versus server

Keep this milestone server-side in the existing function; inference is deterministic JS. Netlify receives text, as today. That is NOT an on-device privacy promise, but avoids a new external AI recipient.

A browser model only provides an on-device promise if **all** raw-text detection runs locally and the API is never called. Adding browser NER while still posting raw text does not achieve that. A later explicit local-only mode could run the shared JS engine first in a Web Worker, without a neural download; evaluate browser parity, local PDF parsing, memory limits and extension compatibility separately. Never silently fall back from local-only mode to uploading text.

If a browser model eventually proves worthwhile, use a dedicated worker, a version-pinned ONNX artifact and tokenizer from your controlled asset origin, one lazy loading promise/session, progress/cancel UI, and Cache Storage/IndexedDB for weights only. Handle cache eviction, offline state, timeouts and unsupported devices. Feature-detect WebGPU, test WASM fallback, cap threads/concurrency, and test iOS Safari, Android Chrome and desktop variants with real memory budgets. WebGPU availability alone does not prove operator/model compatibility. See [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html) and [Transformers.js WebGPU](https://huggingface.co/docs/transformers.js/main/en/guides/webgpu). COOP/COEP for multithreading can affect integrations; injected extension scripts do not control the host site's isolation policy.

If model research later warrants serving, choose a long-lived CPU service, load pinned weights once at startup, bake/download them before readiness, disable outbound inference/telemetry, and use in-memory bounded request queues. Netlify calls that service over an authenticated encrypted connection. Chunk long documents with overlap and correct UTF-16 offset conversion; Python codepoint offsets cannot be passed straight into JavaScript for emoji/astral characters. Do not log bodies, use persistent prompt caches or route failures to an external model provider. Operational monitoring must be content-free.

[Netlify's current function documentation](https://docs.netlify.com/build/functions/configuration/) lists 1,024 MB default memory and a 60-second synchronous limit. Warm isolates may reuse state but are not persistent model servers. Never download hundreds of MB on each invocation; packaged/native ONNX dependencies and cold starts also require testing against plan/runtime limits. No need for a GPU in the recommended path.

## Costs and latency

Exact invoice depends on the site's actual/legacy Netlify plan, which was not inspected. The following is a planning calculation, not a quote or measured production latency.

Assume 1 GB allocated, 100 ms billed processing per request, 20 KB response, one function web request. Low=1,000, medium=100,000, high=1,000,000 requests/month. Current credit rates: 10/GB-hour compute, 2/10k web requests, 20/GB bandwidth. Illustrative Pro recharge equivalent: $10/1,500 credits. [Netlify pricing](https://www.netlify.com/pricing/).

| Scenario | 1k | 100k | 1m |
| --- | ---: | ---: | ---: |
| Existing JS + gate, usage credits under assumptions | 0.88 | 87.78 | 877.78 |
| Recharge-equivalent usage value, excluding plan/deploys/assets | $0.006 | $0.59 | $5.85 |
| Warm CPU model service, planning budget not provider quote | $10-30/month fixed | $10-30+ depending on latency/concurrency | Capacity/burst test before pricing; do not promise one VM suffices |

Extra fixed infrastructure for the recommended path: $0. Model inference fees: $0. Netlify base fees, deployments, rate-store access and other traffic still exist. No universal “zero cost” promise.

Browser example: 109 MB quantized weights downloaded by 1k/10k/100k *new or cache-miss devices* means 109/1,090/10,900 GB, excluding tokenizer/runtime. On the quoted Netlify bandwidth/recharge assumptions that is roughly $14.53/$145.33/$1,453.33 equivalent, not per sanitisation. Browser compute costs the user's resources; bandwidth is not free. At 10 Mbps, 109 MB alone takes about 87 seconds ideally; at 100 Mbps about 8.7 seconds, before runtime startup. Smaller verified models/cheaper asset delivery can reduce this, but must not be assumed.

At an assumed 0.5 CPU-seconds per document, a CPU model needs 0.14/13.9/138.9 CPU-hours across the three request volumes, before token-length variation, concurrency and service overhead. These are arithmetic scenarios, not GLiNER benchmarks. A measured sentence result does not predict a 50k-character contract. Reuse model state if explored; no raw text caching.

## Evaluation and release gate

Added harness results are in benchmarks/context-quality/baseline.json. Treat common/ORG policy slices separately. Metrics include full sensitive-span coverage, exact typed precision/recall, safe-span corruption, non-sensitive character preservation, local latency and process RSS. The previous benchmark's containment-match proxy can over-credit partially redacted entities; do not rely on its precision alone.

For the next milestone, require:
- All critical email/phone/credential/address fixtures remain fully protected.
- No new misses among baseline-detected sensitive spans across old and new fixtures; fix the observed Jordan role miss separately.
- At least 80% fewer keep-span violations on an independently labelled held-out contract set, not just the supplied terms.
- Exact PERSON/ORG precision improves with recall no worse than the paired baseline; publish the recall/precision tradeoff, not a single F1.
- Validate ambiguity pairs: country/person Jordan, month/person May, heading/surname Summary, brand/employer relationship, country within a private address, plus rare/unseen names and multilingual cases.
- Independent reviewer checks clause meaning, dates, amounts, notice periods, numbering, table order and readability on redacted synthetic documents. Character preservation is only a utility proxy.
- Set and test a full-path p95 latency budget, provisionally <=10% added engine time or <=5 ms added on 10k-character local fixtures, whichever is larger; measure Netlify cold/warm p50/p95 separately on synthetic traffic.
- Record model bytes/RAM as zero only for the no-model milestone; future model runs must report actual artifact bytes, cache-hit/miss startup, browser/process peak memory, CPU device and provider environment.

At least several hundred independently labelled positive sensitive spans and matched benign cases are needed to move beyond a smoke test. With zero new misses in 300 relevant independent cases, the rough rule-of-three upper 95% bound remains about 1%; zero observed misses is not proof of no risk. Hold out document families rather than random lines from the same template.

## Smallest sensible milestone

**A shadow-mode rules/context-gate prototype plus a paired benchmark, not a model rewrite.** Add rule provenance, geography/standard/heading context and explicit ORG policy; compare decisions offline without changing API output. Run existing and new tests, obtain a safely synthetic reconstruction of the failing contract structure, and only enable dismissals after the gates pass. Estimated scope: a few focused engineering days plus annotation/review time, not a guaranteed delivery estimate.

Exact model/library chosen now: **none; native JavaScript and existing engine**. Runtime: **existing server-side Netlify function**. If rules plateau on held-out contexts, evaluate **urchade/gliner_small-v2.1 locally on CPU** as one controlled comparator before any hosting commitment. That is a future experiment, not a second equal recommendation. Do not deploy a PII model merely because its name sounds aligned with the product.

## Measured baseline from this assessment

The saved run contains 38 synthetic fixtures: 22/23 labelled sensitive spans fully covered; typed exact precision 22/28; 6/26 explicitly safe spans changed. Pooled figures mix policy slices and must not be marketed as accuracy. Common-only slice: 16/17 recall, 16/21 typed precision and 5/22 keep-span violations. No proposed gate was executed; these are current-code measurements.

Apple M1, Node 24.19.0: warm short-fixture p95 approximately 0.27 ms; repeated 10,000-character document median ~65 ms; repeated 50,000-character document median ~1.42 seconds over five samples. Peak whole-process RSS approximately 132 MiB. Synthetic repeated documents are performance probes, not representative contract-distribution estimates. No Netlify deployment or model latency was benchmarked.

The 100 ms/request cost table is explicitly a small-document scenario. At an assumed 1.5 seconds/request and unchanged 1-GB allocation/20-KB response, one million requests becomes approximately 4,767 credits (~$31.78 recharge-equivalent usage), before base plan and other traffic. Larger outputs and slower production CPUs change this further. Profile repeated scans/overlap checks and coreference before attributing all latency to candidate context.
