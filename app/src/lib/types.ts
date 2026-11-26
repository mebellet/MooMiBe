export type VarKey = "mood" | "tension" | "energy";

export interface Entry {
  id: string;
  ts: number; // Zeitstempel in ms
  mood: number; // 0–10
  tension: number; // 0–10
  energy: number; // 0–10
  acts: string[]; // Aktivitäts-IDs der letzten halben Stunde
  demo?: boolean;
}

export interface Sleep {
  hours: number;
  quality: number; // 0–10
  ts: number;
  demo?: boolean;
}

export interface Complaint {
  id: string;
  ts: number;
  types: string[];
  note: string;
  intensity: number; // 0–10
}

export interface Day {
  entries: Entry[];
  complaints: Complaint[];
  sleep: Sleep | null;
}

export interface Activity {
  id: string;
  name: string;
  icon: string; // Lucide-Name in kebab-case, z. B. "book-open"
}

export interface Settings {
  customActs: Activity[];
}

export interface AppData {
  days: Record<string, Day>; // Schlüssel: "YYYY-MM-DD"
  settings: Settings;
}

export interface VarDef {
  key: VarKey;
  name: string;
  hex: string;
  lo: string;
  hi: string;
  goodHigh: boolean;
}

export const VARS: VarDef[] = [
  { key: "mood", name: "Stimmung", hex: "#035E52", lo: "sehr schlecht", hi: "sehr gut", goodHigh: true },
  { key: "tension", name: "Anspannung", hex: "#E3A92F", lo: "entspannt", hi: "sehr angespannt", goodHigh: false },
  { key: "energy", name: "Energie", hex: "#5FA49D", lo: "erschöpft", hi: "voller Energie", goodHigh: true },
];
