// Input: verified 872d795a Pages snapshot including _headers and _redirects.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const [src,dest]=process.argv.slice(2).map(p=>resolve(p))
assert(src!==dest && !dest.startsWith(src+'/'))
fs.cpSync(src,dest,{recursive:true})
const read=f=>fs.readFileSync(resolve(src,f),'utf8')
const write=(f,data)=>fs.writeFileSync(resolve(dest,f),data)
const local=f=>fs.readFileSync(fileURLToPath(new URL(f,import.meta.url)),'utf8').replace(/^\uFEFF/,'')
const booking=process.env.TACIVORA_BOOKING_URL??'https://calendly.com/contact-tacivora/demo-tacivora'
assert(!booking||/^https:\/\/calendly\.com\/[\w-]+\/[\w-]+\/?$/.test(booking))
for (const file of ['conversion.js','conversion.css','reprise.js']) write(file,local(file).replace('__BOOKING__',booking))
const summary='Sans fouiller dans les e-mails, votre équipe retrouve les consignes, les pièces manquantes et la prochaine relance de chaque dossier.'
let page=read('index.html')
const original=page.match(/const copyText="([^"]+)"/)[1]
const actions='<a class="pv-btn pv-white" href="/demo/?parcours=tva">Essayer gratuitement · 90 s</a><a class="pv-hero-guide" data-business-booking href="/pilote#preparer">Demander une démonstration</a><span class="cv-free">Sans inscription · Sans carte bancaire</span>'
page=page.replaceAll(original,summary)
 .replace(/    const heroDemo=[\s\S]*?\n  }/, '    if(heroActions&&!heroActions.querySelector(".cv-free"))heroActions.innerHTML='+JSON.stringify(actions)+';\n  }')
 .replace(/(<div class="pv-actions" data-static-vat-cta>).*?<\/div>/,'$1'+actions+'</div>')
 .replace('</head>','<link rel="stylesheet" href="/conversion.css"><script defer src="/conversion.js"></script></head>')
assert(page.includes('cv-free')&&!page.includes('const heroDemo='))
const tour=read('landing-tour.js')
 .replace('Une IA connectée au cabinet','Aperçu des connecteurs')
 .replace('Une IA connectée pour préparer vos reprises.', 'Des connecteurs en préparation.')
 .replace('l’IA croise vos sources, crée les dossiers de reprise et renseigne les tâches.', 'voici comment l’IA pourrait rapprocher une consigne et un e-mail pour préparer les relances.')
 .replace('Sources connectées','Simulation')
 .replace(/Demandez-lui de réunir.*?résultat\./,'Dans cet exemple, l’assistant proposerait une liste de tâches à partir des sources autorisées. Le collaborateur vérifierait chaque action.')
 .replace(/Ils apportent le contexte.*?seul document\./,'Ils permettraient de retrouver une procédure ou un message sans quitter le dossier. Leur ouverture dépend des autorisations et de l’accord de votre cabinet.')
 .replace('Le dossier de reprise est créé. J’ai croisé','J’ai croisé')
assert(tour.includes('Simulation'))
write('landing-tour.js',tour)
const demo=read('_demo-vat-dec16.html')
write('_demo-vat-dec16.html',demo.replace('</head>','<script defer src="/reprise.js"></script></head>'))

const audit='business-audit-d1815f3b0a.js'
const book=html=>booking?html.replace(/data-business-booking(?:="true")? href="(?:\/pilote)?#preparer">Demander un (?:é|\\xE9)change de 20 min/g,'data-business-booking="true" href="'+booking+'">Réserver une démo · 20 min'):html
const adapted=book(read(audit)).replace(/Tacivora aide votre cabinet .*?portefeuille TVA compris\./,summary)
assert(adapted.includes(summary))
write('business-conversion.js',adapted)
write('index.html',page.replaceAll(audit,'business-conversion.js'))
if(booking)write('pilote.html',book(read('pilote.html')).replaceAll(audit,'business-conversion.js'))
