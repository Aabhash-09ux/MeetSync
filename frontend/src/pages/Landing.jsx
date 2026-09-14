import { Link } from "react-router-dom";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { Video, MessageCircle, Link as LinkIcon, ArrowRight, Mic, PhoneOff, ShieldCheck } from "lucide-react";
import Card from "../components/Card.jsx";
import Footer from "../components/Footer.jsx";

const FEATURES = [
  {
    icon: Video,
    title: "HD Video & Audio",
    description: "Peer-to-peer video and audio, encrypted end-to-end via WebRTC.",
  },
  {
    icon: MessageCircle,
    title: "Live Chat",
    description: "Send messages during meetings and keep conversations available in meeting history.",
  },
  {
    icon: LinkIcon,
    title: "Simple Meeting IDs",
    description: "Create a room and share one simple meeting code with everyone.",
  },
];

export default function Landing() {
  return (
    <div style={{ minHeight: "100vh" }}>
      <div className="navbar" style={{ background: "transparent", backdropFilter: "none" }}>
        <div className="container navbar-inner">
          <div className="logo">
            <span className="logo-mark"><Video size={16} strokeWidth={2.5} /></span>
            MeetSync
          </div>
          <div className="row gap-3">
            <SignedOut>
              <Link to="/sign-in" className="btn btn-secondary btn-pill btn-sm">Sign in</Link>
              <Link to="/sign-up" className="btn btn-primary btn-pill btn-sm">Get started</Link>
            </SignedOut>
            <SignedIn>
              <Link to="/dashboard" className="btn btn-primary btn-pill btn-sm">Dashboard</Link>
              <UserButton />
            </SignedIn>
          </div>
        </div>
      </div>

      {/* Hero */}
      <div className="container" style={{ position: "relative", paddingTop: 88, paddingBottom: 40, textAlign: "center" }}>
        <div className="eyebrow-pill fade-up" style={{ margin: "0 auto 22px" }}>
          <ShieldCheck size={15} /> Secure peer-to-peer encryption
        </div>
        <h1 className="fade-up" style={{ maxWidth: 720, margin: "0 auto 18px" }}>
          High quality video calls.<br />
          <span className="text-indigo">Built for everyone.</span>
        </h1>
        <p className="text-muted fade-up" style={{ fontSize: 17, maxWidth: 540, margin: "0 auto 32px" }}>
          Start a meeting in seconds, invite your team with a simple meeting ID,
          and communicate with real-time video, audio, and chat.
        </p>
        <div className="row gap-3 fade-up" style={{ justifyContent: "center" }}>
          <SignedOut>
            <Link to="/sign-up" className="btn btn-primary btn-pill btn-lg">Start for free <ArrowRight size={16} /></Link>
          </SignedOut>
          <SignedIn>
            <Link to="/dashboard" className="btn btn-primary btn-pill btn-lg">Go to dashboard <ArrowRight size={16} /></Link>
          </SignedIn>
          <Link to="/pricing" className="btn btn-secondary btn-pill btn-lg">See pricing</Link>
        </div>

        {/* Product preview mockup */}
        <div className="fade-up" style={{ marginTop: 60 }}>
          <Card className="card-glass" style={{ padding: 0, overflow: "hidden", maxWidth: 860, margin: "0 auto", textAlign: "left" }}>
            <div className="row" style={{ justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <div className="logo" style={{ fontSize: 14 }}>
                <span className="logo-mark" style={{ width: 22, height: 22 }}><Video size={12} /></span>
                MeetSync
              </div>
              <span className="badge badge-success"><span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", display: "inline-block" }} /> Live</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 1, background: "var(--border)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, background: "var(--border)" }}>
                {["Aavash", "Priya", "Daniel", "Mei"].map((name) => (
                  <div key={name} style={{ background: "var(--surface-container-lowest)", aspectRatio: "16/10", display: "flex", alignItems: "flex-end", padding: 10, position: "relative" }}>
                    <div style={{
                      position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-56%)",
                      width: 40, height: 40, borderRadius: "50%",
                      background: "var(--primary)",
                      display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "white",
                    }}>{name[0]}</div>
                    <span style={{ fontSize: 11, background: "rgba(0,0,0,0.5)", padding: "3px 8px", borderRadius: 6, color: "white" }}>{name}</span>
                  </div>
                ))}
              </div>
              <div style={{ background: "var(--surface-container)", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="text-sm text-muted" style={{ fontWeight: 600 }}>Messages</div>
                {[["Priya", "Sounds good, starting now"], ["Daniel", "One sec, joining"]].map(([n, m]) => (
                  <div key={n} style={{ fontSize: 12.5 }}>
                    <strong>{n}</strong>
                    <div className="text-muted">{m}</div>
                  </div>
                ))}
                <div style={{ marginTop: "auto", background: "var(--surface-container-lowest)", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 10px", fontSize: 12, color: "var(--text-muted)" }}>
                  Write a message…
                </div>
              </div>
            </div>
            <div className="row gap-3" style={{ justifyContent: "center", padding: "16px 0", borderTop: "1px solid var(--border)" }}>
              <span className="btn-icon" style={{ width: 36, height: 36 }}><Mic size={15} /></span>
              <span className="btn-icon" style={{ width: 36, height: 36 }}><Video size={15} /></span>
              <span className="btn-icon" style={{ width: 36, height: 36 }}><MessageCircle size={15} /></span>
              <span className="btn-icon is-off" style={{ width: 36, height: 36 }}><PhoneOff size={15} /></span>
            </div>
          </Card>
        </div>
      </div>

      {/* Feature cards */}
      <div className="container" style={{ padding: "88px 0 100px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }} className="landing-feature-grid">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card hover className="fade-up" key={title}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, marginBottom: 16,
                background: "var(--primary-soft)", color: "var(--primary)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon size={20} strokeWidth={2} />
              </div>
              <h3 style={{ marginBottom: 8 }}>{title}</h3>
              <p className="text-muted text-sm">{description}</p>
            </Card>
          ))}
        </div>
      </div>

      <Footer />

      <style>{`
        @media (max-width: 768px) {
          .landing-feature-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
