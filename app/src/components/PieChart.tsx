import { useState } from "react";

export interface Slice { key: string; name: string; n: number; color: string }

/** Ringdiagramm mit Legende; Antippen/Hover hebt ein Segment hervor. */
export function PieChart({ slices, total, entries }: { slices: Slice[]; total: number; entries: number }) {
  const [hi, setHi] = useState<number | null>(null);
  const R = 78, r = 48, cx = 90, cy = 90;
  const pt = (rad: number, a: number) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  let a0 = -Math.PI / 2;
  const paths = slices.map((s) => {
    const a1 = a0 + (s.n / total) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    let d: string;
    if (slices.length === 1) {
      d = `M${cx} ${cy - R}A${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}L${cx - 0.01} ${cy - r}A${r} ${r} 0 1 0 ${cx} ${cy - r}Z`;
    } else {
      const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
      d = `M${x0} ${y0}A${R} ${R} 0 ${large} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${large} 0 ${x3} ${y3}Z`;
    }
    a0 = a1;
    return d;
  });
  const sel = hi != null ? slices[hi] : null;
  const on = (i: number | null) => ({ onPointerEnter: () => setHi(i), onPointerDown: () => setHi(i), onPointerLeave: () => setHi(null) });

  return (
    <div className="pie-wrap">
      <div className="pie">
        <svg viewBox="0 0 180 180" role="img" aria-label="Anteile der Aktivitäten">
          {paths.map((d, i) => (
            <path key={slices[i].key} d={d} fill={slices[i].color} stroke="#fff" strokeWidth="2" style={{ cursor: "pointer", opacity: hi == null || hi === i ? 1 : 0.35 }} {...on(i)} />
          ))}
          <text x={cx} y={cy - 2} textAnchor="middle" fontSize="22" fontWeight="600" fill="#16332F">{sel ? `${Math.round((sel.n / total) * 100)} %` : entries}</text>
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize="11" fill="#5E7571">
            {sel ? `${sel.n}× ${sel.name.length > 14 ? sel.name.slice(0, 13) + "…" : sel.name}` : "Einträge"}
          </text>
        </svg>
      </div>
      <div className="pie-lg">
        {slices.map((s, i) => (
          <div key={s.key} className={"pl" + (hi != null && hi !== i ? " dim" : "")} {...on(i)}>
            <i style={{ background: s.color }} />
            <span className="pn">{s.name}</span>
            <b>{Math.round((s.n / total) * 100)} %</b>
          </div>
        ))}
      </div>
    </div>
  );
}
