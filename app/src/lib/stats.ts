import { dayKey, keyToDate, MON, WD } from "./dates";
import type { AppData, Entry, VarDef, VarKey } from "./types";

// ---------- Grundgrößen ----------
export const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

/** Standardfehler des Mittelwerts: SD (Stichprobe, n−1) / √N. Bei N < 2 nicht definiert → null. */
export function sem(a: number[]): number | null {
  if (a.length < 2) return null;
  const m = avg(a);
  const sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
  return sd / Math.sqrt(a.length);
}

/** 3-Stunden-Blöcke ab 6 Uhr: 0 = 6–8, 1 = 9–11, 2 = 12–14, 3 = 15–17, 4 = 18–20, 5 = 21–5 (inkl. Nacht) */
export function blk(ts: number): number {
  const h = new Date(ts).getHours();
  return h < 6 ? 5 : Math.min(5, Math.floor((h - 6) / 3));
}
export const BLOCK_LABELS = ["6–8", "9–11", "12–14", "15–17", "18–20", "21–5"];

// ---------- Zeitraum ----------
export type Range = 7 | 30 | 90 | 0; // 0 = alles

export function rangeDays(data: AppData, range: Range, today = new Date()): string[] {
  const t = keyToDate(dayKey(today));
  let n: number = range;
  if (n === 0) {
    const ks = Object.keys(data.days).filter((k) => data.days[k].entries.length).sort();
    n = ks.length ? Math.round((t.getTime() - keyToDate(ks[0]).getTime()) / 864e5) + 1 : 7;
    n = Math.max(n, 7);
  }
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(t);
    d.setDate(d.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

export function rangeEntries(data: AppData, range: Range, today = new Date()): Entry[] {
  return rangeDays(data, range, today).flatMap((k) => data.days[k]?.entries ?? []);
}

// ---------- Zeitreihen für die Liniendiagramme ----------
export type View = "days" | "hours";

export interface Point {
  id: string; // Tag ("YYYY-MM-DD") oder Block ("b0" … "b5")
  label: string; // für den Tooltip
  tick: string | null; // Achsenbeschriftung (null = keine)
  value: number | null; // Mittelwert
  sem: number | null; // Standardfehler
  n: number; // Anzahl Einträge
}

export function series(data: AppData, key: VarKey, view: View, range: Range, today = new Date()): Point[] {
  if (view === "hours") {
    const es = rangeEntries(data, range, today);
    return BLOCK_LABELS.map((lab, b) => {
      const vs = es.filter((e) => blk(e.ts) === b).map((e) => e[key]);
      return { id: "b" + b, label: `${lab} Uhr`, tick: lab, value: vs.length ? avg(vs) : null, sem: sem(vs), n: vs.length };
    });
  }
  const days = rangeDays(data, range, today);
  const step = Math.max(1, Math.ceil(days.length / 5));
  const ticks = new Set<number>();
  for (let i = days.length - 1; i >= 0; i -= step) ticks.add(i);
  return days.map((k, i) => {
    const vs = (data.days[k]?.entries ?? []).map((e) => e[key]);
    const dt = keyToDate(k);
    return {
      id: k,
      label: `${WD[dt.getDay()]}, ${dt.getDate()}. ${MON[dt.getMonth()]}`,
      tick: ticks.has(i) ? (days.length <= 7 ? WD[dt.getDay()] : `${dt.getDate()}. ${MON[dt.getMonth()]}`) : null,
      value: vs.length ? avg(vs) : null,
      sem: sem(vs),
      n: vs.length,
    };
  });
}

/** Einträge, die zu einem ausgewählten Punkt (Tag oder Block) gehören */
export function entriesForPoint(data: AppData, id: string, range: Range, today = new Date()): Entry[] {
  if (id.startsWith("b")) {
    const b = Number(id.slice(1));
    return rangeEntries(data, range, today).filter((e) => blk(e.ts) === b);
  }
  return data.days[id]?.entries ?? [];
}

// ---------- Maschinelles Lernen: Ridge-Regression ----------
/** Löst A·x = b per Gauß-Elimination mit Pivotsuche */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-9;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / d;
      for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
    }
  }
  return M.map((r, i) => r[n] / (M[i][i] || 1e-9));
}

export interface Effect {
  id: string;
  effect: number; // geschätzte Verschiebung gegenüber dem persönlichen Mittel (Skala 0–10)
  n: number; // wie oft die Aktivität vorkam
  after: number; // Mittelwert der Einträge mit dieser Aktivität
}

export const MIN_COUNT = 3; // Aktivität muss mindestens so oft vorkommen
export const LAMBDA = 2; // Stärke der Regularisierung (größer = vorsichtiger)

/**
 * Schätzt den Effekt jeder Aktivität auf eine Variable.
 * Zielwert = Abweichung vom persönlichen Mittel. Merkmale = Aktivitäten (0/1) plus
 * vier Tageszeit-Kontrollvariablen, damit z. B. ein Morgentief nicht den
 * Aktivitäten angelastet wird, die meist morgens stattfinden.
 */
export function analyze(entries: Entry[], key: VarKey): { mean: number; rows: Effect[] } | null {
  const cnt: Record<string, number> = {};
  entries.forEach((e) => e.acts.forEach((a) => (cnt[a] = (cnt[a] ?? 0) + 1)));
  const acts = Object.keys(cnt).filter((a) => cnt[a] >= MIN_COUNT);
  if (entries.length < 6 || !acts.length) return null;

  const idx: Record<string, number> = {};
  acts.forEach((a, i) => (idx[a] = i));
  const k = acts.length;
  const K = k + 4;
  const mean = avg(entries.map((e) => e[key]));
  const A = Array.from({ length: K }, () => Array<number>(K).fill(0));
  const b = Array<number>(K).fill(0);

  for (const e of entries) {
    const xs = e.acts.filter((a) => a in idx).map((a) => idx[a]);
    const h = new Date(e.ts).getHours();
    xs.push(k + (h < 10 ? 0 : h < 13 ? 1 : h < 17 ? 2 : 3));
    const y = e[key] - mean;
    for (const i of xs) {
      b[i] += y;
      for (const j of xs) A[i][j] += 1;
    }
  }
  for (let i = 0; i < K; i++) A[i][i] += i < k ? LAMBDA : 0.5;
  const beta = solve(A, b);

  return {
    mean,
    rows: acts.map((a, i) => ({
      id: a,
      effect: beta[i],
      n: cnt[a],
      after: avg(entries.filter((e) => e.acts.includes(a)).map((e) => e[key])),
    })),
  };
}

export function topFlop(rows: Effect[], v: VarDef, n = 4) {
  const good = (r: Effect) => (v.goodHigh ? r.effect : -r.effect);
  return {
    top: rows.filter((r) => good(r) > 0.05).sort((a, b) => good(b) - good(a)).slice(0, n),
    flop: rows.filter((r) => good(r) < -0.05).sort((a, b) => good(a) - good(b)).slice(0, n),
  };
}

// ---------- Tortendiagramm ----------
export type PieFilter = "all" | "good" | "bad";

export function pieCounts(entries: Entry[], filter: PieFilter, max = 5) {
  const es = filter === "good" ? entries.filter((e) => e.mood >= 7) : filter === "bad" ? entries.filter((e) => e.mood <= 4) : entries;
  const c: Record<string, number> = {};
  let total = 0;
  es.forEach((e) => e.acts.forEach((a) => { c[a] = (c[a] ?? 0) + 1; total++; }));
  const sorted = Object.entries(c).sort((a, b) => b[1] - a[1]);
  const slices: { id: string; n: number }[] = sorted.slice(0, max).map(([id, n]) => ({ id, n }));
  const rest = sorted.slice(max);
  if (rest.length) slices.push({ id: "_other", n: rest.reduce((s, [, n]) => s + n, 0) });
  return { slices, total, entries: es.length, otherKinds: rest.length };
}

// ---------- Auswahl: Aktivitäten zu einem Tag / Zeitblock ----------
export function groupByActivity(entries: Entry[]): [string, Entry[]][] {
  const groups: Record<string, Entry[]> = {};
  for (const e of entries) {
    const ids = e.acts.length ? e.acts : ["_none"];
    for (const id of ids) (groups[id] ??= []).push(e);
  }
  return Object.entries(groups).sort((a, b) => b[1].length - a[1].length || avg(b[1].map((e) => e.mood)) - avg(a[1].map((e) => e.mood)));
}
