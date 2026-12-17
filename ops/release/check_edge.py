#!/usr/bin/env python3
"""Verify an independently built Supabase v78 upload without network access."""

import argparse
import hashlib
from pathlib import Path
import sys

EXPECTED = {
    "app.mjs": "db3e96b60fe4789d5fd4fc2f8cbaff75da7fbb61a5240ac9205f6ada881703d7",
    "index.ts": "f0f48f882b7885410f1f43f9579d83b13480fe78e68931719423a42b93830099",
    "deno.json": "18c48866d25e5aac101e54f3784498cce3a42ca7cb99a93edb4e9432703b9b05",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("function_dir", type=Path)
    args = parser.parse_args()
    root = args.function_dir
    if root.is_symlink() or not root.is_dir():
        print("Edge parity failed: candidate must be a real directory.", file=sys.stderr)
        return 1
    if set(p.name for p in root.iterdir()) != EXPECTED.keys():
        print("Edge parity failed: missing or unexpected inputs.", file=sys.stderr)
        return 1
    for name, digest in EXPECTED.items():
        path = root / name
        if path.is_symlink() or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            print(f"Edge parity failed: {name} does not match.", file=sys.stderr)
            return 1
    print("Edge parity: all three upload inputs match production v78.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
