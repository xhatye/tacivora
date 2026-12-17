#!/usr/bin/env python3
"""Materialize all verified added/replaced Pages payloads, including HTML."""
import argparse
import gzip
from hashlib import sha256
import json
from pathlib import Path
import tempfile

from check_overlay import WRAPPERS, safe_file, digest
from check_pages_transport import CONTENT_TYPES, read_json, require, verify


def prepare(prior, overlay, assets, wrapper, output):
    if output.exists() or output.is_symlink() or not output.parent.is_dir():
        raise ValueError("Expected new transport directory")
    changed = {path: key for path, key in overlay.items() if prior.get(path) != key}
    require(set(prior) & set(changed) == set(WRAPPERS), "Unexpected replacement scope")
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        dest=Path(temp)/"payloads"
        dest.mkdir()
        entries=[]
        seen=set()
        for path,key in sorted(changed.items()):
            if path in WRAPPERS:
                data=safe_file(wrapper.parent,wrapper.name)
            else:
                data=safe_file(assets,path[1:])
            require(digest(path,data)==key, "Payload does not match expected Pages hash")
            if key in seen:
                continue
            seen.add(key)
            i=len(entries)
            gz=gzip.compress(data,compresslevel=9,mtime=0)
            (dest/str(i)).write_bytes(gz)
            content_type=sorted(CONTENT_TYPES[Path(path).suffix])[0]
            entries.append(dict(i=i,key=key,sha256=sha256(data).hexdigest(),
                                bytes=len(data),gzipBytes=len(gz),contentType=content_type))
        (dest/"manifest.json").write_text(json.dumps(entries))
        print(verify(prior,overlay,dest,set(WRAPPERS)))
        require(not output.exists() and not output.is_symlink(), "Output unexpectedly exists")
        dest.rename(output)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('prior','overlay','assets','wrapper','output'):
        p.add_argument(name,type=Path)
    a=p.parse_args()
    o=read_json(a.prior)
    prepare(o.get('assets',o),read_json(a.overlay),a.assets,a.wrapper,a.output)
