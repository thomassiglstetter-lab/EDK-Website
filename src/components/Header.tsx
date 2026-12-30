"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Menu,
  X,
  Instagram,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Users,
  Shield,
  Calendar,
  MapPin,
  Trophy,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import teamsData from "@/data/teams.json";

interface SubLink {
  title: string;
  subtitle?: string;
  href: string;
  badge?: string;
  badgeType?: "crimson" | "azure" | "gold";
  isExternal?: boolean;
}

interface NavCategory {
  name: string;
  items: SubLink[];
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  categories?: NavCategory[];
  bottomAction?: {
    label: string;
    href: string;
  };
}

function buildTeamCategories(teams: any[]): NavCategory[] {
  const herren = teams.filter((t) => t.category === "Herren");
  const damen = teams.filter((t) => t.category === "Damen");
  const jugend = teams.filter(
    (t) =>
      t.category === "Jugend männlich" ||
      t.category === "Jugend weiblich" ||
      (t.category && t.category.toLowerCase().includes("jugend"))
  );
  const kinder = teams.filter(
    (t) =>
      t.category === "Kinderhandball" ||
      t.category === "Minis" ||
      (t.category && (t.category.toLowerCase().includes("kinder") || t.category.toLowerCase().includes("mini")))
  );
  const others = teams.filter(
    (t) =>
      !herren.includes(t) &&
      !damen.includes(t) &&
      !jugend.includes(t) &&
      !kinder.includes(t)
  );

  const categories: NavCategory[] = [];

  if (herren.length > 0) {
    categories.push({
      name: "Herren",
      items: herren.map((t) => ({
        title: t.name,
        subtitle: t.league || "Spielbetrieb",
        href: `/teams/${t.slug || t.id}`,
      })),
    });
  }

  if (damen.length > 0) {
    categories.push({
      name: "Damen",
      items: damen.map((t) => ({
        title: t.name,
        subtitle: t.league || "Spielbetrieb",
        href: `/teams/${t.slug || t.id}`,
      })),
    });
  }

  if (jugend.length > 0) {
    categories.push({
      name: "Jugend",
      items: jugend.map((t) => ({
        title: t.name,
        subtitle: t.league || "Nachwuchs",
        href: `/teams/${t.slug || t.id}`,
      })),
    });
  }

  if (kinder.length > 0) {
    categories.push({
      name: "Kinderhandball",
      items: kinder.map((t) => ({
        title: t.name,
        subtitle: t.league || "Spiel & Spaß",
        href: `/teams/${t.slug || t.id}`,
      })),
    });
  }

  if (others.length > 0) {
    categories.push({
      name: "Weitere Teams",
      items: others.map((t) => ({
        title: t.name,
        subtitle: t.league || "",
        href: `/teams/${t.slug || t.id}`,
      })),
    });
  }

  return categories;
}

function getNavItems(teamCategories: NavCategory[]): NavItem[] {
  return [
    { id: "uebersicht", label: "Übersicht", href: "/#uebersicht" },
    {
      id: "news",
      label: "Aktuelles",
      href: "/#news",
      categories: [
        {
          name: "News & Berichte",
          items: [
            {
              title: "Aktuelle Berichte",
              subtitle: "Die neuesten 5 Meldungen von der Eintracht",
              href: "/#news",
            },
            {
              title: "News-Archiv",
              subtitle: "Alle Berichte & Mitteilungen im durchsuchbaren Archiv",
              href: "/news",
              badge: "Archiv",
              badgeType: "azure",
            },
          ],
        },
      ],
      bottomAction: {
        label: "Zum kompletten News-Archiv →",
        href: "/news",
      },
    },
    {
      id: "verein",
      label: "Verein",
      href: "/#verein",
      categories: [
        {
          name: "Vereinsleben & Werte",
          items: [
            {
              title: "Philosophie & Gemeinschaft",
              subtitle: "Teamgeist, Respekt & Leidenschaft seit 1996",
              href: "/verein",
            },
            {
              title: "Stammvereine Dachau & Karlsfeld",
              subtitle: "Starke Partnerschaft zwischen TSV Dachau & TSV Eintracht Karlsfeld",
              href: "/verein#stammvereine",
            },
            {
              title: "Bavarian Handball Cup",
              subtitle: "Internationales Oster-Jugendturnier in Dachau & Karlsfeld",
              href: "https://bavarian-handball-cup.de/",
              isExternal: true,
            },
          ],
        },
        {
          name: "Standorte & Infrastruktur",
          items: [
            {
              title: "Hallen & Anfahrtswege",
              subtitle: "6 moderne Hallen mit Hallennummern & Adressen",
              href: "/hallen",
            },
            {
              title: "Vereinsübersicht",
              subtitle: "Die 3 Säulen unseres Handballsports auf einen Blick",
              href: "/#verein",
            },
            {
              title: "Stellenbörse (Ehrenamt)",
              subtitle: "Offene Aufgaben im Verein – jetzt freiwillig engagieren",
              href: "/engagement",
            },
          ],
        },
      ],
      bottomAction: {
        label: "Ausführliche Vereinsseite öffnen →",
        href: "/verein",
      },
    },
    {
      id: "teams",
      label: "Mannschaften",
      href: "/#teams",
      categories: teamCategories,
      bottomAction: {
        label: "Zur Team-Übersicht & Trainingszeiten →",
        href: "/#teams",
      },
    },
    {
      id: "spielplan",
      label: "Spielplan",
      href: "/#spielplan",
      categories: [
        {
          name: "Spielbetrieb",
          items: [
            {
              title: "Aktueller Spielplan",
              subtitle: "Nächste Spiele & Heimpieltage aller Teams",
              href: "/#spielplan",
            },
            {
              title: "nuLiga Verbandsportal",
              subtitle: "Offizielle Tabellen, Bilanzen & Spielberichte",
              href: "https://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/clubInfoDisplay?club=105665",
              isExternal: true,
            },
          ],
        },
        {
          name: "Spielstätten",
          items: [
            {
              title: "Hallen & Anfahrtswege",
              subtitle: "Wegweiser & Hallennummern für Gastmannschaften & Fans",
              href: "/hallen",
            },
          ],
        },
      ],
      bottomAction: {
        label: "Zum interaktiven Spielplan auf der Startseite →",
        href: "/#spielplan",
      },
    },
    { id: "kontakt", label: "Kontakt", href: "/#kontakt" },
    { id: "partner", label: "Partner & Sponsoren", href: "/#partner" },
  ];
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("/#uebersicht");
  const [activeFlyout, setActiveFlyout] = useState<string | null>(null);
  const [mobileSubmenu, setMobileSubmenu] = useState<string | null>(null);

  // Dynamic Teams: Initialized from local cache, reactively updated via /api/teams & storage events
  const [teams, setTeams] = useState<any[]>(teamsData);

  const loadTeams = () => {
    fetch(`/api/teams?_t=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTeams(data);
        }
      })
      .catch((err) => console.error("Error fetching teams for header:", err));
  };

  useEffect(() => {
    loadTeams();

    const handleFocus = () => loadTeams();
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "teams_updated") loadTeams();
    };
    const handleTeamsUpdated = () => loadTeams();

    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("teams_updated", handleTeamsUpdated);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("teams_updated", handleTeamsUpdated);
    };
  }, []);

  const teamCategories = useMemo(() => buildTeamCategories(teams), [teams]);
  const navItems = useMemo(() => getNavItems(teamCategories), [teamCategories]);

  const headerRef = useRef<HTMLElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      const hashLinks = navItems.filter((l) => l.href.includes("#"));
      const sections = hashLinks.map((l) => l.href.split("#")[1]);
      let current = sections[0];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            current = id;
          }
        }
      }
      setActiveSection(`/#${current}`);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [navItems]);

  // Close flyout on click outside or escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveFlyout(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveFlyout(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleMouseEnterNav = (id: string, hasCategories: boolean) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    if (hasCategories) {
      setActiveFlyout(id);
    } else {
      setActiveFlyout(null);
    }
  };

  const handleMouseLeaveNav = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveFlyout(null);
    }, 180);
  };

  const currentFlyoutItem = navItems.find((item) => item.id === activeFlyout);

  return (
    <header
      ref={headerRef}
      style={{
        position: "fixed",
        top: "max(12px, env(safe-area-inset-top, 12px))",
        left: "50%",
        transform: "translateX(-50%)",
        width: "calc(100% - 32px)",
        maxWidth: "1280px",
        zIndex: 50,
        transition: "all 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      onMouseLeave={handleMouseLeaveNav}
    >
      {/* Top Floating Pill Bar */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 20px",
          borderRadius: "var(--radius-full)",
          background: scrolled
            ? "linear-gradient(135deg, rgba(255, 255, 255, 0.16) 0%, rgba(18, 25, 42, 0.58) 45%, rgba(10, 14, 26, 0.68) 100%)"
            : "linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, rgba(22, 32, 54, 0.40) 45%, rgba(12, 16, 28, 0.52) 100%)",
          backdropFilter: "blur(32px) saturate(210%) contrast(106%)",
          WebkitBackdropFilter: "blur(32px) saturate(210%) contrast(106%)",
          border: "1px solid rgba(255, 255, 255, 0.22)",
          boxShadow: scrolled
            ? "inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.42), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.35), 0 16px 40px rgba(0, 0, 0, 0.5)"
            : "inset 0 1.5px 1.5px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.25), 0 12px 32px rgba(0, 0, 0, 0.38)",
          zIndex: 52,
        }}
      >
        {/* Top Edge Specular Rim Sheen */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: "15%",
            right: "15%",
            height: "1px",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.85) 50%, transparent 100%)",
            pointerEvents: "none",
            borderRadius: "var(--radius-full)",
          }}
        />

        {/* Club Logo & Brand */}
        <Link
          href="/#uebersicht"
          onClick={() => setActiveFlyout(null)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              background:
                "linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.04) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.22)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <img
              src="/logo-dark.png"
              alt="Eintracht Dachau-Karlsfeld"
              style={{
                width: "36px",
                height: "auto",
                objectFit: "contain",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column" }} className="brand-text">
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: "1.05rem",
                letterSpacing: "0.04em",
                color: "var(--color-text-main)",
                lineHeight: 1.1,
              }}
            >
              EINTRACHT
            </span>
            <span
              style={{
                fontSize: "0.68rem",
                letterSpacing: "0.12em",
                color: "var(--color-text-dim)",
                textTransform: "uppercase",
                fontWeight: 500,
              }}
            >
              Dachau - Karlsfeld
            </span>
          </div>
        </Link>

        {/* Desktop Navigation with Animated Dropdown Flyouts */}
        <nav
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
          className="desktop-nav"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.href;
            const hasCategories = !!item.categories && item.categories.length > 0;
            const isOpen = activeFlyout === item.id;

            return (
              <div
                key={item.id}
                style={{ position: "relative" }}
                onMouseEnter={() => handleMouseEnterNav(item.id, hasCategories)}
              >
                <Link
                  href={item.href}
                  onClick={(e) => {
                    if (hasCategories) {
                      if (!isOpen) {
                        setActiveFlyout(item.id);
                      }
                    }
                  }}
                  style={{
                    color: isActive || isOpen ? "#FFFFFF" : "#CBD5E1",
                    textDecoration: "none",
                    fontSize: "0.82rem",
                    fontWeight: isActive || isOpen ? 600 : 500,
                    padding: "7px 14px",
                    borderRadius: "var(--radius-full)",
                    background: isOpen
                      ? "linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.08) 100%)"
                      : isActive
                      ? "linear-gradient(135deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.04) 100%)"
                      : "transparent",
                    border: isOpen
                      ? "1px solid rgba(255, 255, 255, 0.32)"
                      : isActive
                      ? "1px solid rgba(255, 255, 255, 0.20)"
                      : "1px solid transparent",
                    boxShadow: isOpen
                      ? "inset 0 1px 1px rgba(255, 255, 255, 0.45), 0 4px 14px rgba(0, 0, 0, 0.25)"
                      : isActive
                      ? "inset 0 1px 1px rgba(255, 255, 255, 0.3)"
                      : "none",
                    backdropFilter: isOpen || isActive ? "blur(16px)" : "none",
                    WebkitBackdropFilter: isOpen || isActive ? "blur(16px)" : "none",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                    whiteSpace: "nowrap",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive && !isOpen) {
                      e.currentTarget.style.color = "#FFFFFF";
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.04) 100%)";
                      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.22)";
                      e.currentTarget.style.boxShadow =
                        "inset 0 1px 1px rgba(255, 255, 255, 0.35)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive && !isOpen) {
                      e.currentTarget.style.color = "#CBD5E1";
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.borderColor = "transparent";
                      e.currentTarget.style.boxShadow = "none";
                    }
                  }}
                >
                  <span>{item.label}</span>
                  {hasCategories && (
                    <ChevronDown
                      size={12}
                      style={{
                        transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        opacity: 0.85,
                      }}
                    />
                  )}
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Right Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* Instagram Button */}
          <a
            href="https://www.instagram.com/handballeintracht/"
            target="_blank"
            rel="noopener noreferrer"
            title="Folge uns auf Instagram: @handballeintracht"
            aria-label="Instagram: @handballeintracht"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              color: "#CBD5E1",
              textDecoration: "none",
              transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#FFFFFF";
              e.currentTarget.style.background =
                "linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)";
              e.currentTarget.style.borderColor = "transparent";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "#CBD5E1";
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)";
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
              e.currentTarget.style.transform = "none";
            }}
          >
            <Instagram size={17} />
          </a>

          {/* WhatsApp Community Button */}
          <a
            href="https://chat.whatsapp.com/H3hkraWI6naEsoT6CMxrdh"
            target="_blank"
            rel="noopener noreferrer"
            title="Tritt unserer WhatsApp Community bei"
            aria-label="WhatsApp Community"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              color: "#CBD5E1",
              textDecoration: "none",
              transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#FFFFFF";
              e.currentTarget.style.background =
                "linear-gradient(135deg, #25D366 0%, #128C7E 100%)";
              e.currentTarget.style.borderColor = "transparent";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "#CBD5E1";
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)";
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
              e.currentTarget.style.transform = "none";
            }}
          >
            <WhatsAppIcon size={17} />
          </a>

          <a
            href="/#kontakt"
            onClick={() => setActiveFlyout(null)}
            className="btn-primary header-top-cta"
            style={{
              padding: "9px 20px",
              fontSize: "0.85rem",
              whiteSpace: "nowrap",
            }}
          >
            <span>Mitmachen</span>
            <ArrowUpRight size={15} />
          </a>

          {/* Mobile menu toggle */}
          <button
            onClick={() => {
              if (mobileMenuOpen) {
                setMobileMenuOpen(false);
                setMobileSubmenu(null);
              } else {
                setMobileMenuOpen(true);
                setMobileSubmenu(null);
              }
              setActiveFlyout(null);
            }}
            style={{
              display: "none",
              background: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              color: "var(--color-text-main)",
              cursor: "pointer",
              padding: "0",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
            className="mobile-toggle"
            aria-label="Menü umschalten"
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP ANIMATED GLASSMORPHIC FLYOUT PANEL ("REITER")                      */}
      {/* ========================================================================= */}
      {currentFlyoutItem && currentFlyoutItem.categories && (
        <div
          className="desktop-flyout-panel"
          style={{
            position: "absolute",
            top: "calc(100% + 10px)",
            left: "50%",
            transform: "translateX(-50%)",
            width:
              currentFlyoutItem.id === "teams"
                ? "min(1120px, 94vw)"
                : currentFlyoutItem.id === "verein"
                ? "min(800px, 90vw)"
                : "min(700px, 85vw)",
            background:
              "linear-gradient(145deg, rgba(255, 255, 255, 0.20) 0%, rgba(26, 34, 52, 0.50) 25%, rgba(12, 16, 28, 0.65) 100%)",
            backdropFilter: "blur(54px) saturate(230%) contrast(110%)",
            WebkitBackdropFilter: "blur(54px) saturate(230%) contrast(110%)",
            border: "1px solid rgba(255, 255, 255, 0.28)",
            borderRadius: "28px",
            boxShadow:
              "inset 0 2px 2px 0 rgba(255, 255, 255, 0.52), inset 0 -2px 3px 0 rgba(0, 0, 0, 0.4), 0 35px 85px -10px rgba(0, 0, 0, 0.8), 0 0 45px rgba(72, 156, 216, 0.18), 0 0 55px rgba(244, 63, 94, 0.16)",
            padding: "26px 30px",
            zIndex: 51,
            animation: "flyoutAppear 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            overflow: "hidden",
          }}
          onMouseEnter={() => {
            if (hoverTimeoutRef.current) {
              clearTimeout(hoverTimeoutRef.current);
              hoverTimeoutRef.current = null;
            }
          }}
          onMouseLeave={handleMouseLeaveNav}
        >
          {/* Top Edge Specular Prism Highlight Sheen */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "10%",
              right: "10%",
              height: "1px",
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.8) 50%, transparent 100%)",
              pointerEvents: "none",
            }}
          />

          {/* Header Title inside Flyout */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: "14px",
              marginBottom: "18px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "0.98rem",
                fontWeight: 600,
                color: "#FFFFFF",
                letterSpacing: "0.01em",
              }}
            >
              {currentFlyoutItem.label}
            </span>

            <button
              onClick={() => setActiveFlyout(null)}
              style={{
                background: "transparent",
                border: "none",
                color: "#94A3B8",
                cursor: "pointer",
                padding: "4px 8px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "0.78rem",
                transition: "color 0.18s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#94A3B8")}
            >
              <span>Schließen</span>
              <X size={14} />
            </button>
          </div>

          {/* Clean Columns Grid (No Nested Box Cards) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                currentFlyoutItem.id === "teams"
                  ? `repeat(${Math.max(1, Math.min(4, currentFlyoutItem.categories.length))}, 1fr)`
                  : currentFlyoutItem.id === "verein"
                  ? "repeat(2, 1fr)"
                  : "repeat(2, 1fr)",
              gap: "28px",
            }}
          >
            {currentFlyoutItem.categories.map((cat, cIdx) => (
              <div
                key={cIdx}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#94A3B8",
                    paddingBottom: "6px",
                    borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                    marginBottom: "4px",
                  }}
                >
                  {cat.name}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  {cat.items.map((sub, sIdx) => (
                    <Link
                      key={sIdx}
                      href={sub.href}
                      target={sub.isExternal ? "_blank" : undefined}
                      rel={sub.isExternal ? "noopener noreferrer" : undefined}
                      onClick={() => setActiveFlyout(null)}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                        padding: "8px 10px",
                        borderRadius: "10px",
                        background: "transparent",
                        textDecoration: "none",
                        transition: "background 0.18s ease, transform 0.18s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "rgba(255, 255, 255, 0.07)";
                        e.currentTarget.style.transform = "translateX(2px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.transform = "none";
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                        }}
                      >
                        <span
                          style={{
                            color: "#FFFFFF",
                            fontSize: "0.88rem",
                            fontWeight: 500,
                          }}
                        >
                          {sub.title}
                        </span>
                        {sub.isExternal && (
                          <ExternalLink size={12} style={{ color: "#64748B" }} />
                        )}
                      </div>

                      {sub.subtitle && (
                        <span
                          style={{
                            color: "#94A3B8",
                            fontSize: "0.76rem",
                            lineHeight: 1.3,
                          }}
                        >
                          {sub.subtitle}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Clean Bottom Action Bar (No Colored Button Box) */}
          {currentFlyoutItem.bottomAction && (
            <div
              style={{
                marginTop: "20px",
                paddingTop: "14px",
                borderTop: "1px solid rgba(255, 255, 255, 0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Link
                href={currentFlyoutItem.bottomAction.href}
                onClick={() => setActiveFlyout(null)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#CBD5E1",
                  fontSize: "0.84rem",
                  fontWeight: 500,
                  textDecoration: "none",
                  transition: "color 0.2s ease, gap 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = "#FFFFFF";
                  e.currentTarget.style.gap = "8px";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = "#CBD5E1";
                  e.currentTarget.style.gap = "6px";
                }}
              >
                <span>{currentFlyoutItem.bottomAction.label}</span>
              </Link>

              <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
                Eintracht Dachau-Karlsfeld
              </span>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MOBILE FULLSCREEN DRAWER WITH CLEAN DRILL-DOWN NAVIGATION                  */}
      {/* ========================================================================= */}
      {mobileMenuOpen && (
        <div
          style={{
            position: "relative",
            marginTop: "10px",
            padding: "18px 14px",
            borderRadius: "24px",
            background:
              "linear-gradient(165deg, rgba(255, 255, 255, 0.20) 0%, rgba(24, 32, 52, 0.65) 28%, rgba(10, 14, 24, 0.82) 100%)",
            backdropFilter: "blur(54px) saturate(230%) contrast(110%)",
            WebkitBackdropFilter: "blur(54px) saturate(230%) contrast(110%)",
            border: "1px solid rgba(255, 255, 255, 0.24)",
            boxShadow:
              "inset 0 1.5px 1.5px rgba(255, 255, 255, 0.4), 0 32px 75px rgba(0, 0, 0, 0.85)",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            maxHeight: "calc(100dvh - 90px)",
            overflowY: "auto",
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {/* Top Edge Specular Rim Sheen */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "15%",
              right: "15%",
              height: "1px",
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.85) 50%, transparent 100%)",
              pointerEvents: "none",
            }}
          />

          {/* SUBMENU VIEW (e.g. When "Mannschaften" or "Verein" is tapped) */}
          {mobileSubmenu ? (
            (() => {
              const activeSub = navItems.find((item) => item.id === mobileSubmenu);
              if (!activeSub || !activeSub.categories) return null;

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {/* Back to main menu button */}
                  <button
                    onClick={() => setMobileSubmenu(null)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.14)",
                      borderRadius: "var(--radius-full)",
                      padding: "7px 14px",
                      color: "var(--color-azure-bright)",
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      width: "fit-content",
                    }}
                  >
                    <ChevronLeft size={16} />
                    <span>Zurück</span>
                  </button>

                  {/* Header Title */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingBottom: "8px",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "1.15rem",
                        fontWeight: 700,
                        color: "#FFFFFF",
                      }}
                    >
                      {activeSub.label}
                    </span>
                    {activeSub.href && (
                      <Link
                        href={activeSub.href}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setMobileSubmenu(null);
                        }}
                        style={{
                          fontSize: "0.80rem",
                          color: "#94A3B8",
                          textDecoration: "none",
                        }}
                      >
                        Übersicht ansehen →
                      </Link>
                    )}
                  </div>

                  {/* Categories & Links */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {activeSub.categories.map((cat, cIdx) => (
                      <div key={cIdx} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                        <div
                          style={{
                            fontSize: "0.70rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            color: "#94A3B8",
                            paddingBottom: "2px",
                          }}
                        >
                          {cat.name}
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                          {cat.items.map((sub, sIdx) => (
                            <Link
                              key={sIdx}
                              href={sub.href}
                              target={sub.isExternal ? "_blank" : undefined}
                              rel={sub.isExternal ? "noopener noreferrer" : undefined}
                              onClick={() => {
                                setMobileMenuOpen(false);
                                setMobileSubmenu(null);
                              }}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "2px",
                                padding: "10px 12px",
                                borderRadius: "10px",
                                background: "rgba(255, 255, 255, 0.04)",
                                border: "1px solid rgba(255, 255, 255, 0.06)",
                                textDecoration: "none",
                                color: "#FFFFFF",
                                fontSize: "0.92rem",
                                fontWeight: 500,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                }}
                              >
                                <span>{sub.title}</span>
                                {sub.isExternal && (
                                  <ExternalLink size={13} style={{ color: "#94A3B8" }} />
                                )}
                              </div>
                              {sub.subtitle && (
                                <span style={{ fontSize: "0.74rem", color: "#94A3B8" }}>
                                  {sub.subtitle}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {activeSub.bottomAction && (
                    <Link
                      href={activeSub.bottomAction.href}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMobileSubmenu(null);
                      }}
                      style={{
                        marginTop: "8px",
                        padding: "11px 14px",
                        borderRadius: "12px",
                        background: "rgba(72, 156, 216, 0.12)",
                        border: "1px solid rgba(72, 156, 216, 0.25)",
                        color: "var(--color-azure-bright)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        textDecoration: "none",
                        textAlign: "center",
                      }}
                    >
                      {activeSub.bottomAction.label}
                    </Link>
                  )}
                </div>
              );
            })()
          ) : (
            /* ROOT MENU VIEW (Clean, compact 7 main sections) */
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {navItems.map((item) => {
                const isActive = activeSection === item.href;
                const hasCategories = !!item.categories && item.categories.length > 0;

                if (hasCategories) {
                  return (
                    <button
                      key={item.id}
                      onClick={() => setMobileSubmenu(item.id)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "13px 16px",
                        borderRadius: "14px",
                        background: "rgba(255, 255, 255, 0.04)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        color: "#FFFFFF",
                        fontSize: "1rem",
                        fontWeight: 500,
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "background 0.18s ease",
                      }}
                    >
                      <span>{item.label}</span>
                      <ChevronRight size={17} style={{ color: "#94A3B8" }} />
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileSubmenu(null);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "13px 16px",
                      borderRadius: "14px",
                      background: isActive ? "rgba(255, 255, 255, 0.08)" : "transparent",
                      border: isActive ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid transparent",
                      color: isActive ? "#FFFFFF" : "#E2E8F0",
                      fontSize: "1rem",
                      fontWeight: isActive ? 600 : 500,
                      textDecoration: "none",
                      transition: "background 0.18s ease",
                    }}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "50%",
                          background: "var(--color-azure-bright)",
                          boxShadow: "0 0 8px var(--color-azure-bright)",
                        }}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Social & Probetraining CTA inside mobile drawer */}
          <div
            style={{
              marginTop: "8px",
              paddingTop: "14px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <a
              href="https://www.instagram.com/handballeintracht/"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "12px 16px",
                borderRadius: "var(--radius-sm)",
                background: "rgba(225, 48, 108, 0.15)",
                border: "1px solid rgba(225, 48, 108, 0.35)",
                color: "#FFFFFF",
                fontSize: "0.9rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <Instagram size={17} />
              <span>@handballeintracht auf Instagram</span>
              <ArrowUpRight size={14} />
            </a>

            <a
              href="https://chat.whatsapp.com/H3hkraWI6naEsoT6CMxrdh"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "12px 16px",
                borderRadius: "var(--radius-sm)",
                background: "rgba(37, 211, 102, 0.15)",
                border: "1px solid rgba(37, 211, 102, 0.35)",
                color: "#FFFFFF",
                fontSize: "0.9rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <WhatsAppIcon size={17} />
              <span>WhatsApp Community beitreten</span>
              <ArrowUpRight size={14} />
            </a>

            <a
              href="/#kontakt"
              onClick={() => setMobileMenuOpen(false)}
              className="btn-primary"
              style={{
                width: "100%",
                justifyContent: "center",
                padding: "14px 20px",
                fontSize: "0.95rem",
              }}
            >
              <span>Mitmachen & Probetraining</span>
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes flyoutAppear {
          0% {
            opacity: 0;
            transform: translateX(-50%) translateY(-8px) scale(0.98);
          }
          100% {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
          }
        }

        @media (max-width: 1040px) {
          .desktop-nav {
            display: none !important;
          }
          .desktop-flyout-panel {
            display: none !important;
          }
          .mobile-toggle {
            display: flex !important;
          }
        }
        @media (max-width: 560px) {
          .header-top-cta {
            display: none !important;
          }
        }
        @media (max-width: 360px) {
          .brand-text span:last-child {
            display: none !important;
          }
        }
      `}</style>
    </header>
  );
}
