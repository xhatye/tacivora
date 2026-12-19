(()=>{
 if(new URLSearchParams(location.search).get('parcours')!=='tva')return
 // Reuse the site's existing configuration, opt-out, DNT/GPC and aggregate event handling.
 const metrics=import('/business-audit-d1815f3b0a.js').catch(()=>null)
 let pending=false
 const arm=e=>{
   if(e.target.closest('button')?.textContent.includes('Confirmer la prise en charge'))pending=true
 }
 document.addEventListener('click',arm,true)
 const observer=new MutationObserver(()=>{
   if(!pending||!Array.from(document.querySelectorAll('.vd-example-drafts h3')).some(h=>h.textContent.includes('Prise en charge confirmée')&&h.getClientRects().length))return
   observer.disconnect()
   document.removeEventListener('click',arm,true)
   metrics.then(()=>document.dispatchEvent(new Event('tacivora:demo-finished')))
   const dialog=document.createElement('dialog')
   dialog.setAttribute('aria-labelledby','reprise-terminee')
   dialog.style.cssText='margin:auto;border:1px solid #8791a633;width:min(440px,92vw);box-sizing:border-box;padding:28px;border-radius:18px;background:Canvas;color:CanvasText;box-shadow:0 12px 80px #0004;line-height:1.55'
   dialog.innerHTML=`<strong style="color:#3976fa">✓ &nbsp; Atelier Lumière</strong>
    <h2 id="reprise-terminee" style="font-size:25px;line-height:1.18;margin:18px 0 12px">Vous avez pris le relais.</h2>
    <p>Vous avez identifié les pièces manquantes, vérifié la consigne et confirmé la reprise du dossier.</p>
    <p style="margin:12px 0 22px">Avec votre équipe, testez une passation sur trois dossiers fictifs maximum pendant 14 jours.</p>
    <a style="display:block;text-align:center;padding:12px;border-radius:9px;background:#0047ff;color:white;font-weight:600;text-decoration:none" href="/pilote#preparer">Préparer mon essai en équipe</a>
    <button type="button" style="display:block;margin:12px auto 0;padding:10px;font:inherit;color:inherit;background:none;border:0;cursor:pointer">Continuer la démonstration</button>`
   document.body.append(dialog)
   dialog.querySelector('button').onclick=()=>dialog.close()
   dialog.onclose=()=>dialog.remove()
   dialog.showModal()
 })
 observer.observe(document.getElementById('root'),{subtree:true,childList:true})
})()
