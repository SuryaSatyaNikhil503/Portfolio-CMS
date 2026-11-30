"use client";

import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";

type Rev = { id: string; note: string; createdAt: string };

/** Every saved version of one item, newest first, with Restore. `reloadKey` changes after each save to refresh. */
export default function RevisionList({ entity, entityId, reloadKey, onRestored }: {
  entity: "hire" | "resume" | "project"; entityId: string | null; reloadKey: number; onRestored: () => void;
}) {
  const [revs, setRevs] = useState<Rev[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!entityId) return;
    fetch(`/api/admin/revisions?entity=${entity}&entityId=${encodeURIComponent(entityId)}`)
      .then((r) => r.json()).then((d) => setRevs(d.revisions ?? [])).catch(() => setRevs([]));
  }, [entity, entityId]);
  useEffect(load, [load, reloadKey]);

  const restore = async (id: string) => {
    if (!confirm("Restore this version? The current content is kept in the history too.")) return;
    setBusy(id); setError("");
    const r = await fetch("/api/admin/revisions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setBusy(null);
    if (!r.ok) { setError((await r.json().catch(() => ({}))).error ?? "Restore failed"); return; }
    onRestored(); load();
  };

  return (
    <div className="acard">
      <div className="hd"><div><h3>History</h3><p>Every save is kept. Restore any version.</p></div></div>
      {error && <div role="alert" className="loginerr" style={{ marginBottom: 10 }}>{error}</div>}
      {!entityId || revs.length === 0 ? (
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>No versions yet. Save to start the history.</p>
      ) : (
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8, maxHeight: 360, overflow: "auto" }}>
          {revs.map((r, i) => (
            <li key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", fontSize: 13, borderBottom: "1px solid var(--line)", paddingBottom: 8 }}>
              <span>
                <b>{r.note || "Saved"}</b>{i === 0 && <span className="pill good nodot" style={{ marginLeft: 6 }}>latest</span>}<br />
                <span className="muted"><Icon name="clock" size={12} /> {new Date(r.createdAt).toLocaleString()}</span>
              </span>
              {i > 0 && <button type="button" className="btn s" disabled={busy === r.id} onClick={() => restore(r.id)}><Icon name="undo" size={13} /> {busy === r.id ? "Restoring…" : "Restore"}</button>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
