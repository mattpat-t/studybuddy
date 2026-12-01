import { cn } from "@/lib/utils";

/** Wordmark: Fredoka + a small book sticker (DESIGN.md §11). */
export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const s = size === "sm" ? 28 : 40;
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true" className="-rotate-6">
        <rect x="3" y="3" width="34" height="34" rx="10" fill="#fff" />
        <rect x="6" y="6" width="28" height="28" rx="8" fill="var(--cobalt)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M12 13.5c2.5-1 5.5-1 8 .8 2.5-1.8 5.5-1.8 8-.8v13c-2.5-1-5.5-1-8 .8-2.5-1.8-5.5-1.8-8-.8v-13Z" fill="#fff" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M20 14.3v13" stroke="var(--ink)" strokeWidth="1.8" />
        <circle cx="31" cy="9" r="4" fill="var(--sunny)" stroke="var(--ink)" strokeWidth="1.8" />
      </svg>
      <span className={cn("font-heading font-bold tracking-tight", size === "sm" ? "text-xl" : "text-2xl")}>
        Study<span className="text-cobalt">Buddy</span>
      </span>
    </span>
  );
}
