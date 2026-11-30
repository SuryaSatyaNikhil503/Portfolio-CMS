"use client";

import { useCallback, useEffect, useState } from "react";
import PageHead from "@/components/admin/PageHead";
import Icon from "@/components/ui/Icon";
import ListEditor from "@/components/admin/ListEditor";
import RevisionList from "@/components/admin/RevisionList";
import type { HireData } from "@/lib/career/schemas";

type Hire = HireData & { id: string | null };

export default function AdminHirePage() {
  const [h, setH] = useState<Hire | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => { fetch("/api/admin/hire").then((r) => r.json()).then((d) => setH(d.hire)); }, []);
  useEffect(load, [load]);
  const set = <K extends keyof Hire>(k: K, v: Hire[K]) => setH((p) => (p ? { ...p, [k]: v } : p));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!h) return;
    setSaving(true); setMsg(null);
    const body: Partial<Hire> = { ...h };
    delete body.id;
    const r = await fetch("/api/admin/hire", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) { setMsg({ ok: false, text: d.error ?? "Could not save" }); return; }
    setH(d.hire); setReloadKey((k) => k + 1); setMsg({ ok: true, text: "Saved" });
  };

  if (!h) return <div className="acard"><p className="muted" style={{ margin: 0 }}>Loading…</p></div>;

  const available = new Date(Date.now() + h.noticeDays * 86_400_000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <form onSubmit={save} style={{ display: "contents" }}>
      <PageHead
        title="Hire page"
        sub={<>What recruiters see at <a href="/hire" target="_blank" rel="noopener noreferrer">/hire</a>. The &quot;Open to new roles&quot; pill links here.</>}
        actions={<>
          {msg && <span className={"pill nodot " + (msg.ok ? "good" : "bad")} role="status">{msg.text}</span>}
          <a className="btn s" href="/hire" target="_blank" rel="noopener noreferrer"><Icon name="eye" size={14} /> View page</a>
          <button type="submit" className="btn p" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving…" : "Save"}</button>
        </>}
      />
      <div className="agrid">
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="acard">
            <div className="hd"><h3>Headline</h3></div>
            <div className="formgrid">
              <div className="full"><label className="label" htmlFor="h-head">Headline</label><input id="h-head" className="in" value={h.headline} onChange={(e) => set("headline", e.target.value)} maxLength={160} /></div>
              <div className="full"><label className="label" htmlFor="h-intro">Short intro</label><textarea id="h-intro" className="in" rows={4} value={h.intro} onChange={(e) => set("intro", e.target.value)} maxLength={1200} placeholder="Two or three lines on what you build and what you want next." /></div>
            </div>
          </div>
          <div className="acard">
            <div className="hd"><h3>Roles and places</h3></div>
            <div className="formgrid">
              <div className="full"><ListEditor id="h-roles" label="Target roles" value={h.roles} onChange={(v) => set("roles", v)} placeholder="e.g. SDE-2" /></div>
              <div><label className="label" htmlFor="h-city">Current city</label><input id="h-city" className="in" value={h.currentCity} onChange={(e) => set("currentCity", e.target.value)} /></div>
              <div><label className="label" htmlFor="h-notice">Notice period (days)</label><input id="h-notice" className="in" type="number" min={0} max={180} value={h.noticeDays} onChange={(e) => set("noticeDays", Math.max(0, Math.min(180, Number(e.target.value) || 0)))} /><p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>Shown as &quot;available from {available}&quot;.</p></div>
              <div className="full"><ListEditor id="h-reloc" label="Open to relocate to" value={h.relocateTo} onChange={(v) => set("relocateTo", v)} placeholder="e.g. Bangalore" /></div>
              <div className="full"><ListEditor id="h-modes" label="Work modes (optional)" value={h.workModes} onChange={(v) => set("workModes", v)} placeholder="e.g. Hybrid" /></div>
            </div>
          </div>
        </div>
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <div className="acard">
            <div className="hd"><h3>Contact</h3></div>
            <div className="formgrid">
              <div className="full"><label className="label" htmlFor="h-cal">Calendly or Cal.com link</label><input id="h-cal" className="in" value={h.calendlyUrl} onChange={(e) => set("calendlyUrl", e.target.value)} placeholder="https://calendly.com/you/30min" /><p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>Opens in a new tab. No Calendly script is loaded on your site.</p></div>
              <div className="full"><label className="label" htmlFor="h-email">Email (optional)</label><input id="h-email" className="in" type="email" value={h.email} onChange={(e) => set("email", e.target.value)} /></div>
              <div className="full">
                <label className="switch" role="switch" aria-checked={h.showEmail} tabIndex={0} onClick={() => set("showEmail", !h.showEmail)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set("showEmail", !h.showEmail); } }}>
                  <span className={"tr" + (h.showEmail ? "" : " off")} />
                  <span><b>Show email on the page</b><br /><span className="muted" style={{ fontSize: 12.5 }}>Public pages are indexed; spam bots read them too.</span></span>
                </label>
              </div>
              <div className="full">
                <label className="switch" role="switch" aria-checked={h.published} tabIndex={0} onClick={() => set("published", !h.published)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set("published", !h.published); } }}>
                  <span className={"tr" + (h.published ? "" : " off")} />
                  <span><b>Page is live</b><br /><span className="muted" style={{ fontSize: 12.5 }}>When off, /hire shows &quot;not found&quot; and the pill does not link to it.</span></span>
                </label>
              </div>
            </div>
          </div>
          <RevisionList entity="hire" entityId={h.id} reloadKey={reloadKey} onRestored={() => { load(); setReloadKey((k) => k + 1); }} />
        </div>
      </div>
    </form>
  );
}
