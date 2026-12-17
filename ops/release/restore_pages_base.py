#!/usr/bin/env python3
"""Verify and restore a pinned private Pages base into a new local directory."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import tarfile
import tempfile
import zlib

from check_pages import HEX_64, compare, load_reference, unique_object


MIB = 1024 * 1024
MAX_COMPRESSED = 20 * MIB
MAX_TAR = 40 * MIB
MAX_MEMBER = 25 * MIB
MAX_TOTAL = 256 * MIB
MAX_FILES = 1024
MAX_PARTS = 8
PART_NAME = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}\.tar\.gz")
SAFE_PATH = re.compile(r"[a-zA-Z0-9_./-]{1,255}")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def no_links(path):
    require(not any(p.is_symlink() for p in (path, *path.parents)), "symlink in path")


def pinned_bytes(path, digest, limit):
    require(isinstance(digest, str) and HEX_64.fullmatch(digest), "invalid SHA-256 pin")
    no_links(path)
    require(path.is_file() and path.stat().st_nlink == 1, "expected regular, unlinked file")
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    require(0 < len(data) <= limit, "input outside size limit")
    require(hashlib.sha256(data).hexdigest() == digest, "SHA-256 mismatch")
    return data


def pinned_inputs(parts_dir, reference, lock_path, lock_sha256):
    lock = json.loads(pinned_bytes(lock_path, lock_sha256, 16384), object_pairs_hook=unique_object)
    require(isinstance(lock, dict) and set(lock) == {"version", "parts", "reference_sha256"}
            and type(lock["version"]) is int and lock["version"] == 1, "bad archive lock")
    manifest = pinned_bytes(reference, lock["reference_sha256"], MIB)
    pins = lock["parts"]
    require(isinstance(pins, dict) and 1 <= len(pins) <= MAX_PARTS
            and all(PART_NAME.fullmatch(name) for name in pins), "invalid part list")
    no_links(parts_dir)
    require(parts_dir.is_dir() and {p.name for p in parts_dir.iterdir()} == set(pins),
            "missing or unexpected archive parts")
    # Keep verified snapshots, not paths that can be swapped before decompression.
    parts = [pinned_bytes(parts_dir / name, digest, MAX_COMPRESSED) for name, digest in pins.items()]
    return manifest, parts


def members(data):
    # Only one gzip stream, one plain ustar archive, no extension records or metadata.
    decoder = zlib.decompressobj(16 + zlib.MAX_WBITS)
    try:
        tar = decoder.decompress(data, MAX_TAR + 1)
    except zlib.error as exc:
        raise ValueError("invalid gzip stream") from exc
    require(len(tar) <= MAX_TAR and decoder.eof and not decoder.unused_data
            and len(tar) % 512 == 0, "oversized, truncated or concatenated archive")
    offset = 0
    while offset + 1024 <= len(tar):
        header = tar[offset:offset + 512]
        if header == bytes(512):
            require(not any(tar[offset:]), "unexpected trailing data")
            return
        require(header[257:265] == b"ustar\x0000", "expected a plain ustar header")
        try:
            entry = tarfile.TarInfo.frombuf(header, encoding="ascii", errors="strict")
        except tarfile.HeaderError as exc:
            raise ValueError("invalid tar header") from exc
        require(entry.type in (tarfile.REGTYPE, tarfile.AREGTYPE) and not entry.linkname,
                "only regular files are allowed")
        require(0 <= entry.size <= MAX_MEMBER, "invalid member size")
        start = offset + 512
        end = start + entry.size
        offset = (end + 511) // 512 * 512
        require(offset <= len(tar) and not any(tar[end:offset]), "truncated member or bad padding")
        yield entry.name.removeprefix("./"), memoryview(tar)[start:end]
    raise ValueError("missing tar end marker")


def restore(parts_dir, reference, lock_path, lock_sha256, output):
    no_links(output)
    require(output.parent.is_dir() and not output.exists(), "expected a new output directory")
    manifest, parts = pinned_inputs(parts_dir, reference, lock_path, lock_sha256)
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        # The input manifest and the output tree never share a namespace.
        ref = Path(temp) / "reference.json"
        ref.write_bytes(manifest)
        assets, controls = load_reference(ref)
        allowed = {name[1:] for name in assets} | set(controls)
        require(len(allowed) <= MAX_FILES and all(SAFE_PATH.fullmatch(p) for p in allowed)
                and len({p.casefold() for p in allowed}) == len(allowed), "invalid inventory")
        stage = Path(temp) / "verified"
        stage.mkdir(mode=0o700)
        seen = set()
        total = 0
        for data in parts:
            count = len(seen)
            for name, body in members(data):
                require(name in allowed and name not in seen, "unexpected or duplicate member")
                total += len(body)
                require(total <= MAX_TOTAL, "combined size limit exceeded")
                seen.add(name)
                target = stage / name
                target.parent.mkdir(parents=True, exist_ok=True)
                with target.open("xb") as stream:
                    stream.write(body)
            require(len(seen) > count, "empty archive part")
        require(seen == allowed, "incomplete archive")
        require(not compare(stage, assets, controls), "asset or routing control mismatch")
        no_links(output)
        require(not output.exists(), "output already exists")
        stage.rename(output)
    return len(assets), len(controls)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parts", type=Path, required=True, help="Directory holding only pinned parts")
    parser.add_argument("--reference", type=Path, required=True, help="Original Pages reference JSON")
    parser.add_argument("--lock", type=Path, required=True, help="Private SHA-256 lock JSON")
    parser.add_argument("--lock-sha256", required=True, help="Independent trusted SHA-256 of lock")
    parser.add_argument("--output", type=Path, required=True, help="New directory under private scratch")
    args = parser.parse_args()
    try:
        n, c = restore(args.parts, args.reference, args.lock, args.lock_sha256, args.output)
    except (ValueError, KeyError, TypeError, OSError, RecursionError):
        print("Private Pages restoration failed; do not publish.", file=sys.stderr)
        return 1
    print(f"Verified base: {n} assets and {c} controls. No upload performed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
