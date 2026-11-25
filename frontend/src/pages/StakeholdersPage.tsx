import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AppLayout } from "../layouts/AppLayout";
import { Badge } from "../components/Badge";
import { FormField } from "../components/FormField";
import { Pagination } from "../components/Pagination";
import {
  ROLES,
  ROLE_RESPONSIBILITIES,
  getStakeholders,
  registerStakeholder,
} from "../services/stakeholderService";
import type { Stakeholder, StakeholderRole, StakeholderSummary } from "../types";
import { useWallet } from "../context/walletContext";

type Filter = "All" | StakeholderRole;
type FormErrors = Partial<Record<"name" | "wallet" | "role", string>>;

const cards: { key: Filter; label: string }[] = [
  { key: "All", label: "All stakeholders" },
  { key: "Beekeeper", label: "Beekeepers" },
  { key: "Processor", label: "Processors" },
  { key: "Distributor", label: "Distributors" },
  { key: "Retailer", label: "Retailers" },
  { key: "Admin", label: "Admins" },
];

const WALLET_RE = /^0x[a-fA-F0-9]{40}$/;
const PAGE_SIZE = 7;

export default function StakeholdersPage() {
  const { wallet: walletState, ensureReady, sendTransaction } = useWallet();
  const [data, setData] = useState<StakeholderSummary | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [name, setName] = useState("");
  const [wallet, setWallet] = useState("");
  const [role, setRole] = useState<"" | StakeholderRole>("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getStakeholders().then(setData).catch((reason: unknown) =>
      setLoadError(reason instanceof Error ? reason.message : "Could not load stakeholders.")
    );
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.partners.filter(
      (p) =>
        (filter === "All" || p.role === filter) &&
        (!q || p.name.toLowerCase().includes(q) || p.wallet.toLowerCase().includes(q))
    );
  }, [data, filter, query]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const showingStart = rows.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const showingEnd = Math.min(page * PAGE_SIZE, rows.length);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs: FormErrors = {};
    if (!name.trim()) errs.name = "Enter a name or organization.";
    if (!WALLET_RE.test(wallet.trim())) errs.wallet = "Enter a valid 42-character wallet address.";
    if (!role) errs.role = "Select a role.";
    setErrors(errs);
    setMessage("");
    if (Object.keys(errs).length > 0 || !role) return;
    if (!ensureReady() || walletState.role !== "Admin") {
      if (walletState.connected && walletState.role !== "Admin") {
        setErrors({ wallet: "Only the registered Admin wallet can register stakeholders." });
      }
      return;
    }

    setSubmitting(true);
    try {
      const created = await sendTransaction<Stakeholder>(
        {
          title: "Stakeholder registered",
          message: (person) => `${person.name} is confirmed as ${person.role}.`,
        },
        (onSubmitted) => registerStakeholder({ name: name.trim(), wallet: wallet.trim(), role }, onSubmitted)
      );
      if (created) {
        setName("");
        setWallet("");
        setRole("");
        setData(await getStakeholders());
        setMessage(created.name + " was registered as " + created.role + ".");
      }
    } catch (err) {
      setErrors({ wallet: err instanceof Error ? err.message : "Registration failed." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppLayout title="Stakeholders">
      <div className="intro">
        <div>
          <h2 className="intro__title">The people behind every batch.</h2>
          <p className="muted">Manage trusted partners and assign responsibilities across the chain.</p>
        </div>
        <a href="#register" className="btn btn--primary btn--lg">+  Register stakeholder</a>
      </div>

      {data && (
        <div className="rolecards">
          {cards.map((c) => (
            <button
              key={c.key}
              className={filter === c.key ? "rolecard rolecard--active" : "rolecard"}
              onClick={() => { setFilter(c.key); setPage(1); }}
            >
              <span className="rolecard__label">{c.label}</span>
              <span className="rolecard__value">{data.counts[c.key]}</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid--people">
        <section className="card directory">
          {loadError && <p className="error-note">{loadError}</p>}
          <FormField label="Search">
            <input
              className="field__control"
              placeholder="⌕  Search name or wallet"
              value={query}
              onChange={(e: ChangeEvent<HTMLInputElement>) => { setQuery(e.target.value); setPage(1); }}
            />
          </FormField>

          <table className="table table--batches">
            <thead>
              <tr>
                <th>NAME / ORGANIZATION</th>
                <th>WALLET ADDRESS</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((p) => (
                <tr key={p.wallet}>
                  <td className="directory__name">{p.name}</td>
                  <td>{p.wallet}</td>
                  <td>{p.role}</td>
                  <td><Badge>{p.status}</Badge></td>
                  <td><button className="rowmenu" aria-label={"Actions for " + p.name}>•••</button></td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="table__empty">No stakeholders match your filters.</td></tr>
              )}
            </tbody>
          </table>

          <Pagination
            page={page}
            totalPages={totalPages}
            showing={`Showing ${showingStart}–${showingEnd} of ${rows.length} partners`}
            onChange={setPage}
          />
        </section>

        <form id="register" className="card form form--compact" onSubmit={handleSubmit} noValidate>
          <h2 className="card__title card__title--flush">Register a stakeholder</h2>
          <p className="muted">Only administrators can register partners or assign roles.</p>

          <FormField label="Name / organization *" error={errors.name}>
            <input
              className="field__control"
              placeholder="Name or organization"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField
            label="Wallet address *"
            hint="Enter the full 42-character wallet address."
            error={errors.wallet}
          >
            <input
              className="field__control"
              placeholder="Enter a 42-character wallet address"
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
            />
          </FormField>

          <FormField label="Assign role *" error={errors.role}>
            <select
              className="field__control"
              value={role}
              onChange={(e) => setRole(e.target.value as "" | StakeholderRole)}
            >
              <option value="">Select a role</option>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </FormField>

          <p className="muted">
            The assigned role determines which stages this wallet can record. Review permissions before confirming.
          </p>

          <div>
            <button type="submit" className="btn btn--primary btn--lg" disabled={submitting || !walletState.connected || walletState.role !== "Admin"}>
              {submitting ? "Registering…" : "Review registration"}
            </button>
          </div>
            {walletState.connected && walletState.role !== "Admin" && <p className="error-note">Only the registered Admin wallet can register stakeholders.</p>}
          {message && <p className="saved">{message}</p>}
        </form>
      </div>

      <section className="card">
        <h2 className="card__title card__title--sm">Responsibilities at a glance</h2>
        <div className="perms">
          {(["Admin", "Beekeeper", "Processor", "Distributor", "Retailer"] as StakeholderRole[]).map((r) => (
            <div className="perm" key={r}>
              <p className="perm__role">{r}</p>
              <p className="muted">{ROLE_RESPONSIBILITIES[r]}</p>
            </div>
          ))}
        </div>
      </section>
    </AppLayout>
  );
}