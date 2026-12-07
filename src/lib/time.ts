import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

export const TZ = "Asia/Jakarta";
const WIB_OFFSET_MIN = 7 * 60;

/** Minutes two windows overlap (0 if they don't). Mirrors public.overlap_minutes(). */
export function overlapMinutes(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  const ms = Math.min(aEnd.getTime(), bEnd.getTime()) - Math.max(aStart.getTime(), bStart.getTime());
  return Math.max(0, Math.floor(ms / 60_000));
}

/** Shifts a UTC instant to a Date whose UTC fields read as WIB wall-clock time. */
function toWib(d: Date) {
  return new Date(d.getTime() + WIB_OFFSET_MIN * 60_000);
}

/** "09.00" in WIB, regardless of the viewer's device timezone. */
export function jam(d: Date | string) {
  const w = toWib(new Date(d));
  return `${String(w.getUTCHours()).padStart(2, "0")}.${String(w.getUTCMinutes()).padStart(2, "0")}`;
}

/** "Sel, 2 Des" in WIB. */
export function tanggalPendek(d: Date | string) {
  const w = toWib(new Date(d));
  const local = new Date(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate());
  return format(local, "EEE, d MMM", { locale: localeId });
}

/** "bareng 3 jam" / "bareng 1,5 jam" / "bareng 45 menit" */
export function durasiBareng(menit: number) {
  if (menit < 60) return `bareng ${menit} menit`;
  const j = menit / 60;
  const s = Number.isInteger(j) ? String(j) : j.toFixed(1).replace(".", ",");
  return `bareng ${s} jam`;
}

/** Build a UTC Date from a WIB calendar date (yyyy-mm-dd) and minutes since midnight. */
export function wibToDate(ymd: string, minutes: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutes - WIB_OFFSET_MIN));
}

/** Today's date in WIB as yyyy-mm-dd. */
export function hariIniWib(now = new Date()) {
  return toWib(now).toISOString().slice(0, 10);
}
