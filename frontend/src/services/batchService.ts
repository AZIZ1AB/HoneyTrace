import {
  createBatchOnChain,
  getAllBatches,
  getBatchById as readBatchById,
  getStakeholder,
  recordStageOnChain,
  transferCustodyOnChain,
} from "./blockchain";
import type { ChainBatch, ContractStage, Submitted } from "./blockchain";
import type {
  BatchDetail,
  BatchHistoryRecord,
  BatchRecord,
  BatchStage,
  CustodyTransfer,
  StageStep,
} from "../types";

export const FLORAL_ORIGINS = ["Wildflower", "Eucalyptus", "Citrus", "Rosemary", "Thyme"];
export const STAGE_ORDER: BatchStage[] = [
  "Harvested",
  "Extracted",
  "Processed",
  "Packaged",
  "Shipped",
  "Received",
  "Retail ready",
];

export function formatShortDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function formatChainDate(timestamp: number, withTime = false): string {
  return new Date(timestamp * 1000).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function displayStage(stage: ContractStage): BatchStage {
  return stage === "RetailReady" ? "Retail ready" : stage;
}

function contractStage(stage: BatchStage): ContractStage {
  return stage === "Retail ready" ? "RetailReady" : stage;
}

function toRecord(batch: ChainBatch): BatchRecord {
  return {
    id: batch.id,
    beekeeper: batch.beekeeper.name,
    beekeeperWallet: batch.beekeeperAddress,
    location: batch.location,
    floralOrigin: batch.floralOrigin,
    harvestDate: formatChainDate(batch.harvestDate),
    quantityKg: batch.quantityKg,
    stage: displayStage(batch.stage),
    custodian: batch.custodian.name,
    custodianWallet: batch.custodianAddress,
    originTx: batch.createdHash,
  };
}

export async function getBatches(): Promise<BatchRecord[]> {
  return (await getAllBatches()).map(toRecord);
}

export async function getBatchById(id: string): Promise<BatchDetail | null> {
  const batch = await readBatchById(id);
  if (!batch) return null;
  const record = toRecord(batch);
  const currentIndex = STAGE_ORDER.indexOf(record.stage);
  const stages: StageStep[] = STAGE_ORDER.map((name, index) => {
    const chainStage = contractStage(name);
    const event = batch.history.find((item) => item.kind === "stage" && item.stage === chainStage);
    const state: StageStep["state"] =
      index < currentIndex || (index === currentIndex && index === STAGE_ORDER.length - 1)
        ? "done"
        : index === currentIndex ? "current" : "upcoming";
    return {
      name,
      state,
      time: event ? formatChainDate(event.timestamp, true) : undefined,
    };
  });
  const walletNames = new Map<string, string>([
    [batch.beekeeperAddress.toLowerCase(), batch.beekeeper.name],
    [batch.custodianAddress.toLowerCase(), batch.custodian.name],
  ]);
  const addresses = new Set<string>();
  batch.history.forEach((item) => {
    addresses.add(item.actor);
    if (item.to) addresses.add(item.to);
  });
  await Promise.all([...addresses].map(async (address) => {
    if (walletNames.has(address.toLowerCase())) return;
    const stakeholder = await getStakeholder(address);
    if (stakeholder) walletNames.set(address.toLowerCase(), stakeholder.name);
  }));
  const history: BatchHistoryRecord[] = batch.history.map((item) => ({
    stage: displayStage(item.stage),
    details: item.details,
    actor: walletNames.get(item.actor.toLowerCase()) ?? item.actor,
    time: formatChainDate(item.timestamp, true),
    hash: item.hash,
    kind: item.kind,
    to: item.to ? walletNames.get(item.to.toLowerCase()) ?? item.to : undefined,
  }));
  const custody: CustodyTransfer[] = history
    .filter((item) => item.kind === "custody")
    .map((item) => ({
      time: item.time,
      from: item.actor,
      to: item.to ?? "Unknown recipient",
      hash: item.hash,
    }))
    .reverse();
  const nextStep = currentIndex === STAGE_ORDER.length - 1
    ? "All stages recorded. This batch is ready for retail."
    : `Next: Record the ${STAGE_ORDER[currentIndex + 1].toLowerCase()} stage.`;
  return {
    ...record,
    registeredOn: record.harvestDate,
    locationFull: record.location,
    apiary: record.location,
    network: "Hardhat local · 31337",
    registeredBy: record.beekeeperWallet,
    stages,
    recorded: batch.history.filter((item) => item.kind === "stage").length,
    nextStep,
    custody,
    history,
    floralOrigin: batch.floralOrigin,
    stage: displayStage(batch.stage),
  };
}

export interface NewBatchInput {
  location: string;
  floralOrigin: string;
  harvestDate: string;
  quantityKg: number;
}

export async function registerBatch(input: NewBatchInput, onSubmitted: Submitted): Promise<BatchRecord> {
  return toRecord(await createBatchOnChain(input, onSubmitted));
}

export async function recordBatchStage(
  id: string,
  stage: BatchStage,
  details: string,
  onSubmitted: Submitted,
): Promise<void> {
  await recordStageOnChain(id, contractStage(stage), details, onSubmitted);
}

export async function transferCustody(
  id: string,
  recipientWallet: string,
  onSubmitted: Submitted,
): Promise<BatchRecord> {
  return toRecord(await transferCustodyOnChain(id, recipientWallet, onSubmitted));
}
