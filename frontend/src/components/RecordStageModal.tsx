import { useState } from "react";
import { Modal, ModalHeader } from "./Modal";
import { FormField } from "./FormField";

export interface StageFormData {
  time: string;
  reference: string;
  description: string;
}

interface Props {
  batchId: string;
  organization: string;
  stage: string;
  role: string;
  onClose: () => void;
  onSubmit: (data: StageFormData) => void;
}

function nowLocal(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function RecordStageModal({ batchId, organization, stage, role, onClose, onSubmit }: Props) {
  const [time, setTime] = useState(nowLocal);
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const isReceipt = stage === "Received";
  const needsReference = stage === "Shipped" || isReceipt;

  return (
    <Modal label="Record a stage" onClose={onClose}>
      <ModalHeader
        eyebrow={"03  " + role.toUpperCase() + " ACTION"}
        title="Record a stage"
        text={batchId + " · " + organization}
      />

      <FormField label="Next authorized stage">
        <input className="field__control" value={stage + " · " + role} disabled readOnly />
      </FormField>

      <FormField label={isReceipt ? "Receipt date & time" : "Date & time"}>
        <input
          type="datetime-local"
          className="field__control"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </FormField>

      {needsReference && (
        <FormField label="Delivery reference">
          <input
            className="field__control"
            placeholder="ORN-HUB-144"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </FormField>
      )}

      <FormField label="Description">
        <input
          className="field__control"
          placeholder="180 kg received. Seals intact."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>

      <label className="check">
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        {isReceipt ? "I confirm physical receipt of this batch." : "I confirm this stage has been completed."}
      </label>

      <button
        className="btn btn--primary btn--block"
        disabled={!confirmed || !description.trim()}
        onClick={() => onSubmit({ time, reference, description })}
      >
        Review stage update
      </button>
      <button className="btn btn--secondary btn--block" onClick={onClose}>Cancel</button>
    </Modal>
  );
}