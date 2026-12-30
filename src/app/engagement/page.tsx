"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  HeartHandshake,
  Clock,
  MapPin,
  CheckCircle2,
  Send,
  X,
  Sparkles,
  ChevronRight,
  Users,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import initialJobs from "@/data/jobs.json";
import { JOB_CATEGORIES, type VolunteerJob } from "@/lib/jobs";

export default function EngagementPage() {
  const [jobs, setJobs] = useState<VolunteerJob[]>(initialJobs as VolunteerJob[]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("Alle");

  // Application Modal State
  const [applyJob, setApplyJob] = useState<{ id: string; title: string } | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    availability: "",
    message: "",
    privacyAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    fetch(`/api/jobs?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.jobs)) {
          setJobs(data.jobs);
        }
      })
      .catch((err) => console.error("Error loading volunteer jobs:", err))
      .finally(() => setLoading(false));
  }, []);

  const openApplyModal = (id: string, title: string) => {
    setApplyJob({ id, title });
    setSubmitError(null);
    setSubmitSuccess(false);
  };

  const closeApplyModal = () => {
    if (submitting) return;
    setApplyJob(null);
    setSubmitError(null);
    if (submitSuccess) {
      setFormData({
        name: "",
        email: "",
        phone: "",
        availability: "",
        message: "",
        privacyAccepted: false,
      });
      setSubmitSuccess(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyJob || submitting) return;
    if (!formData.privacyAccepted) {
      setSubmitError("Bitte bestätige kurz den Datenschutzhinweis.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: applyJob.id,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          availability: formData.availability,
          message: formData.message,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Bewerbung konnte nicht gesendet werden.");
      }
      setSubmitSuccess(true);
    } catch (err: any) {
      setSubmitError(err?.message || "Netzwerkfehler. Bitte versuche es später erneut.");
    } finally {
      setSubmitting(false);
    }
  };

  const filterTabs = ["Alle", ...JOB_CATEGORIES];
  const filteredJobs =
    activeCategory === "Alle"
      ? jobs
      : jobs.filter((j) => j.category === activeCategory);

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", position: "relative", zIndex: 10 }}>
      <Header />

      <main style={{ flex: 1, maxWidth: "1200px", width: "100%", margin: "0 auto", padding: "116px 20px 80px 20px" }}>
        {/* Back Link */}
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "#38BDF8",
            textDecoration: "none",
            fontSize: "0.9rem",
            fontWeight: 600,
            marginBottom: "28px",
          }}
        >
          <ArrowLeft size={16} />
          <span>Zurück zur Startseite</span>
        </Link>

        {/* Hero Header */}
        <div style={{ maxWidth: "760px", marginBottom: "40px" }}>
          <div className="badge-pill badge-azure" style={{ marginBottom: "14px" }}>
            <HeartHandshake size={14} />
            <span>Ehrenamt &amp; Mitmachen</span>
          </div>

          <h1
            style={{
              fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: "-0.025em",
              lineHeight: 1.12,
              marginBottom: "16px",
            }}
          >
            Stellenbörse für <span style={{ color: "#38BDF8" }}>freiwilliges Engagement</span>
          </h1>

          <p style={{ color: "#CBD5E1", fontSize: "clamp(0.98rem, 1.3vw, 1.1rem)", lineHeight: 1.65 }}>
            Unser Verein lebt von Menschen, die anpacken – auf dem Spielfeld, am Kampfgericht, hinter der Kamera oder im Hintergrund. Entdecke offene Aufgaben und bewirb dich direkt online in weniger als 2 Minuten.
          </p>
        </div>

        {/* Category Tabs */}
        <div
          className="apple-segmented-control touch-scroll-x"
          role="tablist"
          style={{
            overflowX: "auto",
            maxWidth: "100%",
            marginBottom: "32px",
          }}
        >
          {filterTabs.map((cat) => {
            const count = cat === "Alle" ? jobs.length : jobs.filter((j) => j.category === cat).length;
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={`apple-segmented-item ${isActive ? "is-active" : ""}`}
                style={{ whiteSpace: "nowrap", flexShrink: 0 }}
              >
                <span>{cat}</span>
                {count > 0 && (
                  <span style={{ opacity: 0.7, fontSize: "0.78rem" }}>({count})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Job Cards Grid */}
        {loading && jobs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#94A3B8" }}>
            Offene Stellen werden geladen...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div
            className="glass-panel"
            style={{
              padding: "40px 24px",
              textAlign: "center",
              color: "#CBD5E1",
              marginBottom: "32px",
            }}
          >
            <p style={{ fontSize: "1rem", marginBottom: "16px" }}>
              In dieser Kategorie sind aktuell keine Stellen ausgeschrieben – wir freuen uns aber jederzeit über eine Initiativbewerbung!
            </p>
            <button
              type="button"
              onClick={() => openApplyModal("initiativ", "Initiativbewerbung (Freiwilliges Engagement)")}
              className="btn-primary"
            >
              <Sparkles size={16} />
              <span>Initiativ bewerben</span>
            </button>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
              gap: "24px",
              marginBottom: "40px",
            }}
          >
            {filteredJobs.map((job) => {
              const isCrimson = job.category === "Trainer & Jugend" || job.category === "Vorstand & Verwaltung";
              const accent = isCrimson ? "#E11D48" : "#38BDF8";
              const badgeClass = isCrimson ? "badge-pill badge-crimson" : "badge-pill badge-azure";

              return (
                <article
                  key={job.id}
                  className="glass-panel"
                  style={{
                    padding: "26px 24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    borderTop: `3px solid ${accent}`,
                    background: "rgba(13, 18, 28, 0.85)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
                      <span className={badgeClass}>{job.category}</span>
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#10B981", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <span className="status-dot" />
                        Offen
                      </span>
                    </div>

                    <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "#FFFFFF", lineHeight: 1.25, marginBottom: "10px" }}>
                      {job.title}
                    </h2>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 16px", fontSize: "0.84rem", color: "#94A3B8", marginBottom: "12px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Clock size={14} color={accent} />
                        {job.commitment}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <MapPin size={14} color={accent} />
                        {job.location}
                      </span>
                    </div>

                    <p style={{ color: "#CBD5E1", fontSize: "0.93rem", lineHeight: 1.6 }}>
                      {job.summary}
                    </p>
                  </div>

                  {job.tasks && job.tasks.length > 0 && (
                    <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#94A3B8", marginBottom: "8px" }}>
                        Deine Aufgaben
                      </div>
                      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.86rem", color: "#E2E8F0" }}>
                        {job.tasks.map((task, i) => (
                          <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px", lineHeight: 1.45 }}>
                            <ChevronRight size={14} color={accent} style={{ flexShrink: 0, marginTop: "3px" }} />
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {job.benefits && job.benefits.length > 0 && (
                    <div>
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#94A3B8", marginBottom: "8px" }}>
                        Was wir bieten
                      </div>
                      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.85rem", color: "#CBD5E1" }}>
                        {job.benefits.map((b, i) => (
                          <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px", lineHeight: 1.45 }}>
                            <CheckCircle2 size={14} color="#10B981" style={{ flexShrink: 0, marginTop: "3px" }} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div style={{ marginTop: "auto", paddingTop: "8px" }}>
                    <button
                      type="button"
                      onClick={() => openApplyModal(job.id, job.title)}
                      className="btn-primary"
                      style={{ width: "100%" }}
                    >
                      <span>Jetzt bewerben</span>
                      <Send size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Initiativbewerbung Banner */}
        <div
          className="glass-panel"
          style={{
            padding: "32px 28px",
            background: "linear-gradient(135deg, rgba(185, 28, 71, 0.16) 0%, rgba(14, 19, 31, 0.9) 55%, rgba(37, 99, 235, 0.16) 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div style={{ maxWidth: "620px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#FFFFFF", fontWeight: 700, fontSize: "1.2rem", marginBottom: "6px" }}>
              <Users size={20} color="#38BDF8" />
              <span>Deine Wunsch-Aufgabe war nicht dabei?</span>
            </div>
            <p style={{ color: "#CBD5E1", fontSize: "0.94rem", lineHeight: 1.6 }}>
              Ob Hallensprecher:in, Kuchenverkauf beim Heimspieltag, Sponsoring-Unterstützung oder Hilfe bei Turnieren – wir finden gemeinsam genau die Aufgabe, die zu deiner Zeit passt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openApplyModal("initiativ", "Initiativbewerbung (Freiwilliges Engagement)")}
            className="btn-secondary"
            style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.22)" }}
          >
            <Sparkles size={16} color="#38BDF8" />
            <span>Initiativ bewerben</span>
          </button>
        </div>
      </main>

      {/* Application Modal */}
      {applyJob && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeApplyModal}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(3, 6, 12, 0.78)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-ios"
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "92dvh",
              overflowY: "auto",
              borderRadius: "18px",
              padding: "26px 22px",
              background: "rgba(13, 18, 28, 0.96)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={closeApplyModal}
              aria-label="Schließen"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)",
                color: "#CBD5E1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>

            <div style={{ paddingRight: "42px", marginBottom: "20px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#38BDF8", marginBottom: "6px" }}>
                Bewerbung · Freiwilliges Engagement
              </div>
              <h2 style={{ fontSize: "1.35rem", fontWeight: 700, color: "#FFFFFF", lineHeight: 1.25 }}>
                {applyJob.title}
              </h2>
            </div>

            {submitSuccess ? (
              <div style={{ textAlign: "center", padding: "24px 10px" }}>
                <CheckCircle2 size={48} color="#10B981" style={{ margin: "0 auto 14px auto" }} />
                <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#FFFFFF", marginBottom: "8px" }}>
                  Vielen Dank für dein Engagement!
                </h3>
                <p style={{ color: "#CBD5E1", fontSize: "0.94rem", lineHeight: 1.6, marginBottom: "24px" }}>
                  Deine Bewerbung ist erfolgreich bei uns eingegangen. Unser Team meldet sich zeitnah bei dir, um alles Weitere ganz unkompliziert zu besprechen.
                </p>
                <button type="button" onClick={closeApplyModal} className="btn-primary">
                  <span>Zurück zur Stellenbörse</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={labelStyle}>Dein Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="z. B. Anna Müller"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "12px" }}>
                  <div>
                    <label style={labelStyle}>E-Mail *</label>
                    <input
                      type="email"
                      required
                      maxLength={254}
                      placeholder="name@beispiel.de"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Telefon (optional)</label>
                    <input
                      type="tel"
                      maxLength={40}
                      placeholder="+49 170 ..."
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Zeitliche Verfügbarkeit (optional)</label>
                  <input
                    type="text"
                    maxLength={140}
                    placeholder="z. B. abends unter der Woche, am Wochenende..."
                    value={formData.availability}
                    onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Kurz über dich &amp; deine Motivation *</label>
                  <textarea
                    required
                    rows={4}
                    maxLength={4000}
                    placeholder="Erzähl uns kurz, wie du dich einbringen möchtest (Erfahrung ist super, aber kein Muss!)."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
                  />
                </div>

                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "0.82rem", color: "#94A3B8", lineHeight: 1.45, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={formData.privacyAccepted}
                    onChange={(e) => setFormData({ ...formData, privacyAccepted: e.target.checked })}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "#38BDF8" }}
                  />
                  <span>
                    Ich bin damit einverstanden, dass meine Angaben zur Bearbeitung meiner Bewerbung gespeichert werden (siehe{" "}
                    <Link href="/datenschutz" target="_blank" style={{ color: "#38BDF8", textDecoration: "underline" }}>
                      Datenschutz
                    </Link>
                    ).
                  </span>
                </label>

                {submitError && (
                  <div style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.35)", color: "#FCA5A5", fontSize: "0.85rem" }}>
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                  style={{ width: "100%", marginTop: "6px", opacity: submitting ? 0.7 : 1 }}
                >
                  <span>{submitting ? "Wird gesendet..." : "Bewerbung absenden"}</span>
                  <Send size={15} />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.78rem",
  fontWeight: 600,
  color: "#CBD5E1",
  marginBottom: "6px",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "8px",
  background: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.14)",
  color: "#FFFFFF",
  fontSize: "0.95rem",
  outline: "none",
};
