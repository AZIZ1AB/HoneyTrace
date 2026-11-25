import type { SupplyStage } from "../types";

export function SupplyTimeline({ stages }: { stages: SupplyStage[] }) {
  return (
    <div className="timeline">
      {stages.map((s) => (
        <div key={s.name} className={"tl tl--" + s.state}>
          <div className="tl__marker">
            <span>{s.state === "done" ? "✓" : s.state === "current" ? String(s.number) : "○"}</span>
            <span className="tl__line" />
          </div>
          <p className="tl__name">{s.name}</p>
          <p className="tl__org">{s.organization}</p>
          <p className="tl__role">{s.role}</p>
          <p className="tl__when">{s.when}</p>
          <p className="tl__note">{s.note}</p>
          <p className={s.state === "upcoming" ? "tl__tx" : "tl__tx tl__tx--ok"}>
            {s.state === "upcoming" ? "— Not recorded" : "✓ Confirmed"}
          </p>
        </div>
      ))}
    </div>
  );
}