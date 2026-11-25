
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const HoneyTraceModule = buildModule("HoneyTraceModule", (m) => {
  const honeyTrace = m.contract("HoneyTrace");

  return { honeyTrace };
});

export default HoneyTraceModule;
