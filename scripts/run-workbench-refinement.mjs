import fs from 'node:fs';
let script=fs.readFileSync('scripts/refine-workbench.py','utf8').replace('from pathlib import Path','');
script=script.replaceAll(/p=Path\((.*?)\);s=p.read_text\(encoding='utf-8'\)/g,'p=$1;s=fs.readFileSync(p,"utf8")').replaceAll("p.write_text(s,encoding='utf-8')",'fs.writeFileSync(p,s)');
script=script.replaceAll("'''",'`').replaceAll('s.index(', 's.indexOf(').replace('start=s.indexOf','let start=s.indexOf').replace(';end=s.indexOf',';let end=s.indexOf').replace('s[:start]','s.slice(0,start)').replace('s[end:]','s.slice(end)');
new Function('fs','let p,s;\n'+script)(fs);
