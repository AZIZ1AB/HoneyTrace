import { Link } from "react-router-dom";
import type { TxState } from "../context/walletContext";

interface Props {
  tx: TxState;
  onDismiss: () => void;
}

export function TxToast({ tx, onDismiss }: Props) {
  const icon = tx.status === "success" ? "✓  " : tx.status === "failed" ? "!  " : "◌  ";

  return (
    <div className={"toast toast--" + tx.status} role="status" aria-live="polite">
      <p className="toast__title">{icon + tx.title}</p>
      <p className="modal__text">{tx.message}</p>

      {tx.hash && (
        <div className="kv">
          <span>Transaction</span>
          <span>{tx.hash + (tx.status === "success" ? "  ↗" : "")}</span>
        </div>
      )}

      {tx.status === "pending" && <p className="modal__note">Do not submit the same update again.</p>}

      {tx.status === "success" &&
        (tx.viewTo ? (
          <Link to={tx.viewTo} className="btn btn--primary btn--block" onClick={onDismiss}>View batch</Link>
        ) : (
          <button className="btn btn--secondary btn--block" onClick={onDismiss}>Dismiss</button>
        ))}

      {tx.status === "failed" && (
        <>
          <button
            className="btn btn--primary btn--block"
            onClick={() => {
              onDismiss();
              if (tx.retry) tx.retry();
            }}
          >
            Try again
          </button>
          <button className="btn btn--secondary btn--block" onClick={onDismiss}>Dismiss</button>
        </>
      )}
    </div>
  );
}