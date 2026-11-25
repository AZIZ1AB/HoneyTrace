import type { Kpi } from "../types";

export function KpiCard({ kpi }: { kpi: Kpi }) {
  return (
    <div className="card kpi">
      <p className="kpi__label">{kpi.label}</p>
      <div className="kpi__value">
        <span>{kpi.value}</span>
        <span className="kpi__arrow">↗</span>
      </div>
      <p className="kpi__note">{kpi.note}</p>
    </div>
  );
}