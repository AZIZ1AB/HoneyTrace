import { Link } from "react-router-dom";

const stages = [
  "Harvested",
  "Extracted",
  "Processed",
  "Packaged",
  "Shipped",
  "Received",
  "Retail ready",
];

export default function LandingPage() {
  return (
    <main className="landing">
      <header className="landing__nav">
        <Link to="/" className="landing__brand" aria-label="HoneyTrace home">
          <span aria-hidden="true">⬡</span>
          <strong>HoneyTrace</strong>
        </Link>
        <nav className="landing__nav-links" aria-label="Main navigation">
          <Link to="/traceability">Public traceability</Link>
          <Link to="/story" className="landing__story-link">Story preview ↗</Link>
          <Link to="/app" className="btn btn--secondary">Partner workspace ↗</Link>
        </nav>
      </header>

      <section className="landing__hero">
        <div className="landing__copy">
          <p className="landing__eyebrow">HONEY SUPPLY-CHAIN TRACEABILITY</p>
          <h1 className="landing__title">
            From the hive to the shelf, <span>every step has a story.</span>
          </h1>
          <p className="landing__lead">
            Follow honey batches through their journey with supply-chain records
            written to the blockchain by registered partners.
          </p>
          <div className="landing__actions">
            <Link to="/app" className="btn btn--primary btn--xl">
              Open partner workspace <span aria-hidden="true">→</span>
            </Link>
            <Link to="/traceability" className="landing__text-link">
              Trace a batch <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <p className="landing__hint">
            Public batch lookup is available without connecting a wallet.
          </p>
        </div>

        <aside className="landing__journey" aria-label="Supply-chain stages">
          <p className="landing__journey-label">A CLEARER JOURNEY</p>
          <h2>Seven stages, recorded in sequence.</h2>
          <ol className="landing__stages">
            {stages.map((stage, index) => (
              <li key={stage}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {stage}
              </li>
            ))}
          </ol>
          <p className="landing__journey-note">
            Only confirmed transactions update a batch record.
          </p>
        </aside>
      </section>

      <section className="landing__features" aria-label="HoneyTrace features">
        <article className="landing__feature">
          <span>01</span>
          <h2>Sequential records</h2>
          <p>
            Each batch moves through the contract’s defined supply-chain stages
            in order.
          </p>
        </article>
        <article className="landing__feature">
          <span>02</span>
          <h2>Role-based handoffs</h2>
          <p>
            Registered stakeholders record authorized updates and transfer
            custody to the next partner.
          </p>
        </article>
        <article className="landing__feature">
          <span>03</span>
          <h2>Public traceability</h2>
          <p>
            Look up a batch by its on-chain ID without connecting a wallet.
          </p>
        </article>
      </section>

      <footer className="landing__footer">
        <span>⬡ HoneyTrace</span>
        <span>Local development network · Hardhat chain 31337</span>
      </footer>
    </main>
  );
}
