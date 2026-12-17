"""Reproduce the two inert legacy shells, NOT the active /demo or /invitation routes."""

import base64
import hashlib
from pathlib import Path

from blake3 import blake3

# These public Git snapshots gained a pack-redirect preamble after the static
# copies were made. Their earlier shells do not contain that single head script.
SNAPSHOT = Path("cloudflare-published/6e22ea24/site")
SHELLS = {
    "demo/index.html": (
        "_workspace/index.html",
        "ac3dbb6f911b763d614d0a426f8d87bcc647d2c6c229c598c91ab16b16c0c8c7",
        "75150a0a3c9ec75cbfc76d964d11c24c",
    ),
    "invitation/index.html": (
        "connexion/index.html",
        "c07bd0b3acb924bd2f0534e5c6a3892ff0da97660bf1df8df20b35c3446e727c",
        "745d8424847f39474dd67c505d2b9fc6",
    ),
}


def recover_legacy_wrappers(checkout: Path) -> dict[str, bytes]:
    """Return only exact pinned Pages files. No output, network or deployment."""
    if checkout.is_symlink() or not checkout.is_dir():
        raise ValueError("Expected a real snapshot checkout")
    result = {}
    for target, (filename, src_sha, pages_hash) in SHELLS.items():
        path = checkout
        for part in (SNAPSHOT / filename).parts:
            path = path / part
            if path.is_symlink():
                raise ValueError(f"Refusing snapshot symlink: {path}")
        if not path.is_file():
            raise ValueError(f"Missing snapshot: {filename}")
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != src_sha:
            raise ValueError(f"Unexpected snapshot bytes: {filename}")
        prefix, _, head = data.partition(b"<head><script>")
        script, _, tail = head.partition(b"</script>")
        if b"offre-pack" not in script or not tail.startswith(b"<meta charset="):
            raise ValueError(f"Expected pack redirect in {filename}")
        shell = prefix + b"<head>" + tail
        if blake3(base64.b64encode(shell) + b"html").hexdigest()[:32] != pages_hash:
            raise ValueError(f"Pages hash mismatch: {target}")
        result[target] = shell
    return result
