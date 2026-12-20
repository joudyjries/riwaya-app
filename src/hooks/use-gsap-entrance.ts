import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

export function useGsapEntrance<T extends HTMLElement>(selector?: string) {
  const elementRef = useRef<T>(null)

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(selector ? element.querySelectorAll(selector) : element, {
        opacity: 0.15,
        y: 16,
        duration: 0.9,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    })

    return () => media.revert()
  }, [selector])

  return elementRef
}
