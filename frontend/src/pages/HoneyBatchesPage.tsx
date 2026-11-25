import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { BatchTable } from "../components/BatchTable";
import { Pagination } from "../components/Pagination";
import { getBatches } from "../services/batchService";
import type { BatchRecord, BatchStage } from "../types";

const PAGE_SIZE = 8;
const tabs: { key: string; label: string; stages: BatchStage[] | null }[] = [
  { key: "all", label: "All batches", stages: null },
  { key: "processing", label: "Processing", stages: ["Harvested", "Extracted", "Processed", "Packaged"] },
  { key: "transit", label: "In transit", stages: ["Shipped"] },
  { key: "retail", label: "Retail ready", stages: ["Retail ready"] },
];

export default function HoneyBatchesPage() {
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [floral, setFloral] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    getBatches().then(setBatches).catch((reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "Could not load batches.")
    );
  }, []);

  const locations = useMemo(() => [...new Set(batches.map((b) => b.location))], [batches]);
  const florals = useMemo(() => [...new Set(batches.map((b) => b.floralOrigin))], [batches]);

  const rows = useMemo(() => {
    const stages = tabs.find((t) => t.key === tab)?.stages ?? null;
    const q = query.trim().toLowerCase();
    return batches.filter(
      (b) =>
        (!stages || stages.includes(b.stage)) &&
        (!location || b.location === location) &&
        (!floral || b.floralOrigin === floral) &&
        (!q || b.id.toLowerCase().includes(q) || b.beekeeper.toLowerCase().includes(q) ||
          b.location.toLowerCase().includes(q) || b.floralOrigin.toLowerCase().includes(q) ||
          b.custodian.toLowerCase().includes(q))
    );
  }, [batches, tab, query, location, floral]);
  const visibleRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const tabCounts = tabs.map((item) => ({
    ...item,
    count: item.stages ? batches.filter((batch) => item.stages?.includes(batch.stage)).length : batches.length,
  }));
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const showingStart = rows.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const showingEnd = Math.min(page * PAGE_SIZE, rows.length);

  return (
    <AppLayout title="Honey Batches">
      <div className="intro">
        <div>
          <h2 className="intro__title">Every batch. One trusted record.</h2>
          <p className="muted">Manage harvests and follow honey from apiary to shelf.</p>
        </div>
        <button className="btn btn--secondary btn--lg">↓  Export CSV</button>
        <Link to="/batches/new" className="btn btn--primary btn--lg">+  Create new batch</Link>
      </div>

      <div className="tabs">
        {tabCounts.map((t) => (
          <button
            key={t.key}
            className={t.key === tab ? "tab tab--active" : "tab"}
            onClick={() => setTab(t.key)}
          >
            {t.label}  {t.count}
          </button>
        ))}
      </div>

      <section className="card register">
        <div className="filters">
          <input
            className="input input--search"
            placeholder="⌕  Search by batch ID or beekeeper"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          />
          <select className="select" value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }}>
            <option value="">All locations</option>
            {locations.map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className="select" value={floral} onChange={(e) => { setFloral(e.target.value); setPage(1); }}>
            <option value="">Floral origin</option>
            {florals.map((f) => <option key={f}>{f}</option>)}
          </select>
          <button className="btn btn--secondary btn--lg">Harvest date  ⌄</button>
          <span className="filters__spacer" />
          <span className="muted">{rows.length} batches</span>
        </div>

        {error && <p className="error-note">{error}</p>}
        <BatchTable rows={visibleRows} />

        <Pagination
          page={page}
          totalPages={totalPages}
          showing={`Showing ${showingStart}–${showingEnd} of ${rows.length} batches`}
          onChange={setPage}
        />
      </section>

      <p className="note">
        <span>◉</span>
        Every confirmed update is linked to an on-chain transaction. Physical quality remains the responsibility of supply-chain partners.
      </p>
    </AppLayout>
  );
}