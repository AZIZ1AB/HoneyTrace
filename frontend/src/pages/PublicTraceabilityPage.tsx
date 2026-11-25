import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Fact } from "../components/Fact";
import { LoadingCard, NotFoundCard } from "../components/StateCards";
import { QrScannerModal } from "../components/QrScannerModal";
import { getPublicBatch } from "../services/publicTraceService";
import type { PublicBatch } from "../services/publicTraceService";

export default function PublicTraceabilityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const batchId = (id || "").toUpperCase();

  const [input, setInput] = useState(batchId);
  const [lookup, setLookup] = useState<{ id: string; batch: PublicBatch | null; error: string } | null>(null);
  const [scanner, setScanner] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!batchId) return;
    getPublicBatch(batchId).then((batch) => setLookup({ id: batchId, batch, error: "" })).catch((reason: unknown) => {
      setLookup({
        id: batchId,
        batch: null,
        error: reason instanceof Error ? reason.message : "Could not read the public batch record.",
      });
    });
  }, [batchId]);

  function trace(e: FormEvent) {
    e.preventDefault();
    const value = input.trim().toUpperCase();
    if (value) navigate("/traceability/" + value);
  }

  function focusInput() {
    setScanner(false);
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }

  const currentLookup = lookup?.id === batchId ? lookup : null;
  const batch = batchId ? currentLookup?.batch : null;
  const error = currentLookup?.error ?? "";
  const recorded = batch ? batch.stages.filter((s) => s.recorded).length : 0;
  const total = batch ? batch.stages.length : 7;

  return (
    <div className="public">
      <header className="public__nav">
        <span className="public__brand">⬡  HoneyTrace</span>
        <span className="public__tag">Know your honey. Trust the journey.</span>
        <Link to="/app" className="btn btn--secondary btn--lg">Partner workspace  ↗</Link>
      </header>

      <main className="public__body">
        <div className="public__intro">
          <p className="public__eyebrow">FROM HIVE TO HOME</p>
          <h1 className="public__title">Good honey has a story. Explore yours.</h1>
          <p className="public__sub">See where your honey began and the people who brought it to you.</p>
        </div>

        <form className="lookup" onSubmit={trace}>
          <label className="lookup__field">
            <span>Batch ID</span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter on-chain batch ID"
              aria-label="Batch ID"
            />
          </label>
          <button type="submit" className="btn btn--primary btn--xl">Trace batch</button>
          <button type="button" className="btn btn--secondary btn--xl" onClick={() => setScanner(true)}>
            ▦  Scan QR code
          </button>
        </form>
        <p className="public__note">No wallet needed. Find the batch ID or QR code on your honey label.</p>

        {batch === undefined && <LoadingCard />}
        {batch === null && batchId && <NotFoundCard id={batchId} onRetry={focusInput} />}
        {error && <p className="error-note">{error}</p>}
        {!batchId && <p className="muted">Enter a numeric on-chain batch ID to view its public traceability record.</p>}

        {batch && (
          <>
            <section className="hero">
              <div className="hero__story">
                <p className="hero__eyebrow">{batch.product + "  /  " + batch.id}</p>
                <h2 className="hero__title">{"Rooted in " + batch.place + ".\nRecorded at every step."}</h2>
                <p className="hero__sub">
                  {"Harvested by " + batch.harvester + (batch.apiary ? " · " + batch.apiary : "")}
                </p>
              </div>
              <div className="hero__verify">
                <p className="hero__verify-title">✓  Blockchain record verified</p>
                <p className="hero__verify-text">
                  {recorded === total
                    ? "All " + total + " stage records are confirmed on the connected network."
                    : recorded + " of " + total + " stage records are confirmed so far."}
                </p>
                <p className="hero__verify-meta">{"Hardhat local · Verified " + batch.verifiedAt}</p>
              </div>
            </section>

            <section className="card facts facts--public">
              <Fact label="APIARY LOCATION" value={batch.location} />
              <Fact label="HARVEST DATE" value={batch.harvestDate} />
              <Fact label="BATCH QUANTITY" value={batch.quantityKg + " kg"} />
              <Fact label="CURRENT STAGE" value={batch.stage} />
            </section>

            <div className="public__grid">
              <section id="journey" className="card journey">
                <div className="journey__head">
                  <h2>Seven steps. A transparent journey.</h2>
                  <span className="journey__count">{recorded + " / " + total + " recorded"}</span>
                </div>
                {batch.stages.map((s) => (
                  <div className="jrow" key={s.name}>
                    <span className={s.recorded ? "jrow__dot" : "jrow__dot jrow__dot--off"}>
                      {s.recorded ? "✓" : "○"}
                    </span>
                    <div className="jrow__info">
                      <div className="jrow__head">
                        <strong>{s.name}</strong>
                        {s.time && <span className="muted small">{s.time}</span>}
                      </div>
                      <p className="jrow__actor">{s.actor}</p>
                      <p className="muted small">{s.note}</p>
                    </div>
                    <span className={s.recorded ? "jrow__status" : "jrow__status jrow__status--off"}>
                      {s.recorded ? "✓ Confirmed" : "Pending"}
                    </span>
                  </div>
                ))}
              </section>

              <div className="public__side">
                <section className="card">
                  <h2 className="side__title">A record you can inspect.</h2>
                  <p className="muted">
                    Blockchain verification confirms that the displayed batch records exist on the connected
                    network and have not been silently altered.
                  </p>
                  <p className="limitation">
                    It does not independently prove the physical honey’s authenticity, safety or quality.
                  </p>
                  <button
                    className="btn btn--secondary btn--xl"
                    onClick={() => document.getElementById("journey")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    View blockchain records  ↗
                  </button>
                </section>

                <section className="card">
                  <h2 className="side__title side__title--sm">The batch behind your jar</h2>
                  <Fact label="Packaging" value={batch.packaging} />
                  <Fact label="Retail partner" value={batch.retailPartner} />
                  <p className="kpi__note">Responsible partners, visible history.</p>
                </section>

                <section className="card">
                  <h2 className="side__title side__title--xs">Something doesn’t match?</h2>
                  <p className="muted">
                    If the batch ID, origin or label differs from this record, contact your retailer before using
                    the product.
                  </p>
                </section>
              </div>
            </div>
          </>
        )}

        <footer className="public__footer">
          <span className="public__footer-brand">⬡  HoneyTrace</span>
          <span className="muted">Transparent records. Informed choices.</span>
          <span className="muted small">Privacy   ·   About traceability</span>
        </footer>
      </main>

      {scanner && (
        <QrScannerModal
          onClose={() => setScanner(false)}
          onManual={focusInput}
          onDetected={(code) => {
            setScanner(false);
            setInput(code);
            navigate("/traceability/" + code);
          }}
        />
      )}
    </div>
  );
}