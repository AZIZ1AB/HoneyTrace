import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { FormField } from "../components/FormField";
import { ReviewTransactionModal } from "../components/ReviewTransactionModal";
import { useWallet } from "../context/walletContext";
import {
  FLORAL_ORIGINS,
  formatShortDate,
  registerBatch,
} from "../services/batchService";
import type { BatchRecord } from "../types";

interface FormState {
  location: string;
  floralOrigin: string;
  harvestDate: string;
  quantity: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

const empty: FormState = {
  location: "",
  floralOrigin: "",
  harvestDate: "",
  quantity: "",
};

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.location.trim()) e.location = "Enter the apiary location.";
  if (!f.floralOrigin.trim()) e.floralOrigin = "Enter the floral origin.";
  if (!f.harvestDate) e.harvestDate = "Enter the harvest date.";
  const qty = Number(f.quantity);
  if (!f.quantity || !Number.isInteger(qty) || qty <= 0) e.quantity = "Enter a positive whole number of kilograms.";
  if (f.harvestDate && new Date(`${f.harvestDate}T00:00:00Z`).getTime() > Date.now()) {
    e.harvestDate = "Harvest date cannot be in the future.";
  }
  return e;
}

export default function RegisterBatchPage() {
  const navigate = useNavigate();
  const { ensureReady, sendTransaction, wallet } = useWallet();
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [review, setReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const set =
    (key: keyof FormState) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
    };

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!ensureReady() || wallet.role !== "Beekeeper") return;
    setReview(true);
  }

  async function confirmRegistration() {
    setReview(false);
    setSubmitting(true);
    const batch = await sendTransaction<BatchRecord>(
      {
        title: "Batch registered",
        message: (b: BatchRecord) => "Batch " + b.id + " is confirmed on the network.",
        viewTo: (b: BatchRecord) => "/batches/" + b.id,
      },
      (onSubmitted) =>
        registerBatch({
          location: form.location,
          floralOrigin: form.floralOrigin,
          harvestDate: form.harvestDate,
          quantityKg: Number(form.quantity),
        }, onSubmitted)
    );
    setSubmitting(false);
    if (batch) navigate("/batches/" + batch.id);
  }

  return (
    <AppLayout title="Register honey batch">
      <Link to="/batches" className="breadcrumb">←  Honey batches</Link>

      <div className="intro intro--stack">
        <h2 className="intro__title">Register a new honey batch</h2>
        <p className="muted">
          Create the origin record. The batch ID is assigned after confirmation on the network.
        </p>
      </div>

      <div className="form-layout">
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <h3 className="form__section">01   Origin &amp; beekeeper</h3>

          <FormField label="Connected beekeeper wallet">
            <input
              className="field__control"
              value={wallet.connected ? `${wallet.name || "Unregistered wallet"} · ${wallet.address}` : "Connect a registered beekeeper wallet"}
              readOnly
            />
          </FormField>

          <div className="field-row">
            <FormField label="Apiary location *" error={errors.location}>
              <input className="field__control" placeholder="e.g. Saida, Algeria" value={form.location} onChange={set("location")} />
            </FormField>
            <FormField label="Floral origin *" error={errors.floralOrigin}>
              <input className="field__control" list="floral-origins" value={form.floralOrigin} onChange={set("floralOrigin")} />
              <datalist id="floral-origins">{FLORAL_ORIGINS.map((origin) => <option key={origin} value={origin} />)}</datalist>
            </FormField>
          </div>

          <h3 className="form__section">02   Harvest details</h3>

          <div className="field-row">
            <FormField label="Harvest date *" error={errors.harvestDate}>
              <input type="date" className="field__control" value={form.harvestDate} onChange={set("harvestDate")} />
            </FormField>
            <FormField label="Harvested quantity *" error={errors.quantity}>
              <div className="qty">
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="field__control"
                  placeholder="0"
                  value={form.quantity}
                  onChange={set("quantity")}
                />
                <span className="qty__unit">kg</span>
              </div>
            </FormField>
          </div>

          <p className="muted small">The deployed contract stores location, floral origin, harvest date and whole-kilogram quantity. It does not store site references or notes.</p>

          <div className="callout">
            <span className="callout__icon">✓</span>
            <div>
              <p className="callout__title">Initial stage: Harvested</p>
              <p className="muted small">
                {wallet.connected ? `${wallet.name || wallet.address} is assigned as the first custodian.` : "Connect a registered beekeeper wallet to create a batch."}
              </p>
            </div>
          </div>

          <div className="form__actions">
            <span className="muted small form__required">* Required fields</span>
            <button type="button" className="btn btn--secondary btn--lg" onClick={() => navigate("/batches")}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--lg" disabled={submitting || !wallet.connected || wallet.role !== "Beekeeper"}>
              {submitting ? "Registering…" : "Review & register"}
            </button>
          </div>
          {wallet.connected && wallet.role !== "Beekeeper" && <p className="error-note">A registered Beekeeper wallet is required to create batches.</p>}
        </form>

        <aside className="guide">
          <section className="card guide__card">
            <h3 className="guide__title">A permanent starting point</h3>
            <p className="muted">
              Origin, quantity and harvest date become part of the batch’s public history once the
              transaction is confirmed.
            </p>
            <ol className="steps">
              <li><span>1</span>Review the harvest details</li>
              <li><span>2</span>Approve the transaction in MetaMask</li>
              <li><span>3</span>Receive a batch ID and traceability link</li>
            </ol>
          </section>

          <section className="card guide__card">
            <h3 className="guide__title guide__title--sm">Check before you submit</h3>
            <p className="muted guide__text">
              On-chain records cannot be silently overwritten. Verify dates, quantity and the assigned
              beekeeper before signing.
            </p>
            <p className="guide__network">Network: Hardhat local</p>
            <p className="muted small">{wallet.connected ? `Connected as: ${wallet.role ?? "Unregistered"} · ${wallet.address}` : "Wallet not connected"}</p>
          </section>
        </aside>
      </div>

      {review && (
        <ReviewTransactionModal
          beekeeper={wallet.name || wallet.address}
          origin={form.location + " · " + form.floralOrigin}
          harvest={formatShortDate(form.harvestDate) + " · " + form.quantity + " kg"}
          onConfirm={confirmRegistration}
          onBack={() => setReview(false)}
        />
      )}
    </AppLayout>
  );
}