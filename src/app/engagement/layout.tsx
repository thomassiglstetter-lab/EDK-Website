import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Stellenbörse – Freiwilliges Engagement",
  description:
    "Offene Ehrenamts-Stellen bei Eintracht Dachau-Karlsfeld Handball: Trainer:in, Kampfgericht, Social Media, Events & mehr. Jetzt unkompliziert bewerben!",
  alternates: { canonical: `${SITE_URL}/engagement` },
  openGraph: {
    title: "Stellenbörse – Freiwilliges Engagement | Eintracht Dachau-Karlsfeld",
    description:
      "Engagiere dich ehrenamtlich bei Eintracht Dachau-Karlsfeld Handball – entdecke offene Aufgaben und bewirb dich direkt online.",
    url: `${SITE_URL}/engagement`,
  },
};

export default function EngagementLayout({ children }: { children: React.ReactNode }) {
  return children;
}
