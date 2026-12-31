import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { games, gameById } from '../../games/registry'
import { loadPage, savePage } from './bookOrder'
import { type BookSlot, loadSlots, moveSlot, saveSlots, PAGE_SIZE } from './bookSlots'
import { makeGameT, useLocale, useT, type Locale } from '../../i18n'
import { CategoryGlyph } from './CategoryGlyph'
import { Icon } from '../../kit/icon'
import { sound } from '../../kit/sound'
import { useCompactLayout } from '../../kit/useCompactLayout'
import type { GameIcon } from '../../kit/icon'
import { Tools } from '../Tools'
import { LauncherToolGlyph } from '../LauncherToolGlyph'
import { FavButton } from '../../kit/FavButton'
import { loadProgress, isFavourite, toggleFavourite, type Progress } from '../../kit/progress'
import { getLauncherArt } from './launcherArt'
import { BookOpening } from './BookOpening'
import tall from './art/book-tall.webp'

const PER_PAGE = PAGE_SIZE // 12: 3×4 or 6×2
const HOLD_MS = 550
const SWIPE_THRESHOLD = 40
const TAP_RADIUS = 8
const EDGE_INSET = 60
const DWELL_MS = 500
const HOVER_DWELL_MS = 80

// Calculate responsive grid layout
interface GridFit {
  cols: number
  rows: number
  orbSize: number
}

function calculateGridFit(availableW: number, availableH: number): GridFit {
  const isLandscape = availableH <= 500 && availableW > availableH * 1.3
  const cols = isLandscape ? 6 : 3
  const rows = isLandscape ? 2 : 4
  const gridMax = cols === 6 ? 960 : 680
  const padW = 32
  const padH = 24
  const colGap = 12
  const rowGap = 16
  const captionH = 36 + 6

  const innerW = Math.min(availableW, gridMax) - padW - (cols - 1) * colGap
  const cellW = innerW / cols
  const orbH = (availableH - padH - rows * captionH - (rows - 1) * rowGap) / rows
  const orbSize = Math.max(36, Math.min(160, cellW, orbH))
  return { cols, rows, orbSize }
}

interface GestureState {
  startX: number
  startY: number
  lastX: number
  lastY: number
  gameId: string | null
  pointerId: number | null
  kind: 'undecided' | 'swipe' | 'drag' | null
  grabOffsetX: number
  grabOffsetY: number
  orbWidth: number
  orbHeight: number
  dragStartSlots: BookSlot[] | null
}

/** FLIP-animate cells after a reorder. */
function flipAnimateCells(container: HTMLElement, oldRects: Map<string, DOMRect>) {
  if (typeof Element.prototype.animate !== 'function') return
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  if (prefersReduced) return
  container.querySelectorAll<HTMLElement>('[data-game-id]').forEach(el => {
    const id = el.getAttribute('data-game-id')!
    const oldRect = oldRects.get(id)
    if (!oldRect) return
    const newRect = el.getBoundingClientRect()
    const dx = oldRect.left - newRect.left
    const dy = oldRect.top - newRect.top
    if (dx === 0 && dy === 0) return
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0,0)' }],
      { duration: 160, easing: 'ease-out' }
    )
  })
}

function captureRects(container: HTMLElement): Map<string, DOMRect> {
  const rects = new Map<string, DOMRect>()
  container.querySelectorAll<HTMLElement>('[data-game-id]').forEach(el => {
    const id = el.getAttribute('data-game-id')
    if (id) rects.set(id, el.getBoundingClientRect())
  })
  return rects
}

function getOrbRect(cell: HTMLElement): DOMRect {
  const circle = cell.querySelector('.book-cell-circle')
  return circle ? circle.getBoundingClientRect() : cell.getBoundingClientRect()
}

export function BookHome({
  onPlay,
  onLocale,
  onBrowse,
  onStickers,
}: {
  onPlay: (id: string) => void
  onLocale: (locale: Locale) => void
  onBrowse?: () => void
  onStickers: () => void
}) {
  const locale = useLocale()
  const t = useT()
  const compact = useCompactLayout()

  // --- State: slot-based layout ---
  const validIds = games.map(g => g.meta.id)
  const [slots, setSlots] = useState<BookSlot[]>(() => loadSlots(validIds))
  const [page, setPage] = useState(() => loadPage())
  const [editing, setEditing] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [kbArrangeId, setKbArrangeId] = useState<string | null>(null)
  const [gridFit, setGridFit] = useState<GridFit>(() =>
    calculateGridFit(window.innerWidth, window.innerHeight)
  )
  const [swipeDx, setSwipeDx] = useState(0)
  const [dragGhost, setDragGhost] = useState<{ x: number; y: number; w: number; h: number; thumb: string | undefined; icon: GameIcon | undefined; launcherArt: string | undefined } | null>(null)
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null)
  const [progress, setProgress] = useState<Progress>(() => loadProgress())
  const [introReady, setIntroReady] = useState(!!onBrowse)

  const handleToggleFav = useCallback((gameId: string) => {
    const next = toggleFavourite(gameId)
    setProgress(next)
  }, [])

  // Gesture ref
  const gestureRef = useRef<GestureState>({
    startX: 0, startY: 0, lastX: 0, lastY: 0,
    gameId: null, pointerId: null, kind: null,
    grabOffsetX: 0, grabOffsetY: 0, orbWidth: 80, orbHeight: 80,
    dragStartSlots: null,
  })
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dwellZoneRef = useRef<'left' | 'right' | null>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastOverIdxRef = useRef<number | null>(null)
  const slotsRef = useRef(slots)
  slotsRef.current = slots
  const containerRef = useRef<HTMLDivElement>(null)
  const neutralTapRef = useRef<{ pointerId: number; x: number; y: number } | null>(null)
  const rootNeutralTapRef = useRef<{ pointerId: number; x: number; y: number } | null>(null)

  const totalPages = Math.ceil(slots.length / PER_PAGE)

  // --- Effects ---
  useEffect(() => {
    setPage(p => Math.min(p, Math.max(0, totalPages - 1)))
  }, [totalPages])

  useEffect(() => { savePage(page) }, [page])
  useEffect(() => { saveSlots(slots) }, [slots])

  // ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver(() => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        setGridFit(calculateGridFit(rect.width, rect.height))
      }
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      clearTimeout(holdTimerRef.current)
      clearTimeout(dwellTimerRef.current)
      clearTimeout(hoverTimerRef.current)
    }
  }, [])

  // Window blur: clean up all gesture/timer state
  useEffect(() => {
    const onBlur = () => {
      clearTimeout(holdTimerRef.current)
      clearTimeout(dwellTimerRef.current)
      clearTimeout(hoverTimerRef.current)
      holdTimerRef.current = undefined
      const g = gestureRef.current
      if (g.pointerId !== null) {
        try { containerRef.current?.releasePointerCapture(g.pointerId) } catch { /* ok */ }
      }
      if (g.dragStartSlots) {
        setSlots(g.dragStartSlots)
        g.dragStartSlots = null
      }
      lastOverIdxRef.current = null
      g.kind = null
      g.gameId = null
      g.pointerId = null
      setDragId(null)
      setSwipeDx(0)
      setDragGhost(null)
      setDropTargetIdx(null)
    }
    window.addEventListener('blur', onBlur)
    return () => window.removeEventListener('blur', onBlur)
  }, [])

  // Exit editing — full cancellation of any active drag
  const exitEditing = useCallback(() => {
    clearTimeout(holdTimerRef.current)
    clearTimeout(dwellTimerRef.current)
    clearTimeout(hoverTimerRef.current)
    holdTimerRef.current = undefined
    hoverTimerRef.current = undefined
    dwellZoneRef.current = null
    lastOverIdxRef.current = null

    const g = gestureRef.current
    // Active drag: restore this drag's snapshot (previous completed drags stay saved)
    if (g.kind === 'drag' && g.dragStartSlots) {
      setSlots(g.dragStartSlots)
      g.dragStartSlots = null
    }
    if (g.pointerId !== null) {
      try { containerRef.current?.releasePointerCapture(g.pointerId) } catch { /* ok */ }
    }
    g.kind = null
    g.gameId = null
    g.pointerId = null

    setEditing(false)
    setDragId(null)
    setKbArrangeId(null)
    setDragGhost(null)
    setDropTargetIdx(null)

    // Blur game cell if currently focused (only if inside this launcher)
    const active = document.activeElement as HTMLElement
    if (active?.classList.contains('book-game-cell') && containerRef.current?.contains(active)) {
      active.blur()
    }
  }, [])

  // --- Keyboard editing ---
  useEffect(() => {
    if (!editing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        exitEditing()
        // Restore focus to Arrange control
        setTimeout(() => {
          const arrangeBtn = containerRef.current?.parentElement?.querySelector('.book-arrange-btn, .wm-tool-arrange') as HTMLElement
          arrangeBtn?.focus()
        }, 0)
        return
      }
      const id = kbArrangeId
      if (!id) return
      const idx = slots.indexOf(id)
      if (idx === -1) return

      let targetIdx = -1
      if (e.key === 'ArrowLeft') targetIdx = idx - 1
      else if (e.key === 'ArrowRight') targetIdx = idx + 1
      else if (e.key === 'ArrowUp') targetIdx = idx - gridFit.cols
      else if (e.key === 'ArrowDown') targetIdx = idx + gridFit.cols
      else return

      e.preventDefault()
      if (targetIdx < 0 || targetIdx >= slots.length) return

      const newSlots = moveSlot(slots, id, targetIdx)
      setSlots(newSlots)
      const newPage = Math.floor(targetIdx / PER_PAGE)
      setPage(newPage)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [editing, kbArrangeId, slots, exitEditing, gridFit])

  // Focus the kbArrangeId cell
  useEffect(() => {
    if (!kbArrangeId) return
    const el = containerRef.current?.querySelector(`[data-game-id="${kbArrangeId}"]`) as HTMLElement | null
    el?.focus()
  }, [kbArrangeId, page])

  // --- Pointer gesture handlers ---
  const clearGesture = useCallback(() => {
    clearTimeout(holdTimerRef.current)
    clearTimeout(dwellTimerRef.current)
    holdTimerRef.current = undefined
    const g = gestureRef.current
    g.kind = null
    g.gameId = null
    g.pointerId = null
  }, [])

  const initDragGhost = useCallback((gameId: string, clientX: number, clientY: number, container: HTMLElement) => {
    const g = gestureRef.current
    const cell = container.querySelector(`[data-game-id="${gameId}"]`) as HTMLElement | null
    if (cell) {
      const orbRect = getOrbRect(cell)
      g.grabOffsetX = clientX - orbRect.left
      g.grabOffsetY = clientY - orbRect.top
      g.orbWidth = orbRect.width
      g.orbHeight = orbRect.height
    } else {
      g.grabOffsetX = 32
      g.grabOffsetY = 32
      g.orbWidth = 80
      g.orbHeight = 80
    }
    g.dragStartSlots = [...slotsRef.current]
    lastOverIdxRef.current = null
    clearTimeout(hoverTimerRef.current)
    const dragGame = gameById(gameId)
    setDragGhost({
      x: clientX - g.grabOffsetX,
      y: clientY - g.grabOffsetY,
      w: g.orbWidth,
      h: g.orbHeight,
      thumb: dragGame?.meta.thumb,
      icon: dragGame?.meta.icon,
      launcherArt: dragGame ? getLauncherArt(dragGame.meta.id, dragGame.meta.thumb) : undefined,
    })
  }, [])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gestureRef.current.pointerId !== null) return

    const cell = (e.target as HTMLElement)?.closest('[data-game-id]') as HTMLElement | null
    const gameId = cell?.getAttribute('data-game-id') || null
    const target = e.target as HTMLElement

    // Track neutral tap candidate: down on blank area (not game cell, toolbar, nav, etc.)
    const isNeutral = !target.closest('[data-game-id]') &&
      !target.closest('.book-top') &&
      !target.closest('.book-nav') &&
      !target.closest('.book-arrange-entry') &&
      !target.closest('.bo-overlay')
    if (editing && isNeutral) {
      neutralTapRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
    } else {
      neutralTapRef.current = null
    }

    const g = gestureRef.current
    g.startX = e.clientX
    g.startY = e.clientY
    g.lastX = e.clientX
    g.lastY = e.clientY
    g.gameId = gameId
    g.pointerId = e.pointerId
    g.kind = 'undecided'

    const nativeContainer = e.currentTarget

    if (editing && gameId) {
      g.kind = 'drag'
      neutralTapRef.current = null
      setDragId(gameId)
      setKbArrangeId(null)
      initDragGhost(gameId, e.clientX, e.clientY, nativeContainer)
      try { nativeContainer.setPointerCapture(e.pointerId) } catch { /* ok */ }
      return
    }

    if (gameId) {
      const pid = e.pointerId
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = undefined
        sound.tap()
        g.kind = 'drag'
        neutralTapRef.current = null
        setEditing(true)
        setDragId(gameId)
        initDragGhost(gameId, g.lastX, g.lastY, nativeContainer)
        try { nativeContainer.setPointerCapture(pid) } catch { /* ok */ }
      }, HOLD_MS)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current
    if (g.pointerId !== e.pointerId) return

    g.lastX = e.clientX
    g.lastY = e.clientY
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (g.kind === 'undecided') {
      if (dist > TAP_RADIUS) {
        clearTimeout(holdTimerRef.current)
        holdTimerRef.current = undefined
        if (Math.abs(dx) > Math.abs(dy)) {
          g.kind = 'swipe'
          setSwipeDx(dx)
        } else {
          clearGesture()
        }
      }
      return
    }

    if (g.kind === 'swipe') {
      setSwipeDx(dx)
      return
    }

    // Drag: ghost tracking + live insertion + edge dwell
    if (g.kind === 'drag' && dragId) {
      setDragGhost(prev => prev ? {
        ...prev,
        x: e.clientX - g.grabOffsetX,
        y: e.clientY - g.grabOffsetY,
      } : prev)

      // Find slot under pointer (data-slot-index on .book-slot wrappers or empty divs)
      const elemAtPoint = document.elementFromPoint?.(e.clientX, e.clientY)
      const slotEl = elemAtPoint?.closest('[data-slot-index]') as HTMLElement | null
      const slotIdx = slotEl ? parseInt(slotEl.getAttribute('data-slot-index')!, 10) : null
      // Don't target the slot that currently holds the dragged game
      const curDragIdx = slotsRef.current.indexOf(dragId)
      const effectiveIdx = (slotIdx !== null && slotIdx !== curDragIdx) ? slotIdx : null
      setDropTargetIdx(effectiveIdx)

      // Hover dwell for live reorder
      if (effectiveIdx !== null && effectiveIdx !== lastOverIdxRef.current) {
        lastOverIdxRef.current = effectiveIdx
        clearTimeout(hoverTimerRef.current)
        const targetIdx = effectiveIdx
        hoverTimerRef.current = window.setTimeout(() => {
          const curSlots = slotsRef.current
          if (curSlots.includes(dragId)) {
            const container = containerRef.current
            const oldRects = container ? captureRects(container) : new Map()
            const newSlots = moveSlot(curSlots, dragId, targetIdx)
            setSlots(newSlots)
            if (container) {
              requestAnimationFrame(() => flipAnimateCells(container, oldRects))
            }
          }
        }, HOVER_DWELL_MS)
      } else if (effectiveIdx === null) {
        lastOverIdxRef.current = null
        clearTimeout(hoverTimerRef.current)
      }

      const rect = e.currentTarget.getBoundingClientRect()
      let zone: 'left' | 'right' | null = null
      if (e.clientX < rect.left + EDGE_INSET && page > 0) zone = 'left'
      else if (e.clientX > rect.right - EDGE_INSET && page < totalPages - 1) zone = 'right'

      if (zone !== dwellZoneRef.current) {
        clearTimeout(dwellTimerRef.current)
        dwellZoneRef.current = zone
        if (zone === 'left') {
          dwellTimerRef.current = window.setTimeout(() => {
            dwellZoneRef.current = null
            // Clear stale hover from previous page
            clearTimeout(hoverTimerRef.current)
            hoverTimerRef.current = undefined
            lastOverIdxRef.current = null
            setPage(p => Math.max(0, p - 1))
          }, DWELL_MS)
        } else if (zone === 'right') {
          dwellTimerRef.current = window.setTimeout(() => {
            dwellZoneRef.current = null
            // Clear stale hover from previous page
            clearTimeout(hoverTimerRef.current)
            hoverTimerRef.current = undefined
            lastOverIdxRef.current = null
            setPage(p => Math.min(totalPages - 1, p + 1))
          }, DWELL_MS)
        }
      }
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current
    if (g.pointerId !== e.pointerId) return

    clearTimeout(holdTimerRef.current)
    clearTimeout(dwellTimerRef.current)
    holdTimerRef.current = undefined

    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    const dist = Math.sqrt(dx * dx + dy * dy)
    const savedGameId = g.gameId
    const savedKind = g.kind
    const candidate = neutralTapRef.current

    if (savedKind === 'drag' && dragId) {
      try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* ok */ }
      clearTimeout(hoverTimerRef.current)

      // Resolve final drop target: if hover dwell hasn't fired yet, commit now
      const elemAtPoint = document.elementFromPoint?.(e.clientX, e.clientY)
      const slotEl = elemAtPoint?.closest('[data-slot-index]') as HTMLElement | null
      const slotIdx = slotEl ? parseInt(slotEl.getAttribute('data-slot-index')!, 10) : null
      const curDragIdx = slotsRef.current.indexOf(dragId)
      const finalIdx = (slotIdx !== null && slotIdx !== curDragIdx) ? slotIdx : null

      if (finalIdx !== null && slotsRef.current.includes(dragId)) {
        const container = containerRef.current
        const oldRects = container ? captureRects(container) : new Map()
        const newSlots = moveSlot(slotsRef.current, dragId, finalIdx)
        setSlots(newSlots)
        if (container) {
          requestAnimationFrame(() => flipAnimateCells(container, oldRects))
        }
      }

      neutralTapRef.current = null
      lastOverIdxRef.current = null
      setDragId(null)
      setDragGhost(null)
      setDropTargetIdx(null)
      g.dragStartSlots = null
      g.pointerId = null
      g.kind = null
      g.gameId = null
      return
    }

    if (savedKind === 'swipe' || (savedKind === 'undecided' && Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy))) {
      if (dx < -SWIPE_THRESHOLD && page < totalPages - 1) {
        setPage(p => Math.min(totalPages - 1, p + 1))
      } else if (dx > SWIPE_THRESHOLD && page > 0) {
        setPage(p => Math.max(0, p - 1))
      }
      setSwipeDx(0)
      neutralTapRef.current = null
      g.pointerId = null
      g.kind = null
      g.gameId = null
      return
    }

    // Neutral tap exit: candidate matches and movement <=TAP_RADIUS
    if (candidate && candidate.pointerId === e.pointerId && dist <= TAP_RADIUS && editing) {
      exitEditing()
      neutralTapRef.current = null
      g.pointerId = null
      g.kind = null
      g.gameId = null
      return
    }

    // Tap
    if (savedKind === 'undecided' && savedGameId && !editing) {
      onPlay(savedGameId)
    }

    neutralTapRef.current = null
    g.pointerId = null
    g.kind = null
    g.gameId = null
  }

  const handlePointerCancel = () => {
    try {
      if (gestureRef.current.pointerId !== null && containerRef.current) {
        containerRef.current.releasePointerCapture(gestureRef.current.pointerId)
      }
    } catch { /* ok */ }
    const g = gestureRef.current
    if (g.dragStartSlots) {
      setSlots(g.dragStartSlots)
      g.dragStartSlots = null
    }
    clearTimeout(hoverTimerRef.current)
    neutralTapRef.current = null
    lastOverIdxRef.current = null
    setDragId(null)
    setSwipeDx(0)
    setDragGhost(null)
    setDropTargetIdx(null)
    clearGesture()
  }

  // Click handler: keyboard/AX only
  const handleBubbleClick = (e: React.MouseEvent<HTMLButtonElement>, gameId: string) => {
    if (e.detail !== 0) return
    if (editing) return
    onPlay(gameId)
  }

  // Root background neutral tap handlers (outside grid container)
  const handleRootPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editing) return

    const target = e.target as HTMLElement
    // Skip if on grid, toolbar, nav, arrange button, or intro
    if (target.closest('.book-grid-container') ||
        target.closest('.book-top') ||
        target.closest('.book-nav') ||
        target.closest('.book-arrange-entry') ||
        target.closest('.bo-overlay')) {
      return
    }

    rootNeutralTapRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
  }

  const handleRootPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const candidate = rootNeutralTapRef.current
    if (!candidate || candidate.pointerId !== e.pointerId || !editing) {
      rootNeutralTapRef.current = null
      return
    }

    const dx = e.clientX - candidate.x
    const dy = e.clientY - candidate.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist <= TAP_RADIUS) {
      exitEditing()
    }
    rootNeutralTapRef.current = null
  }

  const handleRootPointerCancel = () => {
    rootNeutralTapRef.current = null
  }

  // Arrange button handler
  const enterArrange = useCallback(() => {
    if (!editing) {
      setEditing(true)
    }
    // Pick the first occupied slot on current page
    const startIdx = page * PER_PAGE
    const pageSlots = slots.slice(startIdx, startIdx + PER_PAGE)
    const firstOccupied = pageSlots.find(s => s !== null)
    if (firstOccupied) {
      setKbArrangeId(firstOccupied)
    }
  }, [editing, page, slots])

  // --- Pager dots ---
  const maxDots = compact && window.innerWidth <= 320 ? 3 : 5
  let dotStart = Math.max(0, page - Math.floor(maxDots / 2))
  let dotEnd = dotStart + maxDots
  if (dotEnd > totalPages) {
    dotEnd = totalPages
    dotStart = Math.max(0, dotEnd - maxDots)
  }
  const visibleDots = Array.from({ length: dotEnd - dotStart }, (_, i) => dotStart + i)

  return (
    <div
      className="book book-launcher"
      onPointerDown={handleRootPointerDown}
      onPointerUp={handleRootPointerUp}
      onPointerCancel={handleRootPointerCancel}
    >
      <img className="book-art" src={tall} alt="" draggable={false} />

      {!introReady && <BookOpening onDone={() => setIntroReady(true)} />}

      <div className="book-top" inert={!introReady || undefined}>
        {onBrowse && !editing && (
          <button className="wm-tool wm-tool-glass cat-return" aria-label={t('catalogue.all')} title={t('catalogue.all')} onClick={onBrowse}>
            <svg viewBox="0 0 24 24" className="launcher-tool-glyph" aria-hidden><path d="M20 12H4m7-7-7 7 7 7" /></svg>
          </button>
        )}
        <button className="wm-tool wm-tool-glass" aria-label={t('stickers.title')} title={t('stickers.title')} onClick={onStickers}>
          <LauncherToolGlyph kind="album" />
        </button>
        <Tools
          onLocale={onLocale}
          appearance="glass"
          onArrange={compact ? enterArrange : undefined}
          arranging={compact && editing}
          onDone={compact && editing ? exitEditing : undefined}
        />
      </div>

      <div
        ref={containerRef}
        className={`book-grid-container${editing ? ' editing' : ''}`}
        inert={!introReady || undefined}
        style={{ '--cols': gridFit.cols, '--rows': gridFit.rows, '--book-orb-size': `${gridFit.orbSize}px`, '--book-grid-max': gridFit.cols === 6 ? '960px' : '680px' } as React.CSSProperties}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={e => e.preventDefault()}
      >
        <div className="book-pages-scroll" style={{ transform: `translateX(calc(${-page * 100}% + ${swipeDx}px))`, ...(swipeDx !== 0 ? { transition: 'none' } : {}) }}>
          {Array.from({ length: totalPages }).map((_, pageIdx) => {
            const isOffscreen = pageIdx !== page
            const pageSlots = slots.slice(pageIdx * PER_PAGE, pageIdx * PER_PAGE + PER_PAGE)
            return (
              <div
                key={pageIdx}
                className="book-page"
                aria-hidden={isOffscreen || undefined}
                inert={isOffscreen || undefined}
              >
                <div className="book-page-grid">
                  {pageSlots.map((slot, i) => {
                    const slotIndex = pageIdx * PER_PAGE + i
                    if (slot === null) {
                      // Empty slot
                      return (
                        <div
                          key={`empty-${slotIndex}`}
                          className={`book-slot book-slot-empty${dropTargetIdx === slotIndex ? ' drop-target' : ''}`}
                          data-slot-index={slotIndex}
                        />
                      )
                    }
                    const g = gameById(slot)
                    if (!g) return <div key={`missing-${slotIndex}`} className="book-slot book-slot-empty" data-slot-index={slotIndex} />
                    return (
                      <div key={g.meta.id} className="book-slot" data-slot-index={slotIndex}>
                        <button
                          data-game-id={g.meta.id}
                          className={`book-game-cell${dragId === g.meta.id ? ' dragging' : ''}${kbArrangeId === g.meta.id ? ' kb-arrange' : ''}${dropTargetIdx === slotIndex ? ' drop-target' : ''}`}
                          onClick={e => handleBubbleClick(e, g.meta.id)}
                          tabIndex={isOffscreen ? -1 : 0}
                          onContextMenu={e => {
                            if (!editing) {
                              e.preventDefault()
                              setEditing(true)
                            }
                          }}
                          aria-label={`${makeGameT(g.strings, locale)('title')}, ${t(`skill.${g.meta.skill}`)}`}
                        >
                          <div className="book-cell-circle">
                            {getLauncherArt(g.meta.id, g.meta.thumb)
                              ? <img src={getLauncherArt(g.meta.id, g.meta.thumb)!} alt="" draggable={false} />
                              : <Icon icon={g.meta.icon} className="book-cell-fallback" />
                            }
                          </div>
                          <div className="book-cell-badge" aria-hidden>
                            <CategoryGlyph skill={g.meta.skill} />
                          </div>
                          <div className="book-cell-title">{makeGameT(g.strings, locale)('title')}</div>
                        </button>
                        {!editing && (
                          <span
                            className="book-cell-fav"
                            onPointerDown={e => { e.stopPropagation() }}
                          >
                            <FavButton
                              on={isFavourite(progress, g.meta.id)}
                              onToggle={() => handleToggleFav(g.meta.id)}
                              tabIndex={isOffscreen ? -1 : 0}
                            />
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="book-nav" inert={!introReady || undefined}>
        <button
          className="book-nav-arrow book-nav-left"
          disabled={page === 0}
          onClick={() => setPage(p => Math.max(0, p - 1))}
          aria-label={t('map.left')}
        >
          ‹
        </button>
        <div className="book-nav-dots">
          {visibleDots.map(i => (
            <button
              key={i}
              className={`book-nav-dot${i === page ? ' on' : ''}`}
              onClick={() => setPage(i)}
              aria-label={`${i + 1}`}
              aria-current={i === page ? 'page' : undefined}
            />
          ))}
        </div>
        <button
          className="book-nav-arrow book-nav-right"
          disabled={page === totalPages - 1}
          onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
          aria-label={t('map.right')}
        >
          ›
        </button>
      </div>

      {!compact && (
        <div className="book-arrange-entry" inert={!introReady || undefined}>
          <button
            className={`book-arrange-btn${editing ? ' book-edit-done' : ''}`}
            onClick={editing ? exitEditing : enterArrange}
          >
            {editing ? t('book.done') : t('book.arrange')}
          </button>
        </div>
      )}

      {dragGhost && createPortal(
        <div
          className="book-drag-ghost"
          aria-hidden
          style={{ left: dragGhost.x, top: dragGhost.y, '--book-orb-size': `${dragGhost.w}px` } as React.CSSProperties}
        >
          <div className="book-cell-circle">
            {dragGhost.launcherArt || dragGhost.thumb
              ? <img src={dragGhost.launcherArt || dragGhost.thumb!} alt="" draggable={false} />
              : dragGhost.icon ? <Icon icon={dragGhost.icon} className="book-cell-fallback" /> : null
            }
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
