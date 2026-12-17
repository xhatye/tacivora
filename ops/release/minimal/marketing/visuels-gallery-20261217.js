// Écrans de la démo dans les cadres existants. Les images d'origine restent en repli.
(() => {
  function mount(figure) {
    if (figure.dataset.screens) return
    figure.dataset.screens = 'true'
    const cleanup = []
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
  start()
})()
