"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

/** Edit a list of short strings: add, remove, move up. Enter in the box adds the item. */
export default function ListEditor({ id, label, value, onChange, placeholder, hint }: {
  id: string; label: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string; hint?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => { const t = draft.trim(); if (t && !value.includes(t)) onChange([...value, t]); setDraft(""); };
  const move = (i: number) => { if (i === 0) return; const v = [...value]; [v[i - 1], v[i]] = [v[i], v[i - 1]]; onChange(v); };
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: value.length ? 8 : 0 }}>
        {value.map((v, i) => (
          <span key={v + i} className="pill info nodot" style={{ gap: 4 }}>
            {i > 0 && <button type="button" className="btn t" style={{ padding: 0 }} aria-label={`Move ${v} earlier`} onClick={() => move(i)}>‹</button>}
            {v}
            <button type="button" className="btn t" style={{ padding: 0 }} aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><Icon name="x" size={12} /></button>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input id={id} className="in" value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn s" onClick={add}><Icon name="plus" size={14} /> Add</button>
      </div>
      {hint && <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>{hint}</p>}
    </div>
  );
}
