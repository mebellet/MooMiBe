import { useState } from "react";
import { Icon } from "../components/Icon";
import { RangeSlider, useUi } from "../components/ui";
import { findAct } from "../lib/activities";
import { dayKey, fmt, hm, uid } from "../lib/dates";
import { addEntry, deleteComplaint, saveComplaint, setSleep, useData } from "../lib/store";
import { VARS, type Complaint, type VarKey } from "../lib/types";
import { ActivitySheet } from "../sheets/ActivitySheet";
import { BodySheet } from "../sheets/BodySheet";
import { EntrySheet } from "../sheets/EntrySheet";
import { SleepSheet } from "../sheets/SleepSheet";

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 17 ? "Hallo" : h < 22 ? "Guten Abend" : "Gute Nacht";
}

export function Today() {
  const data = useData();
  const { openSheet, toast } = useUi();
  const [draft, setDraft] = useState<Record<VarKey, number>>({ mood: 5, tension: 5, energy: 5 });
  const key = dayKey();
  const day = data.days[key] ?? { entries: [], complaints: [], sleep: null };
  const sleep = day.sleep;

  const confirm = () =>
    openSheet((close) => (
      <ActivitySheet onClose={close} onSave={(acts) => {
        addEntry(key, { id: uid(), ts: Date.now(), ...draft, acts });
        close();
        toast("Eintrag gespeichert");
      }} />
    ));

  const openSleep = () =>
    openSheet((close) => (
      <SleepSheet current={sleep} onClose={close}
        onSave={(s) => { setSleep(key, s); close(); toast("Schlaf gespeichert"); }}
        onDelete={() => { setSleep(key, null); close(); toast("Schlafeintrag entfernt"); }} />
    ));

  const openBody = (current: Complaint | null) =>
    openSheet((close) => (
      <BodySheet current={current} onClose={close} onInvalid={() => toast("Bitte mindestens eine Beschwerde wählen")}
        onSave={(c) => { saveComplaint(key, c); close(); toast("Beschwerden gespeichert"); }}
        onDelete={() => { if (current) deleteComplaint(key, current.id); close(); toast("Eintrag gelöscht"); }} />
    ));

  const items = [
    ...day.entries.map((e) => ({ t: e.ts, kind: "entry" as const, e })),
    ...day.complaints.map((c) => ({ t: c.ts, kind: "body" as const, c })),
  ].sort((a, b) => b.t - a.t);

  return (
    <>
      <h1>{greeting()}! Wie geht's dir?</h1>
      <p className="lead">Stell die Regler ein und bestätige mit dem Haken.</p>
      <div className="checkin">
        <div className="sliders">
          {VARS.map((v) => (
            <RangeSlider key={v.key} id={"s-" + v.key} label={<><span className="dot" style={{ background: v.hex }} />{v.name}</>}
              value={draft[v.key]} onChange={(val) => setDraft((d) => ({ ...d, [v.key]: val }))} color={v.hex} lo={v.lo} hi={v.hi} />
          ))}
        </div>
        <button className="confirm" onClick={confirm} aria-label="Eintrag bestätigen"><Icon name="check" /></button>
      </div>

      <div className="quick">
        <button className={"qbtn q-sleep" + (sleep ? " done" : "")} onClick={openSleep}>
          <span className="ic"><Icon name={sleep ? "moon-star" : "moon"} /></span>
          <span><b>Schlaf</b><small>{sleep ? `${fmt(sleep.hours)} h · Qualität ${sleep.quality}` : "Letzte Nacht eintragen"}</small></span>
        </button>
        <button className="qbtn q-body" onClick={() => openBody(null)}>
          <span className="ic"><Icon name="activity" /></span>
          <span><b>Beschwerden</b><small>{day.complaints.length ? `${day.complaints.length}× heute` : "Körperlich eintragen"}</small></span>
        </button>
      </div>

      <h2>Heute</h2>
      <div className="tl">
        {!items.length && <div className="empty">Noch kein Eintrag heute. Wie geht es dir gerade?</div>}
        {items.map((it) =>
          it.kind === "entry" ? (
            <button key={it.e.id} className="tl-item" onClick={() => openSheet((close) => <EntrySheet entry={it.e} onClose={close} onDeleted={() => { close(); toast("Eintrag gelöscht"); }} />)}>
              <div className="tl-time">{hm(it.e.ts)}</div>
              <div className="tl-main">
                <div className="vals">
                  {VARS.map((v) => <span key={v.key}><i className="d" style={{ background: v.hex }} />{v.name} {it.e[v.key]}</span>)}
                </div>
                {it.e.acts.length > 0 && (
                  <div className="acts">
                    {it.e.acts.map((id) => { const a = findAct(id, data.settings.customActs); return <span className="a" key={id} title={a.name}><Icon name={a.icon} /></span>; })}
                  </div>
                )}
              </div>
            </button>
          ) : (
            <button key={it.c.id} className="tl-item" onClick={() => openBody(it.c)}>
              <div className="tl-time">{hm(it.c.ts)}</div>
              <div className="tl-main">
                <div className="tl-kind">Körperliche Beschwerden · Stärke {it.c.intensity}</div>
                <div style={{ fontSize: 14.5, marginTop: 2 }}>{[...it.c.types, it.c.note].filter(Boolean).join(", ")}</div>
              </div>
              <span className="acts" style={{ margin: 0 }}><span className="a" style={{ background: "var(--butter)", color: "#7A5410" }}><Icon name="activity" /></span></span>
            </button>
          ),
        )}
      </div>
    </>
  );
}
