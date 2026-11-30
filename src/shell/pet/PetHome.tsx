import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useLocale, useT, type AppKey } from '../../i18n'
import { LiveMonster, type MonsterApi } from '../../kit/monster/LiveMonster'
import { skins } from '../../kit/monster/skins'
import { adoptPet, givePresent, loadPet, markShown, nextGrowth, petScale, sizeOf, placePresent, type Pet, type Present } from '../../kit/pet'
import { sound } from '../../kit/sound'
import { speak, stopSpeaking } from '../../kit/voice'
import { FURNITURE } from './furniture'
import { depth, place, roomLayout, unplace, type RoomLayout } from './layout'
import { PetRoom } from './PetRoom'

/** The monster's size at scale 1. */
const MW = 236
const MH = 264
/** Where the monster stands in its room (fractions of the floor). */
const HOME = { x: 0.5, y: 0.42 }
/** Where the five monsters wait to be picked: three at the back, two in front. */
const SEATS = [
  { x: 0.08, y: 0.06 },
  { x: 0.5, y: 0.0 },
  { x: 0.92, y: 0.06 },
  { x: 0.27, y: 0.86 },
  { x: 0.73, y: 0.86 },
]

type Step = 'pick' | 'name' | 'home'

/**
 * The player's own monster at home. The first visit is an adoption: five monsters wait in the empty room, the
 * child taps one, the others hop away, and it gets a name. Later visits show the monster in its room, with the
 * presents the games sent home: a gift box to unwrap, and furniture to drag wherever the child likes.
 */
export function PetHome({ onHome, onPlay }: { onHome: () => void; onPlay: () => void }) {
  const t = useT()
  const locale = useLocale()
  const box = useRef<HTMLDivElement>(null)
  const layer = useRef<SVGGElement | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [pet, setPet] = useState<Pet | null>(loadPet)
  const [step, setStep] = useState<Step>(() => (pet ? 'home' : 'pick'))
  const [chosen, setChosen] = useState<number | null>(null)
  const [gone, setGone] = useState(false)
  const [own, setOwn] = useState<string | null>(null)
  const [say, setSay] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [popped, setPopped] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: Present; at: { x: number; y: number }; dx: number; dy: number } | null>(null)
  const api = useRef<MonsterApi | null>(null)
  const pickers = useRef<(MonsterApi | null)[]>([])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])

  const hush = useRef(0)
  const talk = (text: string, stay = false) => {
    setSay(text)
    speak(text, locale)
    // In the room the line goes away after a while, so it never hides the wall for long.
    window.clearTimeout(hush.current)
    if (!stay) hush.current = window.setTimeout(() => setSay(null), 5000)
  }
  useEffect(() => () => window.clearTimeout(hush.current), [])

  // A hello when the room opens.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (step === 'pick') talk(t('pet.choose'), true)
      else if (pet && sizeOf(pet.stars) > (pet.shown ?? 0)) {
        // It grew while the child was out playing: a little celebration first.
        markShown()
        talk(t('pet.grew'))
        api.current?.happy()
      } else if (pet?.fresh?.length) talk(t('pet.giftOpen'), true)
      else talk(t('pet.welcome2'))
    }, 500)
    return () => {
      window.clearTimeout(id)
      stopSpeaking()
    }
    // Once, when the room first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const l = size.w ? roomLayout(size.w, size.h) : null

  const pick = (i: number) => {
    if (chosen !== null) return
    setChosen(i)
    sound.tap()
    pickers.current.forEach((p, j) => j !== i && p?.leave(() => undefined))
    pickers.current[i]?.happy()
    window.setTimeout(() => setGone(true), 1400)
    setStep('name')
    talk(t('pet.chosen'), true)
  }

  const name = (n: string) => {
    if (chosen === null || !n.trim()) return
    adoptPet(chosen, n)
    // A welcome present, so the first thing in the new room is unwrapping something.
    givePresent()
    setPet(loadPet())
    setStep('home')
    setOwn(null)
    talk(t('pet.hello', { name: n.trim() }))
    window.setTimeout(() => api.current?.happy(), 50)
  }

  const unwrap = () => {
    const id = pet?.fresh?.[0] as Present | undefined
    if (!id || opening) return
    setOpening(true)
    ;[523, 659, 784].forEach((f, i) => sound.tone(f, 0.12, 'triangle', 0.12, i * 0.09))
    window.setTimeout(() => {
      placePresent(id, FURNITURE[id].at)
      setPet(loadPet())
      setPopped(id)
      setOpening(false)
      api.current?.happy()
      talk(t(`pet.giftGot.${id}` as AppKey))
    }, 650)
  }

  /** Client pixels to room pixels. */
  const local = (e: { clientX: number; clientY: number }) => {
    const r = layer.current?.ownerSVGElement?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }

  const itemSize = (id: Present, at: { x: number; y: number }, lay: RoomLayout) => {
    const f = FURNITURE[id]
    const k = lay.fk * (f.zone === 'wall' ? 1 : depth(at.y))
    return { k, iw: f.w * k, ih: f.h * k }
  }

  const grab = (id: Present, e: ReactPointerEvent) => {
    if (!l || !pet) return
    e.stopPropagation()
    const at = pet.placed[id]
    const { iw, ih } = itemSize(id, at, l)
    const spot = place(l, FURNITURE[id].zone, at, iw, ih)
    const p = local(e)
    layer.current?.setPointerCapture?.(e.pointerId)
    setDrag({ id, at, dx: spot.x - p.x, dy: spot.y - p.y })
    sound.tap()
  }

  const move = (e: ReactPointerEvent) => {
    api.current?.look({ x: e.clientX, y: e.clientY })
    if (!drag || !l) return
    const p = local(e)
    const { iw, ih } = itemSize(drag.id, drag.at, l)
    setDrag({ ...drag, at: unplace(l, FURNITURE[drag.id].zone, { x: p.x + drag.dx, y: p.y + drag.dy }, iw, ih) })
  }

  const drop = () => {
    api.current?.look(null)
    if (!drag) return
    placePresent(drag.id, drag.at)
    setPet(loadPet())
    setDrag(null)
    sound.tone(330, 0.08, 'triangle', 0.1)
  }

  const growth = pet ? nextGrowth(pet.stars) : null
  const names = t('pet.names').split(/,\s*/)

  return (
    <div className="pet-home" ref={box}>
      {l && (
        <PetRoom layout={l}>
          <g ref={layer} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
            {/* The whole room catches the finger, so the eyes follow it and drags never slip off a thing. */}
            <rect width={l.w} height={l.h} fill="transparent" />
            {pet && step === 'home' ? (
              <Furnished
                l={l}
                pet={pet}
                drag={drag}
                popped={popped}
                opening={opening}
                grab={grab}
                unwrap={unwrap}
                monster={
                  <LiveMonster
                    ref={api}
                    skin={skins[pet.skin % skins.length]}
                    enterFrom={0}
                    onPoke={() => {
                      api.current?.tickle()
                      sound.tone(880, 0.06, 'sine', 0.1)
                      sound.tone(990, 0.06, 'sine', 0.1, 0.08)
                    }}
                  />
                }
                itemSize={itemSize}
              />
            ) : (
              SEATS.map((seat, i) => {
                if (gone && i !== chosen) return null
                const at = i === chosen ? HOME : seat
                const s = l.u * (i === chosen ? petScale(0) * 0.92 : 0.46) * depth(at.y)
                const p = place(l, 'floor', at, MW * s, MH * s)
                return (
                  <g key={i} className="pet-spot" style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${s})` }}>
                    <LiveMonster ref={(a) => void (pickers.current[i] = a)} skin={skins[i]} enterFrom={0} onPoke={() => pick(i)} />
                  </g>
                )
              })
            )}
          </g>
        </PetRoom>
      )}

      <div className="pet-top">
        <button className="pet-round" onClick={onHome} aria-label={t('pet.back')}>
          <svg viewBox="0 0 24 24" aria-hidden focusable="false">
            <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {pet && step === 'home' && (
          <button className="pet-plate" onClick={() => talk(growth ? t('pet.stars', { n: pet.stars, left: growth.left }) : t('pet.grown', { n: pet.stars }))}>
            <span className="pet-name">{pet.name}</span>
            <span className="pet-grow">
              <Star />
              <span className="pet-bar">
                <span style={{ width: `${(growth ? growth.part : 1) * 100}%` }} />
              </span>
            </span>
          </button>
        )}
      </div>

      {say && (
        <div className="pet-say" key={say}>
          <p>{say}</p>
          <button className="fml-listen" onClick={() => speak(say, locale, true)} aria-label={t('pet.listen')}>
            <svg viewBox="0 0 24 24" aria-hidden focusable="false">
              <path d="M4 9 H8 L13 5 V19 L8 15 H4Z" fill="currentColor" />
              <path d="M16 9 Q18.5 12 16 15 M18.5 6.5 Q23 12 18.5 17.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      <div className="pet-tray">
        {step === 'name' ? (
          own === null ? (
            <div className="pet-names">
              {names.map((n) => (
                <button key={n} className="pet-chip" onClick={() => name(n)}>
                  {n}
                </button>
              ))}
              <button className="pet-chip pet-chip-own" onClick={() => setOwn('')}>
                {t('pet.ownName')}
              </button>
            </div>
          ) : (
            <form
              className="pet-own"
              onSubmit={(e) => {
                e.preventDefault()
                name(own)
              }}
            >
              <input autoFocus value={own} maxLength={16} placeholder={t('pet.namePlaceholder')} onChange={(e) => setOwn(e.target.value)} />
              <button className="pet-chip pet-ok" disabled={!own.trim()}>
                {t('pet.ok')}
              </button>
            </form>
          )
        ) : step === 'home' ? (
          <button className="pet-play" onClick={onPlay}>
            <MiniCookie />
            {t('pet.play')}
          </button>
        ) : null}
      </div>
    </div>
  )
}

interface FurnishedProps {
  l: RoomLayout
  pet: Pet
  drag: { id: Present; at: { x: number; y: number } } | null
  popped: string | null
  opening: boolean
  grab: (id: Present, e: ReactPointerEvent) => void
  unwrap: () => void
  monster: React.ReactNode
  itemSize: (id: Present, at: { x: number; y: number }, l: RoomLayout) => { k: number; iw: number; ih: number }
}

/** The monster and its things, back to front: the wall, the rug, then whatever stands on the floor by depth. */
function Furnished({ l, pet, drag, popped, opening, grab, unwrap, monster, itemSize }: FurnishedProps) {
  const ids = Object.keys(pet.placed).filter((id): id is Present => id in FURNITURE)
  const at = (id: Present) => (drag?.id === id ? drag.at : pet.placed[id])
  const thing = (id: Present) => {
    const a = at(id)
    const f = FURNITURE[id]
    const { k, iw, ih } = itemSize(id, a, l)
    const p = place(l, f.zone, a, iw, ih)
    const held = drag?.id === id
    return (
      <g key={id} className={held ? 'pet-thing pet-held' : 'pet-thing'} style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${k * (held ? 1.06 : 1)})` }} onPointerDown={(e) => grab(id, e)}>
        <g className={popped === id ? 'pet-pop' : undefined}>{f.art}</g>
      </g>
    )
  }
  const ps = l.u * petScale(pet.stars) * 0.92 * depth(HOME.y)
  const pp = place(l, 'floor', HOME, MW * ps, MH * ps)
  const standing: { y: number; el: React.ReactNode }[] = ids
    .filter((id) => FURNITURE[id].zone === 'floor')
    .map((id) => ({ y: at(id).y, el: thing(id) }))
  standing.push({
    y: HOME.y,
    el: (
      <g key="pet" className="pet-spot" style={{ transform: `translate(${pp.x}px, ${pp.y}px) scale(${ps})` }}>
        {monster}
      </g>
    ),
  })
  const fresh = pet.fresh?.length ? pet.fresh[0] : null
  if (fresh) {
    const gk = l.fk * 1.25 * depth(0.9)
    const gp = place(l, 'floor', { x: 0.78, y: 0.9 }, 90 * gk, 90 * gk)
    standing.push({
      y: 0.9,
      el: (
        <g key="gift" className="pet-thing" style={{ transform: `translate(${gp.x}px, ${gp.y}px) scale(${gk})` }} onPointerDown={unwrap}>
          <Gift open={opening} />
        </g>
      ),
    })
  }
  return (
    <>
      {ids.filter((id) => FURNITURE[id].zone === 'wall').map(thing)}
      {ids.filter((id) => FURNITURE[id].zone === 'flat').map(thing)}
      {standing.sort((a, b) => a.y - b.y).map((s) => s.el)}
    </>
  )
}

/** A present waiting to be unwrapped: it wobbles until tapped, then the lid flies off. */
function Gift({ open }: { open: boolean }) {
  return (
    <g className={open ? 'pet-gift pet-gift-open' : 'pet-gift'}>
      <ellipse cy="2" rx="50" ry="11" fill="#241a3c" opacity="0.25" />
      <g className="pet-gift-box">
        <rect x="-40" y="-70" width="80" height="70" rx="8" fill="#8364e4" />
        <rect x="8" y="-70" width="32" height="70" rx="8" fill="#5a3fc0" />
        <rect x="-9" y="-70" width="18" height="70" fill="#f2c14e" />
        <rect x="2" y="-70" width="7" height="70" fill="#d89a2a" />
        {[-26, 24].map((x) =>
          [-52, -22].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#fff6dc" opacity="0.8" />),
        )}
      </g>
      <g className="pet-gift-lid">
        <rect x="-46" y="-86" width="92" height="22" rx="7" fill="#ab90f6" />
        <rect x="10" y="-86" width="36" height="22" rx="7" fill="#8364e4" />
        <rect x="-10" y="-86" width="20" height="22" fill="#f8cf7c" />
        <path d="M0 -86 C-18 -112 -44 -104 -34 -90 C-28 -84 -12 -84 0 -86Z" fill="#f2c14e" />
        <path d="M0 -86 C18 -112 44 -104 34 -90 C28 -84 12 -84 0 -86Z" fill="#d89a2a" />
        <circle cy="-88" r="8" fill="#f8cf7c" />
      </g>
    </g>
  )
}

function Star() {
  return (
    <svg className="pet-star" viewBox="-12 -12 24 24" aria-hidden focusable="false">
      <path d="M0 -10.5 L3.1 -3.6 L10.5 -3.2 L4.8 1.7 L6.6 9.2 L0 5.2 L-6.6 9.2 L-4.8 1.7 L-10.5 -3.2 L-3.1 -3.6Z" fill="#f2c14e" stroke="#d89a2a" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function MiniCookie() {
  return (
    <svg className="pet-cookie" viewBox="-40 -40 80 80" aria-hidden focusable="false">
      <circle r="36" fill="#c98f47" />
      <circle cy="-3" r="33" fill="#ecbd6f" />
      {[
        [-14, -12],
        [12, -16],
        [16, 8],
        [-8, 12],
        [0, -2],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#6b4031" />
      ))}
    </svg>
  )
}
