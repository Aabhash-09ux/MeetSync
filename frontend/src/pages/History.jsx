import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History as HistoryIcon, ChevronRight, Users, Crown, Plus, MessageSquare, Video } from "lucide-react";
import { api } from "../lib/api.js";
import Navbar from "../components/Navbar.jsx";
import Card from "../components/Card.jsx";
import Skeleton from "../components/Skeleton.jsx";
import { EmptyState } from "../components/Alert.jsx";
import Footer from "../components/Footer.jsx";

function statusBadge(status) {
  if (status === "live") return <span className="badge badge-success">Active</span>;
  if (status === "ended") return <span className="badge badge-free">Ended</span>;
  return <span className="badge badge-free">Scheduled</span>;
}

export default function History() {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [me, setMe] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/users/me").then((res) => setMe(res.data)).catch(() => {});
    api.get("/api/meetings/history").then((res) => setMeetings(res.data.meetings)).finally(() => setLoading(false));
  }, []);

  async function openDetail(code) {
    setSelected(code);
    setDetail(null);
    const res = await api.get(`/api/meetings/${encodeURIComponent(code)}/detail`);
    setDetail(res.data);
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <Navbar plan={me?.user?.plan} isAdmin={me?.user?.is_admin} />

      <div className="container" style={{ padding: "40px 0 60px" }}>
        <div className="fade-up" style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 32 }}>Meeting sessions.</h1>
          <p className="text-muted" style={{ marginTop: 8 }}>
            Review your past and active meeting history, participant logs, and chat transcripts.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 1.25fr" : "1fr", gap: 24 }} className="history-grid">
          <div className="stack gap-3">
            {loading && (
              <>
                <Card><Skeleton height={14} width="60%" style={{ marginBottom: 10 }} /><Skeleton height={12} width="40%" /></Card>
                <Card><Skeleton height={14} width="50%" style={{ marginBottom: 10 }} /><Skeleton height={12} width="35%" /></Card>
              </>
            )}

            {!loading && meetings.length === 0 && (
              <Card>
                <EmptyState
                  icon={HistoryIcon}
                  title="No meetings yet"
                  description="Your previous meetings will appear here."
                  action={<button className="btn btn-primary btn-pill btn-sm" onClick={() => navigate("/dashboard")}><Plus size={15} /> Start a meeting</button>}
                />
              </Card>
            )}

            {meetings.map((m) => (
              <button
                key={m.id}
                onClick={() => openDetail(m.meeting_code)}
                className="card card-hover fade-up"
                style={{
                  textAlign: "left", cursor: "pointer", width: "100%", display: "block",
                  borderColor: selected === m.meeting_code ? "var(--primary)" : undefined,
                }}
              >
                <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
                  <div className="row gap-3">
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, background: "var(--primary-soft)",
                      color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}>
                      <Video size={18} />
                    </div>
                    <strong style={{ fontSize: 15 }}>{m.title}</strong>
                  </div>
                  <div className="row gap-2">
                    {m.was_host && <span className="badge badge-host"><Crown size={11} /> Host</span>}
                    {statusBadge(m.status)}
                  </div>
                </div>
                <div className="row gap-3 text-muted text-sm" style={{ marginBottom: 12 }}>
                  <span>{new Date(m.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                  <span className="row gap-2"><Users size={13} /> {m.participant_count}</span>
                  <span className="row gap-2"><MessageSquare size={13} /> {m.chat_count ?? 0}</span>
                </div>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <code className="text-sm text-subtle">{m.meeting_code}</code>
                  <ChevronRight size={16} className="text-muted" />
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <Card className="fade-up">
              <h3 style={{ marginBottom: 18 }}>Meeting details</h3>
              {!detail ? (
                <div className="stack gap-3">
                  <Skeleton height={14} width="40%" />
                  <Skeleton height={40} />
                  <Skeleton height={14} width="50%" />
                  <Skeleton height={80} />
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 22 }}>
                    <div className="text-muted text-sm" style={{ fontWeight: 600, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.04em", fontSize: 11.5 }}>
                      Participants
                    </div>
                    <div className="stack gap-3">
                      {detail.participants.map((p) => (
                        <div key={p.id} className="row" style={{ justifyContent: "space-between" }}>
                          <div className="row gap-2">
                            <span style={{
                              width: 28, height: 28, borderRadius: "50%", background: "var(--primary)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 12, fontWeight: 700, color: "white", flexShrink: 0,
                            }}>
                              {p.display_name?.[0]?.toUpperCase()}
                            </span>
                            <span style={{ fontSize: 13.5 }}>{p.display_name}</span>
                            {p.role === "host" && <span className="badge badge-host">Host</span>}
                          </div>
                          <span className="text-muted text-sm">
                            {p.left_at ? `Joined ${new Date(p.joined_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Joined"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-muted text-sm" style={{ fontWeight: 600, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.04em", fontSize: 11.5 }}>
                      Chat transcript
                    </div>
                    <div className="stack gap-3" style={{ maxHeight: 320, overflowY: "auto" }}>
                      {detail.chat.length === 0 && <p className="text-muted text-sm">No messages were sent.</p>}
                      {detail.chat.map((c) => (
                        <div key={c.id} style={{ fontSize: 13 }}>
                          <strong>{c.display_name}:</strong> <span className="text-muted">{c.body}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>

      <Footer />

      <style>{`
        @media (max-width: 860px) {
          .history-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
