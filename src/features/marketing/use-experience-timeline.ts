import { useEffect, useRef, useState } from 'react'
import { animate, useMotionValue, useMotionValueEvent } from 'motion/react'

export const experienceStages = [
  { id: 'open', start: 0, end: 4000 },
  { id: 'discover', start: 4000, end: 8500 },
  { id: 'respond', start: 8500, end: 11500 },
] as const

interface TimelineStage {
  start: number
  end: number
}

export function useExperienceTimeline(inView: boolean, reducedMotion: boolean | null, stages: readonly TimelineStage[] = experienceStages) {
  const duration = stages.at(-1)?.end ?? 0
  const elapsed = useMotionValue(0)
  const [active, setActive] = useState(0)
  const activeStage = useRef(0)
  const [finished, setFinished] = useState(false)
  const [playback, setPlayback] = useState<boolean | null>(null)
  const [replay, setReplay] = useState(0)
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  const animation = useRef<ReturnType<typeof animate> | null>(null)
  const enabled = playback ?? !reducedMotion
  const running = duration > 0 && inView && visible && enabled && !finished

  useMotionValueEvent(elapsed, 'change', (value) => {
    const next = Math.max(0, stages.findLastIndex((stage) => value >= stage.start))
    if (next !== activeStage.current) {
      activeStage.current = next
      setActive(next)
    }
  })

  useEffect(() => {
    const updateVisibility = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

  useEffect(() => {
    if (!running) return
    const controls = animate(elapsed, duration, {
      duration: Math.max(0, duration - elapsed.get()) / 1000,
      ease: 'linear',
      onComplete: () => setFinished(true),
    })
    animation.current = controls
    return () => controls.stop()
  }, [duration, elapsed, replay, running])

  function select(index: number) {
    const stage = stages[index]
    if (!stage) return
    animation.current?.stop()
    elapsed.set(stage.start)
    setFinished(false)
    setPlayback(false)
  }

  function restart() {
    animation.current?.stop()
    elapsed.set(0)
    setFinished(false)
    setPlayback(true)
    setReplay((value) => value + 1)
  }

  function toggle() {
    if (finished) restart()
    else setPlayback(!enabled)
  }

  return { active, elapsed, enabled, finished, running, select, restart, toggle }
}
