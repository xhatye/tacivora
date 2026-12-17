#!/usr/bin/env python3
"""Matching first-paint DOM and CSS for the approved Tacivora public hero."""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re

INDEX_SHA='61220f4a57d695a2ad9a9bd49d7ce7dc5164adc768dcf8a14cc5e45d60ac0fbc'
VISUAL_SHA='976ee475a916ead11d4b65787b13bde7653da8bfd24b94c184ea75317d48470d'
FONT_SHA='aa358698d287c3e92dc266f27a5721c936ee4792961428ad51892fcb59665d30'
CSS='''<style id="landing-stable-first-viewport">
/* Match the settled public landing before the optional interactive modules. */
.pv-home.pv-site :is(.pv-hero h1,.pv-hero h1+p,.pv-hero .hi-hero-label){font-family:"Tacivora First View","Tacivora Public",Inter,system-ui,sans-serif!important}
.pv-home.pv-site .hi-hero-label{display:block;color:#fff;font-size:10px;font-weight:550;letter-spacing:1.6px;margin-bottom:20px}
.pv-home.pv-site .pv-hero h1{font-size:clamp(34px,3.65vw,70px)!important;line-height:1.04;max-width:19ch}
.pv-home.pv-site .pv-hero h1+p{font-size:clamp(16px,1.3vw,23px);line-height:1.55;max-width:50ch}
.pv-home .pv-hero-devices:not(:has(>.pv-ready-screen)) :is(.pv-hero-surface,.pv-hero-phone){visibility:hidden}
.pv-home .pv-hero-devices .pv-ready-screen{display:block;position:absolute;pointer-events:none;overflow:visible;user-select:none;-webkit-box-reflect:below 3px linear-gradient(transparent 72%,#ffffff1c 100%)}
.pv-home .pv-hero-devices .pv-ready-screen[data-screen-role=laptop]{left:0;bottom:6%;width:90%;aspect-ratio:1640/1038;z-index:0}
.pv-home .pv-hero-devices .pv-ready-screen[data-screen-role=phone]{right:0;bottom:0;width:23%;aspect-ratio:640/1284;z-index:2}
.pv-home .pv-ready-screen>span{display:block;position:absolute;overflow:hidden;background:#f5f6f7}
.pv-home .pv-ready-screen[data-screen-role=laptop]>span{left:8.9%;top:3.4%;width:82.6%;height:87%;border-radius:1.4%}
.pv-home .pv-ready-screen[data-screen-role=phone]>span{left:5.1%;top:2.4%;width:89.8%;height:94%;border-radius:11% / 6%}
.pv-home .pv-ready-screen img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;object-fit:fill}
@media (max-width:800px){.pv-home .pv-hero-devices .pv-ready-screen[data-screen-role=phone]{width:26%}}
/* Do not put a decorative hardware pill on top of the real mobile UI. */
.pv-home .hi-card-2 .hi-phone-camera{display:none!important}
.pv-home .hi-card-2 .hi-phone img:not([src="/product/ecran-atelier-mobile-20261217.webp"]){visibility:hidden}
</style>'''

def exact(text, a, b):
    if text.count(a)!=1: raise ValueError(f'Unexpected R6 body at {a[:80]}')
    return text.replace(a,b,1)

def read(path, digest):
    b=path.read_bytes()
    if path.is_symlink() or sha256(b).hexdigest()!=digest:raise ValueError(f'Wrong R6 input: {path.name}')
    return b.decode()

def first_view_font(path):
    """Keep French/Latin first-viewport glyphs local to the HTML; no font swap."""
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    raw=path.read_bytes()
    if path.is_symlink() or sha256(raw).hexdigest()!=FONT_SHA:
        raise ValueError('Wrong R6 Inter input')
    f=TTFont(BytesIO(raw),recalcTimestamp=False)
    instancer.instantiateVariableFont(f,{'wght':(400,550)},inplace=True)
    opt=subset.Options()
    opt.name_IDs=[0,1,2,3,4,5,6,9,13,14,16,17,21,22,25]
    opt.name_legacy=True
    s=subset.Subsetter(options=opt)
    s.populate(text=("Quand un collaborateur part, ses dossiers restent sous contrôle. "
                     "Tacivora aide votre cabinet à documenter les consignes de chaque client, à les faire relire, "
                     "puis à suivre la reprise, portefeuille TVA compris. POUR LES CABINETS COMPTABLES 0"))
    s.subset(f)
    # The source's OFL calls out a reserved font name. Keep its copyright and
    # license records; use a different derivative family/PostScript name.
    rename={1:'Tacivora First View',3:'TacivoraFirstView-Regular',4:'Tacivora First View',6:'TacivoraFirstView-Regular',
            16:'Tacivora First View',21:'Tacivora First View',25:'TacivoraFirstView'}
    for rec in f['name'].names:
        if rec.nameID in rename:rec.string=rename[rec.nameID].encode(rec.getEncoding())
    f.flavor='woff2'
    buffer=BytesIO()
    f.save(buffer)
    data=buffer.getvalue()
    if not 1000<len(data)<=54*1024:raise ValueError(f'Unexpected first-view font size: {len(data)}')
    return ('<script id="landing-first-view-font">\n'
            '/* Subset of the published Inter font; source license: /fonts/Inter-LICENSE.txt. */\n'
            'try {const bytes=Uint8Array.from(atob("'+b64encode(data).decode('ascii')+'"),c=>c.charCodeAt(0));'
            'const face=new FontFace("Tacivora First View",bytes,{style:"normal",weight:"400 550",display:"block"});'
            'document.fonts.add(face);face.loaded.catch(()=>document.fonts.delete(face));} catch {}\n'
            '</script>')

def build(base, output, legacy_assets=False):
    index=read(base/'index.html',INDEX_SHA)
    visuals=read(base/'visuels-early-20261217.js',VISUAL_SHA)
    laptop='/product/ecran-atelier-dossier-20261217.webp'
    phone='/product/ecran-atelier-tva-20261217.webp'
    if legacy_assets:
        laptop='/product/ecran-cabinet.webp'
        phone='/product/ecran-tva.webp'
    panel=lambda name,img: f'<span aria-hidden="true" class="pv-ready-screen" data-screen-role="{name}"><span><img src="{img}" alt="" decoding="async" fetchpriority="high"></span></span>'
    layers=panel('laptop',laptop)+panel('phone',phone)
    old=re.search(r'<figure class="pv-hero-devices">.*?</figure>',index,re.S)
    if old is None or 'pv-hero-phone' not in old.group() or 'pv-hero-surface' not in old.group(): raise ValueError('Wrong hero figure')
    index=exact(index,old.group(),old.group().replace('</figure>',layers+'</figure>'))
    index=exact(index,'href="/product/ecran-cabinet.webp"',f'href="{laptop}"')
    index=exact(index,'href="/product/ecran-tva.webp"',f'href="{phone}"')
    for asset,version in [('landing-scenes.css','compact-spacing-1'),('landing-start.css','8d2868b59e'),('landing-start.js','8d2868b59e')]:
        index=exact(index,f'/{asset}?v={version}"',f'/{asset}?v=20261217-r7"')
    inline=first_view_font(base/'fonts/InterVariable-4.1-latin.woff2')
    index=exact(index,'<head>','<head>'+inline)
    index=exact(index,'</head>',CSS+'\n</head>')
    layers_input = "    const figure=document.querySelector('.pv-home .pv-hero-devices');\n" + \
        "    if(figure&&!figure.querySelector(':scope > .pv-ready-screen'))figure.insertAdjacentHTML('beforeend',"+repr(layers)+");\n" + \
        "    const dossierPhone=document.querySelector('.pv-home .hi-card-2 .hi-phone img');\n" + \
        "    if(dossierPhone&&dossierPhone.getAttribute('src')!=='/product/ecran-atelier-mobile-20261217.webp'){\n" + \
        "      dossierPhone.width=390;dossierPhone.height=817;dossierPhone.src='/product/ecran-atelier-mobile-20261217.webp';\n" + \
        "    }\n"
    # Add only to a framework-created figure. The parser-supplied figure gets
    # its two layers from the static body to avoid a short duplicate load.
    layers_input=layers_input.replace("if(figure&&!figure.querySelector", "if(figure&&!figure.hasAttribute('data-static-device-screens')&&!figure.querySelector")
    index=exact(index,'<figure class="pv-hero-devices">','<figure class="pv-hero-devices" data-static-device-screens>')
    index=exact(index,"  function sync(){\n","  function sync(){\n"+layers_input)
    index=exact(index,"r.target.closest?.('.pv-hero-copy')","r.target.closest?.('.pv-hero-copy,.pv-hero-devices,.hi-card-2')")
    index=exact(index,"node.matches?.('.pv-hero-copy')||node.querySelector?.('.pv-hero-copy')",
                "node.matches?.('.pv-hero-copy,.pv-hero-devices,.hi-card-2')||node.querySelector?.('.pv-hero-copy,.pv-hero-devices,.hi-card-2')")
    # The legacy helper still drives the existing optional gallery animation,
    # but must no longer place new foreground images after first paint.
    pattern=r'    function screen\(selector, file, bounds, radius\) \{.*?    const gallery='
    visual,n=re.subn(pattern,'    const gallery=',visuals,flags=re.S)
    if n!=1 or 'ecran-tva.webp' in visual:raise ValueError('Wrong device motion helper')
    output_file='visuels-gallery-20261217.js'
    index=exact(index,'src="/visuels-early-20261217.js"',f'src="/{output_file}"')
    output.mkdir()
    for name,value in [('index.html',index),(output_file,visual)]:
        raw=value.encode()
        (output/name).write_bytes(raw)
        print(f'{sha256(raw).hexdigest()}  {name}')

if __name__=='__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('base',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--legacy-assets',action='store_true',help='Only for isolated testing before approved captures')
    a=p.parse_args()
    build(a.base,a.output,a.legacy_assets)
