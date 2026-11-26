import { useRef } from "react";
import { Icon } from "../components/Icon";
import { Logo } from "../components/Logo";
import { ConfirmButton, useUi } from "../components/ui";
import { generateDemo } from "../lib/demo";
import { dayKey } from "../lib/dates";
import { hasDemo, mergeDemo, normalize, removeCustomAct, removeDemo, replaceAll, store, useData, wipeAll } from "../lib/store";

export function More() {
  const data = useData();
  const { toast } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const demo = hasDemo(data);
  const custom = data.settings.customActs;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `moomibe-daten-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importData = async (file: File) => {
    try {
      const parsed = normalize(JSON.parse(await file.text()));
      const n = Object.values(parsed.days).reduce((s, d) => s + d.entries.length, 0);
      if (!window.confirm(`${n} Einträge importieren? Deine aktuellen Daten auf diesem Gerät werden dabei ersetzt.`)) return;
      replaceAll(parsed);
      toast(`${n} Einträge importiert`);
    } catch {
      toast("Datei konnte nicht gelesen werden");
    }
  };

  return (
    <>
      <h1>Mehr</h1>
      <div className="soon">
        <Logo size={46} />
        <div>
          <b>Hier entsteht noch mehr</b>
          <div className="note" style={{ marginTop: 2 }}>Dieser Bereich wird noch gestaltet. Bis dahin findest du hier die Grundeinstellungen.</div>
        </div>
      </div>

      <h2>Aktivitäten</h2>
      <div className="list">
        {custom.length ? custom.map((a) => (
          <div className="li" key={a.id}>
            <span className="ic"><Icon name={a.icon} /></span>
            <span className="t">{a.name}<small>Eigene Aktivität</small></span>
            <button className="x" onClick={() => { removeCustomAct(a.id); toast("Aktivität entfernt"); }} aria-label={`${a.name} entfernen`}><Icon name="trash-2" /></button>
          </div>
        )) : (
          <div className="li">
            <span className="ic"><Icon name="plus" /></span>
            <span className="t">Noch keine eigenen Aktivitäten<small>Neue legst du beim Eintragen an.</small></span>
          </div>
        )}
      </div>

      <h2>Daten</h2>
      <div className="list">
        <button className="li" onClick={() => { if (demo) { removeDemo(); toast("Beispieldaten entfernt"); } else { mergeDemo(generateDemo()); toast("Beispieldaten geladen"); } }}>
          <span className="ic"><Icon name="flask-conical" /></span>
          <span className="t">{demo ? "Beispieldaten entfernen" : "Beispieldaten laden"}<small>{demo ? "Entfernt nur die Beispiel-Einträge" : "35 Tage Testdaten: Morgentief, soziale Kontakte & Natur tun gut"}</small></span>
          <Icon name="chevron-right" />
        </button>
        {demo && (
          <button className="li" onClick={() => { mergeDemo(generateDemo()); toast("Beispieldaten neu erzeugt"); }}>
            <span className="ic"><Icon name="refresh-cw" /></span>
            <span className="t">Beispieldaten neu würfeln<small>Ersetzt die Beispiel-Einträge durch neue</small></span>
            <Icon name="chevron-right" />
          </button>
        )}
        <button className="li" onClick={exportData}>
          <span className="ic"><Icon name="download" /></span>
          <span className="t">Daten exportieren<small>Als Datei sichern oder auf ein anderes Gerät übertragen</small></span>
          <Icon name="chevron-right" />
        </button>
        <button className="li" onClick={() => fileRef.current?.click()}>
          <span className="ic"><Icon name="upload" /></span>
          <span className="t">Daten importieren<small>Ersetzt die Daten auf diesem Gerät</small></span>
          <Icon name="chevron-right" />
        </button>
        <input ref={fileRef} className="file-input" type="file" accept="application/json,.json"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ""; }} />
        <div className="li">
          <span className="ic"><Icon name="smartphone" /></span>
          <span className="t">Speicherort<small>{store.storageOk() ? "Nur auf diesem Gerät gespeichert – sichere deine Daten ab und zu per Export." : "Speichern ist in diesem Browser nicht möglich."}</small></span>
        </div>
        <ConfirmButton className="li" onConfirm={() => { wipeAll(); toast("Alle Daten gelöscht"); }}
          confirmText={"Wirklich alles löschen? Nochmal tippen."}>
          <span className="ic" style={{ background: "#FBE9E4", color: "#9A3B22" }}><Icon name="trash-2" /></span>
          <span className="t">Alle Daten löschen<small>Kann nicht rückgängig gemacht werden</small></span>
        </ConfirmButton>
      </div>
      <p className="note" style={{ textAlign: "center", margin: "24px 0 8px" }}>MooMiBe · Mood Mind Behavior</p>
    </>
  );
}
