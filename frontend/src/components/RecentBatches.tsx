import type { HoneyBatch } from "../types";
import { StageBadge } from "./Badge";
import { Link } from "react-router-dom";

export function RecentBatches({ batches }: { batches: HoneyBatch[] }) {
    return (
        <section className="card batches">
            <div className="card__heading">
                <h2>Recent honey batches</h2>
                <Link to="/batches" className="link">View all batches  →</Link>
            </div>
            <table className="table">
                <thead>
                    <tr>
                        <th>BATCH ID</th><th>BEEKEEPER</th><th>LOCATION</th><th>STAGE</th><th>QUANTITY</th>
                    </tr>
                </thead>
                <tbody>
                    {batches.length === 0 && <tr><td colSpan={5} className="table__empty">No batches have been registered on this network.</td></tr>}
                    {batches.map((b) => (
                        <tr key={b.id}>
                            <td className="table__id"><Link to={`/batches/${b.id}`} style={{ color: "inherit", textDecoration: "none" }}>{b.id}</Link></td>
                            <td>{b.beekeeper}</td>
                            <td>{b.location}</td>
                            <td><StageBadge stage={b.stage} /></td>
                            <td>{b.quantityKg} kg</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}