import { Link } from "react-router-dom";
import type { BatchRecord } from "../types";
import { StageBadge } from "./Badge";

export function BatchTable({ rows }: { rows: BatchRecord[] }) {
  return (
    <table className="table table--batches">
      <thead>
        <tr>
          <th>BATCH ID</th>
          <th>BEEKEEPER</th>
          <th>LOCATION</th>
          <th>FLORAL ORIGIN</th>
          <th>HARVEST DATE</th>
          <th>QTY</th>
          <th>CURRENT STAGE</th>
          <th>CURRENT CUSTODIAN</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((b) => (
          <tr key={b.id}>
            <td className="table__id">{b.id}</td>
            <td>{b.beekeeper}</td>
            <td>{b.location}</td>
            <td>{b.floralOrigin}</td>
            <td>{b.harvestDate}</td>
            <td>{b.quantityKg} kg</td>
            <td><StageBadge stage={b.stage} /></td>
            <td>{b.custodian}</td>
            <td><Link to={`/batches/${b.id}`} className="link link--sm">View →</Link></td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr><td colSpan={9} className="table__empty">No batches match your filters.</td></tr>
        )}
      </tbody>
    </table>
  );
}