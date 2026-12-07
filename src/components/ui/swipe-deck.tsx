"use client";

/**
 * Swipe Deck: from 21st.dev (ddoemonn/swipe-deck, id 23568), restyled for Sticker Club (DESIGN.md §4.8, §5, §7).
 * Changes from upstream: sticker card surface, ±12° tilt, 120px decision distance, "AJAK!"/"LEWAT" stamps,
 * 56px round buttons, Ctrl+Z undo, and `undoLocked` so a swipe that already became a match can't be undone.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Check, RotateCcw, X } from "lucide-react";

const SWIPE_SPRING = { type: "spring", stiffness: 300, damping: 26 } as const; // DESIGN.md §4.8
const DISCLOSE = { type: "spring", stiffness: 150, damping: 27, mass: 1 } as const;
const LEAVE = [0.4, 0, 1, 1] as const;

export type SwipeChoice = "left" | "right";
export type SwipeIntent = { dir: -1 | 0 | 1; step: number };
export type SwipeDeckFlow = { dir: -1 | 1; kind: "decide" | "undo" };

const BLANK: SwipeIntent = { dir: 0, step: 0 };

export type UseSwipeDeckOptions = {
  count: number;
  threshold?: number;
  steps?: number;
  flick?: number;
  onDecide?: (index: number, choice: SwipeChoice) => void;
  onUndo?: (index: number) => void;
  disabled?: boolean;
  undoLocked?: boolean;
};

export function useSwipeDeck({
  count,
  threshold = 120,
  steps = 6,
  flick = 520,
  onDecide,
  onUndo,
  disabled = false,
  undoLocked = false,
}: UseSwipeDeckOptions) {
  const total = Math.max(0, Math.floor(count));
  const grain = Math.max(1, Math.floor(steps));
  const reach = Math.max(1, threshold);

  const [decisions, setDecisions] = useState<SwipeChoice[]>([]);
  const [flow, setFlow] = useState<SwipeDeckFlow>({ dir: 1, kind: "decide" });
  const [intent, setIntent] = useState<SwipeIntent>(BLANK);

  const index = Math.min(decisions.length, total);

  const len = useRef(decisions.length);
  const size = useRef(total);
  const made = useRef(decisions);
  const decided = useRef(onDecide);
  const reverted = useRef(onUndo);
  useLayoutEffect(() => {
    len.current = decisions.length;
    size.current = total;
    made.current = decisions;
    decided.current = onDecide;
    reverted.current = onUndo;
  });

  const clear = useCallback(() => setIntent((prev) => (prev.step === 0 && prev.dir === 0 ? prev : BLANK)), []);

  const decide = useCallback(
    (choice: SwipeChoice) => {
      if (disabled) return;
      const at = len.current;
      if (at >= size.current) return;
      len.current = at + 1;
      setDecisions((prev) => [...prev, choice]);
      setFlow({ dir: choice === "right" ? 1 : -1, kind: "decide" });
      setIntent(BLANK);
      decided.current?.(at, choice);
    },
    [disabled],
  );

  const undo = useCallback(() => {
    if (disabled || undoLocked) return;
    const at = len.current;
    if (at === 0) return;
    const last = made.current[at - 1];
    len.current = at - 1;
    setDecisions((prev) => prev.slice(0, prev.length - 1));
    setFlow({ dir: last === "right" ? 1 : -1, kind: "undo" });
    setIntent(BLANK);
    reverted.current?.(at - 1);
  }, [disabled, undoLocked]);

  const report = useCallback(
    (dx: number) => {
      const step = Math.min(grain, Math.round((Math.abs(dx) / reach) * grain));
      const dir: -1 | 0 | 1 = step === 0 ? 0 : dx > 0 ? 1 : -1;
      setIntent((prev) => (prev.dir === dir && prev.step === step ? prev : { dir, step }));
    },
    [grain, reach],
  );

  const release = useCallback(
    (dx: number, vx: number) => {
      const far = Math.abs(dx) >= reach;
      const fast = Math.abs(vx) >= flick && Math.abs(dx) >= reach * 0.35;
      if (!far && !fast) {
        clear();
        return;
      }
      decide((far ? dx : vx) > 0 ? "right" : "left");
    },
    [reach, flick, clear, decide],
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        decide("left");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        decide("right");
      } else if ((event.key === "z" && (event.ctrlKey || event.metaKey)) || event.key === "Backspace") {
        event.preventDefault();
        undo();
      } else if (event.key === "Escape") {
        clear();
      }
    },
    [decide, undo, clear],
  );

  useEffect(() => {
    const bail = () => clear();
    const hidden = () => document.hidden && clear();
    window.addEventListener("blur", bail);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", bail);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [clear]);

  return {
    index,
    count: total,
    remaining: total - index,
    done: index >= total,
    decisions,
    flow,
    intent,
    steps: grain,
    canUndo: decisions.length > 0 && !undoLocked,
    decide,
    undo,
    clear,
    report,
    release,
    deckProps: { role: "group" as const, "aria-roledescription": "tumpukan kartu", tabIndex: 0, onKeyDown },
  };
}

type DeckCardProps = {
  depth: number;
  height: number;
  entryX: number;
  active: boolean;
  reduced: boolean;
  label: string;
  intent: SwipeIntent;
  steps: number;
  onMove: (dx: number) => void;
  onRelease: (dx: number, vx: number) => void;
  children: React.ReactNode;
};

function Stamp({ on, strength, side }: { on: boolean; strength: number; side: -1 | 1 }) {
  const right = side === 1;
  return (
    <motion.span
      aria-hidden
      initial={false}
      animate={{ opacity: on ? strength : 0, scale: on ? 1 : 0.9 }}
      transition={{ duration: 0.12 }}
      className={`pointer-events-none absolute top-5 z-20 rounded-[10px] border-[3px] px-3 py-1 font-heading text-2xl font-bold tracking-wide ${
        right
          ? "left-5 -rotate-12 border-cobalt bg-white text-cobalt"
          : "right-5 rotate-12 border-muted-foreground bg-white text-muted-foreground"
      }`}
    >
      {right ? "AJAK!" : "LEWAT"}
    </motion.span>
  );
}

function DeckCard({ depth, height, entryX, active, reduced, label, intent, steps, onMove, onRelease, children }: DeckCardProps) {
  const x = useMotionValue(entryX);
  const rotate = useTransform(x, [-200, 0, 200], reduced ? [0, 0, 0] : [-12, 0, 12], { clamp: false });

  useEffect(() => {
    if (x.get() === 0) return;
    const controls = animate(x, 0, reduced ? { duration: 0 } : DISCLOSE);
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the card re-enters
  }, [x, entryX]);

  const commit = active ? 0 : depth === 1 ? intent.step / steps : 0;
  const y = depth * 12 - commit * 12;
  const scale = 1 - depth * 0.05 + commit * 0.05;

  return (
    <motion.div
      role="group"
      aria-label={label}
      aria-hidden={!active}
      inert={!active}
      variants={{
        exit: (dir: number) => ({
          x: reduced ? dir * 40 : dir * 560,
          opacity: reduced ? 0 : 1,
          zIndex: 12,
          transition: reduced ? { duration: 0.15 } : { x: { duration: 0.3, ease: LEAVE } },
        }),
      }}
      initial={{ y, scale }}
      animate={{ y, scale }}
      exit="exit"
      transition={reduced ? { duration: 0 } : SWIPE_SPRING}
      drag={active ? "x" : false}
      dragDirectionLock
      dragMomentum={false}
      dragElastic={1}
      dragConstraints={{ left: 0, right: 0 }}
      dragTransition={{ bounceStiffness: 300, bounceDamping: 26 }}
      onDrag={(_event, info) => onMove(info.offset.x)}
      onDragEnd={(_event, info) => onRelease(info.offset.x, info.velocity.x)}
      style={{ x, rotate, height, zIndex: 10 - depth, transformOrigin: "50% 100%", touchAction: "pan-y" }}
      className={`sticker-card absolute inset-x-3 top-0 select-none overflow-hidden ${active ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      {children}
      {active ? <Stamp on={intent.dir === 1} strength={intent.step / steps} side={1} /> : null}
      {active ? <Stamp on={intent.dir === -1} strength={intent.step / steps} side={-1} /> : null}
    </motion.div>
  );
}

export type SwipeDeckProps<T> = {
  items: readonly T[];
  itemKey: (item: T) => string;
  itemLabel: (item: T) => string;
  children: (item: T) => React.ReactNode;
  onDecide?: (item: T, choice: SwipeChoice) => void;
  onUndo?: (item: T) => void;
  undoLocked?: boolean;
  label?: string;
  empty?: React.ReactNode;
  height?: number;
  peek?: number;
  className?: string;
};

export function SwipeDeck<T>({
  items,
  itemKey,
  itemLabel,
  children,
  onDecide,
  onUndo,
  undoLocked = false,
  label = "Tumpukan kartu temen nugas",
  empty = "Belum ada yang cocok",
  height = 440,
  peek = 3,
  className = "",
}: SwipeDeckProps<T>) {
  const hintId = useId();
  const reduced = useReducedMotion();

  const deck = useSwipeDeck({
    count: items.length,
    undoLocked,
    onDecide: (at, choice) => {
      const item = items[at];
      if (item !== undefined) onDecide?.(item, choice);
    },
    onUndo: (at) => {
      const item = items[at];
      if (item !== undefined) onUndo?.(item);
    },
  });

  const stack = items.slice(deck.index, deck.index + Math.max(1, peek));
  const current = items[deck.index];
  const round =
    "press inline-grid size-14 place-items-center rounded-full border-2 border-ink transition-opacity disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className={`w-full ${className}`}>
      <div
        aria-label={label}
        aria-describedby={hintId}
        style={{ height: height + 30 }}
        className="relative w-full rounded-[24px] outline-none"
        {...deck.deckProps}
      >
        {deck.done ? <div className="absolute inset-x-3 top-0" style={{ height }}>{empty}</div> : null}
        <AnimatePresence initial={false} custom={deck.flow.dir}>
          {stack.map((item, depth) => (
            <DeckCard
              key={itemKey(item)}
              depth={depth}
              height={height}
              entryX={depth === 0 && deck.flow.kind === "undo" ? deck.flow.dir * 560 : 0}
              active={depth === 0}
              reduced={reduced}
              label={itemLabel(item)}
              intent={deck.intent}
              steps={deck.steps}
              onMove={deck.report}
              onRelease={deck.release}
            >
              {children(item)}
            </DeckCard>
          ))}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex items-center justify-center gap-5">
        <button type="button" aria-label="Lewati" disabled={deck.done} onClick={() => deck.decide("left")} className={`${round} bg-white text-ink`}>
          <X className="size-6" strokeWidth={2.5} aria-hidden />
        </button>
        <button type="button" aria-label="Batalkan swipe terakhir" disabled={!deck.canUndo} onClick={deck.undo} className={`${round} size-12 bg-sunny text-ink`}>
          <RotateCcw className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
        <button type="button" aria-label="Ajak nugas" disabled={deck.done} onClick={() => deck.decide("right")} className={`${round} bg-cobalt text-white`}>
          <Check className="size-6" strokeWidth={3} aria-hidden />
        </button>
      </div>

      <p aria-live="polite" aria-atomic className="sr-only">
        {deck.done || current === undefined ? "Kartu habis" : `${itemLabel(current)}. Kartu ${deck.index + 1} dari ${items.length}.`}
      </p>
      <span id={hintId} className="sr-only">
        Panah kiri untuk lewati, panah kanan untuk ajak, Ctrl+Z untuk membatalkan.
      </span>
    </div>
  );
}

export default SwipeDeck;
