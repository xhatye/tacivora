#!/usr/bin/env python3
"""Materialize published historical bytes from a pinned, public Git commit."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile

from check_pages import load_reference, pages_hash, unique_object
from static_404 import ORIGINAL, SHARED, recover_static_404

COMMIT = "5498aba09e1008ee4d09e97e09770b649f66567d"
HEX = re.compile(r"[0-9a-f]{40}")


def git(repo, *args):
    return subprocess.check_output(
        ["git", "-C", str(repo), "--no-replace-objects", *args],
        stderr=subprocess.PIPE, timeout=120
    )


def restore(repo, manifest, reference, output):
    if output.exists() or output.is_symlink() or not output.parent.is_dir():
        raise ValueError("Expected a new output directory")
    assets, _ = load_reference(reference)
    data = json.loads(manifest.read_text(), object_pairs_hook=unique_object)
    specs = data["assets"]
    if not isinstance(specs, dict) or len(specs) != 159 or data["count"] != len(specs):
        raise ValueError("Unexpected public inventory")
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp) / "checked"
        stage.mkdir()
        count = 0
        for path, spec in sorted(specs.items()):
            if path not in assets or spec["pages_hash"] != assets[path]:
                raise ValueError(f"Unmatched Pages path: {path}")
            if spec["commit"] != COMMIT or spec["path"] != "site-baseline" + path:
                raise ValueError(f"Invalid source path: {path}")
            oid = spec["git_blob"]
            if not isinstance(oid, str) or not HEX.fullmatch(oid):
                raise ValueError(f"Invalid Git object: {path}")
            if git(repo, "rev-parse", "--verify", f"{COMMIT}:{spec['path']}").decode().strip() != oid:
                raise ValueError(f"Wrong Git object for {path}")
            size = int(git(repo, "cat-file", "-s", oid))
            if size != spec["bytes"] or not 0 <= size <= 25 * 1024 * 1024:
                raise ValueError(f"Wrong object size for {path}")
            raw = git(repo, "cat-file", "blob", oid)
            if len(raw) != size or hashlib.sha256(raw).hexdigest() != spec["sha256"]:
                raise ValueError(f"Wrong asset bytes for {path}")
            target = stage / path[1:]
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
            if pages_hash(target) != assets[path]:
                raise ValueError(f"Cloudflare hash mismatch for {path}")
            count += size
        if count != data["bytes"]:
            raise ValueError("Unexpected output size")
        original, shared = (git(repo, "cat-file", "blob", ref) for ref in (ORIGINAL, SHARED))
        page = stage / "404.html"
        page.write_bytes(recover_static_404(original, shared))
        if pages_hash(page) != assets["/404.html"]:
            raise ValueError("Cloudflare hash mismatch for /404.html")
        if output.exists() or output.is_symlink():
            raise ValueError("Output already exists")
        stage.rename(output)
    print(f"Verified {len(specs)} pinned historical assets and static 404.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    here = Path(__file__).parent
    restore(args.repo, here / "git-assets.json", here / "pages-baseline.json", args.output)


if __name__ == "__main__":
    main()
