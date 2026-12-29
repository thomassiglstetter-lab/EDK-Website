import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Hallen & Spielstätten",
  description:
    "Alle Sporthallen, Spielstätten, Adressen und Anfahrtsinformationen der Eintracht Dachau-Karlsfeld in Dachau und Karlsfeld.",
  alternates: { canonical: `${SITE_URL}/hallen` },
  openGraph: {
    title: "Hallen & Spielstätten | Eintracht Dachau-Karlsfeld",
    description:
      "Alle Sporthallen, Adressen und Trainingsorte von Eintracht Dachau-Karlsfeld Handball.",
    url: `${SITE_URL}/hallen`,
  },
};

export default function HallenLayout({ children }: { children: React.ReactNode }) {
  return children;
}
