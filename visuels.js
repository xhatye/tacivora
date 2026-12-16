// Écrans de la démo dans les cadres existants. Les images d'origine restent en repli.
(() => {
  function mount(figure) {
    if (figure.dataset.screens) return
    figure.dataset.screens = 'true'
    const cleanup = []
    function screen(selector, file, bounds, radius) {
      const frame = figure.querySelector(selector)
      if (!frame) return
      const overlay = new Image()
      overlay.alt = ''
      overlay.decoding = 'async'
      overlay.setAttribute('aria-hidden', 'true')
      const [x,y,w,h] = bounds
      function align() {
        const area = figure.getBoundingClientRect()
        const image = frame.getBoundingClientRect()
        Object.assign(overlay.style, {
          position:'absolute', pointerEvents:'none',
          left:(image.x-area.x+x*image.width)+'px', top:(image.y-area.y+y*image.height)+'px',
          width:(w*image.width)+'px',height:(h*image.height)+'px',
          objectFit:'fill', borderRadius:radius, zIndex:selector.endsWith('phone')?'2':'0'
        })
      }
      overlay.onload = () => {
        if (!figure.isConnected) return
        align()
        figure.append(overlay)
        const observer = new ResizeObserver(align)
        observer.observe(frame)
        observer.observe(figure)
        cleanup.push(()=>observer.disconnect())
      }
      overlay.src='/product/'+file+'.webp'
    }
    screen('.pv-hero-surface','ecran-cabinet',[.089,.034,.826,.87],'1.4%')
    screen('.pv-hero-phone','ecran-tva',[.051,.095,.898,.869],'0 0 11% 11% / 0 0 6% 6%')
    const gallery=document.querySelector('.pv-offer-gallery')
    const slide=gallery?.querySelector('img[src$="/portfolio-recherche.webp"]')?.closest('.pv-gallery-slide')
    if (slide) {
      const video=document.createElement('video')
      video.muted=true
      video.playsInline=true
      video.preload='none'
      video.setAttribute('aria-hidden','true')
      video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;opacity:0'
      const motion=matchMedia('(prefers-reduced-motion: reduce)')
      const sync=()=>{
        if (motion.matches || slide.getAttribute('aria-hidden')!=='false') {
          video.pause()
          video.style.opacity='0'
          if (video.readyState) video.currentTime=0
        } else if (gallery.dataset.playing==='true' && !document.hidden) {
          if (!video.src) video.src='/product/assistant.mp4'
          video.play().catch(()=>{video.style.opacity='0'})
        } else video.pause()
      }
      video.onplaying=()=>{video.style.opacity='1'}
      video.onerror=()=>{video.style.opacity='0'}
      slide.append(video)
      const changes=new MutationObserver(sync)
      changes.observe(slide,{attributes:true,attributeFilter:['aria-hidden']})
      changes.observe(gallery,{attributes:true,attributeFilter:['data-playing']})
      motion.addEventListener('change',sync)
      document.addEventListener('visibilitychange',sync)
      cleanup.push(()=>{changes.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);video.pause()})
      sync()
    }
    const lifecycle=new MutationObserver(()=>{
      if (!figure.isConnected) {
        lifecycle.disconnect()
        cleanup.forEach(fn=>fn())
        start()
      }
    })
    lifecycle.observe(document.body,{childList:true,subtree:true})
  }
  function start() {
    const figure=document.querySelector('.pv-hero-devices')
    if (figure) return mount(figure)
    const wait=new MutationObserver(()=>{
      const next=document.querySelector('.pv-hero-devices')
      if (next) {wait.disconnect();mount(next)}
    })
    wait.observe(document.body,{childList:true,subtree:true})
  }
  if(document.readyState==='complete') start()
  else window.addEventListener('load',start,{once:true})
})()
