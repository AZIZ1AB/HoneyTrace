import {
  BrowserProvider,
  Contract,
  EventLog,
  JsonRpcProvider,
  getAddress,
  isAddress,
} from "ethers";
import type { TransactionReceipt, TransactionResponse } from "ethers";
import HoneyTraceArtifact from "../contracts/HoneyTrace.json";
import deployment from "../contracts/deployment.json";
import { REQUIRED_CHAIN_ID, assertNetworkAvailable, getEthereum } from "./walletService";
import type { StakeholderRole } from "../types";

export const CONTRACT_ADDRESS = deployment.contractAddress;
export const STAGE_NAMES = [
  "Harvested",
  "Extracted",
  "Processed",
  "Packaged",
  "Shipped",
  "Received",
  "RetailReady",
] as const;
export const STAKEHOLDER_ROLES: StakeholderRole[] = [
  "Admin",
  "Beekeeper",
  "Processor",
  "Distributor",
  "Retailer",
];

export type ContractStage = (typeof STAGE_NAMES)[number];
export interface StakeholderRecord {
  name: string;
  wallet: string;
  role: StakeholderRole;
}
export interface ChainHistoryRecord {
  stage: ContractStage;
  details: string;
  actor: string;
  timestamp: number;
  blockNumber: number;
  hash: string;
  kind: "stage" | "custody";
  to?: string;
}
export interface ChainBatch {
  id: string;
  location: string;
  floralOrigin: string;
  harvestDate: number;
  quantityKg: number;
  beekeeperAddress: string;
  beekeeper: StakeholderRecord;
  custodianAddress: string;
  custodian: StakeholderRecord;
  stage: ContractStage;
  history: ChainHistoryRecord[];
  createdHash: string;
}
export type Submitted = (hash: string) => void;

const ABI = HoneyTraceArtifact.abi;

function readContract(): Contract {
  assertNetworkAvailable();
  const provider = new JsonRpcProvider(deployment.rpcUrl);
  return new Contract(CONTRACT_ADDRESS, ABI, provider);
}

async function writeContract(role?: StakeholderRole): Promise<{
  contract: Contract;
  address: string;
}> {
  assertNetworkAvailable();
  const ethereum = getEthereum();
  const provider = new BrowserProvider(ethereum);
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== REQUIRED_CHAIN_ID) {
    throw new Error(`Wrong network. Switch MetaMask to chain ${REQUIRED_CHAIN_ID}.`);
  }
  const accounts = await provider.send("eth_accounts", []) as string[];
  if (!accounts.length) throw new Error("Connect a wallet before submitting a transaction.");
  const signer = await provider.getSigner();
  const address = getAddress(await signer.getAddress());
  const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
  if (role) {
    const [name, roleIndex, registered] = await contract.getStakeholder(address);
    if (!registered) throw new Error("This wallet is not a registered stakeholder.");
    const expected = STAKEHOLDER_ROLES.indexOf(role) + 1;
    if (Number(roleIndex) !== expected) {
      throw new Error(`This action requires the ${role} role.`);
    }
    if (!name) throw new Error("Registered stakeholder name is unavailable.");
  }
  return { contract, address };
}

function roleFromIndex(index: bigint | number): StakeholderRole {
  const role = STAKEHOLDER_ROLES[Number(index) - 1];
  if (!role) throw new Error(`Contract returned unknown stakeholder role ${index}.`);
  return role;
}

function stageFromIndex(index: bigint | number): ContractStage {
  const stage = STAGE_NAMES[Number(index)];
  if (!stage) throw new Error(`Contract returned unknown batch stage ${index}.`);
  return stage;
}

function safeNumber(value: bigint, label: string): number {
  const result = Number(value);
  if (!Number.isSafeInteger(result)) throw new Error(`${label} exceeds the supported display range.`);
  return result;
}

function parseId(id: string): bigint {
  if (!/^[1-9]\d*$/.test(id)) throw new Error("Batch ID must be a positive on-chain numeric ID.");
  return BigInt(id);
}

function transactionTime(timestamp: bigint): number {
  return safeNumber(timestamp, "Timestamp");
}

async function batchExists(contract: Contract, id: bigint): Promise<boolean> {
  const total = await contract.getTotalBatches();
  return id > 0n && id <= total;
}

async function getRawHistory(contract: Contract, id: bigint) {
  const [history, stages, transfers] = await Promise.all([
    contract.getHistory(id),
    contract.queryFilter(contract.filters.StageUpdated(id)),
    contract.queryFilter(contract.filters.CustodyTransferred(id)),
  ]);
  const events = [...stages, ...transfers].sort((a, b) =>
    a.blockNumber - b.blockNumber || a.index - b.index
  );
  return history.map((entry: readonly [bigint, string, string, bigint], index: number) => {
    const event = events[index];
    const kind = entry[1] === "Custody transferred" ? "custody" as const : "stage" as const;
    return {
      stage: stageFromIndex(entry[0]),
      details: entry[1],
      actor: getAddress(entry[2]),
      timestamp: transactionTime(entry[3]),
      blockNumber: event?.blockNumber ?? 0,
      hash: event?.transactionHash ?? "",
      kind,
      to: kind === "custody" && event instanceof EventLog
        ? getAddress(event.args[2])
        : undefined,
    };
  });
}

export async function getTotalBatches(): Promise<number> {
  const contract = readContract();
  return safeNumber(await contract.getTotalBatches(), "Batch count");
}

export async function getBatchById(id: string): Promise<ChainBatch | null> {
  const numericId = parseId(id);
  const contract = readContract();
  if (!(await batchExists(contract, numericId))) return null;

  const [batch, history, createdLogs] = await Promise.all([
    contract.getBatch(numericId),
    getRawHistory(contract, numericId),
    contract.queryFilter(contract.filters.BatchCreated(numericId)),
  ]);
  const beekeeperAddress = getAddress(batch[5]);
  const custodianAddress = getAddress(batch[6]);
  const [beekeeperData, custodianData] = await Promise.all([
    contract.getStakeholder(beekeeperAddress),
    beekeeperAddress.toLowerCase() === custodianAddress.toLowerCase()
      ? contract.getStakeholder(beekeeperAddress)
      : contract.getStakeholder(custodianAddress),
  ]);
  const beekeeper: StakeholderRecord = {
    name: beekeeperData[0],
    wallet: beekeeperAddress,
    role: roleFromIndex(beekeeperData[1]),
  };
  const custodian: StakeholderRecord = {
    name: custodianData[0],
    wallet: custodianAddress,
    role: roleFromIndex(custodianData[1]),
  };

  return {
    id: numericId.toString(),
    location: batch[1],
    floralOrigin: batch[2],
    harvestDate: transactionTime(batch[3]),
    quantityKg: safeNumber(batch[4], "Batch quantity"),
    beekeeperAddress,
    beekeeper,
    custodianAddress,
    custodian,
    stage: stageFromIndex(batch[7]),
    history,
    createdHash: createdLogs[0]?.transactionHash ?? history[0]?.hash ?? "",
  };
}

export async function getAllBatches(): Promise<ChainBatch[]> {
  const total = await getTotalBatches();
  const batches = await Promise.all(
    Array.from({ length: total }, (_, index) => getBatchById(String(index + 1)))
  );
  return batches.filter((batch): batch is ChainBatch => batch !== null).reverse();
}

export async function getStakeholder(wallet: string): Promise<StakeholderRecord | null> {
  if (!isAddress(wallet)) throw new Error("Enter a valid wallet address.");
  const normalized = getAddress(wallet);
  const contract = readContract();
  const [name, role, registered] = await contract.getStakeholder(normalized);
  if (!registered) return null;
  return { name, wallet: normalized, role: roleFromIndex(role) };
}

export async function getAllStakeholders(): Promise<StakeholderRecord[]> {
  const contract = readContract();
  const [adminAddress, events] = await Promise.all([
    contract.admin() as Promise<string>,
    contract.queryFilter(contract.filters.StakeholderRegistered()),
  ]);
  const addresses = new Set<string>([getAddress(adminAddress)]);
  for (const event of events) {
    if (event instanceof EventLog && event.args[0]) addresses.add(getAddress(event.args[0]));
  }
  const records = await Promise.all([...addresses].map((address) => getStakeholder(address)));
  return records.filter((record): record is StakeholderRecord => record !== null);
}

async function confirmTransaction(
  transaction: Promise<TransactionResponse>,
  onSubmitted: Submitted,
): Promise<TransactionReceipt> {
  const tx = await transaction;
  onSubmitted(tx.hash);
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) throw new Error("The transaction was not confirmed successfully.");
  return receipt;
}

export async function createBatchOnChain(input: {
  location: string;
  floralOrigin: string;
  harvestDate: string;
  quantityKg: number;
}, onSubmitted: Submitted): Promise<ChainBatch> {
  if (!input.location.trim() || !input.floralOrigin.trim()) {
    throw new Error("Location and floral origin are required.");
  }
  if (!Number.isSafeInteger(input.quantityKg) || input.quantityKg <= 0) {
    throw new Error("Quantity must be a positive whole number of kilograms.");
  }
  const timestamp = Math.floor(new Date(`${input.harvestDate}T00:00:00Z`).getTime() / 1000);
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0 || timestamp > Math.floor(Date.now() / 1000)) {
    throw new Error("Harvest date must be valid and cannot be in the future.");
  }
  const { contract } = await writeContract("Beekeeper");
  const receipt = await confirmTransaction(
    contract.createBatch(input.location.trim(), input.floralOrigin.trim(), timestamp, input.quantityKg),
    onSubmitted,
  );
  const createdEvent = receipt.logs
    .map((log) => contract.interface.parseLog(log))
    .find((event) => event?.name === "BatchCreated");
  if (!createdEvent) throw new Error("The confirmed transaction did not emit a BatchCreated event.");
  const batchId = createdEvent.args.batchId.toString();
  const created = await getBatchById(batchId);
  if (!created) throw new Error("Transaction confirmed, but the new batch could not be read from the contract.");
  return created;
}

export async function registerStakeholderOnChain(input: {
  name: string;
  wallet: string;
  role: StakeholderRole;
}, onSubmitted: Submitted): Promise<StakeholderRecord> {
  if (!input.name.trim()) throw new Error("Stakeholder name is required.");
  if (!isAddress(input.wallet)) throw new Error("Enter a valid wallet address.");
  const target = getAddress(input.wallet);
  if (input.role === "Admin") throw new Error("The contract does not allow assigning the Admin role.");
  const { contract } = await writeContract("Admin");
  const existing = await contract.getStakeholder(target);
  if (existing[2]) throw new Error("This wallet is already registered.");
  const role = STAKEHOLDER_ROLES.indexOf(input.role) + 1;
  await confirmTransaction(contract.registerStakeholder(target, input.name.trim(), role), onSubmitted);
  return { name: input.name.trim(), wallet: target, role: input.role };
}

export async function recordStageOnChain(
  id: string,
  stage: ContractStage,
  details: string,
  onSubmitted: Submitted,
): Promise<void> {
  if (!details.trim()) throw new Error("Stage details are required.");
  const { contract, address } = await writeContract();
  const batch = await getBatchById(id);
  if (!batch) throw new Error(`Batch ${id} does not exist.`);
  const current = STAGE_NAMES.indexOf(batch.stage);
  const target = STAGE_NAMES.indexOf(stage);
  if (target !== current + 1) throw new Error("Only the next sequential stage can be recorded.");
  if (batch.custodianAddress.toLowerCase() !== address.toLowerCase()) {
    throw new Error("Only the current custodian can record a stage.");
  }
  const requiredRole: StakeholderRole =
    target <= 3 ? "Processor" : target <= 5 ? "Distributor" : "Retailer";
  const [, roleIndex, registered] = await contract.getStakeholder(batch.custodianAddress);
  if (!registered || roleFromIndex(roleIndex) !== requiredRole) {
    throw new Error(`This stage requires the current custodian to have the ${requiredRole} role.`);
  }
  await confirmTransaction(contract.recordStage(BigInt(id), target, details.trim()), onSubmitted);
}

export async function transferCustodyOnChain(
  id: string,
  recipientWallet: string,
  onSubmitted: Submitted,
): Promise<ChainBatch> {
  if (!isAddress(recipientWallet)) throw new Error("Enter a valid recipient address.");
  const recipient = getAddress(recipientWallet);
  const { contract, address } = await writeContract();
  const batch = await getBatchById(id);
  if (!batch) throw new Error(`Batch ${id} does not exist.`);
  if (batch.custodianAddress.toLowerCase() !== address.toLowerCase()) {
    throw new Error("Only the current custodian can transfer custody.");
  }
  const expectedRole: StakeholderRole | null =
    batch.stage === "Harvested" ? "Processor" :
      batch.stage === "Packaged" ? "Distributor" :
        batch.stage === "Received" ? "Retailer" : null;
  if (!expectedRole) throw new Error(`Custody cannot be transferred at the ${batch.stage} stage.`);
  const [name, roleIndex, registered] = await contract.getStakeholder(recipient);
  if (!registered) throw new Error("The recipient is not a registered stakeholder.");
  if (roleFromIndex(roleIndex) !== expectedRole) {
    throw new Error(`Custody at this stage must be transferred to a ${expectedRole}.`);
  }
  if (!name) throw new Error("Recipient stakeholder name is unavailable.");
  await confirmTransaction(contract.transferCustody(BigInt(id), recipient), onSubmitted);
  const updated = await getBatchById(id);
  if (!updated) throw new Error("Custody transferred, but the updated batch could not be read.");
  return updated;
}
