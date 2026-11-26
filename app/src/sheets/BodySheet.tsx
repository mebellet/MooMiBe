import { useState } from "react";
import { Icon } from "../components/Icon";
import { RangeSlider, SheetHead } from "../components/ui";
import { COMPLAINTS } from "../lib/activities";
import { uid } from "../lib/dates";
import type { Complaint } from "../lib/types";

export function BodySheet({ current, onSave, onDelete, onClose, onInvalid }: {
  current: Complaint | null; onSave: (c: Complaint) => void; onDelete: () => void; onClose: () => void; onInvalid: () => void;
}) {
  const [types, setTypes] = useState<string[]>(current?.types ?? []);
  const [note, setNote] = useState(current?.note ?? "");
  const [intensity, setIntensity] = useState(current?.intensity ?? 4);
  const toggle = (c: string) => setTypes((t) => (t.includes(c) ? t.filter((x) => x !== c) : [...t, c]));
  const save = () => {
    if (!types.length && !note.trim()) return onInvalid();
    onSave({ id: current?.id ?? uid(), ts: current?.ts ?? Date.now(), types, note: note.trim(), intensity });
  };
  return (
    <>
      <SheetHead title={current ? "Beschwerden bearbeiten" : "Körperliche Beschwerden"} sub="Was spürst du gerade?" onClose={onClose} />
      <div className="sh-body">
        <div className="pills">
          {COMPLAINTS.map((c) => <button key={c} className={"pill-c" + (types.includes(c) ? " on" : "")} onClick={() => toggle(c)}>{c}</button>)}
        </div>
        <div className="sec">Sonstiges</div>
        <textarea className="field" maxLength={200} placeholder="Optional beschreiben …" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="pbox" style={{ marginTop: 14 }}>
          <RangeSlider id="body-i" label="Stärke" value={intensity} onChange={setIntensity} color="var(--mustard-d)" lo="kaum spürbar" hi="sehr stark" />
        </div>
      </div>
      <div className="sh-foot">
        {current && <button className="btn btn-d" style={{ flex: 0.5 }} onClick={onDelete} aria-label="Eintrag löschen"><Icon name="trash-2" /></button>}
        <button className="btn btn-p" onClick={save}>Speichern</button>
      </div>
    </>
  );
}
