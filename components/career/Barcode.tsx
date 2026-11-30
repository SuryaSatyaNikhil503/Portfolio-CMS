/** A decorative barcode drawn from a string (deterministic, not a scannable symbology). Hidden from screen readers. */
export default function Barcode({ value }: { value: string }) {
  const bars: { w: number; gap: boolean }[] = [];
  for (const ch of value.repeat(3)) {
    const c = ch.charCodeAt(0);
    for (let k = 0; k < 4; k++) {
      bars.push({ w: 1 + ((c >> k) & 3), gap: false });
      bars.push({ w: 1 + ((c >> (k + 2)) & 1) * 2, gap: true });
    }
  }
  return (
    <div className="bars" aria-hidden="true">
      {bars.map((b, i) => <i key={i} className={b.gap ? "g" : undefined} style={{ width: b.w * 1.5 }} />)}
    </div>
  );
}
