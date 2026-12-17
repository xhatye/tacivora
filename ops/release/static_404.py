"""Reconstruct the archived static 404 from two Git inputs, not from React.

Pass raw Git blob bytes, not a local checkout subject to EOL conversion.
No fetch, publishing, or private release snapshot is required.
"""

from base64 import b64encode
from hashlib import sha256

from blake3 import blake3

ORIGINAL = "5498aba09e1008ee4d09e97e09770b649f66567d:site-baseline/404.html"
SHARED = "bd4b91ef8ac4b634a73a389f78a3b9a8f62201a7:cloudflare-published/6e22ea24/site/decouvrir/index.html"


def recover_static_404(original: bytes, shared: bytes) -> bytes:
    """Keep 404-specific title, metadata, styles and body; refresh shared head."""
    if sha256(original).hexdigest() != "c96efeda9bf17c887d717d66a949f514ffa0d9ad56aba4e90987d6953bb3efdc":
        raise ValueError(f"Unexpected bytes in {ORIGINAL}")
    if sha256(shared).hexdigest() != "a0cbaa5d8305b29a3501401b98b1444375bb5e360e7d51bd92d286287e85ec69":
        raise ValueError(f"Unexpected bytes in {SHARED}")

    def section(data, start, end):
        offset = data.index(start)
        return data[offset:data.index(end, offset)]

    description = b'<meta name="description"'
    page = b"".join((
        shared[:shared.index(b"<title>")],
        section(original, b"<title>", b"</title>"),
        section(shared, b"</title>", description),
        section(original, description, b"</head>"),
        # The 404 doesn't use the marketing pages' public-theme.css.
        section(shared, b'<link rel="icon"', b'<link rel="stylesheet" href="/public-theme.css'),
        section(shared, b'<script type="module" src="/gdpr-privacy.js', b"</head>"),
        original[original.index(b"</head>"):],
    ))
    if blake3(b64encode(page) + b"html").hexdigest()[:32] != "b889000156da9e2fe19884be8dcfe638":
        raise ValueError("Unexpected 404.html Pages hash")
    return page
