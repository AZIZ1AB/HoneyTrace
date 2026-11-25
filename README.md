# HoneyTrace

HoneyTrace is an educational DApp prototype for tracing honey batches from harvest to retail. Stakeholders record supply-chain updates on a Solidity contract, while customers can inspect a batch history without connecting a wallet.

> **Demo status:** [Open the Vercel preview](https://honey-trace-roan.vercel.app). It is a UI preview, not a public blockchain deployment. The app is currently configured for a local Hardhat chain; hosted builds intentionally refuse to contact a visitor's local RPC. Run the project locally to try the blockchain workflows.

## What it includes

- MetaMask connection and role-aware partner workflows
- Batch registration, sequential stage updates, and custody handoffs
- Batch history, public traceability lookup, and QR label generation
- Dashboard and analytics pages backed by contract data when run locally
- Light, dark, and Liquid Glass appearance themes
- Solidity contract tests and automated frontend flow tests

## Technology

React, TypeScript, Vite, ethers.js, Solidity, Hardhat 3, MetaMask, and React Router.

## Run locally

Requirements: Node.js/npm and MetaMask.

1. Install the root Hardhat dependencies from the repository root:

   ```powershell
   npm install
   ```

2. Install frontend dependencies in a second terminal:

   ```powershell
   Set-Location frontend
   npm install
   ```

3. Start a local Hardhat node from the repository root:

   ```powershell
   npx hardhat node
   ```

4. In another terminal, deploy the contract to that node:

   ```powershell
   npx hardhat ignition deploy ignition/modules/HoneyTrace.ts --network localhost
   ```

5. Start the frontend:

   ```powershell
   Set-Location frontend
   npm run dev
   ```

Add Hardhat Local to MetaMask with RPC URL `http://127.0.0.1:8545` and chain ID `31337`. Use only the disposable test accounts and private keys printed by your local Hardhat node. Never use those keys for real funds or share them.

The account that deploys the contract is the Admin. Use it to register stakeholder wallets, then switch MetaMask to each registered test wallet to try its role.

## Contract address configuration

The Ignition command writes a deployment record for the local chain to `ignition/deployments/chain-31337/deployed_addresses.json`. In it, `HoneyTraceModule#HoneyTrace` is the deployed contract address.

The frontend does not read that Ignition file directly. It reads `frontend/src/contracts/deployment.json`, which provides the chain ID, contract address, and RPC URL used by the frontend services. After deploying or resetting a chain, compare the Ignition output with this frontend configuration and update it if the address or network settings differ. The frontend ABI is stored separately in `frontend/src/contracts/HoneyTrace.json`.

Restarting the local Hardhat node clears its blockchain state, including registered stakeholders and batches. Redeploy to the new node before testing again:

```powershell
npx hardhat ignition deploy ignition/modules/HoneyTrace.ts --network localhost --reset
```

The local address may be the same after a reset, but the new node has fresh state. Do not treat the Hardhat Local address as a public or production contract address.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Main landing page |
| `/story` | Optional scroll-driven landing-page experiment |
| `/app` | Partner workspace |
| `/traceability` | Public batch lookup |

## Validation

Run the Solidity contract tests from the repository root:

```powershell
npx hardhat test
```

Run frontend checks from `frontend`:

```powershell
npm test
npm run lint
npm run build
```

Frontend workflow tests cover stakeholder registration, stage progression, custody handoffs, and public lookup. They mock blockchain services at the UI boundary; contract rules are tested by the Hardhat suite.
