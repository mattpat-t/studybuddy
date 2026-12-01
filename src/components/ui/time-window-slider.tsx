"use client";

/**
 * Time Window Slider: from 21st.dev (sltowl/matte-hours-slider, id 35689; MIT, port of SLtowl's "Matte" slider),
 * restyled for Sticker Club. Values are minutes since midnight (WIB); default step is 30 minutes (DESIGN.md §6).
 * Changes from upstream: controlled values, minute-based formatting, minimum window length, sticker styling,
 * Indonesian labels. Keyboard: each handle is a native range input (arrow keys move by one step).
 */

import * as React from "react";

export interface TimeWindowSliderProps {
  min?: number;
  max?: number;
  step?: number;
  minGap?: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  label?: string;
  className?: string;
}

export function formatMinutes(m: number) {
  const h = Math.floor(m / 60);
  return `${String(h).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;
}

export default function TimeWindowSlider({
  min = 6 * 60,
  max = 24 * 60,
  step = 30,
  minGap = 60,
  value,
  onChange,
  label = "Jam nugas",
  className,
}: TimeWindowSliderProps) {
  const id = React.useId();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [low, high] = value;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const dragging = React.useRef<"low" | "high" | null>(null);

  const setLow = (v: number) => onChange([Math.min(v, high - minGap), high]);
  const setHigh = (v: number) => onChange([low, Math.max(v, low + minGap)]);

  const fromPointer = (clientX: number) => {
    const rect = trackRef.current!.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - 14) / (rect.width - 28)));
    return Math.round((min + ratio * (max - min)) / step) * step;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).tagName === "INPUT") return;
    const v = fromPointer(e.clientX);
    dragging.current = Math.abs(v - low) <= Math.abs(v - high) ? "low" : "high";
    trackRef.current!.setPointerCapture(e.pointerId);
    (dragging.current === "low" ? setLow : setHigh)(v);
    e.preventDefault();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !trackRef.current!.hasPointerCapture(e.pointerId)) return;
    (dragging.current === "low" ? setLow : setHigh)(fromPointer(e.clientX));
  };
  const end = () => (dragging.current = null);

  const marks = [];
  for (let m = Math.ceil(min / 360) * 360; m <= max; m += 360) marks.push(m);

  return (
    <fieldset className={["space-y-2", className].filter(Boolean).join(" ")}>
      <legend className="sr-only">{label}</legend>
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">{label}</span>
        <output htmlFor={`${id}-low ${id}-high`} className="font-heading text-xl font-semibold tabular-nums">
          {formatMinutes(low)} – {formatMinutes(high)}
        </output>
      </div>
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        className="relative h-11 touch-none select-none"
      >
        <span aria-hidden className="absolute inset-x-[14px] top-1/2 h-3 -translate-y-1/2 rounded-full border-2 border-ink bg-sunny-50">
          <span className="absolute inset-y-0 rounded-full bg-cobalt" style={{ left: `${pct(low)}%`, right: `${100 - pct(high)}%` }} />
        </span>
        {(["low", "high"] as const).map((which) => {
          const v = which === "low" ? low : high;
          return (
            <input
              key={which}
              id={`${id}-${which}`}
              type="range"
              min={min}
              max={max}
              step={step}
              value={v}
              aria-label={which === "low" ? "Jam mulai" : "Jam selesai"}
              aria-valuetext={formatMinutes(v)}
              onChange={(e) => (which === "low" ? setLow : setHigh)(Number(e.target.value))}
              className="tws-thumb pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent"
            />
          );
        })}
      </div>
      <div aria-hidden className="flex justify-between px-[6px] text-xs text-muted-foreground tabular-nums">
        {marks.map((m) => (
          <span key={m}>{String(m / 60).padStart(2, "0")}</span>
        ))}
      </div>
    </fieldset>
  );
}
