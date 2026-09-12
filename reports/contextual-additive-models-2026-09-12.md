# Contextual hardening and additive model evaluation

## Decision

**Neither tested model currently justifies deployment as a broad additive detector.**
Both recover genuinely missed sensitive spans, but both substantially worsen exact
precision and safe-text preservation. GLiNER has more incremental value than
Tanaos in this test, but not enough to accept its false-positive cost and heavier
runtime. CPU inference time alone is not the main objection: precision is.

This conclusion applies to these pinned models, label mappings, fixed cutoffs
and conservative native-precedence merge policy, not every possible fine-tune,
quantisation or narrowly routed rescue detector. No standalone model score is
used to justify deployment.

## Scope and safety

Production behaviour is unchanged. The website, extension, API request schema,
production dependencies and normal redaction entry point are unchanged. All new
rules are reached only through `shadowAnonymizeText` with explicit shadow options.
Models are offline benchmark scripts, not application imports or service endpoints.
No raw user text was sent to a hosted model. The only network access was package
and model download. Inference disabled networking and explicitly used CPU.

Candidate provenance, rule IDs and strong/weak evidence remain shared. Strong
native detections cannot be vetoed or displaced by a model. Unknown cases still
redact. Every accepted model candidate uses the same context layer and overlap
rules as native candidates; coreference additions are also gated.

## Part A: corpus and deterministic work

Expanded from 50 to **280 synthetic cases**, with 248 gold sensitive spans and
113 explicitly safe spans. There are 175 development and 105 predefined evaluation
cases. They cover relationship-sensitive organisations and people, generic product
references, countries/months/name ambiguity, tables, forms, titles, mixed casing,
OCR substitutions, broken labels, wrapped text, postal addresses, secrets and
contractual clauses. Markup-derived UTF-16 spans make repeated strings unambiguous.

The corpus is developer-authored stress data, not a representative customer sample
or external independent holdout. Rules were adjusted using development failures,
not model or evaluation results. Models receive text and IDs, not gold annotations.
The separate evaluation split is reported so development gains cannot conceal
weaker generalisation.

Shadow improvements include:

- Explicit client/customer/employer/supplier/vendor/bank/insurer fields.
- Person relationships including account holder, doctor, solicitor and landlord;
  company suffix evidence distinguishes some organisation-valued relationships.
- Narrative work-at/work-for/sent-to/customer-named evidence.
- Safer inline field boundaries, next-sentence boundaries, tabs, line breaks,
  casing and limited digit-damaged names/labels without rewriting input offsets.
- Protected public geography, standards, headings, generic service mentions and
  clear May-as-month contexts. Relationship evidence overrides these protections.
- Explicit organisation policy: generic references are not treated as private
  relationships merely because an entity name appears; unknown contexts redact.

Examples now distinguished in shadow: `Client: Vodafone`, `Employer: Microsoft`,
`Works at Microsoft` and `Bank: Barclays` redact; `Powered by Microsoft`,
`Microsoft Teams`, `Vodafone is a mobile network provider`, `Jordan is a country`
and `Review in May` stay public under the contextual policy. Jordan as an account
holder remains private. These are context rules, not global brand/name allowlists.

### All 280 cases, no model

| Metric | Production baseline | Improved deterministic shadow |
|---|---:|---:|
| Complete sensitive-span recall | 143/248, 57.66% | 221/248, 89.11% |
| Typed exact recall | 50.40% | 86.29% |
| Exact typed precision | 125/189, 66.14% | 214/236, 90.68% |
| Safe-span corruption | 37/113, 32.74% | 7/113, 6.19% |
| Safe-character preservation | 92.78% | 98.36% |
| Newly recovered sensitive spans | n/a | 78 |
| Introduced false negatives | n/a | 0 |

One newly appearing exact-match false positive remains, despite the large net
reduction in false positives. It is not hidden by aggregate precision. There are
still 27 incomplete/missed sensitive spans in this deliberately difficult corpus.

## Part B: models actually run

- [Tanaos text anonymizer v1](https://huggingface.co/tanaos/tanaos-text-anonymizer-v1),
  MIT, revision `4d31fe74fde87b694240bca983e1c3b6db60af6b`.
- [GLiNER small v2.1](https://huggingface.co/urchade/gliner_small-v2.1), Apache-2.0,
  revision `4e091416cf7c3481db542c2a3d26156916f3a47f`.

Tanaos supplies PERSON, LOCATION, DATE, ADDRESS and PHONE_NUMBER candidates; it
has no organisation or credential class. LOCATION maps conservatively to an
ADDRESS candidate, not automatic proof of a private postal address. GLiNER uses
fixed person, organization, postal address, location, email address, phone number,
password and date labels. These label prompts were not optimised on evaluation.

Both models used CPU float32 in separate processes, four PyTorch threads, fixed
primary confidence cutoff 0.5 and a 0.3/0.7 sensitivity analysis. No training,
model-based veto, dynamic threshold selection or neural runtime was added to the
product. Native spans have precedence; model scores cannot upgrade strength.

### All 280 cases: incremental results at 0.5

| Metric | Improved deterministic | + Tanaos | + GLiNER |
|---|---:|---:|---:|
| Complete sensitive-span recall | 89.11% | 94.76% | 95.56% |
| New complete sensitive spans vs deterministic | n/a | 14 | 16 |
| New exact typed spans vs deterministic | n/a | 8 | 15 |
| Exact typed precision | 90.68% | 65.77% | 64.51% |
| Newly appearing false-positive detections | n/a | 95 | 108 |
| Safe-span corruption | 6.19% | 15.04% | 18.58% |
| Newly corrupted safe spans | n/a | 10 | 14 |
| Safe-character preservation | 98.36% | 95.96% | 85.59% |
| Introduced false negatives | n/a | 0 | 0 |
| Strong native detections lost/changed | n/a | 0 | 0 |

A new false positive is a wrong detection not present in deterministic output,
not merely the net change in FP count. Partial bounds and wrong types count as
exact-match false positives, even if they obscure some sensitive text. Recall
requires every character of a gold span to be covered; partial masking is a miss.
Some new errors are boundary/label mismatches and coreference amplification, not
wholly invented entities. Broad spans that cross a protected phrase boundary
remain conservative redactions rather than receiving a blanket public-name veto.

### Predefined evaluation split only (105 cases, 110 sensitive spans)

| Metric | Improved deterministic | + Tanaos | + GLiNER |
|---|---:|---:|---:|
| Complete sensitive-span recall | 78.18% | 89.09% | 90.91% |
| New sensitive spans | n/a | 12 | 14 |
| Exact typed precision | 83.51% | 52.69% | 56.63% |
| New false-positive detections | n/a | 63 | 58 |
| Safe-span corruption | 15.38% | 30.77% | 43.59% |

This is why the models' incremental recall is real but not enough for deployment.
At 0.7, GLiNER still introduces 53 new false positives overall while recovering
14 spans; precision is 76.17%, still below deterministic 90.68%. Tanaos at 0.7
recovers 11 spans but introduces 70 new false positives. The sensitivity sweep
does not reveal a simple confidence cutoff that resolves this tradeoff.

### Requested difficult examples

- `The account holder is Jordan.` and `Client: Vodafone` are already detected by
  improved deterministic rules. Neither model gets incremental credit for them.
- Both models help recover some unrecognised relationship labels and formatting,
  such as `Full narne: Oliver Mead` and `Acc0unt holder: Jamie Rook`.
- GLiNER adds some fully covered wrapped-form and organisation relationship spans;
  Tanaos sometimes covers an organisation with the wrong type. That raises coverage
  recall but NOT typed exact correctness.
- Mixed casing `Account holder: jo McDONALD` is already handled deterministically.
- Full coverage still fails for the Whin Cottage postal address, the Geneve
  multi-part address, the naturally embedded `FictionOnly!928` password and the
  multiword `violet river seven fictional` passphrase in the additive outputs.
- Heavily split `Doc tor: Ma y R eed` is still missed. Models are not an OCR cure.

These are pipeline outcomes, not standalone model capability claims. In particular,
model candidates that overlap native partial spans cannot replace them. That safety
constraint deliberately limits possible address repairs; changing it would require
a separate, audited span-union policy rather than loosening strong-identifier rules.

## Resource measurements

Local Apple M1, Python 3.12.14, PyTorch 2.14.0, Transformers 4.57.6,
GLiNER 0.2.24. Short synthetic inputs, three measured calls per case after warm-up.
Numbers are not Netlify cold-start forecasts or long-document/browser benchmarks.

| Measurement | Tanaos | GLiNER |
|---|---:|---:|
| Artifact bytes (decimal MB) | 501.1 MB | 610.7 MB + 2.5 MB encoder/tokenizer |
| Measured parameters | 124,063,499 | 152,648,704 |
| Model loading, cache verification excluded | 0.80 s | 4.99 s |
| Ready time: imports + hash verification + load + first inference | 2.87 s | 6.78 s |
| First inference | 49.8 ms | 55.8 ms |
| Warm model p50 | 28.5 ms | 29.1 ms |
| Warm model p95 | 30.3 ms | 34.2 ms |
| Peak process RSS (decimal MB) | 740.9 MB | 1,641.3 MB |

Peak RSS includes runtime, loading transients and inference. Memory-mapped weights
can make initial RSS misleadingly low; both initial and peak values are retained.
Ready time excludes download and dependency installation. Model CPU time is an
incremental cost; add the existing pipeline cost for end-to-end inference.

JS-only warm p95 is 0.154 ms production and 0.168 ms improved deterministic shadow
on the same short-input corpus. The model's tens of milliseconds may be manageable,
but downloads, persistent model loading and RAM are substantial additions to the
current architecture. There is no extra hosted service or production cost today.

## Verification and reproducibility

Production response hashes cover all 280 expanded cases; the previous 44 complete
response/option goldens are retained. Tests also check native strong preservation,
relationship/public pairs, Unicode candidate bounds and per-span regression metrics.
The evaluator exits nonzero if a previously covered sensitive span is lost or a
strong native detection is changed, even when total recall improves elsewhere.

`benchmarks/context-quality/models/README.md` documents the exact commands.
`additive-comparison.json` includes every case, prediction, new gain/error, split,
source hash and corpus hash. `models/results/` retains raw candidate predictions,
package versions, pinned artifact hashes and resource measurements. No model
weights are committed. The downloader and the no-network inference runner are
separate. The old milestone-one comparison is kept as historical evidence.

## Next decision

Do not deploy either broad additive model now. Address deterministic boundary and
credential gaps and validate on separately labelled real-format documents first.
If another model experiment is commissioned, GLiNER is the more promising
candidate for a narrowly scoped rescue path (for example uncertain OCR names),
with independently evaluated false-positive limits. That routing/normalisation
experiment was NOT tested here and must not be represented as a proven solution.
