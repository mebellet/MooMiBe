import { dayKey, keyToDate, uid } from "./dates";
import type { Day, Entry } from "./types";

/**
 * Beispieldaten-Szenario:
 * Morgentief, das sich über den Tag bessert – vor allem nach sozialen Kontakten.
 * Haushalt, Care-Arbeit, Einkaufen und viele Menschen belasten; Natur tut gut.
 */
type Eff = [mood: number, tension: number, energy: number];
const EFFECTS: Record<string, Eff> = {
  friends: [2.0, -1.0, 1.0], phone: [1.2, -0.7, 0.5], partner: [1.4, -0.9, 0.4], nature: [1.7, -1.6, 1.0], walk: [0.8, -0.8, 0.5],
  chores: [-1.2, 1.0, -0.9], care: [-1.4, 1.5, -1.2], kids: [-0.7, 1.0, -0.8], cook: [-0.5, 0.6, -0.4],
  shop: [-1.2, 1.5, -0.9], crowd: [-1.6, 2.2, -1.4], commute: [-0.9, 1.3, -0.6],
  work: [-0.2, 0.7, -0.4], screen: [-0.3, 0.6, -0.6], tv: [0.1, -0.6, -0.6], coffee: [0.2, 0.3, 1.0], selfcare: [0.2, -0.3, 0.3],
  read: [0.5, -0.9, 0.0], eat: [0.3, -0.2, 0.6], social: [-0.4, 0.3, -0.3],
};
const SOCIAL = ["friends", "phone", "partner"];
const SLOTS: [from: number, to: number, weights: Record<string, number>][] = [
  [7, 8.5, { selfcare: 3, coffee: 4, eat: 3, care: 3, chores: 2, commute: 3, phone: 0.5 }],
  [10, 11.5, { work: 5, screen: 3, shop: 2, care: 2, chores: 2, phone: 1 }],
  [12.5, 14, { eat: 3, cook: 2, work: 3, friends: 1.5, shop: 2, walk: 1, crowd: 0.8 }],
  [15, 17, { work: 3, care: 2, kids: 2, walk: 2, nature: 2, crowd: 1.5, shop: 2, friends: 1.5, phone: 1.5 }],
  [18, 20, { cook: 3, friends: 2.5, partner: 2, chores: 3, kids: 2, phone: 2, crowd: 1, nature: 1 }],
  [21, 22.5, { tv: 3, partner: 2.5, phone: 2, read: 2, social: 2, chores: 1 }],
];

/** Zufallszahlen mit festem Startwert, damit Tests reproduzierbar sind */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemo(days = 35, today = new Date(), rnd: () => number = Math.random): Record<string, Day> {
  const pick = (w: Record<string, number>) => {
    const ks = Object.keys(w);
    let r = rnd() * ks.reduce((s, k) => s + w[k], 0);
    for (const k of ks) { r -= w[k]; if (r <= 0) return k; }
    return ks[0];
  };
  const noise = () => (rnd() + rnd() + rnd() - 1.5) * 1.1;
  const clamp = (v: number) => Math.max(0, Math.min(10, Math.round(v)));
  const t0 = keyToDate(dayKey(today));
  const out: Record<string, Day> = {};

  for (let back = days; back >= 1; back--) {
    const d = new Date(t0);
    d.setDate(d.getDate() - back);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const sleepH = Math.round((5.5 + rnd() * 3) * 2) / 2;
    const sOff = (sleepH - 7) * 0.35;
    const dayOff = noise() * 0.5;
    const entries: Entry[] = [];
    let glow = 0; // soziale Kontakte wirken für den Rest des Tages nach

    SLOTS.forEach(([h0, h1, w], si) => {
      if (si !== 0 && rnd() < 0.15) return; // nicht jeder Slot wird eingetragen
      const hr = h0 + rnd() * (h1 - h0);
      const ww: Record<string, number> = { ...w };
      if (weekend) {
        delete ww.work; delete ww.screen; delete ww.commute;
        ww.nature = (ww.nature ?? 0) + 1.5; ww.friends = (ww.friends ?? 0) + 1; ww.shop = (ww.shop ?? 0) + 1;
      }
      const acts = [pick(ww)];
      if (rnd() < 0.3) { const b = pick(ww); if (!acts.includes(b)) acts.push(b); }
      const t = Math.max(0, Math.min(1, (hr - 7) / 11));
      const s: Eff = [0, 0, 0];
      acts.forEach((a) => EFFECTS[a].forEach((v, i) => (s[i] += v)));
      entries.push({
        id: uid(), ts: d.getTime() + Math.round(hr * 60) * 6e4, demo: true, acts,
        mood: clamp(3.6 + 3.0 * Math.pow(t, 0.7) + sOff + dayOff + glow + s[0] + noise()),
        tension: clamp(6.0 - 2.0 * t - glow * 0.6 + s[1] + noise()),
        energy: clamp(3.4 + 2.8 * t - (hr >= 21 ? 1.3 : 0) + sOff * 1.4 + s[2] + noise()),
      });
      if (acts.some((a) => SOCIAL.includes(a))) glow = 0.8;
    });

    out[dayKey(d)] = {
      entries,
      complaints: [],
      sleep: { hours: sleepH, quality: clamp(sleepH - 1 + noise()), ts: d.getTime() + 7 * 36e5, demo: true },
    };
  }
  return out;
}
