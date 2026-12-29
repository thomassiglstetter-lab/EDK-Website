import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Verein & Geschichte",
  description:
    "Alles über Eintracht Dachau-Karlsfeld: Werte, Nachwuchsförderung und die Handball-Spielgemeinschaft aus TSV Dachau 1865 e.V. und TSV Eintracht Karlsfeld e.V.",
  alternates: { canonical: `${SITE_URL}/verein` },
  openGraph: {
    title: "Verein & Geschichte | Eintracht Dachau-Karlsfeld",
    description:
      "Die Handball-Spielgemeinschaft aus TSV Dachau 1865 e.V. und TSV Eintracht Karlsfeld e.V.",
    url: `${SITE_URL}/verein`,
  },
};

export default function VereinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
