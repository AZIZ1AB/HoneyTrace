interface Props {
  page: number;
  totalPages: number;
  showing: string;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, showing, onChange }: Props) {
  const pages = totalPages <= 5
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : [
        1,
        ...(page > 3 ? [0] : []),
        ...Array.from(
          { length: 3 },
          (_, index) => Math.max(2, Math.min(page - 1, totalPages - 3)) + index,
        ).filter((value) => value < totalPages),
        ...(page < totalPages - 2 ? [0] : []),
        totalPages,
      ];
  return (
    <div className="pagination">
      <p className="muted">{showing}</p>
      <button className="btn btn--secondary btn--lg" disabled={page === 1} onClick={() => onChange(page - 1)}>← Previous</button>
      {pages.map((p, index) => p === 0 ? (
        <span key={`ellipsis-${index}`} className="muted">…</span>
      ) : (
        <button
          key={p}
          className={`btn btn--lg ${p === page ? "btn--primary" : "btn--secondary"}`}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <button className="btn btn--secondary btn--lg" disabled={page === totalPages} onClick={() => onChange(page + 1)}>Next →</button>
    </div>
  );
}