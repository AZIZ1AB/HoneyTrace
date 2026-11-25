import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { Badge } from "../components/Badge";
import { BatchQrLabel } from "../components/BatchQrLabel";
import { StageProgress } from "../components/StageProgress";
import { getBatchById } from "../services/batchService";
import type { BatchDetail } from "../types";

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <div className="fact">
            <p className="fact__label">{label}</p>
            <p className="fact__value">{value}</p>
        </div>
    );
}

export default function BatchDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const [result, setResult] = useState<{ id: string; batch: BatchDetail | null; error: string } | null>(null);

    useEffect(() => {
        if (!id) return;
        getBatchById(id).then((batch) => setResult({ id, batch, error: "" })).catch((reason: unknown) => {
            setResult({
                id,
                batch: null,
                error: reason instanceof Error ? reason.message : "Could not load batch details.",
            });
        });
    }, [id]);

    const currentResult = result?.id === id ? result : null;
    const batch = currentResult?.batch;
    const error = currentResult?.error ?? "";

    if (batch === undefined) {
        return (
            <AppLayout title="Batch details">
                <p className="muted">Loading…</p>
            </AppLayout>
        );
    }

    if (batch === null) {
        return (
            <AppLayout title="Batch details">
                <Link to="/batches" className="breadcrumb">←  Honey batches</Link>
                <div className="card">
                    <h2>{error ? "Unable to load batch" : "Batch not found"}</h2>
                    <p className={error ? "error-note" : "muted"}>{error || `No batch with on-chain ID ${id} exists on this network.`}</p>
                </div>
            </AppLayout>
        );
    }

    const inTransit = batch.stage === "Shipped";
    const traceUrl = new URL(`/traceability/${encodeURIComponent(batch.id)}`, window.location.origin).toString();

    return (
        <AppLayout title="Batch details">
            <p className="breadcrumb">
                <Link to="/batches">←  Honey batches</Link> / Batch details
            </p>

            <div className="intro">
                <div>
                    <h2 className="intro__title intro__title--lg">{batch.id}</h2>
                    <p className="muted">{batch.floralOrigin} honey · Registered {batch.registeredOn}</p>
                </div>
                <Link to={"/traceability/" + batch.id} className="btn btn--primary btn--lg">View traceability  ↗</Link>
            </div>

            <BatchQrLabel
                batchId={batch.id}
                floralOrigin={batch.floralOrigin}
                location={batch.locationFull}
                traceUrl={traceUrl}
            />

            <section className="card">
                <div className="facts">
                    <Fact label="HARVESTED QUANTITY" value={batch.quantityKg + " kg"} />
                    <Fact label="CURRENT STAGE" value={batch.stage} />
                    <Fact label="CURRENT CUSTODIAN" value={batch.custodian} />
                    <Fact label="CUSTODIAN WALLET" value={batch.custodianWallet} />
                    <Fact label="BLOCKCHAIN RECORD" value="Confirmed" />
                    <Badge className={inTransit ? "badge--blue" : "badge--green"}>
                        {"●  " + (inTransit ? "In transit" : batch.stage)}
                    </Badge>
                </div>
            </section>

            <div className="grid grid--origin">
                <section className="card">
                    <h2 className="card__title">The origin story</h2>
                    <div className="fieldgrid">
                        <Fact label="Beekeeper" value={batch.beekeeper} />
                        <Fact label="Apiary" value={batch.apiary} />
                        <Fact label="Apiary location" value={batch.locationFull} />
                        <Fact label="Floral origin" value={batch.floralOrigin} />
                        <Fact label="Harvest date" value={batch.harvestDate.replace(/ (\d{4})$/, " $1")} />
                        <Fact label="Packaging" value="Not recorded on-chain" />
                    </div>
                </section>

                <section className="card">
                    <h2 className="card__title">On-chain record</h2>
                    <div className="stack">
                        <Fact label="Network" value={batch.network} />
                        <Fact label="Registered by" value={batch.registeredBy} />
                        <Fact label="Origin transaction" value={batch.originTx + "  ↗"} />
                    </div>
                    <p className="muted small note-text">
                        Record integrity confirmed.<br />
                        This is not a physical quality certification.
                    </p>
                </section>
            </div>

            <section className="card">
                <div className="card__heading">
                    <h2>Supply-chain progress</h2>
                    <span className="muted small">{batch.recorded} of {batch.stages.length} stages recorded</span>
                </div>
                <StageProgress stages={batch.stages} />
                <div className="journey-footer">
                    <p className="muted">{batch.nextStep}</p>
                    <Link to={"/supply-chain?batch=" + batch.id} className="btn btn--secondary btn--lg">Open supply chain  →</Link>
                </div>
            </section>

            <section className="card">
                <h2 className="card__title">Complete on-chain history</h2>
                {batch.history.map((entry) => (
                    <div className="custody" key={entry.hash || `${entry.time}-${entry.actor}-${entry.details}`}>
                        <span className="muted">{entry.time}</span>
                        <span className="custody__path">{entry.kind === "custody" ? `${entry.actor} → ${entry.to || "Unknown recipient"}` : `${entry.stage} · ${entry.actor}`}</span>
                        <span className="muted">{entry.details}</span>
                        <span className="custody__hash">{entry.hash || "Transaction hash unavailable"}</span>
                        {entry.hash && <Badge>Confirmed</Badge>}
                    </div>
                ))}
                {batch.history.length === 0 && <p className="muted">No history records are available.</p>}
            </section>

            <section className="card">
                <h2 className="card__title">Custody history</h2>
                {batch.custody.length === 0 && (
                    <p className="muted">Still with the original beekeeper. No custody transfers yet.</p>
                )}
                {batch.custody.map((c) => (
                    <div className="custody" key={c.hash}>
                        <span className="muted">{c.time}</span>
                        <span className="custody__path">{c.from}   →   {c.to}</span>
                        <span className="custody__hash">{c.hash}  ↗</span>
                        <Badge>Confirmed</Badge>
                    </div>
                ))}
            </section>
        </AppLayout>
    );
}