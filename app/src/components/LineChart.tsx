import { useRef, useState } from "react";
import { fmt } from "../lib/dates";
import type { Point } from "../lib/stats";
import type { VarDef } from "../lib/types";

const W = 340, H = 150, L = 24, R = 8, T = 8, B = 24;
const PW = W - L - R, PH = H - T - B;

/** Liniendiagramm für eine Variable: Mittelwerte, Schatten = ± Standardfehler, Tippen wählt einen Punkt. */
export function LineChart({ points, v, selectedId, onSelect }: {
  points: Point[]; v: VarDef; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const n = points.length;
  const x = (i: number) => L + (n === 1 ? PW / 2 : (i * PW) / (n - 1));
  const y = (val: number) => T + PH - (val / 10) * PH;
  const cl = (val: number) => Math.max(0, Math.min(10, val));

  const indexAt = (clientX: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(n - 1, Math.round((px - L) / (PW / Math.max(1, n - 1)))));
  };

  // zusammenhängende Abschnitte (Lücken = Tage ohne Eintrag)
  const segs: number[][] = [];
  let cur: number[] = [];
  points.forEach((p, i) => {
    if (p.value == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(i);
  });
  if (cur.length) segs.push(cur);

  const selIdx = selectedId != null ? points.findIndex((p) => p.id === selectedId) : -1;
  const markIdx = hover ?? (selIdx >= 0 ? selIdx : null);
  const mark = markIdx != null ? points[markIdx] : null;
  const tipLeft = markIdx != null && svgRef.current ? Math.max(64, Math.min(svgRef.current.clientWidth - 64, (x(markIdx) / W) * svgRef.current.clientWidth)) : 0;

  return (
    <div className="chart-wrap">
      <svg
        ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${v.name} im Verlauf`}
        onPointerMove={(e) => setHover(indexAt(e.clientX))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => onSelect(points[indexAt(e.clientX)].id)}
      >
        {[0, 5, 10].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E6EEEC" />
            <text x={L - 6} y={y(t) + 4} fontSize="10" fill="#5E7571" textAnchor="end">{t}</text>
          </g>
        ))}
        {points.map((p, i) => p.tick && (
          <text key={p.id} x={x(i)} y={H - 5} fontSize="10" fill="#5E7571" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{p.tick}</text>
        ))}
        {segs.map((ix) => {
          if (ix.length === 1) {
            const p = points[ix[0]];
            return p.sem ? <line key={"s" + ix[0]} x1={x(ix[0])} x2={x(ix[0])} y1={y(cl(p.value! + p.sem))} y2={y(cl(p.value! - p.sem))} stroke={v.hex} strokeOpacity=".25" strokeWidth="6" strokeLinecap="round" /> : null;
          }
          const up = ix.map((i) => `${x(i).toFixed(1)} ${y(cl(points[i].value! + (points[i].sem ?? 0))).toFixed(1)}`);
          const dn = [...ix].reverse().map((i) => `${x(i).toFixed(1)} ${y(cl(points[i].value! - (points[i].sem ?? 0))).toFixed(1)}`);
          return <path key={"b" + ix[0]} d={`M${up.join("L")}L${dn.join("L")}Z`} fill={v.hex} fillOpacity=".18" />;
        })}
        {segs.map((ix) => (
          <path key={"l" + ix[0]} d={ix.map((i, j) => `${j ? "L" : "M"}${x(i).toFixed(1)} ${y(points[i].value!).toFixed(1)}`).join(" ")}
            fill="none" stroke={v.hex} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {n <= 40 && points.map((p, i) => p.value != null && (
          <circle key={"c" + p.id} cx={x(i)} cy={y(p.value)} r={n <= 12 ? 4 : 2.6} fill={v.hex} stroke="#fff" strokeWidth="1.5" />
        ))}
        {markIdx != null && (
          <>
            <line x1={x(markIdx)} x2={x(markIdx)} y1={T} y2={T + PH} stroke="#16332F" strokeOpacity=".25" />
            {mark?.value != null && <circle cx={x(markIdx)} cy={y(mark.value)} r="5" fill={v.hex} stroke="#fff" strokeWidth="2" />}
          </>
        )}
      </svg>
      {hover != null && mark && (
        <div className="tip" style={{ left: tipLeft, opacity: 1 }}>
          <b>{mark.label}</b>
          {mark.n ? (
            <>
              <span><i style={{ background: v.hex }} />{v.name}: {fmt(mark.value!)}{mark.sem != null ? ` ± ${fmt(mark.sem, 2)}` : ""}</span>
              <span style={{ opacity: 0.7 }}>{mark.n} Eintr{mark.n === 1 ? "ag" : "äge"}</span>
            </>
          ) : <span>Kein Eintrag</span>}
        </div>
      )}
    </div>
  );
}
