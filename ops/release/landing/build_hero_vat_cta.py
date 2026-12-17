#!/usr/bin/env python3
"""Add the guided VAT demo CTA to the exact approved first-paint homepage."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re

BASE_SHA256 = "13076e10dabb8e4583a0d86710a1bce86595434bbef9a6b4e3d1bccd5f029580"
CTA_HREF = "/demo/?parcours=tva"
CTA_LABEL = "Reprendre un dossier TVA · 90 s"
CTA_CLASS = "pv-hero-vat-link"
LINK = f'<a class="{CTA_CLASS}" href="{CTA_HREF}">{CTA_LABEL}</a>'
ORIGINAL_ACTIONS = '<div class="pv-actions">'
STATIC_ACTIONS = '<div class="pv-actions" data-static-vat-cta>'
# Insert after the primary hero link, before the original booking link.
MAIN_HERO_ANCHOR = re.compile(
    r'(<div class="pv-actions"><a class="pv-btn pv-white" href="/demo">'
    r'Ouvrir la démo <svg\b[^<]*>.*?</svg></a>)'
    r'(?=<a class="pv-hero-guide" data-business-booking href="/pilote#preparer">'
    r'Demander un échange de 20 min</a>)',
)
STYLE = """<style id="landing-guided-vat-cta">
.pv-home.pv-site .pv-hero .pv-hero-vat-link {
  display:inline-flex;align-items:center;min-height:44px;max-width:100%;
  color:#e7eefb;font-size:14px;font-weight:560;line-height:1.35;
  text-decoration:underline;text-underline-offset:.28em;text-decoration-color:#94a3b8;
}
.pv-home.pv-site .pv-hero .pv-hero-vat-link:hover {
  color:#fff;text-decoration-color:currentColor;
}
.pv-home.pv-site .pv-hero .pv-hero-vat-link:focus-visible {
  outline:2px solid #c4dafe;outline-offset:3px;
}
@media (max-width:800px) {
  .pv-home.pv-site .pv-hero .pv-hero-vat-link {font-size:13px}
}
</style>
"""
# The pre-rendered anchor works without JavaScript. The already-installed
# first-copy observer performs this same narrow insertion after a React remount.
SYNC_ANCHOR = "    const guide=hero.querySelector('.pv-hero-guide');\n"
SYNC = f"""    const heroActions=hero.querySelector(':scope > .pv-actions');
    const heroDemo=heroActions?.querySelector(':scope > a.pv-btn.pv-white[href="/demo"]');
    if(heroDemo&&!heroActions.hasAttribute('data-static-vat-cta')&&!heroActions.querySelector(':scope > .{CTA_CLASS}')){{
      const vatDemo=document.createElement('a');
      vatDemo.className='{CTA_CLASS}';
      vatDemo.href='{CTA_HREF}';
      vatDemo.textContent='{CTA_LABEL}';
      heroDemo.after(vatDemo);
    }}
"""


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Unexpected homepage source marker: {old[:80]}")
    return text.replace(old, new, 1)


def static_action(original_hero_anchor):
    return replace_once(original_hero_anchor, ORIGINAL_ACTIONS, STATIC_ACTIONS) + LINK


def build(base_html: Path, output_html: Path):
    original = base_html.read_bytes()
    if base_html.is_symlink() or sha256(original).hexdigest() != BASE_SHA256:
        raise ValueError("The homepage must match the pinned approved R15 release")
    if output_html.exists() or output_html.is_symlink():
        raise ValueError("Refusing to overwrite an existing homepage")
    before = original.decode("utf-8")
    page, count = MAIN_HERO_ANCHOR.subn(lambda m: static_action(m.group(1)), before)
    if count != 1:
        raise ValueError("Expected exactly one primary hero action")
    page = replace_once(page, "</head>", STYLE + "</head>")
    page = replace_once(page, SYNC_ANCHOR, SYNC + SYNC_ANCHOR)
    # This release touches only one href and its style/remount counterparts.
    assert page.count(LINK) == page.count(STYLE) == page.count(SYNC) == 1
    assert replace_once(page.replace(LINK, "").replace(STYLE, "").replace(SYNC, ""), STATIC_ACTIONS, ORIGINAL_ACTIONS) == before
    result = page.encode("utf-8")
    with output_html.open("xb") as file:
        file.write(result)
    print(f"{sha256(result).hexdigest()}  {output_html}")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("base_html", type=Path)
    parser.add_argument("output_html", type=Path)
    args = parser.parse_args()
    build(args.base_html, args.output_html)
