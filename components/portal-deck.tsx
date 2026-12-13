"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type PortalView = "overview" | "discover" | "saved" | "news" | "admin" | "auth" | "frontier" | "visual" | "lab";

const portals = {
  overview: { label: "SciLoop intro", title: "Your next world starts with a signal.", copy: "Find an opportunity. Follow your curiosity. Build something that matters. Your student universe, powered by SciLoop.", color: "#7ce9ff", shape: "atom", tag: "The opportunity universe", action: "Explore opportunities", href: "/discover", model: "Signal nucleus", detail: "Discover · understand · act" },
  discover: { label: "Opportunity frontier", title: "Find your place on the frontier.", copy: "Competitions, fellowships, workshops, and grants. Explore the calls that connect what you love to what you can do next.", color: "#a995ff", shape: "globe", tag: "A world of possible next moves", action: "Browse the stream", href: "#portal-content", model: "Opportunity constellation", detail: "Every node is a possible beginning" },
  saved: { label: "Research memory", title: "Keep your brightest signals close.", copy: "Your shortlist is a constellation of things worth pursuing. Return to your saved opportunities and turn interest into momentum.", color: "#ffd58f", shape: "crystal", tag: "Your personal constellation", action: "View your shortlist", href: "#portal-content", model: "Memory crystal", detail: "Collect · connect · return" },
  news: { label: "Live innovations", title: "Follow the ideas changing our world.", copy: "Go beyond the headline. Follow discoveries back to their sources, with curated background briefs whenever the connected feed is unavailable.", color: "#7ce9ff", shape: "helix", tag: "Evidence before excitement", action: "Read the signals", href: "#portal-content", model: "Discovery helix", detail: "Conceptual science artwork" },
  admin: { label: "Contribution studio", title: "A good find deserves a clear brief.", copy: "Found an opportunity worth sharing? Prepare a source-linked brief, save it as a local draft, and export it when you are ready.", color: "#ff9ed6", shape: "beacon", tag: "A local draft, not a review queue", action: "Create a contribution draft", href: "#portal-content", model: "Signal transmitter", detail: "A spark becomes a starting point" },
  auth: { label: "My discovery desk", title: "Every explorer has a trajectory.", copy: "Keep your interests, research notes, and next steps in one browser-local workspace. No account needed. Just a question worth following.", color: "#86ffd0", shape: "knot", tag: "Your browser. Your orbit.", action: "Open your desk", href: "#portal-content", model: "Trajectory loop", detail: "Your curiosity connects the path" },
  frontier: { label: "Knowledge frontier", title: "Curiosity has no outer edge.", copy: "Quantum computing. Programmable biology. New energy systems. Follow three source-linked paths from an unfamiliar idea to a better question.", color: "#b9a0ff", shape: "lattice", tag: "Understand the edge", action: "Choose a learning path", href: "#portal-content", model: "Knowledge lattice", detail: "Conceptual connections between ideas" },
  visual: { label: "Visual language portal", title: "Make the invisible feel visible.", copy: "See how amplitude, frequency, and phase shape a wave. Adjust the variables below and connect a mathematical idea to something you can see.", color: "#79baff", shape: "wave", tag: "See the mechanism", action: "Open the wave explorer", href: "#portal-content", model: "Field geometry", detail: "Conceptual artwork / analytical wave below" },
  lab: { label: "Mini experiment lab", title: "Small changes. New understanding.", copy: "Predict a launch. Change its angle, speed, or gravity. Compare two trials and discover what the simplest projectile model can teach you.", color: "#86ffd0", shape: "gyroscope", tag: "Change the variables", action: "Start the experiment", href: "#portal-content", model: "Experiment gyroscope", detail: "Conceptual artwork / physical model below" },
} as const;

export function SceneFallback() {
  return <div className="scene-fallback" aria-hidden="true"><i /><i /><i /><span>✦</span></div>;
}
const Scene = dynamic(() => import("./portal-scene"), { ssr: false, loading: SceneFallback });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? <SceneFallback /> : this.props.children; }
}

export function PortalDeck({ view }: { view: PortalView }) {
  const portal = portals[view];
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [energy, setEnergy] = useState(1);
  const [visible, setVisible] = useState(true);
  const [reset, setReset] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [lightweight, setLightweight] = useState(false);
  const disable3D = useCallback(() => setLightweight(true), []);
  const deck = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update(); media.addEventListener("change", update);
    let intersecting = true;
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; setVisible(intersecting && !document.hidden); }, { threshold: .08 });
    if (deck.current) observer.observe(deck.current);
    const visibility = () => setVisible(intersecting && !document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", update); observer.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  return <section ref={deck} className="portal-deck" style={{ "--accent": portal.color } as CSSProperties} data-portal={view}>
    <div className="deck-copy">
      <div className="deck-kicker"><span className="eyebrow">{portal.label}</span><span className="deck-status"><i /> {lightweight ? "lightweight view" : "interactive 3D"}</span></div>
      <h1>{portal.title}</h1>
      <p>{portal.copy}</p>
      <div className="hero-actions"><Link className="button button-primary" href={portal.href}>{portal.action} <span>↗</span></Link>{view === "overview" && <Link className="button ghost" href="/newsportal">Follow discoveries →</Link>}</div>
      <div className="deck-coordinate"><span>01 / EXPLORE</span><span>{portal.tag}</span></div>
    </div>
    <div className="deck-visual">
      <div className="scene-corner corner-top">SCILOOP / {portal.shape.toUpperCase()}</div>
      <div className="scene-stage" role="img" aria-label={`Interactive 3D ${portal.model}. Move the pointer to rotate the scene; use the controls to adjust motion and energy.`}>
        {lightweight ? <SceneFallback /> : <SceneBoundary key={view} onFailure={disable3D}><Scene shape={portal.shape} color={portal.color} energy={energy} paused={paused || reduced || !visible} reset={reset} rotation={rotation} onUnavailable={disable3D} /></SceneBoundary>}
      </div>
      <div className="scene-caption"><strong>{portal.model}</strong><span>{portal.detail}</span></div>
      {!lightweight && <div className="scene-controls">
        <button className="scene-control" type="button" onClick={() => setPaused(!paused)} disabled={reduced} aria-pressed={paused || reduced}>{paused || reduced ? "▶ Resume" : "Ⅱ Pause"}</button>
        <label className="energy-control">Motion<input aria-label="3D scene motion intensity" type="range" min="0.3" max="2" step="0.1" value={energy} onChange={(event) => setEnergy(Number(event.target.value))} /><output>{energy.toFixed(1)}×</output></label>
        <button className="scene-control" type="button" onClick={() => setRotation((value) => value - .5)} aria-label="Rotate 3D view left">↶</button><button className="scene-control" type="button" onClick={() => setRotation((value) => value + .5)} aria-label="Rotate 3D view right">↷</button>
        <button className="scene-control" type="button" onClick={() => { setEnergy(1); setRotation(0); setReset((value) => value + 1); }} aria-label="Reset 3D view">↺</button>
      </div>}
      <button className="lightweight-toggle" type="button" aria-pressed={lightweight} onClick={() => setLightweight(!lightweight)}>{lightweight ? "Enable interactive 3D" : "Use lightweight visual"}</button>
    </div>
  </section>;
}
