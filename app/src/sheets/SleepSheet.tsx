import { useState } from "react";
import { Icon } from "../components/Icon";
import { RangeSlider, SheetHead } from "../components/ui";
import { fmt } from "../lib/dates";
import type { Sleep } from "../lib/types";

export function SleepSheet({ current, onSave, onDelete, onClose }: {
  current: Sleep | null; onSave: (s: Sleep) => void; onDelete: () => void; onClose: () => void;
}) {
  const [hours, setHours] = useState(current?.hours ?? 7.5);
  const [quality, setQuality] = useState(current?.quality ?? 6);
  return (
    <>
      <SheetHead title="Wie hast du letzte Nacht geschlafen?" sub={current ? "Du hast heute schon eingetragen – du kannst es anpassen." : "Einmal pro Tag"} onClose={onClose} />
      <div className="sh-body">
        <div className="pbox sliders">
          <RangeSlider id="sleep-h" label={<><Icon name="clock" />Schlafdauer</>} value={hours} onChange={setHours} min={0} max={12} step={0.5}
            color="var(--green)" lo="0 h" hi="12 h" display={`${fmt(hours)} h`} />
          <RangeSlider id="sleep-q" label={<><Icon name="sparkles" />Schlafqualität</>} value={quality} onChange={setQuality}
            color="var(--mustard)" lo="sehr schlecht" hi="sehr erholsam" />
        </div>
      </div>
      <div className="sh-foot">
        {current && <button className="btn btn-d" style={{ flex: 0.5 }} onClick={onDelete} aria-label="Schlafeintrag entfernen"><Icon name="trash-2" /></button>}
        <button className="btn btn-p" onClick={() => onSave({ hours, quality, ts: Date.now() })}>{current ? "Aktualisieren" : "Speichern"}</button>
      </div>
    </>
  );
}
