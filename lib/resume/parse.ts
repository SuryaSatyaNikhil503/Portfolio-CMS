import { emptyResume, type ResumeData } from "@/lib/career/schemas";

/**
 * Turns the plain text of a résumé PDF into an editable draft.
 * Heading-driven and forgiving: unknown layouts give a partial draft, never an error.
 * Phone numbers are always removed (the web résumé is public and indexed).
 */

type Section = "summary" | "experience" | "skills" | "certifications" | "education" | "other";

const BULLET = /^\s*[•●▪◦‣*–-]\s+/;
const DATES = /^(.+?)\s*[-–—]\s*(.+)$/;

function sectionOf(line: string): Section | null {
  const t = line.trim();
  if (!/^[A-Z][A-Z &/,-]{2,}$/.test(t)) return null; // headings are written in capitals
  if (/SUMMARY|PROFILE|OBJECTIVE|ABOUT/.test(t)) return "summary";
  if (/EXPERIENCE|EMPLOYMENT|WORK HISTORY/.test(t)) return "experience";
  if (/SKILL|TECHNOLOG/.test(t)) return "skills";
  if (/CERTIFICAT|AWARD|ACHIEVEMENT|HONOU?R/.test(t)) return "certifications";
  if (/EDUCATION|ACADEMIC/.test(t)) return "education";
  return "other";
}

/** Removes anything that looks like a phone number (10+ digits), plus its label. */
export function stripPhones(text: string): string {
  return text
    .replace(/\+?\(?\d[\d\s().-]{8,}\d/g, (m) => (m.replace(/\D/g, "").length >= 10 ? "" : m))
    .replace(/\b(Phone|Mobile|Tel|Ph)\s*:\s*/gi, "");
}

const join = (a: string, b: string) => (a ? `${a} ${b.trim()}` : b.trim());

/** Split on commas that are not inside parentheses. */
function splitItems(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** The most telling number in an achievement, as a short badge ("" when there is none). */
export function metricOf(t: string): string {
  let m = t.match(/from (?:roughly |about |around )?(\d+(?:\.\d+)?)\s*(?:%|percent) to (\d+(?:\.\d+)?)\s*(?:%|percent)/i);
  if (m) return `${m[1]}% → ${m[2]}%`;
  m = t.match(/(\d+) unit and (\d+) integration tests/i);
  if (m) return `${Number(m[1]) + Number(m[2])} tests`;
  m = t.match(/(\d+) (?:automated |unit |integration |end to end )?tests/i);
  if (m) return `${m[1]} tests`;
  if (/under a second|sub-second|below a second/i.test(t)) return "<1s load";
  m = t.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)(\+)?/i);
  if (m) return `${m[1]}%${m[2] ?? ""}`;
  m = t.match(/(\d+(?:\.\d+)?)\s*x (?:faster|more|fewer)/i);
  if (m) return `${m[1]}×`;
  return "";
}

function splitDates(s: string): { start: string; end: string } | null {
  const m = s.trim().match(DATES);
  if (!m || !/\d{4}/.test(m[1])) return null;
  return { start: m[1].trim(), end: m[2].trim() };
}

function links(text: string) {
  const out: { label: string; url: string }[] = [];
  for (const m of text.matchAll(/\b(LinkedIn|GitHub|GitLab|Portfolio|Website|Blog)\s*:\s*(\S+)/gi)) {
    const raw = m[2].replace(/[,;]$/, "");
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const label = m[1][0].toUpperCase() + m[1].slice(1);
    out.push({ label: label === "Linkedin" ? "LinkedIn" : label === "Github" ? "GitHub" : label, url });
  }
  return out;
}

export function parseResumeText(input: string): ResumeData {
  const r: ResumeData = structuredClone(emptyResume);
  const lines = stripPhones(input ?? "").split(/\r?\n/).map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim());
  if (!lines.length) return r;

  // Header: name, then "headline | ... | location", then contact lines, until the first heading.
  let i = 0;
  r.name = lines[i++].trim();
  if (i < lines.length && !sectionOf(lines[i])) {
    const parts = lines[i++].split("|").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1) { r.location = parts.pop()!; r.headline = parts.join(" | "); } else r.headline = parts[0] ?? "";
  }
  const contact: string[] = [];
  while (i < lines.length && !sectionOf(lines[i])) contact.push(lines[i++]);
  const contactText = contact.join(" ");
  r.email = contactText.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? "";
  r.links = links(contactText);

  let section: Section = "other";
  const exp = r.experience, edu = r.education;
  let lastSkill: { group: string; raw: string } | null = null;
  const rawSkills: { group: string; raw: string }[] = [];

  for (; i < lines.length; i++) {
    const line = lines[i];
    const s = sectionOf(line);
    if (s) { section = s; continue; }
    const isBullet = BULLET.test(line);
    const body = line.replace(BULLET, "").trim();

    if (section === "summary") r.summary = join(r.summary, body);

    else if (section === "experience") {
      if (!isBullet && line.includes("|")) {
        const parts = line.split("|").map((p) => p.trim());
        const d = splitDates(parts[parts.length - 1]);
        if (d) parts.pop();
        exp.push({ company: parts[0] ?? "", role: parts[1] ?? "", location: parts[2] ?? "", start: d?.start ?? "", end: d?.end ?? "", bullets: [] });
      } else if (exp.length) {
        const b = exp[exp.length - 1].bullets;
        if (isBullet || !b.length) b.push({ text: body, metric: "" });
        else b[b.length - 1].text = join(b[b.length - 1].text, body);
      }
    }

    else if (section === "skills") {
      const m = !isBullet && line.match(/^([A-Za-z][^:]{0,50}):\s*(.*)$/);
      if (m) { lastSkill = { group: m[1].trim(), raw: m[2] }; rawSkills.push(lastSkill); }
      else if (lastSkill) lastSkill.raw = join(lastSkill.raw, body);
    }

    else if (section === "certifications") {
      const certs = r.certifications;
      if (!isBullet && certs.length && /^[a-z(]/.test(body)) certs[certs.length - 1] = join(certs[certs.length - 1], body);
      else certs.push(body);
    }

    else if (section === "education") {
      if (!isBullet && line.includes("|")) {
        const parts = line.split("|").map((p) => p.trim());
        const d = splitDates(parts[parts.length - 1]);
        if (d) parts.pop();
        edu.push({ school: parts[0] ?? "", degree: parts.slice(1).join(", "), start: d?.start ?? "", end: d?.end ?? "", notes: [] });
      } else if (edu.length) {
        const n = edu[edu.length - 1].notes;
        if (isBullet || !n.length) n.push(body); else n[n.length - 1] = join(n[n.length - 1], body);
      }
    }
  }

  r.skills = rawSkills.map((s) => ({ group: s.group, items: splitItems(s.raw) }));
  for (const e of exp) for (const b of e.bullets) b.metric = metricOf(b.text);
  return r;
}
