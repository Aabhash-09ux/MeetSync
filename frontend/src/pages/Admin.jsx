import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, Users, Video, Crown, MessageSquare, ChevronRight, ArrowLeft } from "lucide-react";
import { api } from "../lib/api.js";
import Navbar from "../components/Navbar.jsx";
import Card from "../components/Card.jsx";
import Skeleton from "../components/Skeleton.jsx";
import Footer from "../components/Footer.jsx";

function NotAuthorized() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Card className="fade-up" style={{ maxWidth: 420, textAlign: "center" }}>
        <div style={{
          width: 52, height: 52, borderRadius: 16, background: "var(--danger-soft)", color: "var(--danger)",
          display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
        }}>
          <ShieldAlert size={24} />
        </div>
        <h3 style={{ marginBottom: 8 }}>Admin access required</h3>
        <p className="text-muted text-sm" style={{ marginBottom: 20 }}>
          Your account isn't on the admin allowlist. Ask whoever runs this
          deployment to add your email to <code>ADMIN_EMAILS</code> in the backend's <code>.env</code>.
        </p>
        <Link to="/dashboard" className="btn btn-primary btn-pill"><ArrowLeft size={15} /> Back to dashboard</Link>
      </Card>
    </div>
  );
}

export default function Admin() {
  const [me, setMe] = useState(null);
  const [meLoaded, setMeLoaded] = useState(false);
  const [users, setUsers] = useState(null);
  const [meetings, setMeetings] = useState(null);
  const [tab, setTab] = useState("meetings");
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [updatingPlanFor, setUpdatingPlanFor] = useState(null); // user id currently being changed

  useEffect(() => {
    api.get("/api/users/me").then((res) => setMe(res.data)).catch(() => {}).finally(() => setMeLoaded(true));
  }, []);

  useEffect(() => {
    if (!me?.user?.is_admin) return;
    api.get("/api/admin/users").then((res) => setUsers(res.data.users)).catch((err) => setError(err.response?.data?.error || "Failed to load users"));
    api.get("/api/admin/meetings").then((res) => setMeetings(res.data.meetings)).catch((err) => setError(err.response?.data?.error || "Failed to load meetings"));
  }, [me]);

  async function openDetail(code) {
    setSelected(code);
    setDetail(null);
    const res = await api.get(`/api/admin/meetings/${encodeURIComponent(code)}/detail`);
    setDetail(res.data);
  }

  async function changePlan(userId, plan) {
    setUpdatingPlanFor(userId);
    setError("");
    try {
      const res = await api.patch(`/api/admin/users/${userId}/plan`, { plan });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, plan: res.data.user.plan } : u)));
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update plan");
    } finally {
      setUpdatingPlanFor(null);
    }
  }

  if (!meLoaded) {
    return (
      <div style={{ minHeight: "100vh" }}>
        <Navbar />
        <div className="container" style={{ padding: "60px 0" }}>
          <Skeleton height={24} width={220} style={{ marginBottom: 20 }} />
          <Skeleton height={200} />
        </div>
      </div>
    );
  }

  if (!me?.user?.is_admin) return <NotAuthorized />;

  return (
    <div style={{ minHeight: "100vh" }}>
      <Navbar plan={me.user.plan} isAdmin />

      <div className="container" style={{ padding: "40px 0 60px" }}>
        <div className="fade-up" style={{ marginBottom: 28 }}>
          <div className="row gap-2" style={{ marginBottom: 6 }}>
            <ShieldAlert size={20} className="text-indigo" />
            <h1 style={{ fontSize: 28 }}>Admin panel</h1>
          </div>
          <p className="text-muted">Every user and every meeting on this deployment — visible to admins only.</p>
        </div>

        {error && <div className="alert alert-danger" style={{ marginBottom: 20 }}>{error}</div>}

        <div className="row gap-2" style={{ marginBottom: 24 }}>
          <button
            className={`btn btn-pill btn-sm ${tab === "meetings" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("meetings")}
          >
            <Video size={14} /> All meetings {meetings ? `(${meetings.length})` : ""}
          </button>
          <button
            className={`btn btn-pill btn-sm ${tab === "users" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("users")}
          >
            <Users size={14} /> All users {users ? `(${users.length})` : ""}
          </button>
        </div>

        {tab === "meetings" && (
          <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 1fr" : "1fr", gap: 20 }} className="admin-grid">
            <div className="stack gap-3">
              {meetings === null && (
                <>
                  <Card><Skeleton height={16} width="50%" style={{ marginBottom: 10 }} /><Skeleton height={12} width="30%" /></Card>
                  <Card><Skeleton height={16} width="45%" style={{ marginBottom: 10 }} /><Skeleton height={12} width="30%" /></Card>
                </>
              )}
              {meetings?.length === 0 && <Card><p className="text-muted text-sm">No meetings on this deployment yet.</p></Card>}
              {meetings?.map((m) => (
                <button
                  key={m.id}
                  onClick={() => openDetail(m.meeting_code)}
                  className="card card-hover fade-up"
                  style={{ textAlign: "left", width: "100%", display: "block", borderColor: selected === m.meeting_code ? "var(--primary)" : undefined }}
                >
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                    <strong style={{ fontSize: 14.5 }}>{m.title}</strong>
                    <span className={`badge ${m.status === "live" ? "badge-success" : "badge-free"}`}>{m.status}</span>
                  </div>
                  <div className="text-muted text-sm" style={{ marginBottom: 10 }}>
                    Host: {m.host_first_name || m.host_email} · {new Date(m.created_at).toLocaleDateString()}
                  </div>
                  <div className="row gap-3 text-sm text-muted">
                    <span className="row gap-2"><Users size={13} /> {m.participant_count}</span>
                    <span className="row gap-2"><MessageSquare size={13} /> {m.chat_count}</span>
                    <code style={{ marginLeft: "auto" }}>{m.meeting_code}</code>
                    <ChevronRight size={14} />
                  </div>
                </button>
              ))}
            </div>

            {selected && (
              <Card className="fade-up">
                <h3 style={{ marginBottom: 16 }}>Meeting detail</h3>
                {!detail ? (
                  <Skeleton height={120} />
                ) : (
                  <>
                    <div style={{ marginBottom: 20 }}>
                      <div className="text-muted text-sm" style={{ fontWeight: 600, marginBottom: 10, textTransform: "uppercase", fontSize: 11 }}>Participants</div>
                      <div className="stack gap-3">
                        {detail.participants.map((p) => (
                          <div key={p.id} className="row gap-2 text-sm">
                            <span style={{ fontWeight: 600 }}>{p.display_name}</span>
                            {p.role === "host" && <span className="badge badge-host"><Crown size={10} /> Host</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted text-sm" style={{ fontWeight: 600, marginBottom: 10, textTransform: "uppercase", fontSize: 11 }}>Chat</div>
                      <div className="stack gap-3" style={{ maxHeight: 260, overflowY: "auto" }}>
                        {detail.chat.length === 0 && <p className="text-muted text-sm">No messages.</p>}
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
        )}

        {tab === "users" && (
          <Card>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "var(--text-secondary)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: "10px 12px" }}>Email</th>
                    <th style={{ padding: "10px 12px" }}>Name</th>
                    <th style={{ padding: "10px 12px" }}>Plan</th>
                    <th style={{ padding: "10px 12px" }}>Hosted</th>
                    <th style={{ padding: "10px 12px" }}>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users === null && (
                    <tr><td colSpan={5} style={{ padding: 16 }}><Skeleton height={16} /></td></tr>
                  )}
                  {users?.map((u) => (
                    <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px" }}>
                        {u.email} {u.is_admin && <span className="badge badge-premium" style={{ marginLeft: 6 }}>Admin</span>}
                      </td>
                      <td style={{ padding: "10px 12px" }}>{[u.first_name, u.last_name].filter(Boolean).join(" ") || "—"}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <div className="row gap-2">
                          <span className={`badge ${u.plan === "premium" ? "badge-premium" : "badge-free"}`}>{u.plan}</span>
                          <select
                            value={u.plan}
                            disabled={updatingPlanFor === u.id}
                            onChange={(e) => changePlan(u.id, e.target.value)}
                            aria-label={`Change plan for ${u.email}`}
                            style={{
                              background: "var(--surface-container-low)", border: "1px solid var(--border)",
                              borderRadius: 8, color: "var(--text)", fontSize: 12.5, padding: "4px 8px",
                              opacity: updatingPlanFor === u.id ? 0.5 : 1,
                            }}
                          >
                            <option value="free">Set free</option>
                            <option value="premium">Set premium</option>
                          </select>
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px" }}>{u.meetings_hosted}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Footer />

      <style>{`
        @media (max-width: 860px) {
          .admin-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
