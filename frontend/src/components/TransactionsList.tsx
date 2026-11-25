import type { ChainTransaction } from "../types";
import { Badge } from "./Badge";

export function TransactionsList({ items }: { items: ChainTransaction[] }) {
  return (
    <section className="card transactions">
      <div className="card__heading">
        <h2>Recent blockchain transactions</h2>
        <span className="muted small">Hardhat local · Confirmed records</span>
      </div>
      {items.length === 0 && <p className="muted">No confirmed transactions are recorded yet.</p>}
      {items.map((t) => (
        <div className="tx" key={t.hash}>
          <span className="tx__arrow">↗</span>
          <span className="tx__hash">{t.hash}</span>
          <span className="tx__action">{t.action}</span>
          <span className="muted">{t.batchId}</span>
          <Badge>✓ Confirmed</Badge>
          <span className="muted small">{t.time}</span>
        </div>
      ))}
    </section>
  );
}