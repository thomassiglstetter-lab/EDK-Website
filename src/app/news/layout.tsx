import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "News & Berichte",
  description:
    "Aktuelle News, Spielberichte und Neuigkeiten rund um die Mannschaften und den Spielbetrieb der Eintracht Dachau-Karlsfeld Handball.",
  alternates: { canonical: `${SITE_URL}/news` },
  openGraph: {
    title: "News & Berichte | Eintracht Dachau-Karlsfeld",
    description:
      "Aktuelle News und Berichte von Eintracht Dachau-Karlsfeld Handball.",
    url: `${SITE_URL}/news`,
  },
};

export default function NewsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
