"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

export type ChipOption = { value: string; label: string; color?: { bg: string; fg: string } };

/**
 * Selectable chips with an animated check (Chip Group pattern, DESIGN.md §3). Single or multi select.
 * Rendered as toggle buttons so it works with keyboard and screen readers.
 */
export function ChoiceChips({
  label,
  options,
  value,
  onChange,
  multiple = false,
  max,
  className,
}: {
  label: string;
  options: ChipOption[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  max?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  // Only animate the check after a click: chips already selected on first render must look the same
  // on the server and in the browser (otherwise React reports a hydration mismatch).
  const [touched, setTouched] = useState(false);
  function toggle(v: string) {
    setTouched(true);
    if (!multiple) return onChange([v]);
    if (value.includes(v)) return onChange(value.filter((x) => x !== v));
    if (max && value.length >= max) return;
    onChange([...value, v]);
  }
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-4 text-sm font-bold transition-[background-color,box-shadow,transform] active:translate-y-px",
              on ? "shadow-[var(--shadow-press)]" : "bg-white hover:bg-sunny-50",
            )}
            style={on ? { background: o.color?.bg ?? "var(--sunny)", color: o.color?.fg ?? "var(--ink)" } : undefined}
          >
            {on ? (
              <motion.span
                initial={reduced || !touched ? false : { scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                <Check className="size-4" strokeWidth={3} aria-hidden />
              </motion.span>
            ) : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
