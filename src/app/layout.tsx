import type { Metadata, Viewport } from "next";
import "./globals.css";
import ScrollBackground from "@/components/ScrollBackground";
import GeometricTriangles from "@/components/GeometricTriangles";
import { CLUB_EMAIL, CLUB_INSTAGRAM, CLUB_NAME, SITE_URL } from "@/lib/site";

export const viewport: Viewport = {
  themeColor: "#07090D",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

const SITE_DESCRIPTION =
  "Eintracht Dachau-Karlsfeld – Handball in Dachau & Karlsfeld (Münchner Norden). Herren, Damen, Jugend, Minis & Bambinis ab 5 Jahren. Spielpläne, Tabellen, Trainingszeiten & Probetraining.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Eintracht Dachau-Karlsfeld | Handball in Dachau & Karlsfeld",
    template: "%s | Eintracht Dachau-Karlsfeld",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Eintracht Dachau-Karlsfeld",
    "Handball Dachau",
    "Handball Karlsfeld",
    "Handballverein Dachau",
    "Handballverein Karlsfeld",
    "Handball Münchner Norden",
    "Handball Landkreis Dachau",
    "TSV Dachau 1865 Handball",
    "TSV Eintracht Karlsfeld Handball",
    "Probetraining Handball Dachau",
    "Kinderhandball Dachau",
    "Jugendhandball Karlsfeld",
    "Minis Handball Dachau",
    "Bambinis Handball Karlsfeld",
    "BHV Handball Altbayern",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/logo-dark.png",
    apple: "/logo-dark.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Eintracht Handball",
  },
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
  },
  openGraph: {
    title: "Eintracht Dachau-Karlsfeld | Handball in Dachau & Karlsfeld",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: CLUB_NAME,
    locale: "de_DE",
    type: "website",
    images: [
      {
        url: "/logo-dark-hd.png",
        width: 1200,
        height: 630,
        alt: "Eintracht Dachau-Karlsfeld Handball Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Eintracht Dachau-Karlsfeld | Handball in Dachau & Karlsfeld",
    description: SITE_DESCRIPTION,
    images: ["/logo-dark-hd.png"],
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
  },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "SportsClub",
    name: CLUB_NAME,
    alternateName: ["EDK Handball", "Eintracht Handball Dachau-Karlsfeld"],
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    logo: `${SITE_URL}/logo-dark-hd.png`,
    image: `${SITE_URL}/logo-dark-hd.png`,
    sport: "Handball",
    email: CLUB_EMAIL,
    areaServed: [
      { "@type": "City", name: "Dachau" },
      { "@type": "City", name: "Karlsfeld" },
      { "@type": "AdministrativeArea", name: "Landkreis Dachau" },
      { "@type": "AdministrativeArea", name: "Oberbayern" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Dachau / Karlsfeld",
      postalCode: "85221",
      addressRegion: "Bayern",
      addressCountry: "DE",
    },
    parentOrganization: [
      {
        "@type": "SportsOrganization",
        name: "TSV Dachau 1865 e.V.",
        url: "https://www.tsvdachau1865.de/",
      },
      {
        "@type": "SportsOrganization",
        name: "TSV Eintracht Karlsfeld e.V.",
        url: "https://www.tsvek.de/",
      },
    ],
    sameAs: [
      CLUB_INSTAGRAM,
      "https://www.tsvdachau1865.de/",
      "https://www.tsvek.de/",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Probetraining & Allgemeine Anfragen",
      email: CLUB_EMAIL,
      availableLanguage: ["German"],
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: CLUB_NAME,
    url: SITE_URL,
    inLanguage: "de-DE",
    description: SITE_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Wo kann man in Dachau oder Karlsfeld Handball spielen?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Bei der Eintracht Dachau-Karlsfeld, der gemeinsamen Handball-Spielgemeinschaft des TSV Dachau 1865 e.V. und des TSV Eintracht Karlsfeld e.V. im Münchner Norden.",
        },
      },
      {
        "@type": "Question",
        name: "Gibt es Kinder- und Jugendhandball in Dachau und Karlsfeld?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Ja. Eintracht Dachau-Karlsfeld bietet Kinderhandball (Bambinis & Minis ab ca. 5 Jahren) sowie weibliche und männliche Jugendmannschaften bis in den Aktivenbereich (Damen & Herren).",
        },
      },
      {
        "@type": "Question",
        name: "Wie kann ich ein Probetraining bei Eintracht Dachau-Karlsfeld vereinbaren?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Ein Probetraining für Kinder, Jugendliche, Einsteiger oder erfahrene Spielerinnen und Spieler kann jederzeit über das Kontaktformular auf ${SITE_URL}/#kontakt oder per E-Mail an ${CLUB_EMAIL} vereinbart werden.`,
        },
      },
      {
        "@type": "Question",
        name: "Wo finde ich aktuelle Spielpläne, Ergebnisse und Tabellen?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Alle aktuellen Spiele, Ergebnisse und Tabellen werden automatisch aus nuLiga (BHV) synchronisiert und sind auf ${SITE_URL}/#spielplan sowie auf den einzelnen Mannschaftsseiten abrufbar.`,
        },
      },
    ],
  },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>
        {/* Structured Data (JSON-LD) for Search Engines & AI Assistants */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />

        {/* Dynamic Subtle Scroll-Reactive Ambient Background (Crimson Red -> Azure Blue) */}
        <ScrollBackground />

        {/* Subtle Geometric Triangle Tessellation (Crimson -> Azure Dispersion) */}
        <GeometricTriangles />

        {/* Top Dual Accent Stripe (Clean color separation) */}
        <div className="top-brand-border">
          <div className="stripe-crimson" />
          <div className="stripe-divider" />
          <div className="stripe-azure" />
        </div>

        {/* Ambient subtle vignette */}
        <div className="bg-vignette" />

        {children}
      </body>
    </html>
  );
}
