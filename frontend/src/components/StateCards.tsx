import { Link } from "react-router-dom";

export function LoadingCard({
  title = "Loading batch records…",
  text = "Retrieving confirmed records from the network.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="card statecard">
      <h2 className="statecard__title">{title}</h2>
      <div className="skeleton" />
      <div className="skeleton" />
      <div className="skeleton" />
      <p className="muted small">{text}</p>
    </div>
  );
}

export function EmptyBatches() {
  return (
    <div className="card statecard">
      <h2 className="statecard__title">No batches yet</h2>
      <p className="muted">Register your first harvest to begin its traceability journey.</p>
      <Link to="/batches/new" className="btn btn--primary btn--block">+  Create new batch</Link>
    </div>
  );
}

export function NotFoundCard({ id, onRetry }: { id: string; onRetry: () => void }) {
  return (
    <div className="card statecard">
      <h2 className="statecard__title">Batch not found</h2>
      <p className="muted">No record matches {id} on this network. Check the ID on your label and try again.</p>
      <button className="btn btn--primary btn--block" onClick={onRetry}>Try another batch ID</button>
      <p className="muted small">A missing record is not a product authenticity verdict.</p>
    </div>
  );
}