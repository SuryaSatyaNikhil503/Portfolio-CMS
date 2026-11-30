"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PageHead from "@/components/admin/PageHead";
import Icon from "@/components/ui/Icon";
import ListEditor from "@/components/admin/ListEditor";
import RevisionList from "@/components/admin/RevisionList";
import { emptyResume, type ResumeData } from "@/lib/career/schemas";

type Row = { id: string | null; draft: ResumeData; published: ResumeData | null; publishedAt: string | null; keywords: string[]; sourcePdfUrl: string };
type Exp = ResumeData["experience"][number];
type Edu = ResumeData["education"][number];

const newExp = (): Exp => ({ company: "", role: "", location: "", start: "", end: "Present", bullets: [{ text: "", metric: "" }] });
const newEdu = (): Edu => ({ school: "", degree: "", start: "", end: "", notes: [] });

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const v = [...arr]; [v[i], v[j]] = [v[j], v[i]]; return v;
}

function RowTools({ onUp, onDown, onRemove, label }: { onUp: () => void; onDown: () => void; onRemove: () => void; label: string }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      <button type="button" className="btn t" aria-label={`Move ${label} up`} onClick={onUp}>↑</button>
      <button type="button" className="btn t" aria-label={`Move ${label} down`} onClick={onDown}>↓</button>
      <button type="button" className="btn t" aria-label={`Remove ${label}`} onClick={onRemove}><Icon name="trash" size={14} /></button>
    </span>
  );
}

export default function AdminResumePage() {
  const [row, setRow] = useState<Row | null>(null);
  const [d, setD] = useState<ResumeData>(emptyResume);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    fetch("/api/admin/resume").then((r) => r.json()).then(({ resume }) => {
      setRow(resume); setD({ ...emptyResume, ...resume.draft }); setKeywords(resume.keywords ?? []); setDirty(false);
    });
  }, []);
  useEffect(load, [load]);

  const upd = (patch: Partial<ResumeData>) => { setD((p) => ({ ...p, ...patch })); setDirty(true); };
  const updExp = (i: number, patch: Partial<Exp>) => upd({ experience: d.experience.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const updEdu = (i: number, patch: Partial<Edu>) => upd({ education: d.education.map((e, j) => (j === i ? { ...e, ...patch } : e)) });

  const call = async (label: string, fn: () => Promise<Response>, okText: string) => {
    setBusy(label); setMsg(null);
    try {
      const r = await fn();
      const body = await r.json().catch(() => ({}));
      if (!r.ok) {
        const where = body.issues?.[0]?.path?.join(" › ");
        setMsg({ ok: false, text: (body.error ?? "Something went wrong") + (where ? ` (${where})` : "") });
        return null;
      }
      setMsg({ ok: true, text: okText }); setReloadKey((k) => k + 1);
      return body;
    } catch { setMsg({ ok: false, text: "Network error" }); return null; } finally { setBusy(null); }
  };

  const saveDraft = () => call("save", () => fetch("/api/admin/resume", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft: d, keywords }) }), "Draft saved").then((b) => { if (b) { setDirty(false); load(); } return b; });
  const publish = async () => {
    if (dirty && !(await saveDraft())) return;
    const b = await call("publish", () => fetch("/api/admin/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "publish" }) }), "Published: /resume is live");
    if (b) load();
  };
  const unpublish = async () => {
    if (!confirm("Take the web résumé offline? The draft stays here.")) return;
    const b = await call("unpublish", () => fetch("/api/admin/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "unpublish" }) }), "Taken offline");
    if (b) load();
  };
  const importFrom = async (file?: File) => {
    if (dirty && !confirm("Importing replaces the draft below (unsaved edits are lost; saved versions stay in History). Continue?")) return;
    let init: RequestInit;
    if (file) { const fd = new FormData(); fd.append("file", file); init = { method: "POST", body: fd }; }
    else init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fromAbout: true }) };
    const b = await call("import", () => fetch("/api/admin/resume/import", init), "Imported into the draft. Review it, then Publish.");
    if (b) load();
  };

  if (!row) return <div className="acard"><p className="muted" style={{ margin: 0 }}>Loading…</p></div>;
  const isLive = !!row.published;
  const skillWords = d.skills.flatMap((s) => s.items).filter((w) => w.length <= 40 && !keywords.includes(w)).slice(0, 12);

  return (
    <div style={{ display: "contents" }}>
      <PageHead
        title="Web résumé"
        sub={<>Its own copy of your résumé, shown at <a href="/resume" target="_blank" rel="noopener noreferrer">/resume</a>. It never changes Experience or Skills.</>}
        actions={<>
          {msg && <span className={"pill nodot " + (msg.ok ? "good" : "bad")} role="status">{msg.text}</span>}
          <a className="btn s" href="/resume?preview=1" target="_blank" rel="noopener noreferrer"><Icon name="eye" size={14} /> Preview draft</a>
          <button type="button" className="btn s" disabled={!!busy} onClick={saveDraft}><Icon name="save" size={14} /> {busy === "save" ? "Saving…" : dirty ? "Save draft •" : "Save draft"}</button>
          <button type="button" className="btn p" disabled={!!busy} onClick={publish}><Icon name="check" size={16} /> {busy === "publish" ? "Publishing…" : isLive ? "Publish changes" : "Publish"}</button>
        </>}
      />

      <div className="agrid">
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="acard">
            <div className="hd"><div><h3>Build from your résumé PDF</h3><p>Reads the PDF into the draft below. Phone numbers are always left out.</p></div></div>
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importFrom(f); e.target.value = ""; }} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn s" disabled={!!busy} onClick={() => importFrom()}><Icon name="download" size={14} /> {busy === "import" ? "Reading…" : "Use the résumé from About"}</button>
              <button type="button" className="btn s" disabled={!!busy} onClick={() => fileRef.current?.click()}><Icon name="plus" size={14} /> Upload another PDF</button>
            </div>
          </div>

          <div className="acard">
            <div className="hd"><h3>Header</h3></div>
            <div className="formgrid">
              <div><label className="label" htmlFor="r-name">Name</label><input id="r-name" className="in" value={d.name} onChange={(e) => upd({ name: e.target.value })} /></div>
              <div><label className="label" htmlFor="r-loc">Location</label><input id="r-loc" className="in" value={d.location} onChange={(e) => upd({ location: e.target.value })} /></div>
              <div className="full"><label className="label" htmlFor="r-head">Headline</label><input id="r-head" className="in" value={d.headline} onChange={(e) => upd({ headline: e.target.value })} /></div>
              <div className="full"><label className="label" htmlFor="r-email">Email (leave empty to hide)</label><input id="r-email" className="in" type="email" value={d.email} onChange={(e) => upd({ email: e.target.value })} /></div>
              <div className="full">
                <label className="label">Links</label>
                {d.links.map((l, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "140px 1fr auto", gap: 8, marginBottom: 8 }}>
                    <input className="in" aria-label="Link label" value={l.label} onChange={(e) => upd({ links: d.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                    <input className="in" aria-label="Link URL" value={l.url} onChange={(e) => upd({ links: d.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                    <RowTools label="link" onUp={() => upd({ links: move(d.links, i, -1) })} onDown={() => upd({ links: move(d.links, i, 1) })} onRemove={() => upd({ links: d.links.filter((_, j) => j !== i) })} />
                  </div>
                ))}
                <button type="button" className="btn s" onClick={() => upd({ links: [...d.links, { label: "", url: "https://" }] })}><Icon name="plus" size={14} /> Add link</button>
              </div>
              <div className="full"><label className="label" htmlFor="r-sum">Summary</label><textarea id="r-sum" className="in" rows={5} value={d.summary} onChange={(e) => upd({ summary: e.target.value })} /></div>
            </div>
          </div>

          <div className="acard">
            <div className="hd"><div><h3>Experience</h3><p>Each achievement becomes a &quot;scan event&quot;; the metric is its badge.</p></div><button type="button" className="btn s" onClick={() => upd({ experience: [...d.experience, newExp()] })}><Icon name="plus" size={14} /> Add role</button></div>
            {d.experience.length === 0 && <p className="muted" style={{ margin: 0 }}>No roles yet.</p>}
            {d.experience.map((e, i) => (
              <fieldset key={i} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 14, margin: "0 0 14px" }}>
                <legend style={{ padding: "0 6px", fontWeight: 700 }}>{e.company || "New role"} <RowTools label="role" onUp={() => upd({ experience: move(d.experience, i, -1) })} onDown={() => upd({ experience: move(d.experience, i, 1) })} onRemove={() => confirm("Remove this role?") && upd({ experience: d.experience.filter((_, j) => j !== i) })} /></legend>
                <div className="formgrid">
                  <div><label className="label" htmlFor={`e${i}c`}>Company</label><input id={`e${i}c`} className="in" value={e.company} onChange={(ev) => updExp(i, { company: ev.target.value })} /></div>
                  <div><label className="label" htmlFor={`e${i}r`}>Role</label><input id={`e${i}r`} className="in" value={e.role} onChange={(ev) => updExp(i, { role: ev.target.value })} /></div>
                  <div><label className="label" htmlFor={`e${i}l`}>Location</label><input id={`e${i}l`} className="in" value={e.location} onChange={(ev) => updExp(i, { location: ev.target.value })} /></div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div><label className="label" htmlFor={`e${i}s`}>Start</label><input id={`e${i}s`} className="in" value={e.start} onChange={(ev) => updExp(i, { start: ev.target.value })} placeholder="Jan 2024" /></div>
                    <div><label className="label" htmlFor={`e${i}e`}>End</label><input id={`e${i}e`} className="in" value={e.end} onChange={(ev) => updExp(i, { end: ev.target.value })} placeholder="Present" /></div>
                  </div>
                  <div className="full">
                    <label className="label">Achievements</label>
                    {e.bullets.map((b, k) => (
                      <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr 110px auto", gap: 8, marginBottom: 8, alignItems: "start" }}>
                        <textarea className="in" rows={3} aria-label={`Achievement ${k + 1}`} value={b.text} onChange={(ev) => updExp(i, { bullets: e.bullets.map((x, j) => (j === k ? { ...x, text: ev.target.value } : x)) })} />
                        <input className="in" aria-label={`Metric for achievement ${k + 1}`} placeholder="e.g. 70%" value={b.metric ?? ""} onChange={(ev) => updExp(i, { bullets: e.bullets.map((x, j) => (j === k ? { ...x, metric: ev.target.value } : x)) })} />
                        <RowTools label="achievement" onUp={() => updExp(i, { bullets: move(e.bullets, k, -1) })} onDown={() => updExp(i, { bullets: move(e.bullets, k, 1) })} onRemove={() => updExp(i, { bullets: e.bullets.filter((_, j) => j !== k) })} />
                      </div>
                    ))}
                    <button type="button" className="btn s" onClick={() => updExp(i, { bullets: [...e.bullets, { text: "", metric: "" }] })}><Icon name="plus" size={14} /> Add achievement</button>
                  </div>
                </div>
              </fieldset>
            ))}
          </div>

          <div className="acard">
            <div className="hd"><div><h3>Skills</h3><p>Shown as the package manifest.</p></div><button type="button" className="btn s" onClick={() => upd({ skills: [...d.skills, { group: "", items: [] }] })}><Icon name="plus" size={14} /> Add group</button></div>
            {d.skills.map((s, i) => (
              <div key={i} style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "end", marginBottom: 8 }}>
                  <div style={{ flex: 1 }}><label className="label" htmlFor={`s${i}`}>Group</label><input id={`s${i}`} className="in" value={s.group} onChange={(e) => upd({ skills: d.skills.map((x, j) => (j === i ? { ...x, group: e.target.value } : x)) })} /></div>
                  <RowTools label="skill group" onUp={() => upd({ skills: move(d.skills, i, -1) })} onDown={() => upd({ skills: move(d.skills, i, 1) })} onRemove={() => upd({ skills: d.skills.filter((_, j) => j !== i) })} />
                </div>
                <ListEditor id={`s${i}-items`} label="Items" value={s.items} onChange={(v) => upd({ skills: d.skills.map((x, j) => (j === i ? { ...x, items: v } : x)) })} />
              </div>
            ))}
          </div>

          <div className="acard">
            <div className="hd"><h3>Certifications</h3></div>
            <ListEditor id="r-certs" label="Certifications and awards" value={d.certifications} onChange={(v) => upd({ certifications: v })} />
          </div>

          <div className="acard">
            <div className="hd"><h3>Education</h3><button type="button" className="btn s" onClick={() => upd({ education: [...d.education, newEdu()] })}><Icon name="plus" size={14} /> Add</button></div>
            {d.education.map((e, i) => (
              <fieldset key={i} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 14, margin: "0 0 14px" }}>
                <legend style={{ padding: "0 6px", fontWeight: 700 }}>{e.school || "New entry"} <RowTools label="education" onUp={() => upd({ education: move(d.education, i, -1) })} onDown={() => upd({ education: move(d.education, i, 1) })} onRemove={() => upd({ education: d.education.filter((_, j) => j !== i) })} /></legend>
                <div className="formgrid">
                  <div><label className="label" htmlFor={`ed${i}s`}>School</label><input id={`ed${i}s`} className="in" value={e.school} onChange={(ev) => updEdu(i, { school: ev.target.value })} /></div>
                  <div><label className="label" htmlFor={`ed${i}d`}>Degree</label><input id={`ed${i}d`} className="in" value={e.degree} onChange={(ev) => updEdu(i, { degree: ev.target.value })} /></div>
                  <div><label className="label" htmlFor={`ed${i}a`}>Start</label><input id={`ed${i}a`} className="in" value={e.start} onChange={(ev) => updEdu(i, { start: ev.target.value })} /></div>
                  <div><label className="label" htmlFor={`ed${i}b`}>End</label><input id={`ed${i}b`} className="in" value={e.end} onChange={(ev) => updEdu(i, { end: ev.target.value })} /></div>
                  <div className="full"><ListEditor id={`ed${i}n`} label="Notes" value={e.notes} onChange={(v) => updEdu(i, { notes: v })} /></div>
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="acard">
            <div className="hd"><h3>Status</h3></div>
            <p style={{ margin: "0 0 10px" }}>{isLive ? <span className="pill good">Live</span> : <span className="pill warn">Not published</span>}{dirty && <span className="pill info" style={{ marginLeft: 6 }}>Unsaved edits</span>}</p>
            {row.publishedAt && <p className="muted" style={{ fontSize: 12.5, margin: "0 0 10px" }}>Last published {new Date(row.publishedAt).toLocaleString()}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {isLive && <a className="btn s" href="/resume" target="_blank" rel="noopener noreferrer"><Icon name="ext" size={14} /> View live</a>}
              {isLive && <button type="button" className="btn s" disabled={!!busy} onClick={unpublish}>Take offline</button>}
            </div>
          </div>
          <div className="acard">
            <div className="hd"><div><h3>Search keywords</h3><p>Used in the page description and structured data, so Google and recruiter tools match you.</p></div></div>
            <ListEditor id="r-kw" label="Keywords" value={keywords} onChange={(v) => { setKeywords(v); setDirty(true); }} placeholder="e.g. Spring Boot" />
            {skillWords.length > 0 && (
              <p className="muted" style={{ fontSize: 12.5, margin: "10px 0 0" }}>
                From your skills:{" "}
                {skillWords.map((w) => <button key={w} type="button" className="pill nodot" style={{ margin: 2, cursor: "pointer", border: 0 }} onClick={() => { setKeywords([...keywords, w]); setDirty(true); }}>+ {w}</button>)}
              </p>
            )}
          </div>
          <RevisionList entity="resume" entityId={row.id} reloadKey={reloadKey} onRestored={load} />
        </div>
      </div>
    </div>
  );
}
