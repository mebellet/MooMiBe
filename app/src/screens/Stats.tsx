import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { LineChart } from "../components/LineChart";
import { PieChart, type Slice } from "../components/PieChart";
import { findAct } from "../lib/activities";
import { generateDemo } from "../lib/demo";
import { fmt, hm, keyToDate, MON, WD_LONG } from "../lib/dates";
import {
  analyze, avg, BLOCK_LABELS, entriesForPoint, groupByActivity, pieCounts, rangeEntries, series, topFlop,
  type PieFilter, type Range, type View,
} from "../lib/stats";
import { allEntries, mergeDemo, useData } from "../lib/store";
import { VARS, type Entry, type VarKey } from "../lib/types";

// Kategoriale Farben (geprüft auf Farbsehschwäche bei benachbarten Segmenten); Grau = Sonstige
const PIE_COLORS = ["#035E52", "#E3A92F", "#3D6B9E", "#C0634A", "#5FA49D"];
const PIE_OTHER = "#B9C4C2";

const RANGES: [Range, string][] = [[7, "7 Tage"], [30, "30 Tage"], [90, "90 Tage"], [0, "Alles"]];

export function Stats() {
  const data = useData();
  const [range, setRange] = useState<Range>(30);
  const [view, setView] = useState<View>("days");
  const [pie, setPie] = useState<PieFilter>("all");
  const [tfVar, setTfVar] = useState<VarKey>("mood");
  const [sel, setSel] = useState<string | null>(null);
  const actCard = useRef<HTMLDivElement>(null);
  const custom = data.settings.customActs;

  const entries = useMemo(() => rangeEntries(data, range), [data, range]);

  useEffect(() => {
    if (sel != null) actCard.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [sel]);

  if (!allEntries(data).length) {
    return (
      <>
        <h1>Statistik</h1>
        <p className="lead">Hier siehst du, wie sich Stimmung, Anspannung und Energie entwickeln – und was dir guttut.</p>
        <div className="empty">
          Noch keine Einträge. Sobald du ein paar Tage getrackt hast, erscheinen hier Verlauf und deine Top &amp; Flop Aktivitäten.
          <br /><br />
          <button className="btn btn-s" style={{ height: 44, maxWidth: 260, margin: "0 auto" }} onClick={() => mergeDemo(generateDemo())}>
            <Icon name="flask-conical" />Beispieldaten ansehen
          </button>
        </div>
      </>
    );
  }

  const pickRange = (r: Range) => { setRange(r); setSel(null); };
  const pickView = (v: View) => { setView(v); setSel(null); };

  return (
    <>
      <h1>Statistik</h1>
      <div className="seg">
        {RANGES.map(([r, l]) => <button key={r} className={range === r ? "on" : ""} onClick={() => pickRange(r)}>{l}</button>)}
      </div>

      <div className="h2row">
        <h2>Verlauf</h2>
        <div className="seg seg-sm">
          <button className={view === "days" ? "on" : ""} onClick={() => pickView("days")}>Tage</button>
          <button className={view === "hours" ? "on" : ""} onClick={() => pickView("hours")}>Tageszeit</button>
        </div>
      </div>
      <p className="note" style={{ margin: "-4px 0 10px" }}>
        {view === "hours" ? "Durchschnitt je 3-Stunden-Block über den gewählten Zeitraum" : "Tagesdurchschnitt"} · {entries.length} Einträge · Schatten = Standardfehler (SD/√N) · Tippen zeigt die Aktivitäten
      </p>
      <div className="charts">
        {VARS.map((v) => {
          const m = avg(entries.map((e) => e[v.key]));
          return (
            <div className="card chart-card" key={v.key}>
              <div className="cc-head">
                <span className="cc-name"><i style={{ background: v.hex }} />{v.name}</span>
                <span className="cc-avg">Ø <b>{isNaN(m) ? "–" : fmt(m)}</b></span>
              </div>
              <LineChart points={series(data, v.key, view, range)} v={v} selectedId={sel} onSelect={(id) => setSel((s) => (s === id ? null : id))} />
            </div>
          );
        })}
      </div>

      <h2>Aktivitäten</h2>
      <div ref={actCard}>
        {sel != null
          ? <Selection id={sel} entries={entriesForPoint(data, sel, range)} onClose={() => setSel(null)} custom={custom} />
          : <PieCard entries={entries} filter={pie} setFilter={setPie} custom={custom} />}
      </div>

      <h2>Top &amp; Flop Aktivitäten</h2>
      <TopFlop entries={entries} tfVar={tfVar} setTfVar={setTfVar} custom={custom} />
    </>
  );
}

type Custom = ReturnType<typeof useData>["settings"]["customActs"];

function PieCard({ entries, filter, setFilter, custom }: { entries: Entry[]; filter: PieFilter; setFilter: (f: PieFilter) => void; custom: Custom }) {
  const p = pieCounts(entries, filter);
  const slices: Slice[] = p.slices.map((s, i) => ({
    key: s.id, n: s.n,
    name: s.id === "_other" ? `Sonstige (${p.otherKinds})` : findAct(s.id, custom).name,
    color: s.id === "_other" ? PIE_OTHER : PIE_COLORS[i],
  }));
  const text = filter === "all" ? "Womit du deine Zeit verbringst – Anteil an allen genannten Aktivitäten."
    : filter === "good" ? "Was du gemacht hast, wenn deine Stimmung bei 7 oder höher lag."
    : "Was du gemacht hast, wenn deine Stimmung bei 4 oder niedriger lag.";
  return (
    <div className="card">
      <div className="seg" style={{ marginBottom: 12 }}>
        {([["all", "Alle"], ["good", "Hochs"], ["bad", "Tiefs"]] as [PieFilter, string][]).map(([k, l]) => (
          <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      <p className="note" style={{ margin: "0 0 6px" }}>{text}</p>
      {p.total ? <PieChart slices={slices} total={p.total} entries={p.entries} /> : <div className="empty" style={{ marginTop: 8 }}>Keine passenden Einträge in diesem Zeitraum.</div>}
    </div>
  );
}

function Values({ list }: { list: Entry[] }) {
  return (
    <span className="mv">
      {VARS.map((v) => <span key={v.key} title={v.name}><i style={{ background: v.hex }} />{fmt(avg(list.map((e) => e[v.key])))}</span>)}
    </span>
  );
}

function Selection({ id, entries, onClose, custom }: { id: string; entries: Entry[]; onClose: () => void; custom: Custom }) {
  const isBlock = id.startsWith("b");
  let title: string;
  if (isBlock) {
    const [a, b] = BLOCK_LABELS[Number(id.slice(1))].split("–");
    title = `Zwischen ${a} und ${b} Uhr`;
  } else {
    const dt = keyToDate(id);
    title = `Am ${WD_LONG[dt.getDay()]}, ${dt.getDate()}. ${MON[dt.getMonth()]}`;
  }
  const groups = groupByActivity(entries);
  return (
    <div className="card">
      <div className="sel-head">
        <div><b>{title}</b></div>
        <button className="x" onClick={onClose} aria-label="Zurück zur Übersicht"><Icon name="x" /></button>
      </div>
      {!entries.length ? <div className="empty" style={{ marginTop: 8 }}>Keine Einträge.</div> : (
        <>
          <div className="sel-sum"><span>Ø aller {entries.length} Eintr{entries.length === 1 ? "ag" : "äge"}</span><Values list={entries} /></div>
          <div className="mv-head">{VARS.map((v) => <span key={v.key}><i style={{ background: v.hex }} />{v.name}</span>)}</div>
          <div className="sel-list">
            {groups.map(([aid, list]) => {
              const a = aid === "_none" ? { name: "Ohne Aktivität", icon: "circle-dashed" } : findAct(aid, custom);
              return (
                <div className="sel-row" key={aid}>
                  <span className="tf-ic"><Icon name={a.icon} /></span>
                  <span className="tf-name">{a.name}<small>{list.length}×{isBlock ? "" : " · " + list.map((e) => hm(e.ts)).join(", ")}</small></span>
                  <Values list={list} />
                </div>
              );
            })}
          </div>
        </>
      )}
      <p className="note">Tippe auf einen anderen Punkt im Diagramm – oder auf ✕ für die Übersicht aller Aktivitäten.</p>
    </div>
  );
}

function TopFlop({ entries, tfVar, setTfVar, custom }: { entries: Entry[]; tfVar: VarKey; setTfVar: (k: VarKey) => void; custom: Custom }) {
  const v = VARS.find((x) => x.key === tfVar)!;
  const res = analyze(entries, tfVar);
  return (
    <div className="card">
      <div className="seg" style={{ marginBottom: 12 }}>
        {VARS.map((x) => <button key={x.key} className={tfVar === x.key ? "on" : ""} onClick={() => setTfVar(x.key)}>{x.name}</button>)}
      </div>
      {!res ? (
        <p className="note">Für eine Auswertung brauche ich im gewählten Zeitraum mindestens 6 Einträge und Aktivitäten, die mindestens 3× vorkommen.</p>
      ) : (() => {
        const { top, flop } = topFlop(res.rows, v);
        const maxAbs = Math.max(0.5, ...res.rows.map((r) => Math.abs(r.effect)));
        const row = (r: (typeof top)[number], good: boolean) => {
          const a = findAct(r.id, custom);
          return (
            <div className="tf-row" key={r.id}>
              <span className="tf-ic"><Icon name={a.icon} /></span>
              <div className="tf-name">{a.name}<small>{r.n}× · danach Ø {fmt(r.after)}</small></div>
              <div className="tf-bar">
                <span className="b" style={{ width: Math.max(6, (Math.abs(r.effect) / maxAbs) * 56), background: good ? "var(--green)" : "var(--mustard)" }} />
                <span className="n">{r.effect > 0 ? "+" : "−"}{fmt(Math.abs(r.effect))}</span>
              </div>
            </div>
          );
        };
        return (
          <>
            <div className="tf-head"><span className="badge" style={{ background: "var(--mint)", color: "var(--green)" }}>Top {top.length}</span>tut dir gut</div>
            <div className="tf">{top.length ? top.map((r) => row(r, true)) : <p className="note">Noch keine Aktivität mit klar positivem Effekt.</p>}</div>
            <div className="tf-head" style={{ marginTop: 14 }}><span className="badge" style={{ background: "var(--butter)", color: "#7A5410" }}>Flop {flop.length}</span>eher ungünstig</div>
            <div className="tf">{flop.length ? flop.map((r) => row(r, false)) : <p className="note">Noch keine Aktivität mit klar negativem Effekt.</p>}</div>
            <p className="note">
              Werte = geschätzte Veränderung der {v.name} (Skala 0–10) gegenüber deinem Durchschnitt von {fmt(res.mean)}, bereinigt um die Tageszeit und
              gleichzeitig ausgeübte Aktivitäten (Ridge-Regression). {v.goodHigh ? "" : "Bei Anspannung gilt: niedriger ist besser. "}
              Berücksichtigt werden Aktivitäten ab 3 Nennungen – es sind Zusammenhänge, keine Beweise für Ursachen.
            </p>
          </>
        );
      })()}
    </div>
  );
}
