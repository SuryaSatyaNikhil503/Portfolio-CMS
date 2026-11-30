import { Fragment } from "react";

/** Keeps hyphenated words like "SDE-2" on one line without changing the text (search and ATS still read "SDE-2"). */
export default function NoBreak({ text }: { text: string }) {
  return <>{text.split(/(\S+-\S+)/).map((part, i) => (/\S-\S/.test(part) ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : <Fragment key={i}>{part}</Fragment>))}</>;
}
