import type { LocationId } from './chapter'

/** Location pictogram: a recognizable icon for each of the five forest locations. */
export function LocationPicto({ loc }: { loc: LocationId }) {
  return (
    <svg className="adv-picto" viewBox="0 0 48 48" aria-hidden focusable="false">
      {LOC_PICTOS[loc]}
    </svg>
  )
}

const LOC_PICTOS: Record<LocationId, React.ReactNode> = {
  // Post office: an envelope
  village: (
    <>
      <rect x="8" y="13" width="32" height="23" rx="3.5" className="pf-paper" />
      <path d="M9.5 15.5 24 27l14.5-11.5" className="pf-line" />
      <circle cx="24" cy="27.5" r="3.6" className="pf-seal" />
    </>
  ),
  // Market: an acorn
  market: (
    <>
      <path d="M10 22c0-7 6.5-10.5 14-10.5S38 15 38 22z" className="pf-ink" />
      <path d="M24 11.5c0-3 1.5-5 4-6" className="pf-line" />
      <path d="M12.5 22h23c0 9.5-5 17-11.5 19.5C17.5 39 12.5 31.5 12.5 22z" className="pf-paper" />
      <path d="M17 26c.5 4 2.5 7.5 5 9" className="pf-thin" />
    </>
  ),
  // Meadow: a paintbrush
  meadow: (
    <>
      <path d="M33 7.5c2.5-1.5 6 0 6.5 2.5L26 30.5l-5-3.5z" className="pf-ink" />
      <path d="M21 27l5 3.5c-1 4.5-5 9-11.5 9.5 2-2.5 1-6 2.5-9.5.8-2 2.4-3.3 4-3.5z" className="pf-seal" />
      <circle cx="12" cy="13" r="3.4" className="pf-rose" />
      <circle cx="19.5" cy="9.5" r="3" className="pf-sky" />
      <circle cx="10" cy="22" r="2.8" className="pf-leaf" />
    </>
  ),
  // River: a bridge
  river: (
    <>
      <path d="M5 33c4-11 11-15 19-15s15 4 19 15" className="pf-thick" />
      <path d="M12 34c2-6 6.5-9 12-9s10 3 12 9z" className="pf-paper" />
      <path d="M5 33v5M43 33v5M5 38h38" className="pf-line" />
      <path d="M14 21.5v-4M24 18v-4.5M34 21.5v-4" className="pf-line" />
    </>
  ),
  // Hill: a lantern
  hill: (
    <>
      <path d="M24 4.5v5" className="pf-line" />
      <rect x="17" y="9" width="14" height="4" rx="1.5" className="pf-ink" />
      <path d="M13.5 17c0-2.5 2-4 4.5-4h12c2.5 0 4.5 1.5 4.5 4v14c0 2.5-2 4-4.5 4H18c-2.5 0-4.5-1.5-4.5-4z" className="pf-paper" />
      <path d="M24 18c3.2 3 3.4 6 0 10.5-3.4-4.5-3.2-7.5 0-10.5z" className="pf-seal" />
      <rect x="17" y="35" width="14" height="4" rx="1.5" className="pf-ink" />
    </>
  ),
}

/** One progress pip for a location: filled when an activity there is done. */
export function ProgressPip({ on, fresh = false }: { on: boolean; fresh?: boolean }) {
  return (
    <span className={`adv-pip${on ? ' on' : ''}${fresh ? ' fresh' : ''}`} aria-hidden />
  )
}

/** A check mark for completed locations. */
export function CheckMark() {
  return (
    <svg className="adv-check-mark" viewBox="0 0 24 24" aria-hidden focusable="false">
      <path d="M6 12.5l4 4 8-9" />
    </svg>
  )
}
