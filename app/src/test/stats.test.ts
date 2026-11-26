import { describe, expect, it } from "vitest";
import { generateDemo, mulberry32 } from "../lib/demo";
import type { AppData, Entry } from "../lib/types";
import { VARS } from "../lib/types";
import { analyze, avg, blk, groupByActivity, pieCounts, sem, series, topFlop } from "../lib/stats";

const at = (h: number, m = 0) => new Date(2026, 10, 20, h, m).getTime();
const entry = (h: number, mood: number, acts: string[] = []): Entry => ({ id: String(Math.random()), ts: at(h), mood, tension: 5, energy: 5, acts });

describe("Grundgrößen", () => {
  it("Mittelwert", () => expect(avg([2, 4, 9])).toBe(5));
  it("Standardfehler = SD(n−1)/√N", () => {
    // SD von [2,4,6] = 2 → 2/√3
    expect(sem([2, 4, 6])).toBeCloseTo(2 / Math.sqrt(3), 10);
  });
  it("Standardfehler bei N<2 ist nicht definiert", () => {
    expect(sem([5])).toBeNull();
    expect(sem([])).toBeNull();
  });
});

describe("3-Stunden-Blöcke", () => {
  it("6, 7, 8 Uhr gehören in denselben Block", () => {
    expect([blk(at(6)), blk(at(7)), blk(at(8, 59))]).toEqual([0, 0, 0]);
    expect(blk(at(9))).toBe(1);
  });
  it("Nacht zählt zum Block 21–5", () => {
    expect([blk(at(21)), blk(at(23)), blk(at(2)), blk(at(5, 59))]).toEqual([5, 5, 5, 5]);
  });
});

describe("Tagesmittelwerte", () => {
  it("mittelt alle Einträge eines Tages", () => {
    const data: AppData = { days: { "2026-11-20": { entries: [entry(8, 2), entry(12, 6), entry(20, 7)], complaints: [], sleep: null } }, settings: { customActs: [] } };
    const s = series(data, "mood", "days", 7, new Date(2026, 10, 20));
    const p = s[s.length - 1];
    expect(p.value).toBe(5);
    expect(p.n).toBe(3);
    expect(p.sem).toBeCloseTo(Math.sqrt(7) / Math.sqrt(3), 10); // SD = √7
  });
});

describe("Ridge-Regression mit Beispieldaten", () => {
  const today = new Date(2026, 10, 21);
  const days = generateDemo(35, today, mulberry32(42));
  const entries = Object.values(days).flatMap((d) => d.entries);

  it("findet die eingebauten Muster für die Stimmung", () => {
    const res = analyze(entries, "mood")!;
    const { top, flop } = topFlop(res.rows, VARS[0]);
    const topIds = top.map((r) => r.id);
    const flopIds = flop.map((r) => r.id);
    expect(topIds).toContain("friends");
    expect(topIds).toContain("nature");
    expect(flopIds).toContain("chores");
    expect(flopIds).toContain("care");
  });

  it("zeigt das Morgentief in der Tageszeit-Ansicht", () => {
    const data: AppData = { days, settings: { customActs: [] } };
    const s = series(data, "mood", "hours", 90, today);
    expect(s[0].value!).toBeLessThan(s[4].value!);
  });

  it("bei Anspannung gilt niedriger als besser", () => {
    const res = analyze(entries, "tension")!;
    const { top } = topFlop(res.rows, VARS[1]);
    expect(top.every((r) => r.effect < 0)).toBe(true);
  });
});

describe("Tortendiagramm und Auswahl", () => {
  const es = [entry(8, 3, ["care"]), entry(9, 2, ["care", "chores"]), entry(18, 8, ["friends"]), entry(19, 7, [])];
  it("zählt Aktivitäten, gefiltert nach Tiefs", () => {
    const p = pieCounts(es, "bad");
    expect(p.entries).toBe(2);
    expect(p.slices[0]).toEqual({ id: "care", n: 2 });
  });
  it("gruppiert Einträge nach Aktivität, inkl. ohne Aktivität", () => {
    const g = groupByActivity(es);
    expect(g[0][0]).toBe("care");
    expect(g.map(([id]) => id)).toContain("_none");
  });
});
