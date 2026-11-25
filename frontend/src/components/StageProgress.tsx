import type { StageStep } from "../types";

export function StageProgress({ stages }: { stages: StageStep[] }) {
  return (
    <div className="stages">
      {stages.map((s) => (
        <div key={s.name} className={"stage stage--" + s.state}>
          <div className="stage__marker">
            {s.state === "done" && <span className="stage__check">✓</span>}
            {s.state === "current" && <span className="stage__dot stage__dot--filled" />}
            {s.state === "upcoming" && (
              <>
                <span className="stage__dot" />
                <span className="stage__line" />
              </>
            )}
          </div>
          <p className="stage__name">{s.name}</p>
          <p className="muted small">{s.time ? s.time : "Upcoming"}</p>
        </div>
      ))}
    </div>
  );
}