// The editorial shell replaces the React FAQ with its audited markup.
let detach, active
function bindTopics() {
  const nav = document.querySelector('.public-faq-nav')
  if (nav && nav === active) return
  detach?.()
  active = nav
  if (!nav) return
  const topics = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
    link, section: document.getElementById(link.hash.slice(1))
  })).filter(item => item.section)
  if (!topics.length) return
  const events = new AbortController()
  let frame = 0
  function selectVisible() {
    frame = 0
    const top = parseFloat(getComputedStyle(topics[0].section).scrollMarginTop) + 2
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2
    const current = atEnd ? topics.at(-1) :
      topics.filter(({section}) => section.getBoundingClientRect().top <= top).at(-1) ?? topics[0]
    for (const item of topics) {
      if (item === current) item.link.setAttribute('aria-current','location')
      else item.link.removeAttribute('aria-current')
    }
  }
  function queue() { if (!frame) frame = requestAnimationFrame(selectVisible) }
  function measure() {
    nav.parentElement.style.setProperty('--faq-height',nav.offsetHeight+'px')
    queue()
  }
  measure()
  const resize = new ResizeObserver(measure)
  resize.observe(nav)
  for (const {section} of topics) resize.observe(section)
  for (const type of ['scroll','resize','pageshow','hashchange']) {
    window.addEventListener(type,queue,{passive:true,signal:events.signal})
  }
  detach = () => { resize.disconnect(); events.abort(); cancelAnimationFrame(frame) }
  selectVisible()
}
document.addEventListener('tacivora:business-page',bindTopics)
window.addEventListener('load',bindTopics)
bindTopics()
