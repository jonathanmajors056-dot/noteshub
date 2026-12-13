import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./cosmic.css";
import { CosmicEnvironment } from "@/components/cosmic-environment";
import { StudentProvider } from "@/components/student-state";
import "./polish.css";

export const metadata: Metadata = {
  title: { default: "SciLoop × NextUp — Your student universe", template: "%s / SciLoop × NextUp" },
  description: "Explore science, build intuition, and shape your next move. A student universe with source-linked learning and a clearly labeled opportunity demo.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><CosmicEnvironment /><StudentProvider>{children}</StudentProvider></body></html>;
}
