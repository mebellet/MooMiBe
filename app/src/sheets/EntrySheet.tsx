import { Icon } from "../components/Icon";
import { ConfirmButton, SheetHead } from "../components/ui";
import { findAct } from "../lib/activities";
import { hm } from "../lib/dates";
import { deleteEntry, useData } from "../lib/store";
import { VARS, type Entry } from "../lib/types";

export function EntrySheet({ entry, onClose, onDeleted }: { entry: Entry; onClose: () => void; onDeleted: () => void }) {
  const data = useData();
  return (
    <>
      <SheetHead title={`Eintrag um ${hm(entry.ts)}`} onClose={onClose} />
      <div className="sh-body">
        <div className="tiles" style={{ marginTop: 4 }}>
          {VARS.map((v) => (
            <div className="tile" key={v.key}>
              <div className="k"><i style={{ background: v.hex }} />{v.name}</div>
              <div className="v">{entry[v.key]}<small> /10</small></div>
            </div>
          ))}
        </div>
        <div className="sec">Aktivitäten</div>
        {entry.acts.length ? (
          <div className="agrid">
            {entry.acts.map((id) => { const a = findAct(id, data.settings.customActs); return (
              <div className="chip" key={id}><Icon name={a.icon} /><span>{a.name}</span></div>
            ); })}
          </div>
        ) : <p className="note">Keine Aktivität angegeben.</p>}
      </div>
      <div className="sh-foot">
        <ConfirmButton onConfirm={() => { deleteEntry(entry.id); onDeleted(); }}><Icon name="trash-2" />Löschen</ConfirmButton>
        <button className="btn btn-s" onClick={onClose}>Schließen</button>
      </div>
    </>
  );
}
