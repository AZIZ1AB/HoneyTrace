import { getBatchById } from "./batchService";
import type {
  BatchDetail,
  ChainEvent,
  NextAction,
  StakeholderRole,
  SupplyChainView,
  SupplyStage,
} from "../types";

const STAGE_ROLES: Record<string, StakeholderRole> = {
  Harvested: "Beekeeper",
  Extracted: "Processor",
  Processed: "Processor",
  Packaged: "Processor",
  Shipped: "Distributor",
  Received: "Distributor",
  "Retail ready": "Retailer",
};

const ACTIONS: Record<string, NextAction> = {
  Harvested: {
    role: "Processor", title: "Record extraction", buttonLabel: "Record extracted",
    hint: "Record the next sequential stage once extraction is complete.",
    custodyNote: "The contract permits custody transfer after Harvested.",
  },
  Extracted: {
    role: "Processor", title: "Record processing", buttonLabel: "Record processed",
    hint: "Record the next sequential stage once processing is complete.",
    custodyNote: "Only the current custodian can record this stage.",
  },
  Processed: {
    role: "Processor", title: "Record packaging", buttonLabel: "Record packaged",
    hint: "Record the next sequential stage once packaging is complete.",
    custodyNote: "Only the current custodian can record this stage.",
  },
  Packaged: {
    role: "Distributor", title: "Record shipment", buttonLabel: "Record shipped",
    hint: "Record the shipment when the batch leaves the processor.",
    custodyNote: "The contract permits custody transfer after Packaged.",
  },
  Shipped: {
    role: "Distributor", title: "Confirm receipt", buttonLabel: "Record received",
    hint: "Record receipt when the shipment arrives.",
    custodyNote: "Only the current custodian can record this stage.",
  },
  Received: {
    role: "Retailer", title: "Release for retail", buttonLabel: "Record retail ready",
    hint: "Record retail readiness after the batch is received.",
    custodyNote: "The contract permits custody transfer after Received.",
  },
};

function nextStage(current: string): string | null {
  const stages = ["Harvested", "Extracted", "Processed", "Packaged", "Shipped", "Received", "Retail ready"];
  const index = stages.indexOf(current);
  return index < 0 || index === stages.length - 1 ? null : stages[index + 1];
}

export async function getSupplyChain(id: string): Promise<SupplyChainView | null> {
  const detail: BatchDetail | null = await getBatchById(id);
  if (!detail) return null;
  const stages: SupplyStage[] = detail.stages.map((step, index) => {
    const history = detail.history.find((entry) => entry.kind === "stage" && entry.stage === step.name);
    const role = STAGE_ROLES[step.name];
    return {
      name: step.name,
      number: index + 1,
      state: step.state,
      organization: history?.actor ?? `${role} stakeholder`,
      role,
      when: history?.time ?? (step.state === "upcoming" ? "Awaiting action" : ""),
      note: history?.details ?? "Not yet recorded on-chain.",
    };
  });
  const next = nextStage(detail.stage);
  const nextAction = next ? ACTIONS[detail.stage] ?? null : null;
  const events: ChainEvent[] = detail.history
    .filter((entry) => Boolean(entry.hash))
    .slice(-3)
    .reverse()
    .map((entry) => ({
      stage: entry.kind === "custody" ? "Custody transferred" : entry.stage,
      organization: entry.actor,
      time: entry.time,
      hash: entry.hash,
    }));

  return {
    batchId: detail.id,
    product: `${detail.floralOrigin.toUpperCase()} HONEY`,
    origin: detail.location,
    quantityKg: detail.quantityKg,
    custodian: detail.custodian,
    custodianWallet: detail.custodianWallet,
    stage: detail.stage,
    stages,
    nextAction,
    custody: {
      organization: detail.custodian,
      wallet: detail.custodianWallet,
      route: detail.location,
      note: detail.custody.length
        ? `Most recent transfer: ${detail.custody[0].from} → ${detail.custody[0].to} · ${detail.custody[0].time}`
        : "No custody transfers are recorded.",
    },
    events,
  };
}
