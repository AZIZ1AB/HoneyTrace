import { Modal, ModalHeader } from "./Modal";

interface Props {
  beekeeper: string;
  origin: string;
  harvest: string;
  onConfirm: () => void;
  onBack: () => void;
}

export function ReviewTransactionModal({ beekeeper, origin, harvest, onConfirm, onBack }: Props) {
  return (
    <Modal label="Review transaction" onClose={onBack}>
      <ModalHeader
        eyebrow="02  REVIEW TRANSACTION"
        title="Register this harvest?"
        text="Review the details before approving the transaction in MetaMask."
      />
      <div className="kv"><span>Beekeeper</span><span>{beekeeper}</span></div>
      <div className="kv"><span>Origin</span><span>{origin}</span></div>
      <div className="kv"><span>Harvested</span><span>{harvest}</span></div>
      <div className="kv"><span>Initial stage</span><span>Harvested</span></div>
      <div className="kv"><span>Network fee</span><span>Shown in MetaMask</span></div>
      <p className="modal__note modal__note--amber">
        This creates a public, permanent origin record. A batch ID is assigned after confirmation.
      </p>
      <button className="btn btn--primary btn--block" onClick={onConfirm}>Confirm in MetaMask</button>
      <button className="btn btn--secondary btn--block" onClick={onBack}>Back to edit</button>
    </Modal>
  );
}