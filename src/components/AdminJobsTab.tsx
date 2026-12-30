"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Save,
  HeartHandshake,
  Mail,
  Phone,
  Clock,
  MapPin,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import {
  JOB_CATEGORIES,
  type ApplicationStatus,
  type JobApplication,
  type JobCategory,
  type JobStatus,
  type VolunteerJob,
} from "@/lib/jobs";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
}

const EMPTY_FORM = {
  title: "",
  category: "Trainer & Jugend" as JobCategory,
  commitment: "ca. 2–4 Std. / Woche",
  location: "Dachau & Karlsfeld",
  summary: "",
  tasksText: "",
  benefitsText: "",
  contactEmail: "kontakt@handballeintracht.de",
  status: "open" as JobStatus,
};

export default function AdminJobsTab({ showToast }: Props) {
  const [subTab, setSubTab] = useState<"jobs" | "applications">("jobs");
  const [jobs, setJobs] = useState<VolunteerJob[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<VolunteerJob | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/jobs", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data?.jobs)) setJobs(data.jobs);
      if (Array.isArray(data?.applications)) setApplications(data.applications);
    } catch {
      showToast("Fehler beim Laden der Stellenbörse.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingJob(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (job: VolunteerJob) => {
    setEditingJob(job);
    setForm({
      title: job.title,
      category: job.category,
      commitment: job.commitment,
      location: job.location,
      summary: job.summary,
      tasksText: (job.tasks || []).join("\n"),
      benefitsText: (job.benefits || []).join("\n"),
      contactEmail: job.contactEmail || "",
      status: job.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      showToast("Bitte Titel und Kurzbeschreibung ausfüllen.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...(editingJob ? { id: editingJob.id } : {}),
        title: form.title.trim(),
        category: form.category,
        commitment: form.commitment.trim(),
        location: form.location.trim(),
        summary: form.summary.trim(),
        tasks: form.tasksText,
        benefits: form.benefitsText,
        contactEmail: form.contactEmail.trim(),
        status: form.status,
      };
      const res = await fetch("/api/jobs", {
        method: editingJob ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Speichern fehlgeschlagen");
      showToast(editingJob ? "Stelle aktualisiert!" : "Neue Stelle veröffentlicht!");
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err?.message || "Fehler beim Speichern.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJob = async (job: VolunteerJob) => {
    if (!confirm(`Stelle "${job.title}" wirklich löschen?`)) return;
    try {
      const res = await fetch(`/api/jobs?id=${encodeURIComponent(job.id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Löschen fehlgeschlagen");
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      showToast("Stelle gelöscht.");
    } catch {
      showToast("Fehler beim Löschen der Stelle.", "error");
    }
  };

  const handleStatusChange = async (app: JobApplication, status: ApplicationStatus) => {
    try {
      const res = await fetch("/api/jobs/apply", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: app.id, status, read: true }),
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.applications)) {
        setApplications(json.applications);
        showToast("Status aktualisiert.");
      }
    } catch {
      showToast("Status konnte nicht aktualisiert werden.", "error");
    }
  };

  const handleDeleteApp = async (app: JobApplication) => {
    if (!confirm(`Bewerbung von "${app.name}" wirklich löschen?`)) return;
    try {
      const res = await fetch(`/api/jobs/apply?id=${encodeURIComponent(app.id)}`, { method: "DELETE" });
      const json = await res.json();
      if (res.ok && Array.isArray(json.applications)) {
        setApplications(json.applications);
        showToast("Bewerbung gelöscht.");
      }
    } catch {
      showToast("Bewerbung konnte nicht gelöscht werden.", "error");
    }
  };

  const unreadApps = applications.filter((a) => !a.read || a.status === "neu").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Header Bar */}
      <div
        className="glass-panel"
        style={{
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.35rem", fontWeight: 700, color: "#FFFFFF", display: "flex", alignItems: "center", gap: "10px" }}>
            <HeartHandshake size={20} color="#38BDF8" />
            <span>Stellenbörse – Freiwilliges Engagement</span>
          </h2>
          <p style={{ color: "#94A3B8", fontSize: "0.88rem", marginTop: "4px" }}>
            Offene Ehrenamts-Profile verwalten und eingehende Bewerbungen bearbeiten.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <a
            href="/engagement"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ padding: "9px 16px", fontSize: "0.86rem" }}
          >
            <span>Live ansehen</span>
            <ExternalLink size={14} />
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary"
            style={{ padding: "9px 18px", fontSize: "0.86rem" }}
          >
            <Plus size={16} />
            <span>Neue Stelle</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="apple-segmented-control" style={{ alignSelf: "flex-start" }}>
        <button
          type="button"
          onClick={() => setSubTab("jobs")}
          className={`apple-segmented-item ${subTab === "jobs" ? "is-active" : ""}`}
        >
          <span>Stellenprofile ({jobs.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("applications")}
          className={`apple-segmented-item ${subTab === "applications" ? "is-active" : ""}`}
        >
          <span>Bewerbungen ({applications.length})</span>
          {unreadApps > 0 && (
            <span style={{ background: "#E11D48", color: "#fff", fontSize: "0.7rem", fontWeight: 700, padding: "1px 7px", borderRadius: "999px" }}>
              {unreadApps}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8" }}>Wird geladen...</div>
      ) : subTab === "jobs" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: "18px" }}>
          {jobs.length === 0 ? (
            <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "#94A3B8" }}>
              Noch keine Stellen angelegt. Klicke oben auf „Neue Stelle“.
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="glass-panel"
                style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span className="badge-pill badge-azure">{job.category}</span>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      padding: "3px 9px",
                      borderRadius: "999px",
                      background:
                        job.status === "open"
                          ? "rgba(16,185,129,0.18)"
                          : job.status === "paused"
                          ? "rgba(245,158,11,0.18)"
                          : "rgba(148,163,184,0.18)",
                      color:
                        job.status === "open"
                          ? "#34D399"
                          : job.status === "paused"
                          ? "#FBBF24"
                          : "#CBD5E1",
                    }}
                  >
                    {job.status === "open" ? "Offen" : job.status === "paused" ? "Pausiert" : "Besetzt"}
                  </span>
                </div>

                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>{job.title}</h3>
                <p style={{ fontSize: "0.86rem", color: "#CBD5E1", lineHeight: 1.5 }}>{job.summary}</p>
                <div style={{ display: "flex", gap: "14px", fontSize: "0.8rem", color: "#94A3B8", flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <Clock size={13} /> {job.commitment}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <MapPin size={13} /> {job.location}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "8px" }}>
                  <button type="button" onClick={() => openEdit(job)} className="btn-secondary" style={{ flex: 1, padding: "8px 12px", fontSize: "0.82rem" }}>
                    <Edit3 size={14} /> Bearbeiten
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "999px",
                      border: "1px solid rgba(239,68,68,0.35)",
                      background: "rgba(239,68,68,0.12)",
                      color: "#FCA5A5",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                    }}
                    title="Löschen"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {applications.length === 0 ? (
            <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "#94A3B8" }}>
              Noch keine Bewerbungen eingegangen.
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app.id}
                className="glass-panel"
                style={{
                  padding: "20px",
                  borderLeft: `3px solid ${app.status === "neu" ? "#E11D48" : app.status === "erledigt" ? "#10B981" : "#38BDF8"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "10px" }}>
                  <div>
                    <div style={{ fontSize: "0.75rem", color: "#38BDF8", fontWeight: 600, marginBottom: "4px" }}>
                      {app.jobTitle}
                    </div>
                    <h3 style={{ fontSize: "1.08rem", fontWeight: 700, color: "#FFFFFF" }}>{app.name}</h3>
                    <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", fontSize: "0.82rem", color: "#94A3B8", marginTop: "4px" }}>
                      <a href={`mailto:${app.email}`} style={{ color: "#38BDF8", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Mail size={13} /> {app.email}
                      </a>
                      {app.phone && (
                        <a href={`tel:${app.phone}`} style={{ color: "#CBD5E1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                          <Phone size={13} /> {app.phone}
                        </a>
                      )}
                      {app.availability && <span>Zeit: {app.availability}</span>}
                      <span>{new Date(app.createdAt).toLocaleString("de-DE")}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <select
                      value={app.status}
                      onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: "8px",
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#FFFFFF",
                        fontSize: "0.82rem",
                      }}
                    >
                      <option value="neu" style={{ background: "#0E131F" }}>Neu</option>
                      <option value="kontaktiert" style={{ background: "#0E131F" }}>Kontaktiert</option>
                      <option value="eingeladen" style={{ background: "#0E131F" }}>Eingeladen</option>
                      <option value="erledigt" style={{ background: "#0E131F" }}>Erledigt</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteApp(app)}
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border: "1px solid rgba(239,68,68,0.35)",
                        background: "rgba(239,68,68,0.12)",
                        color: "#FCA5A5",
                        cursor: "pointer",
                      }}
                      title="Löschen"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ padding: "12px 14px", borderRadius: "8px", background: "rgba(255,255,255,0.03)", color: "#E2E8F0", fontSize: "0.9rem", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                  {app.message}
                </div>

                {app.mailSent && (
                  <div style={{ marginTop: "8px", fontSize: "0.75rem", color: "#34D399", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <CheckCircle2 size={12} /> Per E-Mail benachrichtigt
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          onClick={() => !saving && setModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(3, 6, 12, 0.78)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="glass-ios"
            style={{
              width: "100%",
              maxWidth: "620px",
              maxHeight: "92dvh",
              overflowY: "auto",
              borderRadius: "16px",
              padding: "24px",
              background: "rgba(13, 18, 28, 0.98)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#FFFFFF" }}>
                {editingJob ? "Stellenprofil bearbeiten" : "Neue Ehrenamts-Stelle erstellen"}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer" }}>
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={labelStyle}>Titel *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="z. B. Hallensprecher:in für Heimspieltage"
                style={inputStyle}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Kategorie</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as JobCategory })}
                  style={inputStyle}
                >
                  {JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c} style={{ background: "#0E131F" }}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as JobStatus })}
                  style={inputStyle}
                >
                  <option value="open" style={{ background: "#0E131F" }}>Offen (sichtbar)</option>
                  <option value="paused" style={{ background: "#0E131F" }}>Pausiert (versteckt)</option>
                  <option value="filled" style={{ background: "#0E131F" }}>Besetzt (versteckt)</option>
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Zeitaufwand</label>
                <input
                  type="text"
                  value={form.commitment}
                  onChange={(e) => setForm({ ...form, commitment: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Ort</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Ansprechpartner-E-Mail (intern für Benachrichtigung)</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Kurzbeschreibung *</label>
              <textarea
                required
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Aufgaben (eine pro Zeile)</label>
              <textarea
                rows={3}
                value={form.tasksText}
                onChange={(e) => setForm({ ...form, tasksText: e.target.value })}
                placeholder={"Aufgabe 1\nAufgabe 2"}
                style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Was wir bieten (eine Zeile pro Punkt)</label>
              <textarea
                rows={3}
                value={form.benefitsText}
                onChange={(e) => setForm({ ...form, benefitsText: e.target.value })}
                placeholder={"Einarbeitung im Team\nFlexible Zeiten"}
                style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Abbrechen
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                <Save size={15} />
                <span>{saving ? "Speichert..." : "Speichern"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "#CBD5E1",
  marginBottom: "5px",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "8px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.14)",
  color: "#FFFFFF",
  fontSize: "0.9rem",
  outline: "none",
};
