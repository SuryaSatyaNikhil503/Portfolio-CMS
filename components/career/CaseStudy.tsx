import type { CaseStudy as CS } from "@/lib/career/schemas";
import "@/app/career.css";

/** Project case study: context, problem, approach (one decision per line), results as stamps, diagram, lessons. */
export default function CaseStudy({ cs, title }: { cs: CS; title: string }) {
  const steps = cs.approach.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  return (
    <section className="sec cr" style={{ paddingBlock: 24 }} aria-labelledby="cs-h">
      <div className="sheet" style={{ gap: 32, maxWidth: 760 }}>
        <h2 id="cs-h" className="sr-only">Case study</h2>
        {cs.confidential && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Client work: names and internal data are anonymised.</p>}
        {cs.metrics.length > 0 && (
          <div aria-labelledby="cs-results">
            <h3 id="cs-results" style={{ fontSize: 22, marginBottom: 14 }}>Results</h3>
            <ul className="plain" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
              {cs.metrics.map((m) => (
                <li key={m.value + m.label} style={{ display: "grid", gap: 10, padding: 14, border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
                  <span className="stamp" style={{ justifySelf: "start", fontSize: 20 }}>{m.value}</span>
                  <span>{m.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {cs.context && <div><h3 style={{ fontSize: 22, marginBottom: 10 }}>Context</h3><p>{cs.context}</p></div>}
        {cs.problem && <div><h3 style={{ fontSize: 22, marginBottom: 10 }}>Problem</h3><p>{cs.problem}</p></div>}
        {steps.length > 0 && (
          <div>
            <h3 style={{ fontSize: 22, marginBottom: 14 }}>Approach</h3>
            <ol className="track">{steps.map((s, i) => <li key={i} className="stop"><p style={{ margin: 0 }}>{s}</p></li>)}</ol>
          </div>
        )}
        {cs.architectureImage && (
          <figure style={{ margin: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cs.architectureImage} alt={`Architecture of ${title}`} style={{ width: "100%", height: "auto", borderRadius: 12, border: "1px solid var(--line)" }} />
            <figcaption className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Architecture</figcaption>
          </figure>
        )}
        {cs.lessons && <div><h3 style={{ fontSize: 22, marginBottom: 10 }}>What I&apos;d do differently</h3><p>{cs.lessons}</p></div>}
      </div>
    </section>
  );
}
