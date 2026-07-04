import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TruthLens — Fake News Detector",
  description:
    "Analyze articles and headlines for misinformation signals using linguistic and source heuristics.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-cyan-400/30">
        {children}
      </body>
    </html>
  );
}
