import { useEffect, useState } from "react";
import { toDataURL } from "qrcode";

interface Props {
  batchId: string;
  floralOrigin: string;
  location: string;
  traceUrl: string;
}

export function BatchQrLabel({ batchId, floralOrigin, location, traceUrl }: Props) {
  const [qr, setQr] = useState<{ url: string; dataUrl?: string; error?: string }>({ url: "" });

  useEffect(() => {
    let active = true;
    void toDataURL(traceUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 512,
      color: { dark: "#17231b", light: "#ffffff" },
    }).then((dataUrl) => {
      if (active) setQr({ url: traceUrl, dataUrl });
    }).catch((reason: unknown) => {
      if (active) {
        setQr({
          url: traceUrl,
          error: reason instanceof Error ? reason.message : "Could not generate the batch QR code.",
        });
      }
    });

    return () => { active = false; };
  }, [traceUrl]);
  const qrDataUrl = qr.url === traceUrl ? qr.dataUrl : undefined;
  const error = qr.url === traceUrl ? qr.error : undefined;

  return (
    <section className="card batch-qr-label" id="batch-qr-label" aria-labelledby="batch-qr-title">
      <div className="batch-qr-label__content">
        <div className="batch-qr-label__copy">
          <p className="batch-qr-label__eyebrow">HONEYTRACE · TRACE THIS BATCH</p>
          <h2 id="batch-qr-title">Batch {batchId}</h2>
          <p>{floralOrigin} honey</p>
          <p>{location}</p>
          <a href={traceUrl} className="batch-qr-label__url">{traceUrl}</a>
        </div>
        <div className="batch-qr-label__code">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code linking to traceability for batch ${batchId}`} />
          ) : error ? (
            <p className="error-note" role="alert">{error}</p>
          ) : (
            <p className="muted small" role="status">Generating QR code…</p>
          )}
        </div>
      </div>
      <div className="batch-qr-label__actions">
        <p className="muted small">
          For customer use, print after hosting the app at an address customers can access.
        </p>
        <div className="batch-qr-label__buttons">
          <button
            type="button"
            className="btn btn--secondary btn--lg"
            onClick={() => window.print()}
            disabled={!qrDataUrl}
          >
            Print label
          </button>
          {qrDataUrl && (
            <a
              className="btn btn--primary btn--lg"
              href={qrDataUrl}
              download={`honeytrace-batch-${batchId}-qr.png`}
            >
              Download QR
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
