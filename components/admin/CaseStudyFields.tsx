"use client";

import { useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { CaseStudy } from "@/lib/career/schemas";

export const emptyCaseStudy: CaseStudy = { context: "", problem: "", approach: "", lessons: "", metrics: [], architectureImage: "", confidential: true };

/** Case-study editor for a project: context, problem, approach, results (metrics), diagram, lessons. */
export default function CaseStudyFields({ value, onChange, slug }: { value: CaseStudy; onChange: (v: CaseStudy) => void; slug: string }) {
  const set = <K extends keyof CaseStudy>(k: K, v: CaseStudy[K]) => onChange({ ...value, [k]: v });
  const imgRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file); fd.append("context", `project:${slug || "untitled"}`);
    const r = await fetch("/api/upload", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({}));
    setUploading(false);
    if (r.url) set("architectureImage", r.url);
  };
  const area = (k: "context" | "problem" | "approach" | "lessons", label: string, hint: string, rows = 3) => (
    <div className="full"><label className="label" htmlFor={`cs-${k}`}>{label} <span className="muted">{hint}</span></label><textarea id={`cs-${k}`} className="in" rows={rows} value={value[k]} onChange={(e) => set(k, e.target.value)} /></div>
  );
  return (
    <div className="formgrid">
      {area("context", "Context", "(where this ran, who it served)")}
      {area("problem", "Problem", "(what was broken or missing, and why it mattered)")}
      {area("approach", "Approach", "(design, key decisions and trade-offs; one per line)", 6)}
      <div className="full">
        <label className="label">Results <span className="muted">(up to 6 numbers)</span></label>
        {value.metrics.map((m, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "120px 1fr auto", gap: 8, marginBottom: 8 }}>
            <input className="in" aria-label="Metric value" placeholder="70%" value={m.value} onChange={(e) => set("metrics", value.metrics.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
            <input className="in" aria-label="Metric label" placeholder="less surcharge exposure" value={m.label} onChange={(e) => set("metrics", value.metrics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <button type="button" className="btn t" aria-label="Remove metric" onClick={() => set("metrics", value.metrics.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button>
          </div>
        ))}
        {value.metrics.length < 6 && <button type="button" className="btn s" onClick={() => set("metrics", [...value.metrics, { value: "", label: "" }])}><Icon name="plus" size={14} /> Add result</button>}
      </div>
      <div className="full">
        <label className="label">Architecture diagram</label>
        <input ref={imgRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" className="btn s" disabled={uploading} onClick={() => imgRef.current?.click()}><Icon name="image" size={14} /> {uploading ? "Uploading…" : value.architectureImage ? "Replace diagram" : "Upload diagram"}</button>
          {value.architectureImage && <><a className="btn s t" href={value.architectureImage} target="_blank" rel="noopener noreferrer">View <Icon name="ext" size={12} /></a><button type="button" className="btn s t" onClick={() => set("architectureImage", "")}>Remove</button></>}
        </div>
      </div>
      {area("lessons", "What I'd do differently", "")}
      <div className="full">
        <label className="switch" role="switch" aria-checked={value.confidential} tabIndex={0} onClick={() => set("confidential", !value.confidential)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set("confidential", !value.confidential); } }}>
          <span className={"tr" + (value.confidential ? "" : " off")} />
          <span><b>Client work (details anonymised)</b><br /><span className="muted" style={{ fontSize: 12.5 }}>Shows a note that names and internal data are left out.</span></span>
        </label>
      </div>
    </div>
  );
}
