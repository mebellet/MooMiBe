import { useSyncExternalStore } from "react";
import type { Activity, AppData, Complaint, Day, Entry, Sleep } from "./types";

/**
 * Datenspeicher: alles liegt im localStorage dieses Geräts (Schlüssel "moomibe.v1").
 * Jede Änderung erzeugt ein neues Objekt, damit React neu zeichnet.
 */
const KEY = "moomibe.v1";
const EMPTY: AppData = { days: {}, settings: { customActs: [] } };

function read(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    return normalize(JSON.parse(raw));
  } catch {
    return EMPTY;
  }
}

export function normalize(x: unknown): AppData {
  const o = (x ?? {}) as Partial<AppData>;
  const days: Record<string, Day> = {};
  for (const [k, d] of Object.entries(o.days ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d) continue;
    days[k] = { entries: Array.isArray(d.entries) ? d.entries : [], complaints: Array.isArray(d.complaints) ? d.complaints : [], sleep: d.sleep ?? null };
  }
  const customActs = Array.isArray(o.settings?.customActs) ? o.settings!.customActs : [];
  return { days, settings: { customActs } };
}

let state: AppData = typeof localStorage === "undefined" ? EMPTY : read();
let storageOk = true;
const listeners = new Set<() => void>();

function commit(next: AppData) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    storageOk = true;
  } catch {
    storageOk = false;
  }
  listeners.forEach((l) => l());
}

export const store = {
  get: () => state,
  storageOk: () => storageOk,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** Für Tests: Zustand direkt setzen, ohne localStorage */
  _reset(next: AppData = EMPTY) {
    state = next;
  },
};

export function useData(): AppData {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

// ---------- Hilfen ----------
const emptyDay = (): Day => ({ entries: [], complaints: [], sleep: null });

function updateDay(key: string, fn: (d: Day) => Day) {
  const cur = state.days[key] ?? emptyDay();
  const next = fn(cur);
  const days = { ...state.days };
  if (!next.entries.length && !next.complaints.length && !next.sleep) delete days[key];
  else days[key] = next;
  commit({ ...state, days });
}

export function allEntries(data: AppData): Entry[] {
  return Object.keys(data.days).sort().flatMap((k) => data.days[k].entries);
}

// ---------- Aktionen ----------
export function addEntry(key: string, e: Entry) {
  updateDay(key, (d) => ({ ...d, entries: [...d.entries, e].sort((a, b) => a.ts - b.ts) }));
}

export function deleteEntry(id: string) {
  const key = Object.keys(state.days).find((k) => state.days[k].entries.some((e) => e.id === id));
  if (key) updateDay(key, (d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
}

export function setSleep(key: string, sleep: Sleep | null) {
  updateDay(key, (d) => ({ ...d, sleep }));
}

export function saveComplaint(key: string, c: Complaint) {
  updateDay(key, (d) => {
    const exists = d.complaints.some((x) => x.id === c.id);
    return { ...d, complaints: exists ? d.complaints.map((x) => (x.id === c.id ? c : x)) : [...d.complaints, c] };
  });
}

export function deleteComplaint(key: string, id: string) {
  updateDay(key, (d) => ({ ...d, complaints: d.complaints.filter((c) => c.id !== id) }));
}

export function addCustomAct(a: Activity) {
  commit({ ...state, settings: { ...state.settings, customActs: [...state.settings.customActs, a] } });
}

export function removeCustomAct(id: string) {
  commit({ ...state, settings: { ...state.settings, customActs: state.settings.customActs.filter((a) => a.id !== id) } });
}

export function replaceAll(next: AppData) {
  commit(normalize(next));
}

export function wipeAll() {
  commit(EMPTY);
}

export function hasDemo(data: AppData) {
  return Object.values(data.days).some((d) => d.entries.some((e) => e.demo) || d.sleep?.demo);
}

/** Entfernt nur Beispiel-Einträge, echte Einträge bleiben. */
export function withoutDemo(data: AppData): AppData {
  const days: Record<string, Day> = {};
  for (const [k, d] of Object.entries(data.days)) {
    const nd: Day = { ...d, entries: d.entries.filter((e) => !e.demo), sleep: d.sleep?.demo ? null : d.sleep };
    if (nd.entries.length || nd.complaints.length || nd.sleep) days[k] = nd;
  }
  return { ...data, days };
}

/** Fügt Beispieltage hinzu (ersetzt vorhandene Beispieldaten). */
export function mergeDemo(demoDays: Record<string, Day>) {
  const base = withoutDemo(state);
  const days = { ...base.days };
  for (const [k, d] of Object.entries(demoDays)) {
    const cur = days[k] ?? emptyDay();
    days[k] = { entries: [...cur.entries, ...d.entries].sort((a, b) => a.ts - b.ts), complaints: cur.complaints, sleep: cur.sleep ?? d.sleep };
  }
  commit({ ...base, days });
}

export function removeDemo() {
  commit(withoutDemo(state));
}
