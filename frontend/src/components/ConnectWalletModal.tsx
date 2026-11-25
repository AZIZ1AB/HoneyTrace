import { Modal, ModalHeader } from "./Modal";
import { REQUIRED_CHAIN_ID, REQUIRED_NETWORK } from "../services/walletService";

interface Props {
  busy: boolean;
  error?: string;
  onConnect: () => void;
  onClose: () => void;
}

export function ConnectWalletModal({ busy, error, onConnect, onClose }: Props) {
  return (
    <Modal label="Connect your wallet" onClose={onClose}>
      <ModalHeader
        eyebrow="01  WALLET DISCONNECTED"
        title="Connect your wallet"
        text="Use your registered wallet to manage batches and record supply-chain updates."
      />
      <button className="btn btn--primary btn--block" onClick={onConnect} disabled={busy}>
        {busy ? "Connecting…" : "Connect wallet"}
      </button>
      {error && <p className="modal__note modal__note--red" role="alert">{error}</p>}
      <p className="modal__note modal__note--green">
        {"Required network: " + REQUIRED_NETWORK + "\nChain ID: " + REQUIRED_CHAIN_ID}
      </p>
      <p className="modal__note">
        Your recovery phrase and private key are never requested. Connection does not submit a transaction.
      </p>
      <button className="btn btn--secondary btn--block" onClick={onClose}>Cancel</button>
    </Modal>
  );
}