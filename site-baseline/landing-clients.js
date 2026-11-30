export function installClientLogos(process){
 const section=document.createElement('section');section.className='lc-clients';section.setAttribute('aria-label','Les cabinets qui nous font confiance');
 const logos=`<span class="lc-logo lc-audifi"><img src="/brand/clients/audifi.png" alt="AUDIFI" width="384" height="147" decoding="async"></span><span class="lc-logo lc-jmb"><img src="/brand/clients/cabinet-jmb.png" alt="Cabinet JMB, expertise comptable" width="750" height="750" decoding="async"></span>`;
 section.innerHTML=`<svg class="lc-filters" aria-hidden="true" focusable="false"><defs><filter id="lc-client-ink" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .65 0 0 0 0 .65 0 0 0 0 .65 -4 0 4 0 -.2"/></filter></defs></svg><p>Ces cabinets nous font confiance.</p><div class="lc-window"><div class="lc-track"><div class="lc-group">${logos}</div><div class="lc-group" aria-hidden="true">${logos.replaceAll('alt="AUDIFI"','alt=""').replaceAll('alt="Cabinet JMB, expertise comptable"','alt=""')}</div></div></div>`;
 process.before(section);return()=>section.remove();
}
