import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WalletContext } from "../context/walletContext";
import type { WalletContextValue, WalletState } from "../context/walletContext";
import type {
  BatchRecord,
  Stakeholder,
  StakeholderRole,
  StakeholderSummary,
  SupplyChainView,
} from "../types";
import StakeholdersPage from "../pages/StakeholdersPage";
import SupplyChainPage from "../pages/SupplyChainPage";
import PublicTraceabilityPage from "../pages/PublicTraceabilityPage";
import { getStakeholders, registerStakeholder } from "../services/stakeholderService";
import { getBatches, recordBatchStage, transferCustody } from "../services/batchService";
import { getSupplyChain } from "../services/supplyChainService";
import { getPublicBatch } from "../services/publicTraceService";
import { getTotalBatches } from "../services/blockchain";
import { requestNetworkSwitch } from "../services/walletService";

vi.mock("../services/stakeholderService", () => ({
  ROLES: ["Beekeeper", "Processor", "Distributor", "Retailer"],
  ROLE_RESPONSIBILITIES: {
    Admin: "Register partners and assign roles",
    Beekeeper: "Create harvested honey batches",
    Processor: "Extract, process and package honey",
    Distributor: "Ship and receive batches",
    Retailer: "Release batches for retail",
  },
  getStakeholders: vi.fn(),
  registerStakeholder: vi.fn(),
}));

vi.mock("../services/batchService", () => ({
  getBatches: vi.fn(),
  recordBatchStage: vi.fn(),
  transferCustody: vi.fn(),
}));

vi.mock("../services/supplyChainService", () => ({
  getSupplyChain: vi.fn(),
}));

vi.mock("../services/publicTraceService", () => ({
  getPublicBatch: vi.fn(),
}));

const wallets = {
  admin: "0x0000000000000000000000000000000000000001",
  beekeeper: "0x0000000000000000000000000000000000000002",
  processor: "0x0000000000000000000000000000000000000003",
  distributor: "0x0000000000000000000000000000000000000004",
  retailer: "0x0000000000000000000000000000000000000005",
  newPartner: "0x0000000000000000000000000000000000000006",
};

const supplyStages = [
  "Harvested",
  "Extracted",
  "Processed",
  "Packaged",
  "Shipped",
  "Received",
  "Retail ready",
] as const;

const partnerRoles: Record<string, StakeholderRole> = {
  [wallets.admin]: "Admin",
  [wallets.beekeeper]: "Beekeeper",
  [wallets.processor]: "Processor",
  [wallets.distributor]: "Distributor",
  [wallets.retailer]: "Retailer",
};

let stakeholders: Stakeholder[];
let currentStage: (typeof supplyStages)[number];
let custodianWallet: string;

function makeStakeholderSummary(): StakeholderSummary {
  const counts: StakeholderSummary["counts"] = {
    All: stakeholders.length,
    Admin: 0,
    Beekeeper: 0,
    Processor: 0,
    Distributor: 0,
    Retailer: 0,
  };
  stakeholders.forEach((person) => {
    counts[person.role] += 1;
  });
  return { partners: [...stakeholders], counts };
}

function makeBatchRecord(): BatchRecord {
  const custodian = stakeholders.find((person) => person.wallet === custodianWallet);
  const beekeeper = stakeholders.find((person) => person.role === "Beekeeper");
  if (!custodian || !beekeeper) throw new Error("Test batch stakeholders are missing.");
  return {
    id: "1",
    beekeeper: beekeeper.name,
    beekeeperWallet: beekeeper.wallet,
    location: "Saida apiary",
    floralOrigin: "Wildflower",
    harvestDate: "1 Jan 2026",
    quantityKg: 100,
    stage: currentStage,
    custodian: custodian.name,
    custodianWallet,
    originTx: "",
  };
}

function makeSupplyChainView(): SupplyChainView {
  const batch = makeBatchRecord();
  const index = supplyStages.indexOf(currentStage);
  const nextStage = supplyStages[index + 1];
  const nextRole: StakeholderRole | undefined = nextStage
    ? nextStage === "Extracted" || nextStage === "Processed" || nextStage === "Packaged"
      ? "Processor"
      : nextStage === "Shipped" || nextStage === "Received"
        ? "Distributor"
        : "Retailer"
    : undefined;
  const actions: Record<string, { title: string; buttonLabel: string }> = {
    Extracted: { title: "Record extraction", buttonLabel: "Record extracted" },
    Processed: { title: "Record processing", buttonLabel: "Record processed" },
    Packaged: { title: "Record packaging", buttonLabel: "Record packaged" },
    Shipped: { title: "Record shipment", buttonLabel: "Record shipped" },
    Received: { title: "Confirm receipt", buttonLabel: "Record received" },
    "Retail ready": { title: "Release for retail", buttonLabel: "Record retail ready" },
  };
  const action = nextStage ? actions[nextStage] : undefined;

  return {
    batchId: batch.id,
    product: "WILDFLOWER HONEY",
    origin: batch.location,
    quantityKg: batch.quantityKg,
    custodian: batch.custodian,
    custodianWallet,
    stage: currentStage,
    stages: supplyStages.map((name, stageIndex) => ({
      name,
      number: stageIndex + 1,
      state: stageIndex < index ? "done" : stageIndex === index ? "current" : "upcoming",
      organization: stakeholders.find((person) => person.wallet === custodianWallet)?.name ?? "Unknown",
      role: partnerRoles[custodianWallet] ?? "Admin",
      when: "",
      note: "",
    })),
    nextAction: action && nextRole
      ? {
          role: nextRole,
          title: action.title,
          buttonLabel: action.buttonLabel,
          hint: "",
          custodyNote: "",
        }
      : null,
    custody: {
      organization: batch.custodian,
      wallet: custodianWallet,
      route: batch.location,
      note: "",
    },
    events: [],
  };
}

function makeWalletContext(role: StakeholderRole, address: string): WalletContextValue {
  const wallet: WalletState = {
    connected: true,
    address,
    chainId: 31337,
    name: stakeholders.find((person) => person.wallet === address)?.name ?? "",
    role,
  };
  return {
    wallet,
    openConnect: vi.fn(),
    disconnect: vi.fn(),
    ensureReady: vi.fn(() => true),
    sendTransaction: async (_options, apply) => apply(() => ""),
  };
}

function StakeholderHarness({ role, address }: { role: StakeholderRole; address: string }) {
  return (
    <MemoryRouter>
      <WalletContext.Provider value={makeWalletContext(role, address)}>
        <StakeholdersPage />
      </WalletContext.Provider>
    </MemoryRouter>
  );
}

function SupplyChainHarness({ role, address }: { role: StakeholderRole; address: string }) {
  return (
    <MemoryRouter initialEntries={["/supply-chain?batch=1"]}>
      <WalletContext.Provider value={makeWalletContext(role, address)}>
        <SupplyChainPage />
      </WalletContext.Provider>
    </MemoryRouter>
  );
}

function factValue(label: string): string | null | undefined {
  return screen.getByText(label, { exact: true }).parentElement?.querySelector(".fact__value")?.textContent;
}

function publicBatch() {
  return {
    id: "1",
    product: "WILDFLOWER HONEY",
    place: "Saida apiary",
    harvester: "Bee Keeper",
    apiary: "Saida apiary",
    location: "Saida apiary",
    harvestDate: "1 Jan 2026",
    quantityKg: 100,
    stage: "Harvested",
    packaging: "Not recorded on-chain",
    retailPartner: "Not recorded on-chain",
    stages: supplyStages.map((name, index) => ({
      name,
      recorded: index === 0,
      time: index === 0 ? "1 Jan 2026" : undefined,
      actor: index === 0 ? "Bee Keeper" : "Not yet recorded",
      note: index === 0 ? "Harvest recorded" : "Not yet recorded.",
    })),
    verifiedAt: "1 Jan 2026",
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  stakeholders = [
    { name: "Administrator", wallet: wallets.admin, role: "Admin", status: "Registered" },
    { name: "Bee Keeper", wallet: wallets.beekeeper, role: "Beekeeper", status: "Registered" },
    { name: "Processor Co", wallet: wallets.processor, role: "Processor", status: "Registered" },
    { name: "Distributor Co", wallet: wallets.distributor, role: "Distributor", status: "Registered" },
    { name: "Retailer Co", wallet: wallets.retailer, role: "Retailer", status: "Registered" },
  ];
  currentStage = "Harvested";
  custodianWallet = wallets.beekeeper;

  vi.mocked(getStakeholders).mockImplementation(async () => makeStakeholderSummary());
  vi.mocked(registerStakeholder).mockImplementation(async (input) => {
    const person: Stakeholder = { ...input, status: "Registered" };
    stakeholders.push(person);
    return person;
  });
  vi.mocked(getBatches).mockImplementation(async () => [makeBatchRecord()]);
  vi.mocked(getSupplyChain).mockImplementation(async () => makeSupplyChainView());
  vi.mocked(recordBatchStage).mockImplementation(async (_id, stage) => {
    currentStage = stage;
  });
  vi.mocked(transferCustody).mockImplementation(async (_id, recipientWallet) => {
    custodianWallet = recipientWallet;
    return makeBatchRecord();
  });
  vi.mocked(getPublicBatch).mockResolvedValue(publicBatch());
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HoneyTrace frontend workflows", () => {
  it("lets an Admin register a stakeholder and refreshes the directory", async () => {
    const user = userEvent.setup();
    render(<StakeholderHarness role="Admin" address={wallets.admin} />);

    await user.type(await screen.findByLabelText("Name / organization *"), "Valley Apiary");
    await user.type(screen.getByPlaceholderText("Enter a 42-character wallet address"), wallets.newPartner);
    await user.selectOptions(screen.getByLabelText("Assign role *"), "Beekeeper");
    await user.click(screen.getByRole("button", { name: "Review registration" }));

    expect(await screen.findByText("Valley Apiary was registered as Beekeeper.")).toBeInTheDocument();
    expect(registerStakeholder).toHaveBeenCalledWith(
      { name: "Valley Apiary", wallet: wallets.newPartner, role: "Beekeeper" },
      expect.any(Function),
    );
    expect(screen.getByText(wallets.newPartner)).toBeInTheDocument();
  });

  it("blocks stakeholder registration for a connected non-Admin wallet", async () => {
    render(<StakeholderHarness role="Beekeeper" address={wallets.beekeeper} />);

    expect(await screen.findByText("Only the registered Admin wallet can register stakeholders.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review registration" })).toBeDisabled();
    expect(registerStakeholder).not.toHaveBeenCalled();
  });

  it("progresses all stages through role-appropriate custody handoffs", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SupplyChainHarness role="Beekeeper" address={wallets.beekeeper} />);

    await screen.findByText("Record extraction");
    expect(screen.getByRole("button", { name: "Record extracted" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Transfer to Processor" }));
    await user.selectOptions(
      await screen.findByLabelText("Registered recipient *"),
      wallets.processor,
    );
    await user.click(screen.getByRole("button", { name: "Review transfer" }));
    await waitFor(() => expect(transferCustody).toHaveBeenCalledWith(
      "1",
      wallets.processor,
      expect.any(Function),
    ));

    rerender(<SupplyChainHarness role="Processor" address={wallets.processor} />);
    await waitFor(() => expect(factValue("Current custodian")).toBe("Processor Co"));

    async function recordStage(buttonLabel: string, expectedStage: (typeof supplyStages)[number]) {
      await user.click(screen.getByRole("button", { name: buttonLabel }));
      await user.type(await screen.findByLabelText("Description"), `${expectedStage} completed`);
      await user.click(screen.getByRole("checkbox"));
      await user.click(screen.getByRole("button", { name: "Review stage update" }));
      await waitFor(() => expect(recordBatchStage).toHaveBeenLastCalledWith(
        "1",
        expectedStage,
        expect.stringContaining(`${expectedStage} completed`),
        expect.any(Function),
      ));
    }

    await recordStage("Record extracted", "Extracted");
    await recordStage("Record processed", "Processed");
    await recordStage("Record packaged", "Packaged");

    await user.click(screen.getByRole("button", { name: "Transfer to Distributor" }));
    await user.selectOptions(
      await screen.findByLabelText("Registered recipient *"),
      wallets.distributor,
    );
    await user.click(screen.getByRole("button", { name: "Review transfer" }));
    await waitFor(() => expect(transferCustody).toHaveBeenLastCalledWith(
      "1",
      wallets.distributor,
      expect.any(Function),
    ));

    rerender(<SupplyChainHarness role="Distributor" address={wallets.distributor} />);
    await waitFor(() => expect(factValue("Current custodian")).toBe("Distributor Co"));
    await recordStage("Record shipped", "Shipped");
    await recordStage("Record received", "Received");

    await user.click(screen.getByRole("button", { name: "Transfer to Retailer" }));
    await user.selectOptions(
      await screen.findByLabelText("Registered recipient *"),
      wallets.retailer,
    );
    await user.click(screen.getByRole("button", { name: "Review transfer" }));
    await waitFor(() => expect(transferCustody).toHaveBeenLastCalledWith(
      "1",
      wallets.retailer,
      expect.any(Function),
    ));

    rerender(<SupplyChainHarness role="Retailer" address={wallets.retailer} />);
    await waitFor(() => expect(factValue("Current custodian")).toBe("Retailer Co"));
    await recordStage("Record retail ready", "Retail ready");
    expect(await screen.findByText("All stages recorded")).toBeInTheDocument();

    expect(recordBatchStage).toHaveBeenCalledTimes(6);
    expect(transferCustody).toHaveBeenCalledTimes(3);
    expect(getSupplyChain).toHaveBeenCalledWith("1");
    expect(getBatches).toHaveBeenCalled();
  });

  it("allows a visitor without a wallet to search for and view a public batch", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/traceability"]}>
        <Routes>
          <Route path="/traceability" element={<PublicTraceabilityPage />} />
          <Route path="/traceability/:id" element={<PublicTraceabilityPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByRole("textbox", { name: "Batch ID" }), "1");
    await user.click(screen.getByRole("button", { name: "Trace batch" }));

    expect(await screen.findByText(/WILDFLOWER HONEY\s*\/\s*1/)).toBeInTheDocument();
    expect(screen.getByText("Saida apiary")).toBeInTheDocument();
    expect(screen.getByText("1 / 7 recorded")).toBeInTheDocument();
    expect(getPublicBatch).toHaveBeenCalledWith("1");
  });

  it("prevents hosted builds configured for Hardhat Local from accessing the device RPC", async () => {
    vi.stubEnv("PROD", true);

    await expect(getTotalBatches()).rejects.toThrow("cannot access a local RPC");
    await expect(requestNetworkSwitch()).rejects.toThrow("cannot access a local RPC");

    vi.unstubAllEnvs();
  });
});
