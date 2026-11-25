import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const scenes = [
  {
    number: "01",
    label: "PLACE",
    title: "Every harvest starts somewhere.",
    text: "A landscape, a season, a beekeeper. The first record gives each batch an origin you can follow.",
    note: "The journey begins at the apiary.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&h=1800&q=85",
    alt: "Warm evening light across a cultivated field and distant hills",
  },
  {
    number: "02",
    label: "CRAFT",
    title: "Carefully gathered. Clearly recorded.",
    text: "Honey moves from harvest through extraction, processing and packaging, with each authorized step added in sequence.",
    note: "A confirmed step becomes part of the batch history.",
    image: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1400&h=1800&q=85",
    alt: "Honey slowly poured from a wooden dipper into a glass jar",
  },
  {
    number: "03",
    label: "HANDOFF",
    title: "A journey carried by many hands.",
    text: "Registered partners take custody at the right moment, connecting the beekeeper, processor, distributor and retailer.",
    note: "Role-based handoffs keep the chain in order.",
    image: "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=1400&h=1800&q=85",
    alt: "Golden honey in a glass jar with a honey dipper",
  },
  {
    number: "04",
    label: "TRACE",
    title: "Scan the label. Follow the record.",
    text: "A batch QR opens its public traceability page. Customers can explore its recorded origin and progress without a wallet.",
    note: "On-chain records document the journey; they do not certify physical quality.",
    image: "https://images.unsplash.com/photo-1471943311424-646960669fbc?auto=format&fit=crop&w=1400&h=1800&q=85",
    alt: "A jar of honey with citrus and a flower, presented as a finished product",
  },
];

export default function StoryLandingPage() {
  const [activeScene, setActiveScene] = useState(0);
  const scene = scenes[activeScene];

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-story-scene]"));
    if (!("IntersectionObserver" in window) || elements.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) {
        setActiveScene(Number((current.target as HTMLElement).dataset.storyScene));
      }
    }, { rootMargin: "-38% 0px -38% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] });

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  function goToScene(index: number) {
    document.getElementById(`story-scene-${index}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="story-page">
      <header className="story-nav">
        <Link className="story-brand" to="/" aria-label="HoneyTrace home">
          <span aria-hidden="true">⬡</span> HoneyTrace
        </Link>
        <p>AN EXPERIMENT IN TRACEABILITY</p>
        <Link to="/app" className="story-nav__workspace">Partner workspace <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="story-hero">
        <img
          className="story-hero__image"
          src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&h=1600&q=85"
          alt="Sunrise over a quiet countryside meadow"
          fetchPriority="high"
        />
        <div className="story-hero__shade" />
        <div className="story-hero__content">
          <p className="story-kicker">FROM THE HIVE. THROUGH MANY HANDS.</p>
          <h1>A jar of honey.<br /><span>A journey worth knowing.</span></h1>
          <p>Scroll through the people and recorded moments behind a batch of honey.</p>
          <a className="story-hero__scroll" href="#story-begin">
            <span aria-hidden="true">↓</span> Explore the journey
          </a>
        </div>
        <p className="story-hero__index">HONEYTRACE · 01 — 04</p>
      </section>

      <section className="story-intro" id="story-begin">
        <p className="story-kicker">A MORE TRANSPARENT SUPPLY CHAIN</p>
        <h2>Not just where it ends.<br /><span>How it got there.</span></h2>
        <p>
          HoneyTrace links each on-chain batch record to the people and stages
          that move it from harvest toward the shelf.
        </p>
      </section>

      <section className="story-tour" aria-label="Honey supply-chain story">
        <div className="story-tour__visual">
          <img key={scene.image} src={scene.image} alt={scene.alt} loading="lazy" />
          <div className="story-tour__shade" />
          <div className="story-tour__caption" aria-live="polite">
            <p>{scene.label} <span> / {scene.number}</span></p>
            <strong>{scene.note}</strong>
          </div>
          <nav className="story-tour__progress" aria-label="Story chapters">
            {scenes.map((item, index) => (
              <button
                key={item.number}
                type="button"
                aria-label={`Go to chapter ${item.number}: ${item.label}`}
                aria-current={activeScene === index ? "step" : undefined}
                className={activeScene === index ? "story-tour__dot story-tour__dot--active" : "story-tour__dot"}
                onClick={() => goToScene(index)}
              />
            ))}
          </nav>
          <span className="story-tour__credit">
            Photography via <a href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a>
          </span>
        </div>

        <div className="story-tour__chapters">
          {scenes.map((item, index) => (
            <article
              className={activeScene === index ? "story-chapter story-chapter--active" : "story-chapter"}
              data-story-scene={index}
              id={`story-scene-${index}`}
              key={item.number}
            >
              <p className="story-chapter__number">{item.number} <span> / 04</span></p>
              <p className="story-chapter__label">{item.label}</p>
              <h2>{item.title}</h2>
              <p className="story-chapter__text">{item.text}</p>
              <span className="story-chapter__line" />
            </article>
          ))}
        </div>
      </section>

      <section className="story-outro">
        <p className="story-kicker">THE JOURNEY, ON RECORD</p>
        <h2>Curious about a real batch?</h2>
        <p>Explore a batch record or step into the partner workspace.</p>
        <div className="story-outro__actions">
          <Link className="story-button story-button--gold" to="/traceability">Trace a batch <span aria-hidden="true">↗</span></Link>
          <Link className="story-button" to="/app">Partner workspace <span aria-hidden="true">↗</span></Link>
        </div>
        <footer>
          <Link to="/">← Back to the original landing page</Link>
          <span>HoneyTrace · Scroll story preview</span>
        </footer>
      </section>
    </main>
  );
}
