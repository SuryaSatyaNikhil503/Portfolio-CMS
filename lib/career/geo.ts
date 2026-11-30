/** Cities for the Hire page route map, with their airport codes (the logistics shorthand for a place). */
const CITIES: Record<string, { code: string; lat: number; lon: number; name: string }> = {
  hyderabad: { code: "HYD", lat: 17.385, lon: 78.487, name: "Hyderabad" },
  bangalore: { code: "BLR", lat: 12.972, lon: 77.594, name: "Bangalore" },
  bengaluru: { code: "BLR", lat: 12.972, lon: 77.594, name: "Bengaluru" },
  chennai: { code: "MAA", lat: 13.083, lon: 80.271, name: "Chennai" },
  mumbai: { code: "BOM", lat: 19.076, lon: 72.878, name: "Mumbai" },
  pune: { code: "PNQ", lat: 18.52, lon: 73.857, name: "Pune" },
  delhi: { code: "DEL", lat: 28.614, lon: 77.209, name: "Delhi" },
  "new delhi": { code: "DEL", lat: 28.614, lon: 77.209, name: "New Delhi" },
  gurgaon: { code: "DEL", lat: 28.459, lon: 77.027, name: "Gurgaon" },
  gurugram: { code: "DEL", lat: 28.459, lon: 77.027, name: "Gurugram" },
  noida: { code: "DEL", lat: 28.535, lon: 77.391, name: "Noida" },
  kolkata: { code: "CCU", lat: 22.573, lon: 88.364, name: "Kolkata" },
  ahmedabad: { code: "AMD", lat: 23.023, lon: 72.571, name: "Ahmedabad" },
  kochi: { code: "COK", lat: 9.931, lon: 76.267, name: "Kochi" },
  coimbatore: { code: "CJB", lat: 11.017, lon: 76.956, name: "Coimbatore" },
  visakhapatnam: { code: "VTZ", lat: 17.686, lon: 83.218, name: "Visakhapatnam" },
};

export type CityPoint = { code: string; lat: number; lon: number; name: string };

export function cityPoint(name: string): CityPoint | null {
  return CITIES[name.trim().toLowerCase()] ?? null;
}

/** The date the notice period ends (UTC day arithmetic). */
export function availableFrom(noticeDays: number, now = new Date()): Date {
  return new Date(now.getTime() + noticeDays * 86_400_000);
}

/** Fit points into a width × height box with padding, keeping the map's aspect (simple equirectangular). */
export function project(points: CityPoint[], width: number, height: number, pad: number) {
  if (!points.length) return [];
  const lons = points.map((p) => p.lon), lats = points.map((p) => p.lat);
  const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const spanLon = Math.max(maxLon - minLon, 1), spanLat = Math.max(maxLat - minLat, 1);
  const scale = Math.min((width - 2 * pad) / spanLon, (height - 2 * pad) / spanLat);
  const offX = pad + ((width - 2 * pad) - spanLon * scale) / 2;
  const offY = pad + ((height - 2 * pad) - spanLat * scale) / 2;
  return points.map((p) => ({ ...p, x: offX + (p.lon - minLon) * scale, y: offY + (maxLat - p.lat) * scale }));
}

type Box = { x: number; y: number; w: number; h: number };
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Greedy label placement: for each point try right, left, below, above (then further out) and keep the first spot
 * that stays inside the box and clears every dot and every label already placed.
 */
export function placeLabels(points: { x: number; y: number }[], width: number, height: number, size: { w: number; h: number }): Box[] {
  const dots = points.map((p) => ({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 }));
  const placed: Box[] = [];
  for (const p of points) {
    const { w, h } = size;
    const tries: Box[] = [];
    for (const d of [12, 26, 44]) {
      tries.push({ x: p.x + d, y: p.y - h / 2, w, h }, { x: p.x - d - w, y: p.y - h / 2, w, h }, { x: p.x - w / 2, y: p.y + d, w, h }, { x: p.x - w / 2, y: p.y - d - h, w, h });
    }
    const ok = tries.find((b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= width && b.y + b.h <= height && !dots.some((dd) => hit(b, dd)) && !placed.some((pb) => hit(b, pb)));
    placed.push(ok ?? tries[0]);
  }
  return placed;
}
