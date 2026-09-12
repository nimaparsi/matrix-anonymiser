"""CPU-only additive span extraction. Run each model in its own fresh process."""
import os
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1', TOKENIZERS_PARALLELISM='false')
import time
PROCESS_START = time.perf_counter()
import argparse
import hashlib
import json
import pathlib
import platform
import resource
import socket
import statistics
import sys

# Defense in depth: even unexpected library network requests fail during inference.
def blocked(*args, **kwargs):
    raise RuntimeError('Networking is disabled during offline model inference')
socket.create_connection = blocked
socket.socket.connect = blocked

parser = argparse.ArgumentParser()
parser.add_argument('--model', choices=['tanaos', 'gliner'], required=True)
parser.add_argument('--cache', type=pathlib.Path, required=True)
parser.add_argument('--corpus', type=pathlib.Path, required=True)
parser.add_argument('--out', type=pathlib.Path, required=True)
parser.add_argument('--threads', type=int, default=4)
args = parser.parse_args()
import torch
import psutil
import transformers

torch.set_num_threads(args.threads)
torch.set_num_interop_threads(1)
torch.manual_seed(0)
proc = psutil.Process()
imports_ms = (time.perf_counter() - PROCESS_START) * 1000
rss_before = proc.memory_info().rss
cache = args.cache.resolve()
manifest = json.loads((cache / 'manifest.json').read_text())
folder = cache / args.model
verification_start = time.perf_counter()
# Reject corrupt or different cached artifacts before measuring loading.
for name in [args.model] + (['encoder'] if args.model == 'gliner' else []):
    for file, info in manifest[name]['files'].items():
        with (cache / name / file).open('rb') as handle:
            if hashlib.file_digest(handle, 'sha256').hexdigest() != info['sha256']:
                raise RuntimeError('Cached artifact hash mismatch: ' + file)
verification_ms = (time.perf_counter() - verification_start) * 1000
load_start = time.perf_counter()
if args.model == 'tanaos':
    from transformers import AutoTokenizer, AutoModelForTokenClassification, pipeline
    tokenizer = AutoTokenizer.from_pretrained(folder, local_files_only=True, trust_remote_code=False)
    model = AutoModelForTokenClassification.from_pretrained(folder, local_files_only=True, trust_remote_code=False).to('cpu').eval()
    detector = pipeline('token-classification', model=model, tokenizer=tokenizer, aggregation_strategy='simple', device=-1)
    mapping = {'PERSON': 'PERSON', 'LOCATION': 'ADDRESS', 'ADDRESS': 'ADDRESS', 'DATE': 'DATE', 'PHONE_NUMBER': 'PHONE'}
    def predict(text):
        return [{'start': int(e['start']), 'end': int(e['end']), 'type': mapping[e['entity_group']], 'rawLabel': e['entity_group'], 'score': float(e['score'])} for e in detector(text, stride=64) if e['entity_group'] in mapping and float(e['score']) >= .3]
else:
    from gliner.model import UniEncoderSpanGLiNER as GLiNER
    from gliner.config import GLiNERConfig
    config_dict = json.loads((folder / 'gliner_config.json').read_text())
    config_dict['model_name'] = str(cache / 'encoder')
    config = GLiNERConfig(**config_dict)
    from transformers import AutoTokenizer
    tokenizer = AutoTokenizer.from_pretrained(cache / 'encoder', local_files_only=True, trust_remote_code=False)
    model = GLiNER(config, tokenizer=tokenizer, backbone_from_pretrained=False)
    GLiNER._resize_token_embeddings(model, config, tokenizer, True)
    state = torch.load(folder / 'pytorch_model.bin', map_location='cpu', weights_only=True)
    model.model.load_state_dict(state, strict=True)
    del state
    model = model.to('cpu').eval()
    mapping = {'person': 'PERSON', 'organization': 'ORG', 'postal address': 'ADDRESS', 'location': 'ADDRESS', 'email address': 'EMAIL', 'phone number': 'PHONE', 'password': 'API_KEY', 'date': 'DATE'}
    def predict(text):
        return [{'start': int(e['start']), 'end': int(e['end']), 'type': mapping[e['label']], 'rawLabel': e['label'], 'score': float(e['score'])} for e in model.predict_entities(text, list(mapping), threshold=.3, flat_ner=True)]
load_ms = (time.perf_counter() - load_start) * 1000
rss_loaded = proc.memory_info().rss
corpus_bytes = args.corpus.read_bytes()
corpus = json.loads(corpus_bytes)
# No truncation silently accepted: this corpus is short and wholly inside GLiNER's window.
if args.model == 'gliner' and any(len(list(model.data_processor.words_splitter(f['text']))) > 300 for f in corpus):
    raise ValueError('Corpus contains an over-window document; implement chunking before evaluation')
first_start = time.perf_counter()
with torch.inference_mode():
    predict('John Smith reviewed the contract. Contact john@example.com.')
first_ms = (time.perf_counter() - first_start) * 1000
ready_ms = (time.perf_counter() - PROCESS_START) * 1000
rows = []
for index, fixture in enumerate(corpus):
    times = []
    predictions = None
    for _ in range(3):
        start = time.perf_counter()
        with torch.inference_mode():
            found = predict(fixture['text'])
        times.append((time.perf_counter() - start) * 1000)
        if predictions is None:
            predictions = found
    text = fixture['text']
    candidates = []
    for e in predictions:
        start, end = e['start'], e['end']
        # Remove outer tokenization whitespace only; never infer gold span boundaries.
        while start < end and text[start].isspace(): start += 1
        while end > start and text[end - 1].isspace(): end -= 1
        if end <= start: continue
        candidates.append({**e, 'start': len(text[:start].encode('utf-16-le')) // 2, 'end': len(text[:end].encode('utf-16-le')) // 2})
    rows.append({'id': fixture['id'], 'candidates': candidates, 'latencyMs': times, 'medianMs': statistics.median(times)})
    if index % 50 == 0: print(f'{args.model}: {index}/{len(corpus)}', flush=True)
peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss * (1 if sys.platform == 'darwin' else 1024)
all_times = sorted(t for r in rows for t in r['latencyMs'])
report = {
    'model': args.model, 'artifact': manifest[args.model], 'encoderArtifact': manifest.get('encoder') if args.model == 'gliner' else None,
    'corpusSha256': hashlib.sha256(corpus_bytes).hexdigest(), 'thresholdFloor': .3, 'mapping': mapping,
    'environment': {'python': sys.version, 'torch': torch.__version__, 'transformers': transformers.__version__, 'platform': platform.platform(), 'device': 'cpu', 'threads': args.threads},
    'resources': {'importsMs': imports_ms, 'verificationMs': verification_ms, 'readyMs': ready_ms, 'parameterCount': sum(p.numel() for p in model.parameters()), 'tokenizerClass': type(tokenizer).__name__, 'loadMs': load_ms, 'firstInferenceMs': first_ms, 'rssBeforeLoadBytes': rss_before, 'rssAfterLoadBytes': rss_loaded, 'peakRssBytes': peak,
        'artifactBytes': sum(f['bytes'] for f in manifest[args.model]['files'].values()), 'encoderBytes': sum(f['bytes'] for f in manifest['encoder']['files'].values()) if args.model == 'gliner' else 0,
        'warmP50Ms': statistics.median(all_times), 'warmP95Ms': all_times[int(len(all_times)*.95)]}, 'rows': rows,
}
args.out.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k:v for k,v in report.items() if k not in ['rows','artifact','encoderArtifact']}, indent=2))
