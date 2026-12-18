const examples = [
  ['SharePoint','sharepoint.svg','Retrouver la procédure de collecte du cabinet.'],
  ['OneDrive','onedrive.svg','Repérer le dernier tableau de suivi de TVA.'],
  ['Pennylane','pennylane.png','Identifier les factures sans justificatif.'],
  ['Gmail','gmail.svg','Retrouver la date promise par Julie pour le second envoi.']
]
function install(section) {
  const link = section.querySelector('a[href="/ressources/ia-et-relecture-en-cabinet"]')
  if (!link || section.querySelector('.tc-links')) return
  const lines = examples.map((_,i) => {
    const x=75+i*150
    return '<path d="M'+x+' 72 V98 C'+x+' 159 300 116 300 201"/>'
  }).join('')
  const sources = examples.map(([name,logo],i) =>
    `<button type="button" aria-pressed="${i===0}" aria-controls="tc-example">
       <img alt="" src="/connectors/${logo}" width="32" height="32" loading="lazy">${name}
     </button>`).join('')
  section.innerHTML = `
    <div class="tc-copy">
      <span>En préparation</span>
      <h2 id="tc-title">IA et connecteurs</h2>
      <p>Un e-mail, une facture, une consigne. Voyez ce que chaque source pourrait apporter à la reprise d’un dossier.</p>
      <p>La démo utilise des dossiers fictifs. Sur vos dossiers, l’activation reste à confirmer avec votre cabinet, selon les autorisations et l’annexe applicables.</p>
    </div>
    <div class="tc-links">
      <div class="tc-map">
        <svg viewBox="0 0 600 260" aria-hidden="true">${lines}</svg>
        <div class="tc-sources" role="group" aria-label="Choisir une source pour voir un exemple">${sources}</div>
        <div class="tc-core"><img src="/brand/tacivora-symbol.svg" width="38" height="38" alt="Tacivora"></div>
      </div>
      <p aria-live="polite" aria-atomic="true" id="tc-example"></p>
    </div>`
  section.setAttribute('aria-labelledby','tc-title')
  section.querySelector('.tc-copy').append(link)
  const buttons = section.querySelectorAll('button')
  const paths = section.querySelectorAll('.tc-map path')
  const caption = section.querySelector('#tc-example')
  function choose(index) {
    buttons.forEach((button,i) => {
      button.setAttribute('aria-pressed',String(i===index))
      paths[i].classList.toggle('selected',i===index)
    })
    caption.textContent=examples[index][2]
  }
  buttons.forEach((b,i)=> b.addEventListener('click',()=>choose(i)))
  choose(0)
}
// Initial HTML and the hydrated marketing tree both receive the audited section.
const root=document.getElementById('root')
const enhance=()=>{const el=document.querySelector('[data-audit-tools]');if(el)install(el)}
if(root){
  new MutationObserver(records=>{
    if(records.some(r=>[...r.addedNodes].some(n=>n.matches?.('[data-audit-tools]')||n.querySelector?.('[data-audit-tools]'))))enhance()
  }).observe(root,{childList:true,subtree:true})
  enhance()
}
