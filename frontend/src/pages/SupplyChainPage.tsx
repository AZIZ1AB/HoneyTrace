import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { Badge } from "../components/Badge";
import { Fact } from "../components/Fact";
import { SupplyTimeline } from "../components/SupplyTimeline";
import { RecordStageModal } from "../components/RecordStageModal";
import { TransferCustodyModal } from "../components/TransferCustodyModal";
import { useWallet } from "../context/walletContext";
import { getBatches, recordBatchStage, transferCustody } from "../services/batchService";
import { getSupplyChain } from "../services/supplyChainService";
import type { BatchRecord, Stakeholder, StakeholderRole, SupplyChainView } from "../types";
import type { StageFormData } from "../components/RecordStageModal";

function transferRole(stage: string): StakeholderRole | null {
  if (stage === "Harvested") return "Processor";
  if (stage === "Packaged") return "Distributor";
  if (stage === "Received") return "Retailer";
  return null;
}

export default function SupplyChainPage() {
  const [params, setParams] = useSearchParams();
  const batchId = params.get("batch") || "";
  const { wallet, ensureReady, sendTransaction } = useWallet();
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [viewState, setViewState] = useState<{ id: string; view: SupplyChainView | null; error: string } | null>(null);
  const [modal, setModal] = useState<"stage" | "transfer" | null>(null);
  const [busy, setBusy] = useState(false);
  const [batchError, setBatchError] = useState("");

  useEffect(() => {
    getBatches().then((items) => {
      setBatches(items);
      setBatchError("");
      if (!params.get("batch") && items.length) setParams({ batch: items[0].id }, { replace: true });
    }).catch((reason: unknown) =>
      setBatchError(reason instanceof Error ? reason.message : "Could not load batches.")
    );
  }, [batchId, params, setParams]);

  useEffect(() => {
    if (!batchId) return;
    getSupplyChain(batchId)
      .then((view) => setViewState({ id: batchId, view, error: "" }))
      .catch((reason: unknown) => setViewState({
        id: batchId,
        view: null,
        error: reason instanceof Error ? reason.message : "Could not load supply-chain records.",
      }));
  }, [batchId]);

  const currentViewState = viewState?.id === batchId ? viewState : null;
  const view = batchId ? currentViewState?.view : null;
  const error = batchError || currentViewState?.error || "";
  const next = view?.nextAction ?? null;
  const nextStage = view?.stages.find((stage) => stage.state === "upcoming");
  const isCustodian = Boolean(view && wallet.address &&
    view.custodianWallet.toLowerCase() === wallet.address.toLowerCase());
  const canRecord = Boolean(next && isCustodian && next.role === wallet.role);
  const eligibleTransferRole = view ? transferRole(view.stage) : null;
  const canTransfer = Boolean(eligibleTransferRole && isCustodian);

  async function recordStage(data: StageFormData) {
    if (!view || !nextStage || !ensureReady()) return;
    const details = [
      data.description.trim(),
      data.reference.trim() ? `Reference: ${data.reference.trim()}` : "",
      data.time ? `Reported time: ${data.time}` : "",
    ].filter(Boolean).join(" · ");
    const stageName = nextStage.name;
    setModal(null);
    setBusy(true);
    const ok = await sendTransaction<boolean>(
      {
        title: "Stage recorded",
        message: () => `${stageName} is confirmed for batch ${batchId}.`,
        viewTo: () => `/batches/${batchId}`,
      },
      async (onSubmitted) => {
        await recordBatchStage(batchId, stageName as BatchRecord["stage"], details, onSubmitted);
        return true;
      },
    );
    if (ok) {
      try {
        const [updatedView, updatedBatches] = await Promise.all([getSupplyChain(batchId), getBatches()]);
        setViewState({ id: batchId, view: updatedView, error: "" });
        setBatches(updatedBatches);
      } catch (reason) {
        setBatchError(reason instanceof Error ? reason.message : "Transaction confirmed, but refreshed data could not be loaded.");
      }
    }
    setBusy(false);
  }

  async function doTransfer(recipient: Stakeholder) {
    if (!view || !ensureReady()) return;
    setModal(null);
    setBusy(true);
    const ok = await sendTransaction(
      {
        title: "Custody transferred",
        message: () => `Custody of batch ${batchId} is confirmed with ${recipient.name}.`,
        viewTo: () => `/batches/${batchId}`,
      },
      (onSubmitted) => transferCustody(batchId, recipient.wallet, onSubmitted),
    );
    if (ok) {
      try {
        const [updatedView, updatedBatches] = await Promise.all([getSupplyChain(batchId), getBatches()]);
        setViewState({ id: batchId, view: updatedView, error: "" });
        setBatches(updatedBatches);
      } catch (reason) {
        setBatchError(reason instanceof Error ? reason.message : "Transaction confirmed, but refreshed data could not be loaded.");
      }
    }
    setBusy(false);
  }

  return (
    <AppLayout title="Supply Chain">
      <div className="intro">
        <div>
          <h2 className="intro__title">A clear chain of responsibility.</h2>
          <p className="muted">Follow the journey, record progress and keep custody accountable.</p>
        </div>
        <select
          className="select"
          value={batchId}
          onChange={(e) => setParams({ batch: e.target.value })}
          aria-label="Select batch"
        >
          {!batches.length && <option value="">No batches recorded</option>}
          {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.id}</option>)}
        </select>
      </div>

      {error && <p className="error-note">{error}</p>}
      {view === undefined && <p className="muted">Loading confirmed blockchain records…</p>}
      {view === null && !error && (
        <div className="card">
          <h2>{batchId ? "Batch not found" : "No batches recorded"}</h2>
          <p className="muted">
            {batchId ? `No batch with on-chain ID ${batchId} exists.` : "Create a batch to begin its supply-chain record."}
            {" "}<Link to="/batches" className="link">View batches</Link>
          </p>
        </div>
      )}

      {view && (
        <>
          <section className="card">
            <div className="facts">
              <Fact label={view.product} value={view.batchId} large />
              <Fact label="Origin" value={view.origin} />
              <Fact label="Quantity" value={view.quantityKg + " kg"} />
              <Fact label="Current custodian" value={view.custodian} />
              <Badge className={view.stage === "Shipped" ? "badge--blue" : "badge--green"}>
                {view.stage === "Shipped" ? "●  In transit" : "●  " + view.stage}
              </Badge>
            </div>
          </section>

          <section className="card">
            <div className="card__heading">
              <h2>From harvest to retail</h2>
              <span className="muted small">● Completed    ● Current    ○ Upcoming</span>
            </div>
            <SupplyTimeline stages={view.stages} />
          </section>

          <div className="grid grid--next">
            <section className="card action">
              <div className="action__role">
                <span className="action__label">{canRecord || canTransfer ? "Your next action" : "Next action"}</span>
                {next && <Badge>{next.role}</Badge>}
              </div>
              <h2 className="action__title">{next?.title ?? "All stages recorded"}</h2>
              <p className="muted action__text">
                {next
                  ? canRecord
                    ? `${wallet.name || wallet.address} is the current custodian and may record this stage.`
                    : `Next stage requires the current custodian with the ${next.role} role.`
                  : "This batch has completed its journey to retail."}
              </p>
              {next && (
                <div className="action__buttons">
                  <button
                    className="btn btn--primary btn--lg"
                    disabled={!canRecord || busy}
                    onClick={() => ensureReady() && setModal("stage")}
                  >
                    {next.buttonLabel}
                  </button>
                  {eligibleTransferRole && (
                    <button
                      className="btn btn--secondary btn--lg"
                      disabled={!canTransfer || busy}
                      onClick={() => ensureReady() && setModal("transfer")}
                    >
                      Transfer to {eligibleTransferRole}
                    </button>
                  )}
                </div>
              )}
              {next && <p className="muted small">{next.custodyNote}</p>}
            </section>

            <section className="card">
              <h2 className="card__title card__title--sm">Current custody</h2>
              <div className="stack">
                <Fact label="Organization" value={view.custody.organization} />
                <Fact label="Wallet address" value={view.custody.wallet} />
                <Fact label="Location" value={view.custody.route} />
                <p className="muted small custody-note">{view.custody.note}</p>
              </div>
            </section>
          </div>

          <section className="card">
            <div className="card__heading">
              <h2>Latest chain events</h2>
              <span className="muted small">Confirmed transaction hashes</span>
            </div>
            {view.events.map((event) => (
              <div className="event" key={event.hash}>
                <span className="event__stage">{event.stage}</span>
                <span className="muted">{event.organization}</span>
                <span className="muted">{event.time}</span>
                <span className="event__hash">{event.hash}</span>
                <Badge>Confirmed</Badge>
              </div>
            ))}
            {!view.events.length && <p className="muted">No confirmed activity is available.</p>}
          </section>

          {modal === "stage" && nextStage && next && (
            <RecordStageModal
              batchId={view.batchId}
              organization={wallet.name || wallet.address}
              stage={nextStage.name}
              role={next.role}
              onClose={() => setModal(null)}
              onSubmit={recordStage}
            />
          )}
          {modal === "transfer" && eligibleTransferRole && (
            <TransferCustodyModal
              batchId={view.batchId}
              stage={view.stage}
              from={`${view.custodian} · ${view.custodianWallet}`}
              requiredRole={eligibleTransferRole}
              onClose={() => setModal(null)}
              onSubmit={doTransfer}
            />
          )}
        </>
      )}
    </AppLayout>
  );
}
