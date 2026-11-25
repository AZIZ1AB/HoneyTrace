# HoneyTrace frontend

The HoneyTrace React/Vite application. See the [repository README](../README.md) for the project overview, local blockchain setup, MetaMask instructions, and contract address configuration.

## Commands

Run these from the `frontend` directory:

```powershell
npm install
npm run dev
npm test
npm run lint
npm run build
```

The frontend reads its chain ID, contract address, and RPC URL from `src/contracts/deployment.json`; the contract ABI is in `src/contracts/HoneyTrace.json`. Hosted production builds do not connect to a local Hardhat RPC. A public-chain deployment must be configured before hosted blockchain workflows can be enabled.
