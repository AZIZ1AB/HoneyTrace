
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { network } from "hardhat";

async function setup() {
  const { ethers } = await network.connect();

  const [admin, beekeeper, processor, distributor, retailer] =
    await ethers.getSigners();

  const HoneyTrace = await ethers.getContractFactory("HoneyTrace");
  const contract = await HoneyTrace.deploy() as any;
  await contract.waitForDeployment();

  return { contract, admin, beekeeper, processor, distributor, retailer };
}

describe("HoneyTrace", () => {

  it("should register stakeholders", async () => {
    const { contract, beekeeper } = await setup();

    await contract.registerStakeholder(
      beekeeper.address, "John the Beekeeper", 2
    );

    const stakeholder = await contract.getStakeholder(beekeeper.address);

    assert.equal(stakeholder[0], "John the Beekeeper");
    assert.equal(stakeholder[1], 2n);
    assert.equal(stakeholder[2], true);
  });

  it("should create a honey batch", async () => {
    const { contract, beekeeper } = await setup();

    await contract.registerStakeholder(beekeeper.address, "John", 2);

    const timestamp = Math.floor(Date.now() / 1000) - 100;

    await contract.connect(beekeeper).createBatch(
      "Saida, Algeria", "Wildflower", timestamp, 100
    );

    const batch = await contract.getBatch(1);

    assert.equal(batch[0], 1n);
    assert.equal(batch[1], "Saida, Algeria");
    assert.equal(batch[2], "Wildflower");
    assert.equal(batch[4], 100n);
    assert.equal(batch[5], beekeeper.address);
  });

  it("should reject unauthorized batch creation", async () => {
    const { contract, processor } = await setup();

    await assert.rejects(
      contract.connect(processor).createBatch(
        "Saida", "Wildflower", 1000, 100
      )
    );
  });

  it("should complete the full honey supply chain", async () => {
    const {
      contract,
      beekeeper,
      processor,
      distributor,
      retailer
    } = await setup();

    // Register stakeholders
    await contract.registerStakeholder(beekeeper.address, "John", 2);
    await contract.registerStakeholder(processor.address, "Processor", 3);
    await contract.registerStakeholder(distributor.address, "Distributor", 4);
    await contract.registerStakeholder(retailer.address, "Retailer", 5);

    // Create batch
    const timestamp = Math.floor(Date.now() / 1000) - 100;

    await contract.connect(beekeeper).createBatch(
      "Saida, Algeria", "Wildflower", timestamp, 100
    );

    // Beekeeper -> Processor
    await contract.connect(beekeeper).transferCustody(1, processor.address);

    // Processor records stages
    await contract.connect(processor).recordStage(1, 1, "Honey extracted");
    await contract.connect(processor).recordStage(1, 2, "Honey processed");
    await contract.connect(processor).recordStage(1, 3, "Honey packaged");

    // Processor -> Distributor
    await contract.connect(processor).transferCustody(1, distributor.address);

    // Distributor records stages
    await contract.connect(distributor).recordStage(1, 4, "Honey shipped");
    await contract.connect(distributor).recordStage(1, 5, "Honey received");

    // Distributor -> Retailer
    await contract.connect(distributor).transferCustody(1, retailer.address);

    // Retailer records final stage
    await contract.connect(retailer).recordStage(1, 6, "Ready for sale");

    // Verify final state
    const batch = await contract.getBatch(1);
    const history = await contract.getHistory(1);

    assert.equal(batch[7], 6n);
    assert.equal(batch[6], retailer.address);
    assert.equal(history.length, 10);
  });

it("should reject skipping a supply-chain stage", async () => {
  const { contract, beekeeper, processor } = await setup();

  await contract.registerStakeholder(beekeeper.address, "John", 2);
  await contract.registerStakeholder(processor.address, "Processor", 3);

  const timestamp = Math.floor(Date.now() / 1000) - 100;

  await contract.connect(beekeeper).createBatch(
    "Saida, Algeria", "Wildflower", timestamp, 100
  );

  await contract.connect(beekeeper).transferCustody(
    1, processor.address
  );

  // Try to jump from Harvested directly to Processed
  await assert.rejects(
    contract.connect(processor).recordStage(
      1, 2, "Honey processed"
    )
  );
});

it("should reject custody transfers to the wrong role", async () => {
  const {
    contract,
    beekeeper,
    distributor,
    processor
  } = await setup();

  await contract.registerStakeholder(beekeeper.address, "John", 2);
  await contract.registerStakeholder(processor.address, "Processor", 3);
  await contract.registerStakeholder(distributor.address, "Distributor", 4);

  const timestamp = Math.floor(Date.now() / 1000) - 100;

  await contract.connect(beekeeper).createBatch(
    "Saida, Algeria", "Wildflower", timestamp, 100
  );

  // A distributor cannot receive custody immediately after harvesting
  await assert.rejects(
    contract.connect(beekeeper).transferCustody(
      1, distributor.address
    )
  );
});

});
