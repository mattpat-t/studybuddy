/** Stable tilt between -3° and +3° derived from an id, so stickers don't wobble between renders (DESIGN.md §4.6). */
export function tiltFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 61) - 30) / 10;
}

export const COURSE_COLOR: Record<string, { bg: string; fg: string }> = {
  cobalt: { bg: "var(--cobalt)", fg: "#ffffff" },
  sunny: { bg: "var(--sunny)", fg: "var(--ink)" },
  bubblegum: { bg: "var(--bubblegum)", fg: "var(--ink)" },
  mint: { bg: "var(--mint)", fg: "var(--ink)" },
  tangerine: { bg: "var(--tangerine)", fg: "var(--ink)" },
};
