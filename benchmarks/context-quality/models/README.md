# Offline additive model benchmark

No model is connected to Netlify, the website, the extension or the public API.
These scripts operate ONLY on the synthetic benchmark corpus. Weights and the
Python environment must stay outside the repository. Do not submit real user
text to a third-party inference endpoint.

## Reproduce

Use Python 3.12 and a Node version supporting this project's existing tests.
The recorded run used Apple M1, CPU float32, four PyTorch threads, one inter-op
thread, no GPU, and separate fresh processes for the models. Install the locked
benchmark-only dependencies in an isolated environment:

```sh
python3.12 -m venv /tmp/sanitise-model-venv
/tmp/sanitise-model-venv/bin/pip install -r benchmarks/context-quality/models/requirements.lock.txt
/tmp/sanitise-model-venv/bin/python benchmarks/context-quality/models/download.py --cache /tmp/sanitise-model-cache
node benchmarks/context-quality/export-corpus.mjs /tmp/sanitise-corpus.json
/tmp/sanitise-model-venv/bin/python benchmarks/context-quality/models/infer.py --model tanaos --cache /tmp/sanitise-model-cache --corpus /tmp/sanitise-corpus.json --out /tmp/tanaos.json
/tmp/sanitise-model-venv/bin/python benchmarks/context-quality/models/infer.py --model gliner --cache /tmp/sanitise-model-cache --corpus /tmp/sanitise-corpus.json --out /tmp/gliner.json
node benchmarks/context-quality/evaluate-additive.mjs /tmp/tanaos.json /tmp/gliner.json /tmp/additive-comparison.json
node benchmarks/context-quality/timing.mjs /tmp/deterministic-timing.json
```

Run model inference sequentially for comparable CPU latency and memory, not
simultaneously. Dependency/download preparation can overlap corpus work.
Inference sets Hugging Face offline flags and disables socket connections.
Only the downloader uses the network. Downloads are about 1.12 GB total plus
Python dependencies; no hosted inference or GPU service is used.

## Protocol

280 synthetic developer-authored cases: 175 development, 105 evaluation. The
original 50 cases are development fixtures. Evaluation examples were predefined;
rules were adjusted on development cases, before inspecting model results.
This is not an externally labelled/representative holdout or a general accuracy
claim. Gold labels are NOT supplied to the model runners. Offsets are converted
from Python code points to JavaScript UTF-16 and outer whitespace is trimmed.

Primary confidence cutoff is fixed at 0.5 for both models. The 0.3 and 0.7 cutoffs
are sensitivity analysis, not selected on evaluation scores. Raw candidates are
extracted at 0.3. Scores are not calibrated or compared across models.

Tanaos uses Transformers token classification with simple BIO aggregation.
GLiNER uses eight fixed labels, flat NER and strict checkpoint loading. The
concrete UniEncoderSpanGLiNER implementation avoids a factory class-assignment
compatibility error in this runtime; no weights or model logic are changed.
GLiNER documents exceeding the chosen window fail rather than silently truncate.
Tanaos uses overlapping tokenizer windows. No claim is made about long-document
throughput or mobile/ONNX performance from these short-input measurements.

Label mapping: Tanaos PERSON->PERSON, ADDRESS/LOCATION->ADDRESS,
PHONE_NUMBER->PHONE, DATE->DATE. GLiNER person/organization/postal address/
location/email address/phone number/password/date map to the corresponding
SanitiseAI types. LOCATION is a candidate, not automatic proof of private address;
the contextual gate can keep protected public geography. Tanaos has no ORG or
credential class: coverage gains with the wrong type do not count as exact typed
matches. Raw labels and scores are retained in prediction artifacts.

Both variants call the SAME improved shadow engine with model spans appended.
Native detections retain precedence and cannot be displaced. Model candidates
can seed normal coreference, whose candidates also pass the gate. Model scores
cannot supply vetoes or strong status. Overlapping model spans cannot replace
native spans, which deliberately limits recoveries for partial native matches.

## Metrics

- Recall: complete gold sensitive-span coverage, even if a type is wrong.
- Exact typed precision: exact type AND start/end bounds; partial/overlong/wrong
  type predictions count as false positives. Also report typed exact recall.
- New recall: gold spans uncovered by improved deterministic output but fully
  covered after adding the model, not the model's standalone detections.
- New false positives: newly appearing wrong detections, not merely net FP change.
- Safe-span corruption: any overlap with an explicitly protected safe span.
- New false negatives: losses tracked per gold span; net gains cannot hide losses.
- RAM: per-process peak RSS (including imports/model/transient loading), not just
  weight size. RSS-after-load can be lower because weights may be memory-mapped.
- Loading excludes cache hashing; readyMs includes imports, verification, loading
  and first inference, but not model download or Python installation.
- CPU latency: three measured inference calls per case, warmed first. These times
  are model-only; the small JS policy cost must be added for end-to-end use.

Model cards: [Tanaos (MIT)](https://huggingface.co/tanaos/tanaos-text-anonymizer-v1)
and [GLiNER small v2.1 (Apache-2.0)](https://huggingface.co/urchade/gliner_small-v2.1).
`download.py` pins model and tokenizer revisions; JSON results retain SHA-256
checksums, package versions, corpus hashes, runtime settings and source hashes.
