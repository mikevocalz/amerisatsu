import { compileTransition, defineTransition } from 'kinetrell/core'
import { gsapTransitionTo } from 'kinetrell/web/gsap'
import { createKinetrellLenis } from 'kinetrell/web/lenis'
import { connectGsapLenis } from 'kinetrell/web/gsap-lenis'

const glide = compileTransition(
  defineTransition({
    id: 'amerisatsu-tile',
    durationMs: 420,
    ease: 'cubic.out',
  }),
)
export function mountMotion() {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let dispose, frame
  function attach() {
    dispose?.()
    if (preference.matches) return
    const wrapper = document.getElementById('archive-scroll')
    if (!wrapper?.firstElementChild) {
      frame = requestAnimationFrame(attach)
      return
    }
    const owned = createKinetrellLenis({
      wrapper,
      content: wrapper.firstElementChild,
      autoRaf: false,
      allowNestedScroll: true,
      anchors: false,
      smoothWheel: true,
      lerp: 0.14,
    })
    const disconnect = connectGsapLenis(owned.lenis)
    const targets = new Map()
    const animate = (el, n) => {
      targets.get(el)?.kill()
      targets.set(el, gsapTransitionTo(el, { y: n, opacity: 1 }, glide))
    }
    const enter = (e) => {
      const tile = e.target.closest('[id^="art-tile-"]')
      if (tile && !tile.contains(e.relatedTarget)) animate(tile, -5)
    }
    const leave = (e) => {
      const tile = e.target.closest('[id^="art-tile-"]')
      if (tile && !tile.contains(e.relatedTarget)) animate(tile, 0)
    }
    const watch = new IntersectionObserver(
      (events) => {
        for (const event of events)
          if (event.isIntersecting) {
            watch.unobserve(event.target)
            gsapTransitionTo(event.target, { y: 14, opacity: 0.65 }, glide, {
              immediate: true,
            })
            targets.set(
              event.target,
              gsapTransitionTo(event.target, { y: 0, opacity: 1 }, glide),
            )
          }
      },
      { root: wrapper, threshold: 0.08 },
    )
    const register = () =>
      wrapper.querySelectorAll('[id^="art-tile-"]').forEach((tile) => {
        if (!tile.dataset.entered) {
          tile.dataset.entered = 'true'
          watch.observe(tile)
        }
      })
    register()
    const observer = new MutationObserver(() => {
      register()
      for (const el of targets.keys())
        if (!el.isConnected) {
          targets.get(el)?.kill()
          targets.delete(el)
        }
    })
    observer.observe(wrapper, { subtree: true, childList: true })
    wrapper.addEventListener('pointerover', enter)
    wrapper.addEventListener('pointerout', leave)
    wrapper.dataset.motion = 'kinetrell'
    dispose = () => {
      watch.disconnect()
      observer.disconnect()
      wrapper.removeEventListener('pointerover', enter)
      wrapper.removeEventListener('pointerout', leave)
      disconnect()
      owned.destroy()
      delete wrapper.dataset.motion
      targets.forEach((t, el) => {
        t?.kill()
        el.style.transform = ''
        el.style.opacity = ''
      })
    }
  }
  attach()
  preference.addEventListener('change', attach)
  return () => {
    cancelAnimationFrame(frame)
    preference.removeEventListener('change', attach)
    dispose?.()
  }
}
