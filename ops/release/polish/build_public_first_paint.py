#!/usr/bin/env python3
"""Build a narrow static public-site overlay from the pinned live marketing files."""
import argparse
from hashlib import sha256
from pathlib import Path
import re

# The settled public hero comes from business-audit, while React's current
# mount and the intermediate landing-steps module briefly show different copy.
HERO_TITLE = "Quand un collaborateur part, ses dossiers restent sous contrôle."
HERO_COPY = ("Tacivora aide votre cabinet à documenter les consignes de chaque client, à les faire relire, "
             "puis à suivre la reprise, portefeuille TVA compris.")
HERO_LABEL = "POUR LES CABINETS COMPTABLES"

OLD_PR = '/gdpr-privacy.js?v=439f57bd1b'
NEW_PR = '/privacy-links-public-20261217.js'
NEW_IMG = '/visuels-early-20261217.js'
TEXT_LINK = '<a class="public-privacy-link" href="/confidentialite#protection-des-donnees">Protection des données</a>'
BADGE = re.compile(r'<a class="privacy-mark"[^>]*><span class="privacy-mark-ring"[^>]*>.*?</a>', re.S)
INPUT_SHA256 = {
    'index.html': '33ad3b4b14ea790be6bdaef237a17ec2b9f3e5ceb83fbaf29e42ccfbea6adeb5',
    'securite.html': 'a3653cb3e2ae599afeec853db42b98660e3eaa81e7662c525aee2dfb1314abb4',
    'gdpr-privacy.js': 'b079d314c0c0f0aaefcc9b37b6637722f8eb67ae870c9c7bc496ddfc1ab1e2c5',
    'visuels.js': '8ee135280af86f29d942090a0977d130ae921057e750c369c1d1e60ebe246232',
}
SHELL = '''<style id="public-privacy-link-style">
:is(.pv-footer-bottom,.tv-footer-bottom,.security-privacy-heading) > .public-privacy-link {
  min-height:24px;
  max-width:100%;
  color:inherit;
  text-decoration:underline;
  text-underline-offset:.2em;
}
.public-privacy-link:focus-visible {
  outline:2px solid currentColor;
  outline-offset:3px;
}
@media (max-width:600px) {
  .security-privacy-heading:has(> .public-privacy-link) { flex-wrap:wrap; gap:.75rem; }
}
</style>'''

FIRST = '''<script id="landing-first-copy">
(()=>{
  const titleText="Quand un collaborateur part, ses dossiers restent sous contrôle.";
  const copyText="Tacivora aide votre cabinet à documenter les consignes de chaque client, à les faire relire, puis à suivre la reprise, portefeuille TVA compris.";
  function sync(){
    const hero=document.querySelector('.pv-home .pv-hero-copy');
    const title=hero?.querySelector('#pv-hero-title');
    if(!title)return;
    if(title.textContent!==titleText)title.textContent=titleText;
    const labels=hero.querySelectorAll(':scope > .hi-hero-label');
    if(!labels.length){
      const label=document.createElement('span');
      label.className='hi-hero-label';
      label.textContent='POUR LES CABINETS COMPTABLES';
      title.before(label);
    }else{
      for(const duplicate of [...labels].slice(1))duplicate.remove();
    }
    const copy=hero.querySelector('p');
    if(copy&&copy.textContent!==copyText)copy.textContent=copyText;
    const guide=hero.querySelector('.pv-hero-guide');
    if(guide&&(!guide.hasAttribute('data-business-booking')||guide.getAttribute('href')==='#fonctionnement')){
      guide.setAttribute('data-business-booking','');
      guide.href='/pilote#preparer';
      guide.textContent='Demander un échange de 20 min';
    }
  }
  // React remounts prerendered public HTML. Observe its single root so that
  // restored landing copy appears in that same frame, not after nested scripts.
  const attach=()=>{
    const root=document.getElementById('root');
    if(!root)return false;
    new MutationObserver(records=>{
      if(records.some(r=>r.target.closest?.('.pv-hero-copy')||
        [...r.addedNodes].some(node=>node.matches?.('.pv-hero-copy')||node.querySelector?.('.pv-hero-copy'))))sync();
    }).observe(root,{childList:true,characterData:true,subtree:true});
    sync();
    return true;
  };
  if(!attach()){
    const start=new MutationObserver(()=>{if(attach())start.disconnect()});
    start.observe(document.documentElement,{childList:true,subtree:true});
  }
})();
</script>'''

def exact(text, a, b):
    if text.count(a) != 1:
        raise ValueError(f"release input drift ({a[:72]})")
    return text.replace(a, b, 1)

def replace_one(pattern, source, replacement):
    new, count = re.subn(pattern, replacement, source, flags=re.S)
    if count != 1:
        raise ValueError(f"unexpected markup ({pattern[:72]})")
    return new

def read(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"need a regular archived release file: {path.name}")
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != INPUT_SHA256[path.name]:
        raise ValueError(f"wrong live release file: {path.name}")
    return raw.decode("utf-8")

def build(base, output):
    tags = {}
    security_view = None
    for name in ('index.html', 'securite.html'):
        src = read(base / name)
        out, count = BADGE.subn(TEXT_LINK, src)
        if count != (1 if name == 'index.html' else 2):
            raise ValueError(f"unexpected RGPD badge inventory in {name}: {count}")
        out = exact(out, OLD_PR, NEW_PR)
        out = exact(out, '</head>', SHELL + '\n</head>')
        if name == 'securite.html':
            # Use the exact already published security wording. The older shared
            # privacy payload is not the final business-audit version.
            out = exact(out, '<main data-privacy-revision="4" class="ac-public security-page">',
                        '<main data-privacy-revision="4" class="ac-public security-page" data-business-page>')
            security_view = re.search(r'<main data-privacy-revision="4" class="ac-public security-page" data-business-page>.*?</main>', out, re.S)
            if security_view is None:
                raise ValueError("published security page shape drift")
        if name == 'index.html':
            # Seed the released copy in actual HTML as well as after React updates.
            hero = re.search(r'<div class="pv-hero-copy">.*?<div class="pv-actions">', out, re.S)
            if hero is None:
                raise ValueError("old landing hero shape drift")
            original = hero.group(0)
            start = '<h1 id="pv-hero-title">'
            fixed = replace_one(start + '.*?</h1>', original,
                                '<span class="hi-hero-label">' + HERO_LABEL + '</span>' +
                                start + HERO_TITLE + '</h1>')
            fixed = replace_one(r'<p(?: [^>]*)?>.*?</p>', fixed, '<p>' + HERO_COPY + '</p>')
            out = exact(out, original, fixed)
            preload = ('<link rel="preload" as="image" href="/product/ecran-cabinet.webp">\n'
                       '<link rel="preload" as="image" href="/product/ecran-tva.webp">\n')
            entry = '<script type="module" crossorigin src="/assets/index-B0Mh2kzZ-native-scroll-luminous-439f57bd1b.js">'
            out = exact(out, entry, preload + FIRST + '\n' + entry)
            out = exact(out, 'src="/visuels.js"', f'src="{NEW_IMG}"')
        tags[name] = out

    # Existing shared privacy document and actions remain intact. This separate
    # entry is referenced only by / and /securite; all other pages retain theirs.
    original_runtime = read(base / 'gdpr-privacy.js')
    import json
    start, body = original_runtime.split(';let scheduled=false,anchorKey=', 1)
    if not start.startswith('const views='):
        raise ValueError("unexpected privacy payload")
    views = json.loads(start.removeprefix('const views='))
    if set(views) != {'privacy', 'security', 'mark'}:
        raise ValueError("unexpected privacy views")
    if len(BADGE.findall(views['security'])) != 1 or BADGE.fullmatch(views['mark']) is None:
        raise ValueError("unexpected dynamic RGPD badge inventory")
    views['security'] = security_view.group(0)
    views['mark'] = TEXT_LINK
    body = exact(body, "footer.querySelector('.privacy-mark')", "footer.querySelector('.public-privacy-link')")
    body = exact(body, "route==='/securite'?'main.security-page'", "route==='/securite'?'.pv-public-content main,main.security-page'")
    body = exact(body, "main.dataset.privacyRevision='4';if(route==='/confidentialite')",
                 "main.dataset.privacyRevision='4';if(route==='/securite'){main.className='ac-public security-page';main.setAttribute('data-business-page','');}if(route==='/confidentialite')")
    # Escape '<' consistently like the original historical release generator.
    tags[NEW_PR[1:]] = ('const views=' + json.dumps(views, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') +
                       ';let scheduled=false,anchorKey=' + body)
    visual = read(base / 'visuels.js')
    # Defer script runs after DOM parse. Start immediately instead of waiting for
    # unrelated assets and modules to finish; retain originals if either image fails.
    visual = exact(visual, "  if(document.readyState==='complete') start()\n  else window.addEventListener('load',start,{once:true})",
                   '  start()')
    tags[NEW_IMG[1:]] = visual

    output.mkdir()
    for name, data in tags.items():
        raw = data.encode('utf-8')
        (output / name).write_bytes(raw)
        print(f'{sha256(raw).hexdigest()}  {name}')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.base, args.output)
