// @ts-ignore
import jalaali from "jalaali-js";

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