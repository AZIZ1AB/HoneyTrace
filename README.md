# HoneyTrace

HoneyTrace is a React/Vite DApp for on-chain honey batch traceability, backed by the `HoneyTrace` Solidity contract.

## Run locally

Run these commands from the repository root in separate terminals:

```powershell
npx hardhat node
```

```powershell
npx hardhat ignition deploy ignition/modules/HoneyTrace.ts --network localhost
```

Then start the frontend:

```powershell
Set-Location frontend
npm run dev
```

In MetaMask, connect to Hardhat Local at `http://127.0.0.1:8545` with chain ID `31337`. Read-only traceability pages use the local RPC directly and do not require a wallet.

The root route (`/`) is the landing page. Open the partner dashboard at `/app`; public batch lookup is at `/traceability`.
The optional scroll-story landing experiment is at `/story`; the original landing page remains at `/`.
The Vercel deployment is currently a UI preview. Production builds refuse to query the device-local Hardhat RPC; configure and deploy to a public chain before enabling hosted blockchain reads and transactions.
Choose Light, Dark, Liquid Glass or Liquid Glass Bold in **Settings → Appearance**; the preference is saved in the current browser.
Each batch detail page generates a QR label linking to its public traceability record, with print and PNG download options. The generated link uses the app's current origin; use a publicly reachable deployment before printing labels intended for customers.

The latest Ignition address is recorded in `ignition/deployments/chain-31337/deployed_addresses.json` and copied to `frontend/src/contracts/deployment.json`. Keep the frontend copy in sync if the address changes.

## Local chain resets

Restarting the Hardhat node clears its contract state. Redeploy after a restart:

```powershell
npx hardhat ignition deploy ignition/modules/HoneyTrace.ts --network localhost --reset
```

Update `frontend/src/contracts/deployment.json` from the resulting `deployed_addresses.json` if the deployed address differs. Existing batches and stakeholders on the old in-memory chain are not recoverable.

## Validation

```powershell
npx hardhat test
Set-Location frontend
npm test
npm run lint
npm run build
```

The frontend flow tests cover Admin stakeholder registration, role-gated stage progression and custody handoffs, and wallet-free public batch lookup. Blockchain service calls are isolated at the UI boundary in these tests; contract behavior is covered by the Hardhat suite.
