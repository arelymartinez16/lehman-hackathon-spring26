"use client";

import React, { useState, useEffect, useRef } from "react";
import { Upload, Calendar, Check, AlertCircle, Edit2, Trash2, Users, Clock, Sparkles, ChevronRight, Plus, X, Loader2, ExternalLink } from "lucide-react";

type Deadline = {
  id: string;
  title: string;
  type: "assignment" | "exam" | "project" | "presentation" | "reading";
  date: string | null;
  time: string | null;
  confidence: number;
  reasoning: string;
  estimatedHours: number;
  isGroup: boolean;
  needsConfirmation?: boolean;
};

const SAMPLE_SYLLABUS = `CS 4400: Introduction to Database Systems
Fall 2026 — Prof. Maya Chen

Course Schedule & Deliverables:

Week 2 (Sept 8): Problem Set 1 due — Relational Algebra basics
Week 4: PS2 due Friday — SQL fundamentals, ~6 hours of work
Midterm Exam: October 15, in class. Covers chapters 1-6.
Group Project Proposal due Oct 22 (teams of 3-4). Pick a real-world dataset.
Problem Set 3 — due sometime in early November (TBD, will announce in class)
Group Project Milestone 1: Nov 12 — schema design + sample queries
Final Project Presentation: December 3rd
Final Project Report: due Dec 10 by 11:59pm
Final Exam: scheduled by registrar, typically mid-December

Late policy: 10% per day, max 3 days late.`;

export default function Home() {
  const [stage, setStage] = useState<"upload" | "parsing" | "review" | "calendar">("upload");
  const [syllabusText, setSyllabusText] = useState("");
  const [courseInfo, setCourseInfo] = useState({ name: "", code: "", instructor: "" });
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [parseError, setParseError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d) => setConnected(d.connected))
      .catch(() => {});
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setSyllabusText(ev.target?.result as string);
    reader.readAsText(file);
  };

  const parseSyllabus = async () => {
    if (!syllabusText.trim()) return;
    setParseError("");
    setStage("parsing");
    try {
      const r = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syllabusText }),
      });
      if (!r.ok) throw new Error("Parse failed");
      const data = await r.json();
      setCourseInfo(data.course || { name: "", code: "", instructor: "" });
      setDeadlines(data.deadlines || []);
      setStage("review");
    } catch {
      setParseError("Couldn't parse the syllabus. Try again or edit the text.");
      setStage("upload");
    }
  };

  const updateDeadline = (id: string, patch: Partial<Deadline>) => {
    setDeadlines((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch, needsConfirmation: false } : d)));
  };

  const deleteDeadline = (id: string) => setDeadlines((ds) => ds.filter((d) => d.id !== id));

  const addDeadline = () => {
    const newId = "d" + Date.now();
    setDeadlines((ds) => [
      ...ds,
      {
        id: newId,
        title: "New deadline",
        type: "assignment",
        date: new Date().toISOString().slice(0, 10),
        time: "23:59",
        confidence: 1.0,
        reasoning: "Manually added",
        estimatedHours: 2,
        isGroup: false,
      },
    ]);
    setEditingId(newId);
  };

  const syncToCalendar = async () => {
    if (!connected) {
      window.location.href = "/api/auth/google";
      return;
    }
    setSyncing(true);
    try {
      const r = await fetch("/api/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deadlines: deadlines.filter((d) => d.date),
          courseName: courseInfo.code || courseInfo.name,
        }),
      });
      const data = await r.json();
      setSyncResult(data);
      setStage("calendar");
    } catch (err) {
      alert("Sync failed. Check the console.");
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  const confirmedCount = deadlines.filter((d) => !d.needsConfirmation).length;
  const needsConfirmCount = deadlines.filter((d) => d.needsConfirmation).length;

  const typeColors: Record<string, { bg: string; accent: string; label: string }> = {
    assignment: { bg: "var(--c-paper-2)", accent: "var(--c-ink)", label: "ASSIGNMENT" },
    exam: { bg: "var(--c-rust-tint)", accent: "var(--c-rust)", label: "EXAM" },
    project: { bg: "var(--c-moss-tint)", accent: "var(--c-moss)", label: "PROJECT" },
    presentation: { bg: "var(--c-gold-tint)", accent: "var(--c-gold)", label: "PRESENTATION" },
    reading: { bg: "var(--c-paper-2)", accent: "var(--c-muted)", label: "READING" },
  };

  const formatDate = (d: string | null) => {
    if (!d) return "TBD";
    const dt = new Date(d + "T12:00:00");
    return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  return (
    <div style={{ minHeight: "100vh" }}>
      <header className="border-b" style={{ borderColor: "var(--c-line)" }}>
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-sm flex items-center justify-center" style={{ backgroundColor: "var(--c-ink)" }}>
              <Calendar size={18} style={{ color: "var(--c-paper)" }} />
            </div>
            <div>
              <div className="font-display text-2xl font-medium leading-none tracking-tight">
                Syllabus<span style={{ color: "var(--c-rust)" }}>Sync</span>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest mt-1" style={{ color: "var(--c-muted)" }}>
                SYLLABI → CALENDAR · v0.1
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="font-mono text-xs" style={{ color: connected ? "var(--c-moss)" : "var(--c-muted)" }}>
              {connected ? "● connected" : "not connected"}
            </span>
            {!connected && (
              <a href="/api/auth/google" className="px-4 py-2 rounded-sm font-medium text-sm" style={{ backgroundColor: "var(--c-ink)", color: "var(--c-paper)" }}>
                Connect Google
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {stage === "upload" && (
          <div className="slide-up">
            <div className="grid md:grid-cols-12 gap-8 mb-10">
              <div className="md:col-span-7">
                <div className="font-mono text-xs uppercase tracking-[0.2em] mb-4" style={{ color: "var(--c-rust)" }}>—— Step One</div>
                <h1 className="font-display text-6xl md:text-7xl font-medium leading-[0.95] tracking-tight mb-6">
                  Drop a syllabus.<br />
                  <em style={{ fontStyle: "italic", color: "var(--c-rust)" }}>Get a semester</em><br />
                  on the calendar.
                </h1>
                <p className="text-lg max-w-md leading-relaxed" style={{ color: "var(--c-muted)" }}>
                  Paste or upload your syllabus. We'll find every deadline, flag what's uncertain, and push it to Google Calendar with smart reminders sized to the work.
                </p>
              </div>
              <div className="md:col-span-5 flex items-end">
                <div className="font-mono text-xs space-y-2 w-full" style={{ color: "var(--c-muted)" }}>
                  <div className="flex justify-between"><span>01</span><span>Extract deadlines with confidence scores</span></div>
                  <div className="flex justify-between"><span>02</span><span>Confirm low-confidence items</span></div>
                  <div className="flex justify-between"><span>03</span><span>Generate reminders sized to workload</span></div>
                  <div className="flex justify-between"><span>04</span><span>Sync to Google Calendar</span></div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded-sm p-6" style={{ borderColor: "var(--c-line)", backgroundColor: "var(--c-paper-2)" }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--c-muted)" }}>Paste text</div>
                  <button onClick={() => setSyllabusText(SAMPLE_SYLLABUS)} className="font-mono text-xs underline underline-offset-4" style={{ color: "var(--c-rust)" }}>
                    use sample
                  </button>
                </div>
                <textarea
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  placeholder="Paste your syllabus here..."
                  className="w-full h-56 bg-transparent border-0 resize-none focus:outline-none text-sm leading-relaxed"
                />
              </div>
              <div className="flex flex-col gap-4">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed rounded-sm p-8 flex flex-col items-center justify-center gap-3 hover:bg-black/[0.02] transition-colors flex-1"
                  style={{ borderColor: "var(--c-line)" }}
                >
                  <Upload size={24} style={{ color: "var(--c-muted)" }} />
                  <div className="text-sm font-medium">Upload .txt or .md file</div>
                  <input ref={fileInputRef} type="file" accept=".txt,.md" onChange={handleFileUpload} className="hidden" />
                </button>
                <button
                  onClick={parseSyllabus}
                  disabled={!syllabusText.trim()}
                  className="px-6 py-4 rounded-sm font-medium flex items-center justify-center gap-2 disabled:opacity-30"
                  style={{ backgroundColor: "var(--c-rust)", color: "var(--c-paper)" }}
                >
                  <Sparkles size={16} /> Extract deadlines <ChevronRight size={16} />
                </button>
                {parseError && <div className="text-sm" style={{ color: "var(--c-rust)" }}>{parseError}</div>}
              </div>
            </div>
          </div>
        )}

        {stage === "parsing" && (
          <div className="flex flex-col items-center justify-center py-32 slide-up">
            <Loader2 size={32} className="animate-spin mb-6" style={{ color: "var(--c-rust)" }} />
            <div className="font-display text-3xl mb-2">Reading the syllabus…</div>
            <div className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--c-muted)" }}>finding deadlines · scoring confidence</div>
          </div>
        )}

        {stage === "review" && (
          <div className="slide-up">
            <div className="flex items-end justify-between mb-8 pb-6 border-b" style={{ borderColor: "var(--c-line)" }}>
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.2em] mb-2" style={{ color: "var(--c-rust)" }}>—— Step Two · Review</div>
                <h2 className="font-display text-5xl font-medium tracking-tight">{courseInfo.name || "Your course"}</h2>
                <div className="font-mono text-sm mt-2" style={{ color: "var(--c-muted)" }}>
                  {courseInfo.code} {courseInfo.instructor && `· ${courseInfo.instructor}`}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-5xl font-medium leading-none">{deadlines.length}</div>
                <div className="font-mono text-xs uppercase tracking-widest mt-2" style={{ color: "var(--c-muted)" }}>deadlines found</div>
                {needsConfirmCount > 0 && (
                  <div className="font-mono text-xs mt-1" style={{ color: "var(--c-rust)" }}>{needsConfirmCount} need confirmation</div>
                )}
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                {deadlines.map((d) => {
                  const colors = typeColors[d.type] || typeColors.assignment;
                  const isEditing = editingId === d.id;
                  return (
                    <div
                      key={d.id}
                      className={`border rounded-sm p-5 transition-all ${d.needsConfirmation ? "pulse-ring" : ""}`}
                      style={{
                        borderColor: d.needsConfirmation ? "var(--c-rust)" : "var(--c-line)",
                        backgroundColor: colors.bg,
                      }}
                    >
                      {!isEditing ? (
                        <div>
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-1 flex-wrap">
                                <span className="font-mono text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm" style={{ backgroundColor: colors.accent, color: "var(--c-paper)" }}>
                                  {colors.label}
                                </span>
                                {d.isGroup && (
                                  <span className="font-mono text-[10px] uppercase tracking-widest flex items-center gap-1" style={{ color: "var(--c-moss)" }}>
                                    <Users size={10} /> group
                                  </span>
                                )}
                                <ConfidenceBadge confidence={d.confidence} />
                              </div>
                              <div className="font-display text-2xl font-medium leading-tight">{d.title}</div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono text-sm font-medium">{formatDate(d.date)}</div>
                              <div className="font-mono text-xs" style={{ color: "var(--c-muted)" }}>{d.time || "—"}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-xs font-mono" style={{ color: "var(--c-muted)" }}>
                            <span className="flex items-center gap-1.5"><Clock size={11} /> ~{d.estimatedHours}h work</span>
                            <span className="flex-1 truncate italic">{d.reasoning}</span>
                          </div>

                          {d.needsConfirmation && (
                            <div className="mt-3 pt-3 border-t flex items-center justify-between" style={{ borderColor: "rgba(0,0,0,0.1)" }}>
                              <div className="text-xs flex items-center gap-2" style={{ color: "var(--c-rust)" }}>
                                <AlertCircle size={14} /> Needs your confirmation
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => updateDeadline(d.id, {})} className="font-mono text-xs px-3 py-1 rounded-sm" style={{ backgroundColor: "var(--c-ink)", color: "var(--c-paper)" }}>
                                  Looks right
                                </button>
                                <button onClick={() => setEditingId(d.id)} className="font-mono text-xs px-3 py-1 rounded-sm border" style={{ borderColor: "var(--c-ink)" }}>
                                  Edit
                                </button>
                              </div>
                            </div>
                          )}

                          {!d.needsConfirmation && (
                            <div className="mt-3 pt-3 border-t flex items-center gap-3" style={{ borderColor: "rgba(0,0,0,0.08)" }}>
                              <button onClick={() => setEditingId(d.id)} className="text-xs flex items-center gap-1 hover:underline" style={{ color: "var(--c-muted)" }}>
                                <Edit2 size={11} /> edit
                              </button>
                              <button onClick={() => deleteDeadline(d.id)} className="text-xs flex items-center gap-1 hover:underline" style={{ color: "var(--c-muted)" }}>
                                <Trash2 size={11} /> remove
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <DeadlineEditor
                          deadline={d}
                          onSave={(patch) => { updateDeadline(d.id, patch); setEditingId(null); }}
                          onCancel={() => setEditingId(null)}
                        />
                      )}
                    </div>
                  );
                })}

                <button onClick={addDeadline} className="w-full border-2 border-dashed rounded-sm p-4 flex items-center justify-center gap-2 hover:bg-black/[0.02]" style={{ borderColor: "var(--c-line)", color: "var(--c-muted)" }}>
                  <Plus size={14} /> <span className="text-sm">Add deadline manually</span>
                </button>
              </div>

              <div className="space-y-6">
                <div className="border rounded-sm p-5" style={{ borderColor: "var(--c-line)" }}>
                  <div className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: "var(--c-muted)" }}>Summary</div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span>Confirmed</span><span className="font-mono">{confirmedCount}</span></div>
                    <div className="flex justify-between"><span>Need confirmation</span><span className="font-mono" style={{ color: "var(--c-rust)" }}>{needsConfirmCount}</span></div>
                    <div className="flex justify-between"><span>Group items</span><span className="font-mono">{deadlines.filter((d) => d.isGroup).length}</span></div>
                    <div className="flex justify-between"><span>Total est. work</span><span className="font-mono">{deadlines.reduce((s, d) => s + (d.estimatedHours || 0), 0)}h</span></div>
                  </div>
                </div>

                <button
                  onClick={syncToCalendar}
                  disabled={needsConfirmCount > 0 || syncing}
                  className="w-full px-6 py-4 rounded-sm font-medium flex items-center justify-center gap-2 disabled:opacity-30"
                  style={{ backgroundColor: "var(--c-ink)", color: "var(--c-paper)" }}
                >
                  {syncing ? <Loader2 size={16} className="animate-spin" /> : <Calendar size={16} />}
                  {connected ? "Sync to Google Calendar" : "Connect Google to sync"}
                </button>
                {needsConfirmCount > 0 && (
                  <div className="text-xs text-center -mt-3" style={{ color: "var(--c-muted)" }}>
                    Confirm {needsConfirmCount} item{needsConfirmCount > 1 ? "s" : ""} first
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {stage === "calendar" && syncResult && (
          <div className="slide-up text-center py-20 max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ backgroundColor: "var(--c-moss)" }}>
              <Check size={32} style={{ color: "var(--c-paper)" }} />
            </div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] mb-3" style={{ color: "var(--c-moss)" }}>—— Synced</div>
            <h2 className="font-display text-5xl font-medium tracking-tight mb-4">
              {syncResult.created?.length || 0} events on your calendar.
            </h2>
            {syncResult.errors?.length > 0 && (
              <p className="text-sm mb-4" style={{ color: "var(--c-rust)" }}>
                {syncResult.errors.length} failed — check console
              </p>
            )}

            <div className="text-left border rounded-sm p-6 mb-8" style={{ borderColor: "var(--c-line)", backgroundColor: "var(--c-paper-2)" }}>
              <div className="font-mono text-xs uppercase tracking-widest mb-4" style={{ color: "var(--c-muted)" }}>Created events</div>
              <div className="space-y-2 text-sm">
                {syncResult.created?.map((e: any) => (
                  <a key={e.id} href={e.htmlLink} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between border-b pb-2 hover:opacity-70" style={{ borderColor: "var(--c-line)" }}>
                    <div className="flex items-center gap-2">
                      <Check size={12} style={{ color: "var(--c-moss)" }} />
                      <span>{e.title}</span>
                    </div>
                    <ExternalLink size={12} style={{ color: "var(--c-muted)" }} />
                  </a>
                ))}
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <button onClick={() => setStage("review")} className="px-5 py-2 rounded-sm border text-sm" style={{ borderColor: "var(--c-ink)" }}>
                Back to review
              </button>
              <button onClick={() => { setStage("upload"); setSyllabusText(""); setDeadlines([]); setSyncResult(null); }} className="px-5 py-2 rounded-sm text-sm" style={{ backgroundColor: "var(--c-ink)", color: "var(--c-paper)" }}>
                Add another syllabus
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round((confidence || 0) * 100);
  let color = "var(--c-moss)";
  let label = "high";
  if (pct < 60) { color = "var(--c-rust)"; label = "low"; }
  else if (pct < 80) { color = "var(--c-gold)"; label = "med"; }
  return (
    <span className="font-mono text-[10px] uppercase tracking-widest flex items-center gap-1" style={{ color }}>
      <span className="w-1 h-1 rounded-full" style={{ backgroundColor: color }} />
      {pct}% {label}
    </span>
  );
}

function DeadlineEditor({ deadline, onSave, onCancel }: { deadline: Deadline; onSave: (d: Deadline) => void; onCancel: () => void }) {
  const [d, setD] = useState(deadline);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--c-muted)" }}>Edit</div>
        <button onClick={onCancel}><X size={14} /></button>
      </div>
      <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} className="w-full font-display text-xl bg-transparent border-b focus:outline-none pb-1" style={{ borderColor: "var(--c-line)" }} />
      <div className="grid grid-cols-2 gap-3 text-sm">
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-widest block mb-1" style={{ color: "var(--c-muted)" }}>Date</span>
          <input type="date" value={d.date || ""} onChange={(e) => setD({ ...d, date: e.target.value })} className="w-full bg-transparent border-b py-1 focus:outline-none" style={{ borderColor: "var(--c-line)" }} />
        </label>
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-widest block mb-1" style={{ color: "var(--c-muted)" }}>Time</span>
          <input type="time" value={d.time || ""} onChange={(e) => setD({ ...d, time: e.target.value })} className="w-full bg-transparent border-b py-1 focus:outline-none" style={{ borderColor: "var(--c-line)" }} />
        </label>
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-widest block mb-1" style={{ color: "var(--c-muted)" }}>Type</span>
          <select value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as any })} className="w-full bg-transparent border-b py-1 focus:outline-none" style={{ borderColor: "var(--c-line)" }}>
            <option value="assignment">assignment</option>
            <option value="exam">exam</option>
            <option value="project">project</option>
            <option value="presentation">presentation</option>
            <option value="reading">reading</option>
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-widest block mb-1" style={{ color: "var(--c-muted)" }}>Est. hours</span>
          <input type="number" value={d.estimatedHours || 0} onChange={(e) => setD({ ...d, estimatedHours: parseFloat(e.target.value) })} className="w-full bg-transparent border-b py-1 focus:outline-none" style={{ borderColor: "var(--c-line)" }} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={d.isGroup} onChange={(e) => setD({ ...d, isGroup: e.target.checked })} />
        <span>Group project</span>
      </label>
      <div className="flex gap-2 pt-2">
        <button onClick={() => onSave(d)} className="px-4 py-1.5 text-xs font-mono uppercase tracking-widest rounded-sm" style={{ backgroundColor: "var(--c-ink)", color: "var(--c-paper)" }}>Save</button>
        <button onClick={onCancel} className="px-4 py-1.5 text-xs font-mono uppercase tracking-widest rounded-sm border" style={{ borderColor: "var(--c-ink)" }}>Cancel</button>
      </div>
    </div>
  );
}
