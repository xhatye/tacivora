#!/usr/bin/env python3
"""Read-only check of compressed Pages upload payloads against a pinned path overlay."""

import argparse
import base64
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys
import zlib

from blake3 import blake3


MIB = 1024 * 1024
MAX_BLOB = 25 * MIB
MAX_ASSETS = 20_000
KEY = re.compile(r"[0-9a-f]{32}")
SHA = re.compile(r"[0-9a-f]{64}")
CONTENT_TYPES = {
    ".html": {"text/html"},
    ".js": {"text/javascript", "application/javascript"},
    ".mjs": {"text/javascript", "application/javascript"},
    ".css": {"text/css"},
    ".svg": {"image/svg+xml"},
    ".png": {"image/png"},
    ".webp": {"image/webp"},
    ".woff2": {"font/woff2"},
}


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate JSON key")
        result[key] = value
    return result


def read_json(path, limit=8 * MIB):
    require(path.is_file() and not path.is_symlink(), "invalid JSON input")
    with path.open("rb") as stream:
        raw = stream.read(limit + 1)
    require(len(raw) <= limit, "oversized JSON")
    return json.loads(raw, object_pairs_hook=no_duplicates)


def asset_table(assets):
    require(isinstance(assets, dict) and 0 < len(assets) <= MAX_ASSETS, "invalid manifest")
    for path, digest in assets.items():
        require(path.startswith("/") and "\\" not in path and
                all(x not in {"", ".", ".."} for x in path[1:].split("/")) and
                isinstance(digest, str) and KEY.fullmatch(digest),
                "invalid path or Cloudflare key")
    return assets


def exact_decompress(file, expected_size):
    require(file.is_file() and not file.is_symlink(), "missing or symlinked compressed payload")
    with file.open("rb") as stream:
        zipped = stream.read(MAX_BLOB + 1024 * 64)
    dec = zlib.decompressobj(16 + zlib.MAX_WBITS)
    data = dec.decompress(zipped, expected_size + 1)
    require(len(data) == expected_size and dec.eof and not dec.unused_data and not dec.unconsumed_tail,
            "invalid gzip member or decoded byte count")
    return zipped, data


def verify(prior, overlay, transport, allow_changed):
    """Overlay includes all modified, new, and any no-op paths; deletes are unsupported."""
    require(not transport.is_symlink() and transport.is_dir(), "invalid transport directory")
    changed = {path: digest for path, digest in overlay.items() if prior.get(path) != digest}
    replacements = set(prior) & set(changed)
    require(replacements == allow_changed, "unexpected overwritten or missing replacement paths")
    expected = {}
    for path, digest in changed.items():
        suffix = PurePosixPath(path).suffix
        require(suffix in CONTENT_TYPES, f"unexpected asset type at {path}")
        require(expected.get(digest, suffix) == suffix, "different extensions for one content key")
        expected[digest] = suffix
    records = read_json(transport / "manifest.json")
    require(isinstance(records, list) and 0 < len(records) <= MAX_ASSETS, "invalid payload manifest")
    keys = set()
    indices = set()
    for entry in records:
        require(isinstance(entry, dict) and set(entry) == {"i", "key", "sha256", "bytes", "gzipBytes", "contentType"},
                "malformed transport entry")
        i, key, sha, n, gz, ct = [entry[k] for k in ("i", "key", "sha256", "bytes", "gzipBytes", "contentType")]
        require(type(i) is int and i >= 0 and i not in indices, "invalid or duplicate payload index")
        require(isinstance(key, str) and key in expected and key not in keys, "extra or duplicate transport key")
        require(isinstance(sha, str) and SHA.fullmatch(sha), "invalid SHA-256 pin")
        require(type(n) is int and 0 <= n <= MAX_BLOB and type(gz) is int and gz > 0, "invalid payload size")
        require(isinstance(ct, str) and ct.split(";", 1)[0].strip().lower() in CONTENT_TYPES[expected[key]],
                "wrong payload media type")
        compressed, decoded = exact_decompress(transport / str(i), n)
        require(len(compressed) == gz and hashlib.sha256(decoded).hexdigest() == sha, "wrong decoded payload SHA-256")
        calculated = blake3(base64.b64encode(decoded) + expected[key][1:].encode()).hexdigest()[:32]
        require(key == calculated, "wrong Cloudflare asset key")
        keys.add(key)
        indices.add(i)
    omissions = [p for p, k in changed.items() if k not in keys]
    require(not omissions, "transport omitted required paths: " + ", ".join(sorted(omissions)))
    require({p.name for p in transport.iterdir()} == {"manifest.json", *(str(i) for i in indices)},
            "extraneous transport files")
    return len(changed), len(expected), len(set(prior) | set(overlay))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prior", type=Path, required=True, help="Prior Pages asset table or Pages reference JSON")
    parser.add_argument("--prior-overlay", type=Path, help="Additional pinned prior overlay (r3, for example)")
    parser.add_argument("--overlay", type=Path, required=True, help="Exact planned overlay path-to-key JSON")
    parser.add_argument("--transport", type=Path, required=True)
    parser.add_argument("--replace", action="append", default=[], help="Each expected overwritten path; repeat option")
    args = parser.parse_args()
    try:
        prior = read_json(args.prior)
        prior = asset_table(prior.get("assets", prior))
        if args.prior_overlay:
            prior.update(asset_table(read_json(args.prior_overlay)))
        overlay = asset_table(read_json(args.overlay))
        paths, keys, total = verify(prior, overlay, args.transport, set(args.replace))
    except (ValueError, KeyError, TypeError, OSError, zlib.error, AttributeError) as err:
        print(f"Invalid upload; do not promote: {err}", file=sys.stderr)
        return 1
    print(f"Upload preflight: {paths} changed paths, {keys} complete unique payloads, {total} final paths.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
