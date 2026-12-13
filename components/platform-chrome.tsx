"use client";

import Link from "next/link";
import type { PortalView } from "./portal-deck";
import { useStudent } from "./student-state";
import { PYQ_DRIVE_URL } from "@/lib/student-resources";

const navigation = [{ href: "/", label: "Overview", view: "overview", external: false }, { href: "/discover", label: "Discover", view: "discover", external: false }, { href: "/saved", label: "Shortlist", view: "saved", external: false }, { href: "/newsportal", label: "NewsPortal", view: "news", external: false }, { href: PYQ_DRIVE_URL, label: "PYQ Papers", view: "pyq", external: true }, { href: "/admin", label: "Contribute", view: "admin", external: false }, { href: "/auth", label: "My desk", view: "auth", external: false }];
const portals = [{ href: "/newsportal", view: "news", name: "Live Innovations", detail: "Follow the evidence", icon: "◉", accent: "cyan" }, { href: "/knowledge-frontier", view: "frontier", name: "Knowledge Frontier", detail: "Learn at the edge", icon: "✧", accent: "violet" }, { href: "/visual-language", view: "visual", name: "Visual Language", detail: "See the mechanism", icon: "◈", accent: "blue" }, { href: "/mini-experiment-lab", view: "lab", name: "Mini Experiment Lab", detail: "Test your intuition", icon: "⌬", accent: "emerald" }];

export function PlatformHeader({ view }: { view?: PortalView }) {
  const { saved, ready, linked } = useStudent();
  return <><a className="skip-link" href="#portal-content">Skip to portal content</a><header className="topbar">
    <Link className="brand" href="/" aria-label="SciLoop NextUp home"><span className="brand-mark" aria-hidden="true">✦</span><span>SciLoop<small>NEXTUP / THE STUDENT UNIVERSE</small></span></Link>
    <span className={`pilot ${linked ? "" : "is-local"}`}><i />{linked === null ? "Connecting SciLoop" : linked ? "SciLoop connected" : "Curated source mode"}</span>
    <nav className="nav" aria-label="Student navigation">{navigation.map((item) => item.external ? <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" className="nav-pyq">{item.label} <span aria-hidden="true">↗</span></a> : <Link key={item.href} href={item.href} className={view === item.view ? "active" : ""} aria-current={view === item.view ? "page" : undefined}>{item.label}{item.view === "saved" && ready && saved.length > 0 && <span className="nav-count">{saved.length}</span>}</Link>)}</nav>
  </header></>;
}
export function PortalNavigation({ view }: { view: PortalView }) {
  return <nav className="portal-strip" aria-label="SciLoop portals">{portals.map((p) => <Link key={p.href} className={`portal portal-${p.accent} ${view === p.view ? "active" : ""}`} href={p.href} aria-current={view === p.view ? "page" : undefined}><span className="portal-icon" aria-hidden="true">{p.icon}</span><span><strong>{p.name}</strong><small>{p.detail}</small></span><span className="portal-arrow" aria-hidden="true">↗</span></Link>)}</nav>;
}
export function PlatformFooter() { return <footer className="footer"><Link href="/">SciLoop × NextUp</Link><span>A universe for curious minds. Built to explore.</span><Link href="/auth">Your data stays in your orbit ↗</Link></footer>; }
