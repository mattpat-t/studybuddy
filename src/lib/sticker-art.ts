import type { StickerLayer } from "@/components/ui/sticker-peel";

// Plain data (not a client module) so server components can build sticker art too.

/** StudyBuddy logo as sticker art (viewBox 0 0 100 100): cobalt tile, open book, sunny dot. */
export const LOGO_ART: StickerLayer[] = [
  { d: "M14 8h62a14 14 0 0 1 14 14v62a14 14 0 0 1-14 14H14A14 14 0 0 1 0 84V22A14 14 0 0 1 14 8Z", fill: "#2f5bea" },
  { d: "M18 30c10-4 21-4 31 3c10-7 21-7 31-3v42c-10-4-21-4-31 3c-10-7-21-7-31-3Z", fill: "#ffffff", atop: true },
  { d: "M47.5 33h3v40h-3Z", fill: "#1f2a44", atop: true },
  { d: "M100 10a10 10 0 1 1-20 0a10 10 0 1 1 20 0Z", fill: "#ffd23f" },
];

/** Round kudos sticker art: coloured disc with a simple star mark. */
export function kudosArt(color: string): StickerLayer[] {
  return [
    { d: "M50 2a48 48 0 1 1 0 96a48 48 0 1 1 0-96Z", fill: color },
    { d: "M50 20l8.8 18 19.8 2.9-14.3 14 3.4 19.7L50 65.3 32.3 74.6l3.4-19.7-14.3-14 19.8-2.9Z", fill: "#ffffff", atop: true },
    { d: "M50 30l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L50 58.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8Z", fill: "#1f2a44", atop: true },
  ];
}

/** Colour behind each kudos sticker (matches KUDOS_ART in components/stickers.tsx). */
export const KUDOS_COLOR: Record<string, string> = {
  penjelas_handal: "#ffd23f",
  tepat_waktu: "#7ed9a6",
  bawa_snack: "#ff8a3d",
  penyemangat: "#ff7aa2",
  fokus_maksimal: "#dce5ff",
  teman_seru: "#ffe1ea",
};
