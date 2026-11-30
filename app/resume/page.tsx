import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../career.css";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { asResume, getPublishedHire, getPublishedResume, getResumeRow } from "@/lib/career/store";
import type { ResumeData } from "@/lib/career/schemas";
import { availableFrom, cityPoint } from "@/lib/career/geo";
import { resumeJsonLd, safeJsonLd } from "@/lib/jsonld";
import Barcode from "@/components/career/Barcode";
import Icon from "@/components/ui/Icon";
import NoBreak from "@/components/career/NoBreak";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://suryasatyanikhil.vercel.app";
type SP = Promise<{ preview?: string }>;

/** The published résumé, or the draft when the logged-in admin asks for ?preview=1. */
async function load(searchParams: SP) {
  const { preview } = await searchParams;
  if (preview === "1" && (await getAuthUser().catch(() => null))) {
    const row = await getResumeRow();
    if (row) return { data: asResume(row.draft), keywords: row.keywords, preview: true };
  }
  const live = await getPublishedResume();
  return live ? { data: live.data, keywords: live.keywords, preview: false } : null;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const r = await load(searchParams);
  if (!r) return { title: "Résumé not found", robots: { index: false } };
  const { data, keywords, preview } = r;
  const description = [data.headline, data.location, keywords.slice(0, 8).join(", ")].filter(Boolean).join(". ").slice(0, 300);
  return {
    title: `Résumé: ${data.name}`,
    description,
    keywords,
    alternates: { canonical: `${siteUrl}/resume` },
    openGraph: { type: "profile", url: `${siteUrl}/resume`, title: `${data.name}, ${data.headline.split("|")[0].trim()}`, description, siteName: "Surya Satya Nikhil Gadhavajula", images: [{ url: `${siteUrl}/api/og?type=resume` }] },
    twitter: { card: "summary_large_image", title: `${data.name}, ${data.headline.split("|")[0].trim()}`, description, images: [`${siteUrl}/api/og?type=resume`] },
    ...(preview ? { robots: { index: false, follow: false } } : {}),
  };
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").toUpperCase().slice(0, 3);
const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function trackingRef(r: ResumeData) {
  const year = r.experience.map((e) => e.start.match(/\d{4}/)?.[0]).filter(Boolean).sort()[0] ?? "";
  const city = cityPoint(r.location.split(",")[0] ?? "")?.code ?? "";
  return [initials(r.name), year, city].filter(Boolean).join("-");
}

export default async function ResumePage({ searchParams }: { searchParams: SP }) {
  const r = await load(searchParams);
  if (!r) notFound();
  const { data, keywords, preview } = r;
  const [hire, about] = await Promise.all([
    getPublishedHire(),
    prisma.about.findFirst({ select: { resumeLink: true } }).catch(() => null),
  ]);
  const ref = trackingRef(data);
  const results = data.experience.reduce((n, e) => n + e.bullets.filter((b) => b.text).length, 0);
  const ready = hire ? (hire.noticeDays === 0 ? "Immediately" : fmtDate(availableFrom(hire.noticeDays))) : "On request";
  const service = hire?.roles.length ? hire.roles.join(", ") : data.experience[0]?.role || data.headline;

  return (
    <div className="cr">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(resumeJsonLd(data, { url: `${siteUrl}/resume`, keywords })) }} />
      <article className="sheet">
        {preview && <p className="preview-bar" role="status">Draft preview. Only you can see this; publish it from the admin panel.</p>}

        <header className="waybill">
          <div className="wb-row"><span className="wb-kind">Résumé</span><span className="wb-ref">Ref {ref}</span></div>
          <div className="wb-main">
            <h1>{data.name}</h1>
            {data.headline && <p className="wb-head">{data.headline}</p>}
          </div>
          <div className="wb-code"><Barcode value={ref || data.name} /><span>{ref}</span><i className="scan" aria-hidden="true" /></div>
          <dl>
            <div><dt>From</dt><dd>{data.location || hire?.currentCity || "India"}</dd></div>
            <div><dt>To</dt><dd>Your team</dd></div>
            <div><dt>Service</dt><dd><NoBreak text={service} /></dd></div>
            <div><dt>Ready</dt><dd>{ready}</dd></div>
          </dl>
          {(data.links.length > 0 || data.email) && (
            <div className="wb-links">
              {data.email && <a href={`mailto:${data.email}`}>{data.email}</a>}
              {data.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer me">{l.label}</a>)}
            </div>
          )}
        </header>

        {data.summary && (
          <section aria-labelledby="r-sum">
            <h2 id="r-sum">Summary</h2>
            <p>{data.summary}</p>
          </section>
        )}

        {data.experience.length > 0 && (
          <section aria-labelledby="r-exp">
            <h2 id="r-exp">Experience</h2>
            <ol className="track">
              {data.experience.map((e, i) => (
                <li className="stop" key={i}>
                  <h3>{e.role}{e.company && <>, {e.company}</>}</h3>
                  <p className="meta">{[e.location, [e.start, e.end].filter(Boolean).join(" – ")].filter(Boolean).join(", ")}</p>
                  <ul className="scans">
                    {e.bullets.filter((b) => b.text).map((b, k) => (
                      <li key={k}><p>{b.text}</p>{b.metric && <span className="stamp" aria-label={`Result: ${b.metric}`}>{b.metric}</span>}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}

        {data.skills.length > 0 && (
          <section aria-labelledby="r-skills">
            <h2 id="r-skills">Skills</h2>
            <table className="manifest">
              <caption className="sr-only">Skills by area</caption>
              <tbody>
                {data.skills.map((s) => <tr key={s.group}><th scope="row">{s.group}</th><td>{s.items.join(", ")}</td></tr>)}
              </tbody>
            </table>
          </section>
        )}

        {data.certifications.length > 0 && (
          <section aria-labelledby="r-certs">
            <h2 id="r-certs">Certifications</h2>
            <ul className="plain">{data.certifications.map((c) => <li key={c}>{c}</li>)}</ul>
          </section>
        )}

        {data.education.length > 0 && (
          <section aria-labelledby="r-edu" className="edu">
            <h2 id="r-edu">Education</h2>
            {data.education.map((e, i) => (
              <div key={i}>
                <h3>{e.degree}{e.school && <>, {e.school}</>}</h3>
                {(e.start || e.end) && <p className="meta" style={{ margin: "4px 0 0" }}>{[e.start, e.end].filter(Boolean).join(" – ")}</p>}
                {e.notes.map((n) => <p key={n}>{n}</p>)}
              </div>
            ))}
          </section>
        )}

        <div className="actions">
          {hire?.calendlyUrl && <a className="btn p" href={hire.calendlyUrl} target="_blank" rel="noopener noreferrer"><Icon name="calendar" size={16} /> Book a call</a>}
          {about?.resumeLink && <a className="btn" href="/api/resume/download" data-resume><Icon name="download" size={16} /> Download PDF</a>}
          {hire && <Link className="btn" href="/hire">Roles, locations and notice</Link>}
          <span className="muted" style={{ alignSelf: "center", fontSize: 13.5 }}>{results} results shipped, tracked above.</span>
        </div>
      </article>
    </div>
  );
}
