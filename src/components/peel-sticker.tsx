"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { StickerLayer } from "@/components/ui/sticker-peel";

// The peel engine is a ~70 KB canvas component, so it loads only where it's shown.
const StickerPeel = dynamic(() => import("@/components/ui/sticker-peel").then((m) => m.StickerPeel), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse rounded-[24px] bg-sunny-50" />,
});

/**
 * Peelable sticker (21st.dev Sticker Peel), styled with Sticker Club tokens.
 * With reduced motion it shows a static image of the same sticker instead of the canvas.
 */
export function PeelSticker({
  art,
  label,
  backingText = "STUDYBUDDY",
  children,
  className,
  fallback,
}: {
  art: StickerLayer[];
  label: string;
  backingText?: string;
  children?: React.ReactNode;
  className?: string;
  fallback: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{fallback}</div>;
  return (
    <div className={className}>
      <StickerPeel
        art={art}
        artViewBox="-2 -2 104 104"
        controls={false}
        finishes={["white", "sparkle", "prism"]}
        defaultFinish="sparkle"
        restickDelay={900}
        backingText={backingText}
        backing="#fff1cc"
        backingInk="#f2d98a"
        background="transparent"
        grid="transparent"
        ink="#1f2a44"
        muted="#5b6478"
        font="var(--font-nunito), system-ui, sans-serif"
        ariaLabel={label}
        style={{ width: "100%", height: "100%" }}
      >
        {children}
      </StickerPeel>
    </div>
  );
}
