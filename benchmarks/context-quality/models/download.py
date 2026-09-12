"""Network-only preparation. Model inference is run separately with networking disabled."""
import argparse
import json
import pathlib
import subprocess
import urllib.request
import hashlib

REGISTRY = {
    'tanaos': ('tanaos/tanaos-text-anonymizer-v1', '4d31fe74fde87b694240bca983e1c3b6db60af6b', ['config.json', 'model.safetensors', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'vocab.json', 'merges.txt', 'README.md']),
    'gliner': ('urchade/gliner_small-v2.1', '4e091416cf7c3481db542c2a3d26156916f3a47f', ['gliner_config.json', 'pytorch_model.bin', 'README.md']),
}

def download(root):
    manifest = {}
    for name, (repo, revision, files) in REGISTRY.items():
        folder = root / name
        folder.mkdir(parents=True, exist_ok=True)
        for file in files:
            target = folder / file
            # Curl supports resumed large downloads and verifies successful HTTP completion.
            subprocess.run(['curl', '-fL', '--retry', '4', '--connect-timeout', '30', '--max-time', '1800', '--continue-at', '-', '-o', str(target), f'https://huggingface.co/{repo}/resolve/{revision}/{file}'], check=True)
        manifest[name] = {'repo': repo, 'revision': revision}
    encoder_repo = 'microsoft/deberta-v3-small'
    # Revision is frozen in this benchmark, not resolved anew on each invocation.
    encoder_revision = 'a36c739020e01763fe789b4b85e2df55d6180012'
    folder = root / 'encoder'
    folder.mkdir(exist_ok=True)
    for file in ['config.json', 'tokenizer_config.json', 'spm.model']:
        subprocess.run(['curl', '-fL', '--retry', '4', '--continue-at', '-', '-o', str(folder / file), f'https://huggingface.co/{encoder_repo}/resolve/{encoder_revision}/{file}'], check=True)
    manifest['encoder'] = {'repo': encoder_repo, 'revision': encoder_revision}
    for name in manifest:
        manifest[name]['files'] = {p.name: {'bytes': p.stat().st_size, 'sha256': hashlib.file_digest(p.open('rb'), 'sha256').hexdigest()} for p in sorted((root / name).iterdir()) if p.is_file()}
    (root / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', required=True, type=pathlib.Path)
    download(parser.parse_args().cache.resolve())
