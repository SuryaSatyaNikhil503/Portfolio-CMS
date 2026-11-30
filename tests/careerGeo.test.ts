import { describe, it, expect } from "vitest";
import { availableFrom, cityPoint, project } from "@/lib/career/geo";

describe("availableFrom", () => {
  it("adds the notice period to today", () => {
    expect(availableFrom(30, new Date("2026-11-30T10:00:00Z")).toISOString().slice(0, 10)).toBe("2026-12-30");
    expect(availableFrom(0, new Date("2026-11-30T10:00:00Z")).toISOString().slice(0, 10)).toBe("2026-11-30");
  });
});

describe("cityPoint", () => {
  it("knows the owner's cities with their airport codes, case-insensitively", () => {
    expect(cityPoint("Hyderabad")?.code).toBe("HYD");
    expect(cityPoint("bangalore")?.code).toBe("BLR");
    expect(cityPoint("Bengaluru")?.code).toBe("BLR");
    expect(cityPoint("Chennai")?.code).toBe("MAA");
    expect(cityPoint("Mumbai")?.code).toBe("BOM");
    expect(cityPoint("Pune")?.code).toBe("PNQ");
  });
  it("returns null for a city it does not know (listed, not plotted)", () => {
    expect(cityPoint("Atlantis")).toBeNull();
  });
});

describe("project", () => {
  it("places west cities left of east, north above south, inside the box", () => {
    const pts = ["Mumbai", "Chennai", "Hyderabad", "Bangalore"].map((c) => cityPoint(c)!);
    const xy = project(pts, 400, 300, 30);
    const [bom, maa, hyd, blr] = xy;
    expect(bom.x).toBeLessThan(maa.x);
    expect(hyd.y).toBeLessThan(blr.y);
    for (const p of xy) { expect(p.x).toBeGreaterThanOrEqual(30); expect(p.x).toBeLessThanOrEqual(370); expect(p.y).toBeGreaterThanOrEqual(30); expect(p.y).toBeLessThanOrEqual(270); }
  });
});

import { placeLabels } from "@/lib/career/geo";

describe("placeLabels", () => {
  it("places the five city labels without overlapping each other or any dot", () => {
    const pts = project(["Hyderabad", "Bangalore", "Chennai", "Mumbai", "Pune"].map((c) => cityPoint(c)!), 520, 380, 70);
    const boxes = placeLabels(pts, 520, 380, { w: 84, h: 30 });
    const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `${pts[i].code}/${pts[j].code}`).toBe(false);
      for (const p of pts) expect(overlap(boxes[i], { x: p.x - 8, y: p.y - 8, w: 16, h: 16 }), `${pts[i].code} on ${p.code} dot`).toBe(false);
      expect(boxes[i].x).toBeGreaterThanOrEqual(0); expect(boxes[i].x + boxes[i].w).toBeLessThanOrEqual(520);
    }
  });
});
