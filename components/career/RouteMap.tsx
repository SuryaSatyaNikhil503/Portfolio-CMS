import { cityPoint, placeLabels, project } from "@/lib/career/geo";

/** Origin city and relocation destinations as an airline-style route map. Cities without known coordinates are left off the map (the text list beside it names them all). */
export default function RouteMap({ origin, destinations }: { origin: string; destinations: string[] }) {
  const o = cityPoint(origin);
  const dests = destinations.map(cityPoint).filter((p): p is NonNullable<typeof p> => !!p && p.code !== o?.code);
  if (!o) return null;
  const W = 520, H = 380;
  const pts = project([o, ...dests], W, H, 70);
  const [hub, ...rest] = pts;
  const labels = placeLabels(pts, W, H, { w: 84, h: 30 });
  const curve = (x: number, y: number) => {
    const mx = (hub.x + x) / 2, my = (hub.y + y) / 2, dx = x - hub.x, dy = y - hub.y;
    return `M${hub.x},${hub.y} Q${mx - dy * 0.25},${my + dx * 0.25} ${x},${y}`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Route map: based in ${o.name}, open to ${dests.map((d) => d.name).join(", ")}`}>
      {rest.map((d) => <path key={"r" + d.name} className="rt" d={curve(d.x, d.y)} />)}
      {pts.map((p, i) => {
        const b = labels[i];
        const right = b.x >= p.x;
        const left = b.x + b.w <= p.x;
        const x = right ? b.x : left ? b.x + b.w : b.x + b.w / 2;
        const anchor = right ? "start" : left ? "end" : "middle";
        return (
          <g key={"p" + p.name}>
            {i === 0 ? <circle className="hub" cx={p.x} cy={p.y} r={10} /> : <circle className="dot" cx={p.x} cy={p.y} r={7} />}
            <text x={x} y={b.y + 12} textAnchor={anchor}>{p.code}</text>
            <text className="sub" x={x} y={b.y + 27} textAnchor={anchor}>{i === 0 ? "Based here" : p.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
