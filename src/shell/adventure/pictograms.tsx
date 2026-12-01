import type { Reward } from './chapter'

/**
 * The picture on each mission's pin, so the mission reads without words: a letter for the post, an acorn for the
 * shop, a brush for the paints, a bridge, a cake for the feast and a lantern for the fireflies. Deep teal on gold.
 */
export function Pictogram({ kind }: { kind: Reward }) {
  return (
    <svg className="adv-picto" viewBox="0 0 48 48" aria-hidden focusable="false">
      {PICTOS[kind]}
    </svg>
  )
}

const PICTOS: Record<Reward, React.ReactNode> = {
  mail: (
    <>
      <rect x="8" y="13" width="32" height="23" rx="3.5" className="pf-paper" />
      <path d="M9.5 15.5 24 27l14.5-11.5" className="pf-line" />
      <circle cx="24" cy="27.5" r="3.6" className="pf-seal" />
    </>
  ),
  shop: (
    <>
      <path d="M10 22c0-7 6.5-10.5 14-10.5S38 15 38 22z" className="pf-ink" />
      <path d="M24 11.5c0-3 1.5-5 4-6" className="pf-line" />
      <path d="M12.5 22h23c0 9.5-5 17-11.5 19.5C17.5 39 12.5 31.5 12.5 22z" className="pf-paper" />
      <path d="M17 26c.5 4 2.5 7.5 5 9" className="pf-thin" />
    </>
  ),
  bunting: (
    <>
      <path d="M33 7.5c2.5-1.5 6 0 6.5 2.5L26 30.5l-5-3.5z" className="pf-ink" />
      <path d="M21 27l5 3.5c-1 4.5-5 9-11.5 9.5 2-2.5 1-6 2.5-9.5.8-2 2.4-3.3 4-3.5z" className="pf-seal" />
      <circle cx="12" cy="13" r="3.4" className="pf-rose" />
      <circle cx="19.5" cy="9.5" r="3" className="pf-sky" />
      <circle cx="10" cy="22" r="2.8" className="pf-leaf" />
    </>
  ),
  bridge: (
    <>
      <path d="M5 33c4-11 11-15 19-15s15 4 19 15" className="pf-thick" />
      <path d="M12 34c2-6 6.5-9 12-9s10 3 12 9z" className="pf-paper" />
      <path d="M5 33v5M43 33v5M5 38h38" className="pf-line" />
      <path d="M14 21.5v-4M24 18v-4.5M34 21.5v-4" className="pf-line" />
    </>
  ),
  cottage: (
    <>
      <path d="M9 26h30v4c0 5-4 9-9 9H18c-5 0-9-4-9-9z" className="pf-paper" />
      <path d="M11 26c0-6 5.5-10.5 13-10.5S37 20 37 26z" className="pf-seal" />
      <path d="M24 15.5V11" className="pf-line" />
      <circle cx="24" cy="9" r="2.6" className="pf-rose" />
      <path d="M15 21.5c1.8 1.6 3.6 1.6 5.4 0 1.8 1.6 3.6 1.6 5.4 0 1.8 1.6 3.6 1.6 5.4 0" className="pf-thin" />
    </>
  ),
  lanterns: (
    <>
      <path d="M24 4.5v5" className="pf-line" />
      <rect x="17" y="9" width="14" height="4" rx="1.5" className="pf-ink" />
      <path d="M13.5 17c0-2.5 2-4 4.5-4h12c2.5 0 4.5 1.5 4.5 4v14c0 2.5-2 4-4.5 4H18c-2.5 0-4.5-1.5-4.5-4z" className="pf-paper" />
      <path d="M24 18c3.2 3 3.4 6 0 10.5-3.4-4.5-3.2-7.5 0-10.5z" className="pf-seal" />
      <rect x="17" y="35" width="14" height="4" rx="1.5" className="pf-ink" />
    </>
  ),
}

/** One of the chapter's six leaves: a green-gold leaf once won, a faint outline until then. */
export function Leaf({ on, fresh = false }: { on: boolean; fresh?: boolean }) {
  return (
    <svg className={`adv-leaf${on ? ' on' : ''}${fresh ? ' fresh' : ''}`} viewBox="0 0 24 24" aria-hidden focusable="false">
      <path d="M5 19C4 11 9 4.5 20 4c.5 10-5 16-13 15.5z" className="adv-leaf-blade" />
      <path d="M5.5 19.5c3-4.5 6.5-8 11-11.5" className="adv-leaf-vein" />
    </svg>
  )
}
