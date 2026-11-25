import { getAllBatches as readBatches, getAllStakeholders } from "./blockchain";
import type { DashboardData, BatchStage } from "../types";

const STAGES: BatchStage[] = [
  "Harvested", "Extracted", "Processed", "Packaged", "Shipped", "Received", "Retail ready",
];

function relativeTime(timestamp: number): string {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp * 1000) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} day ago`;
}

export async function getDashboard(): Promise<DashboardData> {
  const [chainBatches, stakeholders] = await Promise.all([readBatches(), getAllStakeholders()]);
  const stakeholderNames = new Map(stakeholders.map((person) => [
    person.wallet.toLowerCase(),
    person.name,
  ]));
  const batches = chainBatches.map((batch) => ({
    id: batch.id,
    beekeeper: batch.beekeeper.name,
    beekeeperWallet: batch.beekeeperAddress,
    location: batch.location,
    stage: batch.stage === "RetailReady" ? "Retail ready" as const : batch.stage,
    quantityKg: batch.quantityKg,
    custodian: batch.custodian.name,
    custodianWallet: batch.custodianAddress,
    originTx: batch.createdHash,
    floralOrigin: batch.floralOrigin,
    harvestDate: new Date(batch.harvestDate * 1000).toLocaleDateString("en-GB"),
  }));
  const inTransit = batches.filter((batch) => batch.stage === "Shipped").length;
  const completed = batches.filter((batch) => batch.stage === "Retail ready").length;
  const processing = batches.length - inTransit - completed;
  const productionByMonth = new Map<string, { month: string; kg: number }>();
  for (const batch of chainBatches) {
    const date = new Date(batch.harvestDate * 1000);
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const month = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    const current = productionByMonth.get(key);
    productionByMonth.set(key, { month, kg: (current?.kg ?? 0) + batch.quantityKg });
  }
  const production = [...productionByMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([, value]) => value);
  const events = chainBatches.flatMap((batch) =>
    batch.history.map((item) => ({
      batchId: batch.id,
      title: item.kind === "custody" ? "Custody transferred" : `${item.stage === "RetailReady" ? "Retail ready" : item.stage} stage recorded`,
      detail: `${batch.id} · ${stakeholderNames.get(item.actor.toLowerCase()) ?? item.actor}`,
      timestamp: item.timestamp,
      blockNumber: item.blockNumber,
      hash: item.hash,
    }))
  ).filter((event) => Boolean(event.hash))
    .sort((a, b) => b.timestamp - a.timestamp || b.blockNumber - a.blockNumber);
  const latestEvents = events.slice(0, 5);
  const transactions = events.slice(0, 5).map((event) => ({
    hash: event.hash,
    action: event.title,
    batchId: event.batchId,
    time: new Date(event.timestamp * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
  }));
  const currentMonth = production.length ? production[production.length - 1] : undefined;
  const previousMonth = production.length > 1 ? production[production.length - 2] : undefined;
  const growth = currentMonth && previousMonth && previousMonth.kg > 0
    ? `${((currentMonth.kg - previousMonth.kg) / previousMonth.kg * 100).toFixed(1)}% vs previous month`
    : "Based on recorded harvest dates";
  const chartTotal = production.reduce((sum, item) => sum + item.kg, 0);

  return {
    kpis: [
      { label: "Total honey batches", value: batches.length, note: "Read from the deployed contract" },
      { label: "Registered stakeholders", value: stakeholders.length, note: "Enumerated from contract registration events" },
      { label: "Batches in transit", value: inTransit, note: "Currently at the Shipped stage" },
      { label: "Completed supply chains", value: completed, note: `${batches.length ? (completed / batches.length * 100).toFixed(1) : "0.0"}% of recorded batches` },
    ],
    production,
    productionTotal: chartTotal,
    productionGrowth: growth,
    distribution: { retailReady: completed, inTransit, processing },
    batches: batches.slice(0, 5),
    activity: latestEvents.map((event) => ({
      title: event.title,
      detail: event.detail,
      time: relativeTime(event.timestamp),
      color: event.title.includes("Custody") ? "blue" : "green",
    })),
    transactions,
  };
}

export async function getOnChainStageCounts(): Promise<{ label: string; count: number }[]> {
  const batches = await readBatches();
  return STAGES.map((stage) => ({
    label: stage,
    count: batches.filter((batch) =>
      (batch.stage === "RetailReady" ? "Retail ready" : batch.stage) === stage
    ).length,
  }));
}
