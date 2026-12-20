import { useEffect, useRef, useState, type RefObject } from 'react'
import { useMotionValue, useMotionValueEvent } from 'motion/react'
import './scroll-story.css'

interface ScrollStage {
  start: number
  end: number
}

interface ScrollStoryOptions {
  track: RefObject<HTMLDivElement | null>
  content: RefObject<HTMLElement | null>
  anchor: RefObject<HTMLDivElement | null>
  frame: RefObject<HTMLDivElement | null>
  resizeTarget: RefObject<HTMLDivElement | null>
  end: RefObject<HTMLDivElement | null>
  stages: readonly ScrollStage[]
  reduced: boolean | null
}

export function useScrollTimeline({ track, content, anchor, frame, resizeTarget, end, stages, reduced }: ScrollStoryOptions) {
  const duration = stages.at(-1)?.end ?? 0
  const count = stages.length
  const elapsed = useMotionValue(0)
  const [active, setActive] = useState(0)
  const [finished, setFinished] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [pinned, setPinned] = useState(false)
  const last = useRef({ active: 0, finished: false, enabled: false, pinned: false })
  const geometry = useRef({ start: 0, distance: 0, header: 0, enabled: false })

  useMotionValueEvent(elapsed, 'change', (value) => {
    const next = Math.max(0, stages.findLastIndex((stage) => value >= stage.start))
    const complete = duration > 0 && value >= duration
    if (next !== last.current.active) {
      last.current.active = next
      setActive(next)
    }
    if (complete !== last.current.finished) {
      last.current.finished = complete
      setFinished(complete)
    }
  })

  useEffect(() => {
    const outer = track.current
    const section = content.current
    const first = anchor.current
    const picture = frame.current
    const resizable = resizeTarget.current
    const lastElement = end.current
    if (!outer || !section || !first || !picture || !resizable || !lastElement) return

    let measureFrame = 0
    let scrollFrame = 0
    let disposed = false
    let blockedViewport = ''
    const savedMaxWidth = resizable.style.maxWidth
    const savedHeight = outer.style.height
    const savedTop = section.style.getPropertyValue('--scroll-story-top')
    const savedViewport = section.style.getPropertyValue('--scroll-story-height')

    function publishMode(value: boolean) {
      geometry.current.enabled = value
      outer!.dataset.scrollReady = String(value)
      if (last.current.enabled !== value) {
        last.current.enabled = value
        setEnabled(value)
      }
    }

    function update() {
      scrollFrame = 0
      const value = geometry.current
      const inside = value.enabled && window.scrollY >= value.start && window.scrollY < value.start + value.distance
      if (last.current.pinned !== inside) {
        last.current.pinned = inside
        setPinned(inside)
      }
      if (!value.enabled) return
      const progress = Math.max(0, Math.min(1, (window.scrollY - value.start) / value.distance))
      elapsed.set(progress * duration)
    }

    function disable() {
      resizable!.style.maxWidth = savedMaxWidth
      outer!.style.height = savedHeight
      section!.style.removeProperty('--scroll-story-top')
      publishMode(false)
      update()
    }

    function measure() {
      measureFrame = 0
      if (disposed) return
      const viewport = window.visualViewport?.height ?? window.innerHeight
      const header = document.querySelector('.home-header')?.getBoundingClientRect().height ?? 80
      geometry.current.header = header
      const available = viewport - header - 24
      const viewportKey = Math.round(window.innerWidth) + ':' + Math.round(viewport)
      if (blockedViewport === viewportKey || count < 2 || duration <= 0 || available < 280) {
        disable()
        return
      }

      const pictureBox = picture!.getBoundingClientRect()
      const anchorBox = first!.getBoundingClientRect()
      const lastBox = lastElement!.getBoundingClientRect()
      const ratio = pictureBox.width / pictureBox.height
      const otherHeight = Math.max(lastBox.bottom, pictureBox.bottom) - anchorBox.top - pictureBox.height
      const maximumWidth = Math.floor((available - otherHeight) * ratio)
      if (!Number.isFinite(maximumWidth) || maximumWidth < 224) {
        blockedViewport = viewportKey
        disable()
        return
      }

      const cap = maximumWidth + 'px'
      if (resizable!.style.maxWidth !== cap) resizable!.style.maxWidth = cap
      const measuredPicture = picture!.getBoundingClientRect()
      const measuredAnchor = first!.getBoundingClientRect()
      const measuredEnd = lastElement!.getBoundingClientRect()
      const visibleHeight = Math.max(measuredEnd.bottom, measuredPicture.bottom) - measuredAnchor.top
      if (visibleHeight > available + 2) {
        blockedViewport = viewportKey
        disable()
        return
      }

      const offset = measuredAnchor.top - section!.getBoundingClientRect().top
      const top = header + 12 - offset
      const distance = Math.round(Math.max(650, Math.min(1000, window.innerWidth * 2))) * count
      section!.style.setProperty('--scroll-story-top', top + 'px')
      section!.style.setProperty('--scroll-story-height', viewport + 'px')
      publishMode(true)
      const height = Math.ceil(section!.getBoundingClientRect().height) + distance + 'px'
      if (outer!.style.height !== height) outer!.style.height = height
      geometry.current = {
        start: outer!.getBoundingClientRect().top + window.scrollY - top,
        distance,
        header,
        enabled: true,
      }
      outer!.dataset.storyStart = String(geometry.current.start)
      outer!.dataset.storyDistance = String(distance)
      update()
    }

    const scheduleMeasure = () => {
      if (!disposed && !measureFrame) measureFrame = requestAnimationFrame(measure)
    }
    const scheduleScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(update)
    }

    // A focused link below the pinned view must remain reachable by keyboard.
    const revealFocus = (event: FocusEvent) => {
      const target = event.target
      const value = geometry.current
      if (!value.enabled || !last.current.pinned || !(target instanceof HTMLElement)) return
      const box = target.getBoundingClientRect()
      const viewport = window.visualViewport?.height ?? window.innerHeight
      if (box.bottom > viewport - 8) {
        window.scrollTo({ top: value.start + value.distance + box.bottom - viewport + 16, behavior: 'instant' })
      }
    }

    const observer = new ResizeObserver(scheduleMeasure)
    for (const element of new Set([section, first, picture, lastElement, document.getElementById('main-content')])) {
      if (element) observer.observe(element)
    }
    window.addEventListener('scroll', scheduleScroll, { passive: true })
    window.addEventListener('resize', scheduleMeasure)
    window.visualViewport?.addEventListener('resize', scheduleMeasure)
    section.addEventListener('focusin', revealFocus)
    document.fonts.ready.then(() => {
      blockedViewport = ''
      scheduleMeasure()
    })
    scheduleMeasure()

    return () => {
      disposed = true
      observer.disconnect()
      cancelAnimationFrame(measureFrame)
      cancelAnimationFrame(scrollFrame)
      window.removeEventListener('scroll', scheduleScroll)
      window.removeEventListener('resize', scheduleMeasure)
      window.visualViewport?.removeEventListener('resize', scheduleMeasure)
      section.removeEventListener('focusin', revealFocus)
      resizable.style.maxWidth = savedMaxWidth
      outer.style.height = savedHeight
      section.style.setProperty('--scroll-story-top', savedTop)
      section.style.setProperty('--scroll-story-height', savedViewport)
      delete outer.dataset.scrollReady
      delete outer.dataset.storyStart
      delete outer.dataset.storyDistance
    }
  }, [track, content, anchor, frame, resizeTarget, end, duration, count, elapsed])

  function select(index: number) {
    const stage = stages[index]
    if (!stage) return
    const value = geometry.current
    if (value.enabled) {
      const position = index === 0 ? 0 : stage.start + Math.min(20, (stage.end - stage.start) / 100)
      window.scrollTo({ top: Math.ceil(value.start + value.distance * position / duration), behavior: 'instant' })
      elapsed.set(position)
    } else {
      elapsed.set(stage.start)
    }
  }

  function next() {
    if (active < count - 1) {
      select(active + 1)
      return
    }
    const outer = track.current
    if (!outer) return
    window.scrollTo({
      top: outer.getBoundingClientRect().bottom + window.scrollY - geometry.current.header - 12,
      behavior: reduced ? 'instant' : 'smooth',
    })
  }

  return { active, elapsed, finished, enabled, pinned, select, next, restart: () => select(0) }
}

