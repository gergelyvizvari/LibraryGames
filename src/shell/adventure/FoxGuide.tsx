import { useEffect, useRef, useState } from 'react'
import foxIdle from './art/fox-guide-idle.webp'
import foxBlink from './art/fox-guide-blink.webp'
import foxWalkA from './art/fox-guide-walk-a.webp'
import foxWalkB from './art/fox-guide-walk-b.webp'

const FRAMES = { idle: foxIdle, blink: foxBlink, 'walk-a': foxWalkA, 'walk-b': foxWalkB } as const
type Frame = keyof typeof FRAMES

/** Paw baseline in the source sprite: ~92% down, ~60% across. */
const PAW_Y = 92
const PAW_X = 60

interface FoxGuideProps {
  /** Foot position as percentage of the painting width/height. */
  x: number
  y: number
  /** Height as percentage of the painting height. */
  h: number
  /** Whether the fox should face left (normally faces right). */
  flipped: boolean
  /** Walking toward a new position. */
  walking: boolean
  /** Mood after finishing a game. */
  mood: 'idle' | 'happy'
  /** Per-step CSS transition duration in ms (default 1100). */
  stepMs?: number
  /** Tap the fox to hear the message again. */
  onClick: () => void
  label: string
}

/**
 * The animated fox guide on the forest painting. The outer wrapper is the stable foot anchor
 * (CSS-transitioned for walking); the inner button carries breath/hop/flip animations that
 * cannot overwrite positioning. A tight contact shadow sits under the paws.
 */
export function FoxGuide({ x, y, h, flipped, walking, mood, stepMs, onClick, label }: FoxGuideProps) {
  const [frame, setFrame] = useState<Frame>('idle')
  const reduced = useRef(false)

  useEffect(() => {
    reduced.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  }, [])

  // Idle blink timer
  useEffect(() => {
    if (walking || mood === 'happy') return
    let mounted = true
    const blink = () => {
      if (!mounted) return
      setFrame('blink')
      setTimeout(() => { if (mounted) setFrame('idle') }, 180)
    }
    const schedule = () => setTimeout(() => { if (mounted) { blink(); timer = schedule() } }, 2500 + Math.random() * 3000)
    let timer = schedule()
    return () => { mounted = false; clearTimeout(timer) }
  }, [walking, mood])

  // Walk cycle
  useEffect(() => {
    if (!walking) { setFrame('idle'); return }
    if (reduced.current) { setFrame('idle'); return }
    let a = true
    setFrame('walk-a')
    const id = setInterval(() => {
      a = !a
      setFrame(a ? 'walk-a' : 'walk-b')
    }, 280)
    return () => clearInterval(id)
  }, [walking])

  // Happy hop resets after a moment
  useEffect(() => {
    if (mood !== 'happy') return
    setFrame('idle')
  }, [mood])

  // Outer wrapper: stable foot anchor with walk transitions. Never animated.
  const dur = (stepMs ?? 1100) / 1000
  const anchorStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${x}%`,
    top: `${y}%`,
    height: `${h}%`,
    transform: `translateX(-${PAW_X}%) translateY(-${PAW_Y}%)`,
    transition: walking && !reduced.current
      ? `left ${dur}s ease-in-out, top ${dur}s ease-in-out, height ${dur}s ease-in-out`
      : 'none',
    zIndex: 2,
  }

  // Inner button: breath/hop animations only. A nested flip wrapper carries scaleX
  // so CSS keyframe transforms on the button don't fight the facing direction.
  const btnStyle: React.CSSProperties = {
    transformOrigin: `${PAW_X}% ${PAW_Y}%`,
    cursor: 'pointer',
    width: 'auto',
    height: '100%',
    display: 'block',
    margin: 0,
    padding: 0,
    border: 0,
    background: 'none',
  }

  return (
    <div className="adv-guide-anchor" style={anchorStyle}>
      <button
        className={`adv-guide${mood === 'happy' ? ' adv-guide-hop' : ''}${!walking && mood !== 'happy' ? ' adv-guide-breath' : ''}`}
        style={btnStyle}
        onClick={onClick}
        aria-label={label}
        title={label}
      >
        <span className="adv-guide-flip" style={{ display: 'block', width: 'auto', height: '100%', transformOrigin: `${PAW_X}% ${PAW_Y}%`, transform: flipped ? 'scaleX(-1)' : 'none' }}>
          <img src={FRAMES[frame]} alt="" draggable={false} style={{ width: 'auto', height: '100%', display: 'block', objectFit: 'contain' }} />
        </span>
      </button>
    </div>
  )
}
