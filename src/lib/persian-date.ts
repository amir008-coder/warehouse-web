import * as jalaali from "jalaali-js";

export function toShamsi(dateStr: string | Date): string {
  try {
    const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    if (isNaN(date.getTime())) return String(dateStr);
    const { jy, jm, jd } = jalaali.toJalaali(date);
    return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
  } catch {
    return String(dateStr);
  }
}

export function toGregorian(shamsi: string): string {
  try {
    const parts = shamsi.replace(/-/g, "/").split("/");
    if (parts.length !== 3) return shamsi;
    const [jy, jm, jd] = parts.map(Number);
    const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
    return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
  } catch {
    return shamsi;
  }
}

export function todayShamsi(): string {
  return toShamsi(new Date());
}

export function formatPersianDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "—";
    const { jy, jm, jd } = jalaali.toJalaali(d);
    const time = d.toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")} – ${time}`;
  } catch {
    return "—";
  }
}
