"use client";
import { PortalDeck, type PortalView } from "./portal-deck";
import { PlatformFooter, PlatformHeader, PortalNavigation } from "./platform-chrome";
import { Discover, Overview, Saved } from "./opportunity-ui";
import { Contribution, StudentDesk } from "./student-desk";
import { NewsPortal, KnowledgeFrontier } from "./science-portals";
import { WaveExplorer, ExperimentLab } from "./science-tools";
import { useStudent } from "./student-state";
export function NextUpPlatform({ view }: { view: PortalView }) {
  const { storageAvailable } = useStudent();
  return <div className="platform-shell"><PlatformHeader view={view} /><main className="page"><PortalNavigation view={view} /><PortalDeck key={view} view={view} /><div id="portal-content" className="portal-content" tabIndex={-1}>
    {!storageAvailable && <div className="notice warning" role="status">Browser storage is unavailable. You can explore, but profile changes and saves may not survive a reload. Drafts cannot be saved.</div>}
    {view === "overview" && <Overview />}{view === "discover" && <Discover />}{view === "saved" && <Saved />}{view === "admin" && <Contribution />}{view === "auth" && <StudentDesk />}{view === "news" && <NewsPortal />}{view === "frontier" && <KnowledgeFrontier />}{view === "visual" && <WaveExplorer />}{view === "lab" && <ExperimentLab />}
  </div></main><PlatformFooter /></div>;
}
