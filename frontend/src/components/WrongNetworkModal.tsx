import { Modal, ModalHeader } from "./Modal";
import { CHAIN_NAMES, REQUIRED_CHAIN_ID, REQUIRED_NETWORK } from "../services/walletService";

interface Props {
  chainId: number;
  busy: boolean;
  error?: string;
  onSwitch: () => void;
  onClose: () => void;
}

export function WrongNetworkModal({ chainId, busy, error, onSwitch, onClose }: Props) {
  const name = CHAIN_NAMES[chainId] || "chain " + chainId;
  return (
    <Modal label="Network mismatch" onClose={onClose}>
      <ModalHeader
        eyebrow="06  NETWORK MISMATCH"
        title="Switch to the right network"
        text={"Your wallet is connected to " + name + ". HoneyTrace is configured for " + REQUIRED_NETWORK + "."}
      />
      <div className="kv"><span>Expected chain</span><span>{REQUIRED_CHAIN_ID}</span></div>
      <div className="kv"><span>Connected chain</span><span>{chainId}</span></div>
      <button className="btn btn--primary btn--block" onClick={onSwitch} disabled={busy}>
        {busy ? "Switching…" : "Switch to " + REQUIRED_NETWORK}
      </button>
      {error && <p className="modal__note modal__note--red" role="alert">{error}</p>}
      <p className="modal__note modal__note--red">
        No transaction can be submitted until the configured network is active.
      </p>
      <button className="btn btn--secondary btn--block" onClick={onClose}>Cancel</button>
    </Modal>
  );
}