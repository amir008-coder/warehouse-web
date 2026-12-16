"use client";

import { useState, type InputHTMLAttributes, type KeyboardEvent } from "react";

export type Suggestion = { name: string; code: string; unit: string; stock: number | null };

// یکسان‌سازی حروف عربی/فارسی، ارقام و نیم‌فاصله برای جستجو
const normalize = (text: string) => text.toLowerCase()
  .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ")
  .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
  .trim();

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "onSelect"> & {
  value: string;
  suggestions: Suggestion[];
  onChange: (value: string) => void;
  onPick: (suggestion: Suggestion) => void;
};

export default function SuggestInput({ value, suggestions, onChange, onPick, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = normalize(value);
  const matches = open && query
    ? suggestions.filter((s) => normalize(`${s.name} ${s.code}`).includes(query)).slice(0, 8)
    : [];

  function pick(s: Suggestion) { onPick(s); setOpen(false); setActive(-1); }
  function onKeyDown(e: KeyboardEvent) {
    if (!matches.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % matches.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active <= 0 ? matches.length - 1 : active - 1); }
    else if (e.key === "Enter" && matches[active]) { e.preventDefault(); pick(matches[active]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="relative">
      <input {...props} className="neu-input" value={value} autoComplete="off" onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }} />
      {matches.length > 0 && (
        <ul className="suggest-list" role="listbox">
          {matches.map((s, i) => (
            <li key={`${s.name}|${s.code}|${s.unit}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.preventDefault(); pick(s); }}>
              <strong>{s.name}</strong>
              <span>{[s.code, s.unit, s.stock === null ? "" : `موجودی ${s.stock.toLocaleString("fa-IR")}`].filter(Boolean).join("، ")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
