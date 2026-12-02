import { useRef, useState } from "react";
import { useTimeouts } from "../../kit/hooks";
import { makeRng } from "../../kit/random";
import { PaintedScene, worldStyle, type PaintedView } from "../../kit/painted";
import { SceneTool } from "../../kit/scene";
import { useStage } from "../../kit/SceneShell";
import { sound } from "../../kit/sound";
import { Emoji } from "../../kit/stickers";
import type { GameProps } from "../../kit/types";
import owlHappy from "./art/owl-happy.webp";
import owl from "./art/owl.webp";
import workshopTall from "./art/workshop-tall.webp";
import workshop from "./art/workshop.webp";
import {
  PUZZLES,
  canPour,
  isDone,
  isSolved,
  makePuzzle,
  pointsFor,
  pour,
  sizeFor,
  top,
  type Tube,
} from "./logic";

type ViewId = "wide" | "tall";

/** The colour workshop; the tubes stand on its bench (and, upright with many tubes, also on the rug in front). */
const VIEWS: PaintedView<ViewId>[] = [
  {
    id: "wide",
    painting: workshop,
    world: { w: 1280, h: 800 },
    focus: { x: 60, y: 250, w: 1160, h: 470 },
    play: { x: 290, y: 400, w: 810, h: 260 },
    ground: "#a25018",
    sayAt: { x: 130, y: 340 },
  },
  {
    id: "tall",
    painting: workshopTall,
    world: { w: 720, h: 1025 },
    focus: { x: 0, y: 260, w: 720, h: 680 },
    ground: "#e48734",
    sayAt: { x: 380, y: 255 },
  },
];

/** Where the tubes stand (each row's floor line and span), the size of one layer of liquid, and the owl. */
const BENCH: Record<
  ViewId,
  {
    rows: { y: number; left: number; right: number }[];
    layer: number;
    perRow: number;
    owl: { x: number; bottom: number; h: number };
  }
> = {
  wide: {
    rows: [{ y: 655, left: 290, right: 1100 }],
    layer: 52,
    perRow: 9,
    owl: { x: 150, bottom: 660, h: 300 },
  },
  tall: {
    rows: [
      { y: 568, left: 20, right: 700 },
      { y: 905, left: 20, right: 560 },
    ],
    layer: 60,
    perRow: 5,
    owl: { x: 630, bottom: 1015, h: 265 },
  },
};

/** Shapes shown on the liquid in the high contrast theme. */
const SYMBOLS = ["●", "▲", "■", "★", "♥", "◆", "✚"];

/** Hex colours matching .cs-c0…c6; used for the stream overlay. */
const COLORS = ["#e2607e", "#f2c14e", "#62a6e6", "#3fb0a8", "#a48cf0", "#f39a5a", "#7cc552"];

/** Pour animation duration in ms; 0 when the user prefers reduced motion. */
const pourMs = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 480;

type PourAnim = {
  from: number;
  to: number;
  color: number;
  /** 1 = dest right/below, -1 = dest left/above (controls tilt direction). */
  dir: 1 | -1;
  /** Stream endpoints in bench painting coordinates (source adjusted for peak transform). */
  sx: number; sy: number; dx: number; dy: number;
  /** Tube state mid-pour (source drained, destination filled) for visual continuity. */
  midTubes: Tube[];
};

export default function ColorSort({ level, seed, t, onFinish }: GameProps) {
  const rng = useRef(makeRng(seed)).current;
  const newPuzzle = (n: number) => {
    const { colors, cap, empty } = sizeFor(level, n);
    return { ...makePuzzle(rng, colors, cap, empty), colors };
  };
  const [puzzle, setPuzzle] = useState(() => newPuzzle(0));
  const [tubes, setTubes] = useState<Tube[]>(puzzle.tubes);
  const [history, setHistory] = useState<Tube[][]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(0);
  const stage = useStage(PUZZLES, onFinish);
  const over = stage.over;
  const [message, setMessage] = useState(t("pickTube"));
  const [wobble, setWobble] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [pouring, setPouring] = useState<PourAnim | null>(null);
  const later = useTimeouts();
  const { cap } = puzzle;

  // Tube opening positions and layout metadata, updated each render.
  const tubePosRef = useRef<{ x: number; y: number }[]>([]);
  const layoutRef = useRef<{ layer: number; cap: number } | null>(null);

  const miss = (i: number, key: string) => {
    stage.slip();
    setWobble(i);
    later(() => setWobble(null), 400);
    setMessage(t(key));
  };

  const tap = (i: number) => {
    if (over || busy || pouring) return;
    if (picked === null) {
      if (tubes[i].length === 0 || isDone(tubes[i], cap)) {
        sound.tap();
        return;
      }
      sound.pop();
      setPicked(i);
      setMessage(t("pourIt"));
      return;
    }
    if (picked === i) {
      sound.tap();
      setPicked(null);
      setMessage(t("pickTube"));
      return;
    }
    if (!canPour(tubes, picked, i, cap)) {
      setPicked(null);
      miss(i, tubes[i].length >= cap ? "full" : "noFit");
      return;
    }

    const result = pour(tubes, picked, i, cap);
    const next = result.tubes;
    const srcIdx = picked;
    const pours = moves + 1;
    setHistory((h) => [...h, tubes]);
    setMoves(pours);
    setPicked(null);

    /**
     * Apply post-pour state once tubes are committed. Called after the visual
     * animation (or immediately when reduced-motion skips animation).
     * Uses closure values — not state setter functions — so React StrictMode
     * never double-invokes side effects.
     */
    const afterPour = (committedNext: Tube[]) => {
      sound.tone(520 + committedNext[i].length * 80, 0.08, "triangle", 0.12);
      if (isDone(committedNext[i], cap)) {
        setCheer(true);
        later(() => setCheer(false), 1300);
      }
      if (isSolved(committedNext, cap)) {
        setMessage(t("solved"));
        setBusy(true);
        // Use the closure value directly — not inside a setState updater —
        // so StrictMode double-invocations cannot duplicate stage.good or the timer.
        const ns = solved + 1;
        setSolved(ns);
        if (stage.good(pointsFor(puzzle.colors, pours, puzzle.par))) return;
        later(() => {
          const p = newPuzzle(ns);
          setPuzzle(p);
          setTubes(p.tubes);
          setHistory([]);
          setMoves(0);
          setBusy(false);
          setMessage(t("pickTube"));
        }, 1200);
        return;
      }
      const anyPour = committedNext.some((_, a) =>
        committedNext.some((_, b) => canPour(committedNext, a, b, cap) && !isDone(committedNext[a], cap)),
      );
      setMessage(anyPour ? t("pickTube") : t("stuck"));
    };

    const ms = pourMs();
    if (ms === 0) {
      // Reduced motion: commit immediately with no visual delay.
      setTubes(next);
      afterPour(next);
      return;
    }

    // Animated pour: show lift/tilt + stream.
    // Stream source is offset to the peak-transformed mouth position (tube lifts and tilts).
    const sp = tubePosRef.current[srcIdx];
    const dp = tubePosRef.current[i];
    const layout = layoutRef.current ?? { layer: 52, cap };
    const tubeH = (layout.cap + 0.45) * layout.layer;
    const dir = (dp?.x ?? 0) >= (sp?.x ?? 0) ? 1 : -1;
    const tiltRad = (dir * 18 * Math.PI) / 180;
    // Peak mouth: tube rotates around its bottom-center by tiltRad, then lifts 0.55em.
    const psx = (sp?.x ?? 0) + tubeH * Math.sin(tiltRad);
    const psy = (sp?.y ?? 0) + tubeH * (1 - Math.cos(tiltRad)) - 0.55 * layout.layer;
    // Destination: approach from slightly above its mouth (liquid falls in).
    const pdy = (dp?.y ?? 0) + layout.layer * 0.1;

    setPouring({
      from: srcIdx,
      to: i,
      color: top(tubes[srcIdx]) ?? 0,
      dir,
      sx: psx, sy: psy,
      dx: dp?.x ?? 0, dy: pdy,
      midTubes: next,
    });

    later(() => {
      setPouring(null);
      setTubes(next);
      afterPour(next);
    }, ms);
  };

  const undo = () => {
    if (over || busy || pouring || history.length === 0) return;
    sound.tap();
    setTubes(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setPicked(null);
    setMessage(t("pickTube"));
  };

  const restart = () => {
    if (over || busy || pouring || history.length === 0) return;
    sound.tap();
    setTubes(puzzle.tubes);
    setHistory([]);
    setPicked(null);
    setMessage(t("pickTube"));
  };

  return (
    <PaintedScene
      views={VIEWS}
      say={<Emoji e={message} />}
      stage={stage}
      className="color-sort"
      glow={{ x: 50, y: 34 }}
      trayHeight={110}
      tray={
        <div className="cs-tools">
          <SceneTool
            kind="undo"
            label={t("undo")}
            onPress={undo}
            disabled={history.length === 0}
          />
          <SceneTool
            kind="restart"
            label={t("restart")}
            onPress={restart}
            disabled={history.length === 0}
          />
        </div>
      }
    >
      {(view) => {
        const at = BENCH[view];
        const rows = Math.ceil(tubes.length / at.perRow);
        const per = Math.ceil(tubes.length / rows);

        // Update tube opening positions and layout metadata so tap() can read them.
        tubes.forEach((_, i) => {
          const row = Math.floor(i / per);
          const inRow = Math.min(per, tubes.length - row * per);
          const { y, left, right } = at.rows[row];
          const gap = Math.min((right - left) / per, at.layer * 2.6);
          const x = (left + right) / 2 + (i - row * per - (inRow - 1) / 2) * gap;
          tubePosRef.current[i] = { x, y: y - (cap + 0.45) * at.layer };
        });
        layoutRef.current = { layer: at.layer, cap };

        // During a pour, render the mid-state tubes so the source drains and
        // destination fills visually in sync with the stream animation.
        const displayTubes = pouring ? pouring.midTubes : tubes;

        return (
          <>
            {/* The painter owl cheers whenever a tube is filled with one colour. */}
            <div
              className={`cs-owl${cheer ? " cs-cheer" : ""}`}
              style={worldStyle(at.owl.x, at.owl.bottom, at.owl.h)}
            >
              <img
                src={owl}
                alt=""
                draggable={false}
                className={cheer ? "cs-off" : ""}
              />
              <img
                src={owlHappy}
                alt=""
                draggable={false}
                className={cheer ? "" : "cs-off"}
              />
            </div>
            <div
              className="cs-bench"
              key={solved}
              style={{ fontSize: at.layer }}
            >
              {/* Stream: a coloured bar between source and destination tube openings during a pour. */}
              {pouring && (() => {
                const { sx, sy, dx, dy, color } = pouring;
                const len = Math.hypot(dx - sx, dy - sy);
                if (len < 2) return null;
                const angle = Math.atan2(dy - sy, dx - sx) * 180 / Math.PI;
                const cx = (sx + dx) / 2, cy = (sy + dy) / 2;
                return (
                  <div
                    className="cs-stream"
                    aria-hidden
                    style={{
                      left: cx,
                      top: cy,
                      width: len,
                      transform: `translate(-50%, -50%) rotate(${angle}deg)`,
                      background: COLORS[color] ?? "#888",
                    }}
                  />
                );
              })()}
              {displayTubes.map((tube, i) => {
                const row = Math.floor(i / per);
                const inRow = Math.min(per, displayTubes.length - row * per);
                const { y, left, right } = at.rows[row];
                const gap = Math.min((right - left) / per, at.layer * 2.6);
                const x =
                  (left + right) / 2 + (i - row * per - (inRow - 1) / 2) * gap;
                const isSrc = pouring?.from === i;
                const isDst = pouring?.to === i;
                return (
                  <div key={i} className="cs-spot" style={{ left: x, top: y }}>
                    <button
                      className={[
                        "cs-tube",
                        picked === i ? "cs-picked" : "",
                        wobble === i ? "cs-wobble" : "",
                        isDone(tube, cap) ? "cs-done" : "",
                        isSrc ? "cs-pouring-src" : "",
                        isDst ? "cs-pouring-dst" : "",
                      ].filter(Boolean).join(" ")}
                      style={{
                        height: `${cap + 0.45}em`,
                        ...(isSrc ? { ["--cs-tilt" as string]: pouring!.dir * 18 } : {}),
                      }}
                      onPointerDown={() => tap(i)}
                      aria-label={t("tube", { n: i + 1 })}
                    >
                      {tube.map((c, k) => (
                        <span
                          key={k}
                          className={`cs-layer cs-c${c}`}
                          data-sym={SYMBOLS[c]}
                        />
                      ))}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        );
      }}
    </PaintedScene>
  );
}
