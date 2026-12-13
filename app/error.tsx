"use client";
import Link from "next/link";
export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) { return <main className="page platform-shell recovery"><span className="eyebrow">Connection interrupted</span><h1>A signal went off course.</h1><p>Your browser-local work is still on this device. Try opening the portal again or return to the observatory.</p><div className="hero-actions"><button className="button" onClick={() => retry()}>Try again ↺</button><Link className="button ghost" href="/">Return to overview ↗</Link></div></main>; }
