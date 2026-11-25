import type { ActivityItem } from "../types";
import { Badge } from "./Badge";

const dotColor = { blue: "var(--blue)", green: "var(--green)", amber: "var(--amber)" };

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <section className="card activity">
      <div className="card__heading">
        <h2>Supply chain activity</h2>
        <Badge>Live</Badge>
      </div>
      <ul className="activity__list">
        {items.length === 0 && <li><p className="muted small">No on-chain activity has been recorded.</p></li>}
        {items.map((a) => (
          <li key={a.title + a.detail}>
            <span className="activity__dot" style={{ color: dotColor[a.color] }}>●</span>
            <div>
              <p className="activity__title">{a.title}</p>
              <p className="muted small">{a.detail}</p>
              <p className="muted small">{a.time}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}