import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { SheetHead } from "../components/ui";
import { allActs, ICON_CHOICES } from "../lib/activities";
import { uid } from "../lib/dates";
import { addCustomAct, allEntries, useData } from "../lib/store";

/** „Was hast du in der letzten halben Stunde gemacht?“ – Mehrfachauswahl, häufige oben. */
export function ActivitySheet({ onSave, onClose }: { onSave: (acts: string[]) => void; onClose: () => void }) {
  const data = useData();
  const [sel, setSel] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("star");

  const sorted = useMemo(() => {
    const c: Record<string, number> = {};
    allEntries(data).forEach((e) => e.acts.forEach((a) => (c[a] = (c[a] ?? 0) + 1)));
    return allActs(data.settings.customActs)
      .map((a, i) => ({ ...a, count: c[a.id] ?? 0, i }))
      .sort((a, b) => b.count - a.count || a.i - b.i);
  }, [data]);

  const filtered = sorted.filter((a) => !query || a.name.toLowerCase().includes(query.toLowerCase()));
  const freq = query ? [] : filtered.filter((a) => a.count > 0).slice(0, 6);
  const rest = filtered.filter((a) => !freq.includes(a));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const chip = (a: (typeof sorted)[number]) => (
    <button key={a.id} className={"chip" + (sel.includes(a.id) ? " on" : "")} aria-pressed={sel.includes(a.id)} onClick={() => toggle(a.id)}>
      <Icon name={a.icon} />
      <span>{a.name}</span>
    </button>
  );

  const saveNew = () => {
    const name = newName.trim();
    if (!name) return;
    const existing = allActs(data.settings.customActs).find((a) => a.name.toLowerCase() === name.toLowerCase());
    if (existing) setSel((s) => [...new Set([...s, existing.id])]);
    else {
      const a = { id: "c-" + uid(), name, icon: newIcon };
      addCustomAct(a);
      setSel((s) => [...s, a.id]);
    }
    setAdding(false);
    setNewName("");
    setQuery("");
  };

  return (
    <>
      <SheetHead title="Was hast du in der letzten halben Stunde gemacht?" sub="Mehrfachauswahl möglich" onClose={onClose} />
      <div className="sh-body">
        <div className="search-wrap">
          <Icon name="search" />
          <input className="search" placeholder="Aktivität suchen" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {freq.length > 0 && (
          <>
            <div className="sec">Häufig</div>
            <div className="agrid">{freq.map(chip)}</div>
          </>
        )}
        <div className="sec">{freq.length ? "Alle Aktivitäten" : "Aktivitäten"}</div>
        <div className="agrid">
          {rest.map(chip)}
          <button className="chip add" onClick={() => { setAdding(true); setNewName(query); }}>
            <Icon name="plus" />
            <span>Neue Aktivität</span>
          </button>
        </div>
        {adding && (
          <div className="newbox">
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Neue Aktivität</div>
            <input className="field" autoFocus maxLength={28} placeholder="Name, z. B. Yoga" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <div className="sec" style={{ marginTop: 12 }}>Icon wählen</div>
            <div className="igrid">
              {ICON_CHOICES.map((n) => (
                <button key={n} className={"ipick" + (n === newIcon ? " on" : "")} aria-label={n} onClick={() => setNewIcon(n)}>
                  <Icon name={n} />
                </button>
              ))}
            </div>
            <div className="row-btns">
              <button className="btn btn-s" onClick={() => setAdding(false)}>Abbrechen</button>
              <button className="btn btn-p" onClick={saveNew} disabled={!newName.trim()}>Hinzufügen</button>
            </div>
          </div>
        )}
      </div>
      <div className="sh-foot">
        <button className="btn btn-p" onClick={() => onSave(sel)}>{sel.length ? `Speichern (${sel.length})` : "Ohne Aktivität speichern"}</button>
      </div>
    </>
  );
}
