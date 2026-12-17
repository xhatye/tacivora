#!/usr/bin/env python3
"""Check exact old Pages baseline plus the narrowly scoped brief overlay."""

import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

from blake3 import blake3

NAMESPACE = 'assets/tacivora-workspace-20261217-r4/'
OLD_ENTRY = '/assets/tacivora-workspace-20261217-r3/workspace-BhuI7nBv.js'
OLD_CSS = '/assets/tacivora-workspace-20261217-r3/workspace-BhaBWCiM.css'
WRAPPERS = ('/_workspace.html', '/espace/index.html', '/_demo-vat-dec16.html')
SHELL_SHA = '9583d1215ce9038248bc75b3c6837e3d77f5af048b79799ecbe0e8843ac4ceb9'
HEX_64 = re.compile('[0-9a-f]{64}')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path, data):
    return blake3(b64encode(data) + Path(path).suffix[1:].encode()).hexdigest()[:32]


def safe_file(root, name):
    require(not root.is_symlink() and root.is_dir(), 'Invalid build root')
    src = root
    for part in name.split('/'):
        require(part and part not in {'.', '..'} and '\\' not in part, 'Invalid path')
        src = src / part
        require(not src.is_symlink(), 'Unexpected symlink')
    require(src.is_file() and src.stat().st_size <= 25 * 1024 * 1024, 'Incomplete build')
    return src.read_bytes()


def verify(reference, original, assets, built_wrapper, manifest):
    original_paths = reference['assets']
    require(len(original_paths) == 949 and not any(p.startswith('/'+NAMESPACE) for p in original_paths),
            'Wrong reference for this overlay')
    for path, want in original_paths.items():
        raw = safe_file(original, path[1:])
        require(digest(path, raw) == want, 'Wrong original: '+path)
    for name in ('_headers', '_redirects'):
        raw = safe_file(original, name)
        require(sha256(raw).hexdigest() == reference['controls'][name], 'Wrong routing controls')
    new_entry = manifest['next']['entry']
    new_css = manifest['next']['css']
    require(bool(re.fullmatch('/'+NAMESPACE+r'workspace-[A-Za-z0-9_-]+\.js', new_entry)), 'Wrong JS entry')
    require(bool(re.fullmatch('/'+NAMESPACE+r'workspace-[A-Za-z0-9_-]+\.css', new_css)), 'Wrong stylesheet')
    require(not built_wrapper.is_symlink() and built_wrapper.is_file(), 'Invalid generated shell')
    shell = built_wrapper.read_bytes()
    require(sha256(shell).hexdigest() == manifest['previewShellSHA256'], 'Wrong built shell')
    overlay = {}
    for item in manifest['newAssetsOnly']:
        path = item['path']
        require(re.fullmatch(NAMESPACE+r'[A-Za-z0-9_.-]+\.(?:js|mjs|css|woff2|svg|png|webp)',path)
                and isinstance(item['sha256'],str) and HEX_64.fullmatch(item['sha256'])
                and '/'+path not in overlay and '/'+path not in original_paths, 'Wrong generated asset')
        content = safe_file(assets, path)
        require(len(content)==item['bytes'] and sha256(content).hexdigest()==item['sha256'],
                'Asset differs: '+path)
        overlay['/'+path] = digest(path, content)
    require(new_entry in overlay and new_css in overlay and 10 <= len(overlay) <= 35, 'Unexpected asset inventory')
    for path in WRAPPERS:
        old = safe_file(original, path[1:])
        require(sha256(old).hexdigest() == SHELL_SHA and old.count(OLD_ENTRY.encode()) == 1
                and old.count(OLD_CSS.encode()) == 1, 'Unexpected published wrapper')
        expected = old.replace(OLD_ENTRY.encode(), new_entry.encode()).replace(OLD_CSS.encode(), new_css.encode())
        require(expected == shell, 'Wrapper has changed beyond the two workspace references')
        overlay[path] = digest(path, shell)
    return overlay


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path)
    parser.add_argument('original', type=Path)
    parser.add_argument('assets', type=Path)
    parser.add_argument('built_wrapper', type=Path)
    parser.add_argument('manifest', type=Path)
    a = parser.parse_args()
    try:
        overlay = verify(json.loads(a.reference.read_text()), a.original, a.assets, a.built_wrapper,
                         json.loads(a.manifest.read_text()))
    except (ValueError, KeyError, TypeError, OSError) as exc:
        print('Overlay rejected: '+str(exc), file=sys.stderr)
        return 1
    print(json.dumps(overlay, indent=2, sort_keys=True))
    return 0


if __name__ == '__main__':
    sys.exit(main())
