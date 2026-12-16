#!/usr/bin/env python3
"""Compose and verify the exact Pages r2 release. Never uploads anything."""

import argparse
from pathlib import Path
import shutil
import sys

from check_pages import compare, load_reference, pages_hash

R1 = "assets/tacivora-workspace-20261216-r1/"
R2 = "assets/tacivora-workspace-20261216-r2/"
WRAPPERS = {"_workspace.html", "espace/index.html", "_demo-vat-dec16.html"}


def input_file(root, relative):
    if root.is_symlink() or not root.is_dir():
        raise ValueError(f"Expected real input directory: {root}")
    path = root.joinpath(relative)
    if any(x.is_symlink() for x in (path, *path.parents) if x != root and root in x.parents):
        raise ValueError(f"Unexpected symlink: {relative}")
    if not path.is_file():
        raise ValueError(f"Missing input: {relative}")
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--original", type=Path, required=True)
    parser.add_argument("--r1", type=Path, required=True, help="Verified prior workspace asset root")
    parser.add_argument("--r2", type=Path, required=True, help="Rebuilt workspace asset root")
    parser.add_argument("--landing-script", type=Path, required=True)
    parser.add_argument("--r2-shell", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True, help="New build directory, must not exist")
    args = parser.parse_args()
    here = Path(__file__).parent
    try:
        assets, controls = load_reference(here / "pages-baseline.json")
        args.output.mkdir()
        for path, expected in assets.items():
            relative = path[1:]
            if relative == "landing-tour.js":
                source = args.landing_script
            elif relative in WRAPPERS:
                source = args.r2_shell
            elif relative.startswith(R1):
                source = input_file(args.r1, relative)
            elif relative.startswith(R2):
                source = input_file(args.r2, relative)
            else:
                source = input_file(args.original, relative)
            target = args.output.joinpath(relative)
            if source.is_symlink() or not source.is_file():
                raise ValueError(f"Invalid source for {path}")
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
            if pages_hash(target) != expected:
                raise ValueError(f"Wrong input bytes for {path}")
        for name in controls:
            shutil.copyfile(here / ("pages-" + name[1:] + ".txt"), args.output / name)
        problems = compare(args.output, assets, controls)
        if problems:
            raise ValueError(problems[0])
    except (ValueError, OSError, KeyError, TypeError) as error:
        print(f"Unusable Pages candidate; do not upload: {error}", file=sys.stderr)
        return 1
    print(f"Ready for review: {len(assets)} assets and the routing controls match.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
