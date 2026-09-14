import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import {
  Plus, Keyboard, ArrowRight, Shield, CheckCircle2, Link as LinkIcon,
  Video as VideoIcon, Clock, Users, CalendarDays, Check, History as HistoryIcon, Sparkles,
} from "lucide-react";
import { api } from "../lib/api.js";
import Navbar from "../components/Navbar.jsx";
import Card from "../components/Card.jsx";
import { Alert } from "../components/Alert.jsx";
import Skeleton from "../components/Skeleton.jsx";
import Footer from "../components/Footer.jsx";

/** Ticks every second so the dashboard shows a genuinely live clock. */
function useLiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function tzAbbrev(date) {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(date)
      .find((p) => p.type === "timeZoneName")?.value || "";
  } catch { return ""; }
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useUser();
  const now = useLiveClock();

  const [title, setTitle] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [me, setMe] = useState(null);
  const [meetings, setMeetings] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get("/api/users/me").then((res) => setMe(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    api.get("/api/meetings/history").then((res) => setMeetings(res.data.meetings)).catch(() => {});
  }, [created]);

  // Everything here comes straight from the meeting history endpoint —
  // didn't want to hardcode numbers that don't match what's actually stored.
  const stats = useMemo(() => {
    if (!meetings) return null;
    const hosted = meetings.filter((m) => m.was_host);
    const today = new Date().toDateString();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    const meetingsToday = hosted.filter((m) => new Date(m.created_at).toDateString() === today).length;
    const meetingsThisMonth = hosted.filter((m) => {
      const d = new Date(m.created_at);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    }).length;

    const totalSeconds = hosted.reduce((sum, m) => {
      if (!m.started_at || !m.ended_at) return sum;
      return sum + (new Date(m.ended_at) - new Date(m.started_at)) / 1000;
    }, 0);
    const totalHours = totalSeconds / 3600;

    const totalParticipants = hosted.reduce((sum, m) => sum + (m.participant_count || 0), 0);

    return {
      totalHosted: hosted.length,
      meetingsToday,
      meetingsThisMonth,
      hoursInCalls: totalHours,
      totalParticipants,
      recent: meetings.slice(0, 3),
    };
  }, [meetings, now]);

  async function handleCreate() {
    setError("");
    setCreating(true);
    try {
      const res = await api.post("/api/meetings", { title });
      setCreated(res.data.meeting);
    } catch (err) {
      setError(err.response?.data?.error || "Could not create meeting");
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    setError("");
    const code = joinCode.trim();
    if (!code) return;
    try {
      await api.get(`/api/meetings/${encodeURIComponent(code)}`);
      navigate(`/meeting/${encodeURIComponent(code)}`);
    } catch (err) {
      setError(err.response?.data?.error || "Meeting not found");
    }
  }

  function copyShareLink(code) {
    navigator.clipboard.writeText(`${window.location.origin}/meeting/${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const firstName = user?.firstName || user?.fullName?.split(" ")[0] || "there";
  const email = user?.primaryEmailAddress?.emailAddress;
  const dailyLimit = me?.limits?.maxActiveMeetingsPerDay;
  const isPremium = me?.user?.plan === "premium";
  const dailyPct = dailyLimit ? Math.min(100, ((stats?.meetingsToday || 0) / dailyLimit) * 100) : 100;

  return (
    <div style={{ minHeight: "100vh" }}>
      <Navbar plan={me?.user?.plan} greeting={firstName} isAdmin={me?.user?.is_admin} />

      <div className="container" style={{ padding: "40px 0 60px" }}>
        {error && <div style={{ marginBottom: 24 }}><Alert title="Something went wrong">{error}</Alert></div>}

        <div className="dashboard-hero" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.9fr", gap: 28, alignItems: "stretch" }}>
          {/* Left: hero + actions */}
          <div className="fade-up stack" style={{ justifyContent: "center", gap: 22 }}>
            <div className="eyebrow-pill" style={{ width: "fit-content" }}>
              <Shield size={14} /> Secure peer-to-peer encryption
            </div>

            <div>
              <h1 style={{ marginBottom: 2 }}>High quality video calls.</h1>
              <h1 className="text-indigo">Built for everyone.</h1>
            </div>

            <p className="text-muted" style={{ fontSize: 16, maxWidth: 460 }}>
              Crystal clear audio, low-latency calling, and end-to-end encrypted
              media with zero downloads required.
            </p>

            {!created ? (
              <div className="dashboard-actions row gap-3" style={{ flexWrap: "wrap" }}>
                <button className="btn btn-primary btn-pill btn-lg" onClick={handleCreate} disabled={creating}>
                  <Plus size={18} /> {creating ? "Creating…" : "New Meeting"}
                </button>

                <form onSubmit={handleJoin} className="row" style={{ flex: 1, minWidth: 280 }}>
                  <div className="row input input-pill" style={{ gap: 10, paddingRight: 6 }}>
                    <Keyboard size={16} className="text-subtle" />
                    <input
                      aria-label="Meeting code"
                      placeholder="Enter a code or link"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      style={{ border: "none", outline: "none", background: "transparent", flex: 1, fontSize: 14, color: "var(--text)" }}
                    />
                    <button type="submit" className="btn btn-blue btn-pill btn-sm">
                      Join <ArrowRight size={14} />
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <Card className="fade-up" style={{ maxWidth: 420 }}>
                <div className="row gap-2" style={{ color: "var(--success)", fontWeight: 600, fontSize: 14, marginBottom: 14 }}>
                  <Check size={16} /> Meeting created
                </div>
                <div className="label">Meeting ID</div>
                <div style={{
                  background: "var(--surface-container-low)", border: "1px solid var(--border)", borderRadius: 10,
                  padding: "12px 14px", fontSize: 17, fontWeight: 700, letterSpacing: "0.02em", marginBottom: 16,
                }}>
                  {created.meeting_code}
                </div>
                <div className="row gap-3" style={{ flexWrap: "wrap" }}>
                  <button className="btn btn-secondary btn-pill" onClick={() => copyShareLink(created.meeting_code)}>
                    <LinkIcon size={15} /> {copied ? "Copied" : "Copy link"}
                  </button>
                  <button className="btn btn-primary btn-pill" onClick={() => navigate(`/meeting/${created.meeting_code}`)}>
                    Join now <ArrowRight size={15} />
                  </button>
                  <button className="btn btn-secondary btn-pill btn-sm" onClick={() => setCreated(null)}>New</button>
                </div>
              </Card>
            )}

            <div className="row gap-4 text-sm text-muted" style={{ flexWrap: "wrap" }}>
              <span className="row gap-2"><CheckCircle2 size={15} color="var(--success)" /> No credit card required</span>
              <span className="row gap-2"><CheckCircle2 size={15} color="var(--success)" /> Unlimited 1-on-1 calls</span>
            </div>

            <div>
              <label className="label" style={{ display: "inline" }}>Optional meeting title:</label>{" "}
              <input
                className="input"
                style={{ display: "inline-block", width: 220, marginLeft: 8, padding: "6px 12px", fontSize: 13 }}
                placeholder="e.g. Weekly sync"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          {/* Right: live status card */}
          <Card className="fade-up card-glass" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
            <div>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <span className="text-sm text-muted" style={{ fontWeight: 600 }}>Hi, {firstName}</span>
                {isPremium && (
                  <span className="badge badge-premium"><Sparkles size={11} /> Premium</span>
                )}
              </div>
              <div className="font-mono" style={{ fontSize: 44, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, color: "var(--text)" }}>
                {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} <span style={{ fontSize: 18, color: "var(--text-muted)" }}>{tzAbbrev(now)}</span>
              </div>
              <p className="text-sm text-muted" style={{ marginTop: 6 }}>
                {now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" })}
              </p>
            </div>

            <div className="row gap-2" style={{
              background: "var(--surface-container-lowest)", border: "1px solid var(--border)", borderRadius: 12,
              padding: "12px 14px",
            }}>
              <span className="text-subtle" style={{ display: "flex" }}>@</span>
              <span className="text-sm text-muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Logged in as: <span style={{ color: "var(--text)", fontWeight: 500 }}>{email || "…"}</span>
              </span>
            </div>

            <div style={{
              background: "var(--surface-container-lowest)", border: "1px solid var(--border)", borderRadius: 12, padding: 14,
            }}>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                <span className="text-sm text-muted">Meetings today</span>
                {stats === null ? (
                  <Skeleton width={80} height={12} />
                ) : (
                  <span className="text-sm" style={{ color: "var(--text)", fontWeight: 600 }}>
                    {stats.meetingsToday} created ({dailyLimit ? `max ${dailyLimit}` : "Unlimited"})
                  </span>
                )}
              </div>
              <div style={{ width: "100%", height: 8, borderRadius: 999, background: "var(--surface-container-high)", overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 999, width: `${dailyPct}%`,
                  background: "linear-gradient(90deg, var(--primary), var(--secondary))",
                }} />
              </div>
            </div>

            <div className="row" style={{ justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <span className="row gap-2 text-sm text-muted">
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
                Peer mesh ready
              </span>
            </div>
          </Card>
        </div>

        {/* Real usage stats */}
        <div className="stats-grid fade-up" style={{ marginTop: 44, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
          {[
            { icon: VideoIcon, color: "var(--primary)", value: stats?.totalHosted, label: "Total Meetings Hosted" },
            { icon: Clock, color: "var(--secondary)", value: stats ? `${stats.hoursInCalls.toFixed(1)}h` : undefined, label: "Hours in Calls" },
            { icon: Users, color: "#8b5cf6", value: stats?.totalParticipants, label: "Participants Hosted" },
            { icon: CalendarDays, color: "#38bdf8", value: stats?.meetingsThisMonth, label: "This Month" },
          ].map(({ icon: Icon, color, value, label }) => (
            <Card key={label} hover className="card-hover row gap-3">
              <div style={{
                width: 48, height: 48, borderRadius: 12, background: color,
                display: "flex", alignItems: "center", justifyContent: "center", color: "white", flexShrink: 0,
              }}>
                <Icon size={22} />
              </div>
              <div>
                {value === undefined ? (
                  <Skeleton width={40} height={22} style={{ marginBottom: 4 }} />
                ) : (
                  <div style={{ fontSize: 26, fontWeight: 700 }}>{value}</div>
                )}
                <div className="text-muted text-sm">{label}</div>
              </div>
            </Card>
          ))}
        </div>

        {/* Recent sessions preview (real data) */}
        {stats && stats.recent.length > 0 && (
          <div className="fade-up" style={{ marginTop: 44 }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
              <h2 className="row gap-2" style={{ fontSize: 22 }}>
                <HistoryIcon size={20} className="text-indigo" /> Recent sessions
              </h2>
              <Link to="/history" className="text-sm row gap-2" style={{ color: "var(--secondary)", fontWeight: 600 }}>
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="stack gap-3">
              {stats.recent.map((m) => (
                <Card key={m.id} hover className="row" style={{ justifyContent: "space-between", padding: "16px 20px", flexWrap: "wrap", gap: 10 }}>
                  <div className="row gap-3">
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, background: "var(--primary-soft)",
                      color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}>
                      <VideoIcon size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{m.title}</div>
                      <div className="text-muted text-sm">
                        {new Date(m.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {m.participant_count} participants
                      </div>
                    </div>
                  </div>
                  {m.status === "live" ? (
                    <span className="badge badge-success">Active</span>
                  ) : (
                    <span className="badge badge-free">Ended</span>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Features strip — only real capabilities */}
        <Card className="fade-up" style={{ marginTop: 44 }}>
          <div className="features-strip" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 24 }}>
            <div className="row gap-3" style={{ alignItems: "flex-start" }}>
              <span style={{ fontSize: 26 }}>🖊️</span>
              <div>
                <h4 style={{ fontSize: 14.5, fontWeight: 600 }}>Whiteboard</h4>
                <p className="text-muted text-sm" style={{ marginTop: 2 }}>Draw together in real time during a call</p>
              </div>
            </div>
            <div className="row gap-3" style={{ alignItems: "flex-start" }}>
              <span style={{ fontSize: 26 }}>📺</span>
              <div>
                <h4 style={{ fontSize: 14.5, fontWeight: 600 }}>Screen Cast</h4>
                <p className="text-muted text-sm" style={{ marginTop: 2 }}>Share your screen straight from the call</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Footer />

      <style>{`
        @media (max-width: 900px) {
          .dashboard-hero { grid-template-columns: 1fr !important; }
          .stats-grid { grid-template-columns: 1fr 1fr !important; }
          .features-strip { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
