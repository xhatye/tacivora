#!/usr/bin/env python3
"""Compare a build directory with a pinned Cloudflare Pages release manifest."""

import argparse
import base64
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys

from blake3 import blake3


CONTROL_FILES = {"_headers", "_redirects"}
HEX_32 = re.compile(r"[0-9a-f]{32}")
HEX_64 = re.compile(r"[0-9a-f]{64}")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate manifest key: {key}")
        result[key] = value
    return result


def load_reference(path):
    with path.open(encoding="utf-8") as source:
        reference = json.load(source, object_pairs_hook=unique_object)
    assets = reference["assets"]
    controls = reference["controls"]
    if not isinstance(assets, dict) or not assets:
        raise ValueError("expected a nonempty asset manifest")
    if type(reference["asset_count"]) is not int or reference["asset_count"] != len(assets):
        raise ValueError("asset_count does not agree with the manifest")
    for name, digest in assets.items():
        if (not name.startswith("/") or name != "/" + PurePosixPath(name[1:]).as_posix()
                or any(part in {"", ".", ".."} for part in name[1:].split("/"))
                or (any(part.startswith(".") for part in name[1:].split("/"))
                    and name != "/.vite/manifest.json")
                or "\\" in name or not isinstance(digest, str) or not HEX_32.fullmatch(digest)
                or name[1:] in CONTROL_FILES):
            raise ValueError(f"invalid asset manifest entry: {name}")
    if not isinstance(controls, dict) or set(controls) != CONTROL_FILES:
        raise ValueError("both Pages control files must be pinned")
    if any(not isinstance(digest, str) or not HEX_64.fullmatch(digest) for digest in controls.values()):
        raise ValueError("invalid Pages control-file digest")
    return assets, controls


def pages_hash(path):
    # Wrangler hashes base64 asset bytes followed by the filename extension, without its dot.
    extension = path.suffix[1:]
    return blake3(base64.b64encode(path.read_bytes()) + extension.encode("utf-8")).hexdigest()[:32]


def compare(root, assets, controls):
    if root.is_symlink() or not root.is_dir():
        raise ValueError("candidate must be a real directory")
    actual = {}
    seen_controls = {}
    problems = []
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root)
        if path.is_symlink():
            problems.append(f"symlink not allowed: {rel}")
            continue
        if path.is_dir():
            continue
        if not path.is_file():
            problems.append(f"not a regular file: {rel}")
            continue
        name = rel.as_posix()
        if name in controls:
            seen_controls[name] = hashlib.sha256(path.read_bytes()).hexdigest()
        else:
            actual["/" + name] = pages_hash(path)
    for label, expected, observed in [("asset", assets, actual), ("control", controls, seen_controls)]:
        for name in sorted(expected.keys() - observed.keys()):
            problems.append(f"missing {label}: {name}")
        for name in sorted(observed.keys() - expected.keys()):
            problems.append(f"unexpected {label}: {name}")
        for name in sorted(expected.keys() & observed.keys()):
            if expected[name] != observed[name]:
                problems.append(f"modified {label}: {name}")
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("reference", type=Path)
    args = parser.parse_args()
    try:
        assets, controls = load_reference(args.reference)
        problems = compare(args.candidate, assets, controls)
    except (KeyError, ValueError, TypeError, OSError) as error:
        print(f"Pages parity check failed: {error}", file=sys.stderr)
        return 1
    if problems:
        for problem in problems[:40]:
            print(problem, file=sys.stderr)
        print(f"Pages parity failed: {len(problems)} discrepancy/discrepancies.", file=sys.stderr)
        return 1
    print(f"Pages parity: {len(assets)} assets and {len(controls)} control files match.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
