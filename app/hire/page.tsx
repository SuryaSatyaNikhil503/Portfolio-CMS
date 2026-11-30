import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../career.css";
import { getPublishedHire, getPublishedResume } from "@/lib/career/store";
import { availableFrom } from "@/lib/career/geo";
import { safeJsonLd } from "@/lib/jsonld";
import RouteMap from "@/components/career/RouteMap";
import Icon from "@/components/ui/Icon";
import NoBreak from "@/components/career/NoBreak";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://suryasatyanikhil.vercel.app";
const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`);

export async function generateMetadata(): Promise<Metadata> {
  const h = await getPublishedHire();
  if (!h) return { title: "Page not found", robots: { index: false } };
  const description = `Open to ${h.roles.join(", ")} roles. Based in ${h.currentCity}${h.relocateTo.length ? `, open to relocate to ${list(h.relocateTo)}` : ""}. ${h.noticeDays}-day notice.`;
  return {
    title: "Hire me",
    description,
    alternates: { canonical: `${siteUrl}/hire` },
    openGraph: { type: "website", url: `${siteUrl}/hire`, title: h.headline, description, siteName: "Surya Satya Nikhil Gadhavajula", images: [{ url: `${siteUrl}/api/og?type=hire` }] },
    twitter: { card: "summary_large_image", title: h.headline, description, images: [`${siteUrl}/api/og?type=hire`] },
  };
}

export default async function HirePage() {
  const [h, resume] = await Promise.all([getPublishedHire(), getPublishedResume()]);
  if (!h) notFound();
  const date = fmtDate(availableFrom(h.noticeDays));
  // The strongest numbers from the published résumé, first clause only, as quick proof for a recruiter.
  const proof = (resume?.data.experience ?? []).flatMap((e) => e.bullets).filter((b) => b.metric).slice(0, 4)
    .map((b) => ({ metric: b.metric, text: b.text.split(/, (?:measured|by|using) /)[0].replace(/[.,]$/, "") + "." }));
  const ld = {
    "@context": "https://schema.org",
    "@type": "Person",
    url: siteUrl,
    name: resume?.data.name,
    jobTitle: h.roles[0],
    seeks: { "@type": "Demand", name: h.roles.join(", ") },
    workLocation: [h.currentCity, ...h.relocateTo].map((c) => ({ "@type": "Place", name: c })),
  };

  return (
    <div className="cr hire">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(ld) }} />
      <article className="sheet">
        <header style={{ display: "grid", gap: 18 }}>
          <h1 style={{ fontSize: "clamp(34px, 5.4vw, 56px)", lineHeight: 1.05, letterSpacing: "-.03em" }}><NoBreak text={h.headline} /></h1>
          {h.intro && <p className="lead">{h.intro}</p>}
          <p className="avail" style={{ margin: 0, maxWidth: "max-content" }}>
            <Icon name="calendar" size={18} />
            {h.noticeDays === 0 ? "Available to start now" : <>Available from {date} <span className="muted" style={{ fontWeight: 600 }}>({h.noticeDays}-day notice)</span></>}
          </p>
          <div className="actions">
            {h.calendlyUrl && <a className="btn p" href={h.calendlyUrl} target="_blank" rel="noopener noreferrer"><Icon name="calendar" size={16} /> Book a call</a>}
            {resume && <Link className="btn" href="/resume">Read my résumé</Link>}
            {h.showEmail && h.email && <a className="btn" href={`mailto:${h.email}`}><Icon name="mail" size={16} /> {h.email}</a>}
          </div>
        </header>

        {h.roles.length > 0 && (
          <section aria-labelledby="h-roles">
            <h2 id="h-roles">Roles I&apos;m looking for</h2>
            <ul className="roles">{h.roles.map((r) => <li key={r}><NoBreak text={r} /></li>)}</ul>
          </section>
        )}

        <section aria-labelledby="h-where">
          <h2 id="h-where">Where I can work</h2>
          <div className="map">
            <RouteMap origin={h.currentCity} destinations={h.relocateTo} />
            <dl className="hfacts">
              <div><dt>Based in</dt><dd>{h.currentCity}</dd></div>
              {h.relocateTo.length > 0 && <div><dt>Open to relocate to</dt><dd>{h.relocateTo.join(", ")}</dd></div>}
              {h.workModes.length > 0 && <div><dt>Work mode</dt><dd>{h.workModes.join(", ")}</dd></div>}
              <div><dt>Notice period</dt><dd>{h.noticeDays === 0 ? "None" : `${h.noticeDays} days`}</dd></div>
            </dl>
          </div>
        </section>

        {proof.length > 0 && (
          <section aria-labelledby="h-proof">
            <h2 id="h-proof">Recent results</h2>
            <ul className="proof">
              {proof.map((b) => <li key={b.text}><span className="stamp">{b.metric}</span><p>{b.text}</p></li>)}
            </ul>
            <p style={{ marginTop: 14 }}><Link href="/resume">See every result in my résumé</Link></p>
          </section>
        )}
      </article>
    </div>
  );
}
