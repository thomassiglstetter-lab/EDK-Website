"use client";

import React, { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import HeroCrest3D from "./HeroCrest3D";
import initialHeroStats from "@/data/hero-stats.json";
import { safeHref } from "@/lib/security";

interface HeroStatItem {
  id: string;
  value: string;
  label: string;
  accent: "crimson" | "white" | "azure" | "gold" | "emerald";
  link?: string;
}

export default function HeroContent() {
  const { ref: heroRef, isRevealed } = useScrollReveal({ threshold: 0.15, rootMargin: "0px" });
  const [stats, setStats] = useState<HeroStatItem[]>(initialHeroStats as HeroStatItem[]);

  useEffect(() => {
    fetch("/api/hero-stats", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setStats(data);
        }
      })
      .catch((err) => {
        console.warn("Could not load dynamic hero stats:", err);
      });
  }, []);

  const handleScrollToNews = (e: React.MouseEvent) => {
    e.preventDefault();
    const newsEl = document.getElementById("news");
    if (newsEl) {
      newsEl.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: window.innerHeight, behavior: "smooth" });
    }
  };

  return (
    <div
      ref={heroRef}
      className="reveal-container hero-wrapper"
      style={{
        position: "relative",
        zIndex: 10,
        maxWidth: "1320px",
        margin: "0 auto",
        width: "100%",
        padding: "110px 28px 100px 28px",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      {/* Balanced 2-Column Hero Stage: Editorial Content Left, Heroic 3D Crest Right */}
      <div className="hero-stage-grid">
        {/* Left Column: Editorial Text & High-Contrast Stats */}
        <div
          className={`reveal-3d-header ${isRevealed ? "is-revealed" : ""}`}
          style={{
            maxWidth: "640px",
            background:
              "radial-gradient(ellipse at 15% 50%, rgba(7, 9, 13, 0.88) 0%, rgba(7, 9, 13, 0.45) 60%, transparent 80%)",
            padding: "16px 24px 20px 0",
            borderRadius: "24px",
            zIndex: 2,
          }}
        >
          {/* Hero Title - Confident editorial sports typography without neon halos */}
          <h1
            style={{
              fontSize: "clamp(2.8rem, 5.2vw, 4.8rem)",
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              marginBottom: "20px",
              color: "#FFFFFF",
              textShadow: "0 2px 16px rgba(0, 0, 0, 0.75)",
            }}
          >
            Gemeinschaft. <br />
            Leidenschaft. <br />
            <span>Eintracht.</span>
          </h1>

          {/* Subtitle with High Contrast & Readability */}
          <p
            style={{
              fontSize: "clamp(1.05rem, 1.3vw, 1.2rem)",
              lineHeight: 1.6,
              color: "#CBD5E1",
              marginBottom: "32px",
              fontWeight: 400,
              maxWidth: "540px",
              textShadow: "0 1px 8px rgba(0, 0, 0, 0.7)",
            }}
          >
            Die Spielgemeinschaft aus TSV Dachau 1865 und TSV Eintracht Karlsfeld.
            Spitzenhandball, leidenschaftliche Nachwuchsförderung und echter
            Zusammenhalt im Münchner Norden.
          </p>

          {/* Stats Strip - Refined Apple-grade tiles with dignified accent marks */}
          <div
            className="hero-stats-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "12px",
              maxWidth: "520px",
              pointerEvents: "auto",
            }}
          >
            {stats.map((stat, idx) => {
              const accentColor =
                stat.accent === "crimson"
                  ? "var(--color-crimson)"
                  : stat.accent === "azure"
                  ? "var(--color-azure-bright)"
                  : stat.accent === "gold"
                  ? "#F59E0B"
                  : stat.accent === "emerald"
                  ? "#10B981"
                  : "rgba(255, 255, 255, 0.5)";

              const cardContent = (
                <>
                  <div
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "1.75rem",
                      fontWeight: 700,
                      color: "#FFFFFF",
                      lineHeight: 1,
                      marginBottom: "6px",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {stat.value}
                  </div>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "#94A3B8",
                      fontWeight: 500,
                      lineHeight: 1.25,
                    }}
                  >
                    {stat.label}
                  </div>
                </>
              );

              const cardStyle: React.CSSProperties = {
                padding: "16px 18px",
                borderRadius: "14px",
                background: "rgba(14, 19, 31, 0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderLeft: `2.5px solid ${accentColor}`,
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
                transitionDelay: `${(idx + 1) * 0.05}s`,
                display: "block",
                textDecoration: "none",
                cursor: stat.link ? "pointer" : "default",
                transition: "all 0.2s var(--transition-smooth)",
              };

              if (stat.link && safeHref(stat.link, "") !== "") {
                return (
                  <a
                    key={stat.id || idx}
                    href={safeHref(stat.link, "#")}
                    className={`reveal-3d-card ${isRevealed ? "is-revealed" : ""}`}
                    style={cardStyle}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.16)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "none";
                      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)";
                    }}
                  >
                    {cardContent}
                  </a>
                );
              }

              return (
                <div
                  key={stat.id || idx}
                  className={`reveal-3d-card ${isRevealed ? "is-revealed" : ""}`}
                  style={cardStyle}
                >
                  {cardContent}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Heroic 3D Club Crest Stage (Eye-Catcher, Perfectly Centered) */}
        <div
          className={`hero-crest-stage ${isRevealed ? "is-revealed" : ""}`}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            minHeight: "480px",
            position: "relative",
            pointerEvents: "auto",
            zIndex: 5,
          }}
        >
          <HeroCrest3D />
        </div>
      </div>

      {/* Apple-Style Minimal Scroll Cue */}
      <a
        href="#news"
        onClick={handleScrollToNews}
        className={`apple-scroll-cue ${isRevealed ? "is-revealed" : ""}`}
        style={{
          position: "absolute",
          bottom: "32px",
          left: "50%",
          transform: isRevealed ? "translateX(-50%) translateY(0)" : "translateX(-50%) translateY(16px)",
          opacity: isRevealed ? 1 : 0,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 18px",
          borderRadius: "var(--radius-full)",
          background: "rgba(255, 255, 255, 0.06)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          color: "#94A3B8",
          fontSize: "0.8rem",
          fontWeight: 500,
          textDecoration: "none",
          pointerEvents: "auto",
          cursor: "pointer",
          zIndex: 20,
          transition: "all 0.25s var(--transition-smooth)",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.25)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = "#FFFFFF";
          e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
          e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.18)";
          e.currentTarget.style.transform = "translateX(-50%) translateY(-2px)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = "#94A3B8";
          e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)";
          e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
          e.currentTarget.style.transform = "translateX(-50%) translateY(0)";
        }}
        aria-label="Nach unten scrollen zu News"
      >
        <span>Aktuelles entdecken</span>
        <ChevronDown size={14} />
      </a>

      <style jsx>{`
        .hero-stage-grid {
          display: grid;
          grid-template-columns: 1.12fr 0.88fr;
          gap: 40px;
          align-items: center;
          width: 100%;
          margin-top: 10px;
        }

        .hero-crest-stage {
          opacity: 0;
          transform: scale(0.94) translateY(24px);
          transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                      transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .hero-crest-stage.is-revealed {
          opacity: 1;
          transform: scale(1) translateY(0);
        }

        .apple-scroll-cue:hover {
          transform: translateX(-50%) translateY(-3px) !important;
        }

        .apple-mouse-pill {
          position: relative;
          width: 24px;
          height: 40px;
          border-radius: 9999px;
          border: 1.5px solid rgba(255, 255, 255, 0.3);
          background: rgba(10, 14, 20, 0.65);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4),
            inset 0 1px 2px rgba(255, 255, 255, 0.15);
          display: flex;
          justify-content: center;
          transition: border-color 0.3s ease, box-shadow 0.3s ease;
        }

        .apple-scroll-cue:hover .apple-mouse-pill {
          border-color: var(--color-azure-bright);
          box-shadow: 0 6px 24px rgba(72, 156, 216, 0.35),
            inset 0 1px 4px rgba(255, 255, 255, 0.3);
        }

        .apple-wheel-dot {
          position: absolute;
          top: 6px;
          width: 4px;
          height: 7px;
          border-radius: 3px;
          background: #ffffff;
          box-shadow: 0 0 8px rgba(72, 156, 216, 0.9),
            0 0 2px rgba(255, 255, 255, 1);
          animation: appleScrollWheel 2.2s cubic-bezier(0.65, 0, 0.35, 1)
            infinite;
        }

        .apple-chevron {
          animation: appleChevronPulse 2.2s ease-in-out infinite;
        }

        @keyframes appleScrollWheel {
          0% {
            opacity: 0;
            transform: translateY(0) scaleY(0.6);
          }
          20% {
            opacity: 1;
            transform: translateY(3px) scaleY(1);
          }
          65% {
            opacity: 1;
            transform: translateY(16px) scaleY(1);
          }
          95%,
          100% {
            opacity: 0;
            transform: translateY(22px) scaleY(0.5);
          }
        }

        @keyframes appleChevronPulse {
          0%,
          100% {
            opacity: 0.4;
            transform: translateY(0);
          }
          50% {
            opacity: 1;
            transform: translateY(3px);
            color: var(--color-azure-bright);
          }
        }

        @media (max-width: 1024px) {
          .apple-scroll-cue {
            display: none !important;
          }
          .hero-stage-grid {
            grid-template-columns: 1fr;
            gap: 28px;
            text-align: center;
          }
          .hero-stage-grid > div:first-child {
            margin: 0 auto;
            padding-right: 0;
          }
          .hero-stage-grid h1 {
            text-align: center;
          }
          .hero-stage-grid p {
            margin-left: auto;
            margin-right: auto;
          }
          .hero-stage-grid > div:first-child > div:nth-child(3) {
            justify-content: center;
          }
          .hero-stage-grid > div:first-child > div:nth-child(4) {
            margin: 0 auto;
          }
          .hero-crest-stage {
            min-height: 380px;
            order: -1;
          }
        }

        @media (max-height: 820px) {
          .apple-scroll-cue {
            display: none !important;
          }
        }

        @media (max-width: 640px) {
          .hero-wrapper {
            padding: 86px 16px 36px 16px !important;
            min-height: 100dvh !important;
            justify-content: flex-start !important;
          }
          .hero-stage-grid {
            gap: 16px !important;
          }
          .hero-stage-grid > div:first-child {
            padding: 8px 0 12px 0 !important;
            background: radial-gradient(ellipse at 50% 45%, rgba(7, 9, 13, 0.85) 0%, rgba(7, 9, 13, 0.35) 65%, transparent 100%) !important;
          }
          .hero-stage-grid h1 {
            font-size: clamp(2.15rem, 9.5vw, 3rem) !important;
            margin-bottom: 14px !important;
          }
          .hero-stage-grid p {
            font-size: 0.96rem !important;
            line-height: 1.55 !important;
            margin-bottom: 22px !important;
          }
          .hero-crest-stage {
            min-height: 250px !important;
            max-height: none !important;
            width: 100% !important;
            display: flex !important;
            justify-content: center !important;
          }
        }

        @media (max-width: 520px) {
          :global(.hero-stats-grid) {
            gap: 8px !important;
            max-width: 100% !important;
          }
          :global(.hero-stats-grid > a),
          :global(.hero-stats-grid > div) {
            padding: 12px 8px !important;
          }
        }

        @media (max-width: 390px) {
          :global(.hero-stats-grid) {
            gap: 6px !important;
          }
          :global(.hero-stats-grid > a),
          :global(.hero-stats-grid > div) {
            padding: 10px 6px !important;
          }
        }
      `}</style>
    </div>
  );
}
