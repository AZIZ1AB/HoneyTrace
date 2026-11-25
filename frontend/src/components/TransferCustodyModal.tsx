import { useEffect, useState } from "react";
import { Modal, ModalHeader } from "./Modal";
import { FormField } from "./FormField";
import { getStakeholders } from "../services/stakeholderService";
import type { Stakeholder } from "../types";

interface Props {
  batchId: string;
  stage: string;
  from: string;
  requiredRole: Stakeholder["role"];
  onClose: () => void;
  onSubmit: (recipient: Stakeholder) => void;
}

export function TransferCustodyModal({ batchId, stage, from, requiredRole, onClose, onSubmit }: Props) {
  const [recipients, setRecipients] = useState<Stakeholder[]>([]);
  const [selected, setSelected] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    getStakeholders()
      .then((d) => setRecipients(d.partners.filter((p) => p.role === requiredRole)))
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load registered stakeholders."));
  }, [requiredRole]);

  const recipient = recipients.find((r) => r.wallet === selected);

  return (
    <Modal label="Transfer custody" onClose={onClose}>
      <ModalHeader
        eyebrow="CUSTODY TRANSFER"
        title="Transfer custody"
        text={batchId + " · Current stage: " + stage}
      />

      <FormField label="From">
        <input className="field__control" value={from} disabled readOnly />
      </FormField>

      <FormField label="Registered recipient *">
        <select className="field__control" value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Select a registered {requiredRole.toLowerCase()}</option>
          {recipients.map((r) => (
            <option key={r.wallet} value={r.wallet}>{r.name + " · " + r.wallet}</option>
          ))}
        </select>
      </FormField>

      {loadError && <p className="modal__note modal__note--red" role="alert">{loadError}</p>}
      <p className="modal__note">{"Recipient wallet: " + (recipient ? recipient.wallet : "—")}</p>
      <p className="modal__text modal__note--amber">
        The new custodian can record Retail Ready. Your wallet will no longer be authorized to update this batch.
      </p>

      <button
        className="btn btn--primary btn--block"
        disabled={!recipient || Boolean(loadError)}
        onClick={() => recipient && onSubmit(recipient)}
      >
        Review transfer
      </button>
      <button className="btn btn--secondary btn--block" onClick={onClose}>Cancel</button>
    </Modal>
  );
}