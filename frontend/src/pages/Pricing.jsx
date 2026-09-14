import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { api } from "../lib/api.js";
import Navbar from "../components/Navbar.jsx";
import Card from "../components/Card.jsx";
import Footer from "../components/Footer.jsx";

const FREE_FEATURES = ["SD quality video", "4 participants per meeting", "40 minute meetings", "3 meetings per day", "7 days of chat history"];
const PREMIUM_FEATURES = ["HD quality video", "50 participants per meeting", "Unlimited meeting duration", "Unlimited meetings", "Unlimited chat history"];

export default function Pricing() {
  const [me, setMe] = useState(null);

  useEffect(() => {
    api.get("/api/users/me").then((res) => setMe(res.data)).catch(() => {});
  }, []);

  const plan = me?.user?.plan;

  return (
    <div style={{ minHeight: "100vh" }}>
      <Navbar plan={plan} isAdmin={me?.user?.is_admin} />

      <div className="container" style={{ padding: "56px 0 80px" }}>
        <div className="fade-up" style={{ marginBottom: 44 }}>
          <h1 style={{ fontSize: 32 }}>Plans.</h1>
          <p className="text-muted" style={{ marginTop: 10, fontSize: 16 }}>
            Here's what's included on each plan.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, maxWidth: 800 }} className="pricing-grid">
          <Card className="fade-up" style={{ display: "flex", flexDirection: "column" }}>
            <h3 style={{ marginBottom: 4 }}>Free</h3>
            <div style={{ fontSize: 32, fontWeight: 700, margin: "10px 0 2px" }}>$0</div>
            <p className="text-muted text-sm" style={{ marginBottom: 24 }}>Always free</p>
            <div className="stack gap-3" style={{ flex: 1 }}>
              {FREE_FEATURES.map((f) => (
                <div key={f} className="row gap-2 text-sm">
                  <Check size={16} className="text-muted" /> {f}
                </div>
              ))}
            </div>
            {plan === "free" && (
              <span className="badge badge-free" style={{ alignSelf: "flex-start", padding: "8px 16px", marginTop: 24 }}>Current plan</span>
            )}
          </Card>

          <Card className="fade-up" style={{ display: "flex", flexDirection: "column", position: "relative", border: "1.5px solid var(--primary)" }}>
            {plan !== "premium" && (
              <span className="badge badge-premium" style={{ position: "absolute", top: -12, right: 20 }}>
                <Sparkles size={11} /> Most popular
              </span>
            )}
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3 style={{ marginBottom: 4 }}>Premium</h3>
              {plan === "premium" && <span className="badge badge-premium">Current plan</span>}
            </div>
            <div className="row gap-2" style={{ margin: "10px 0 2px", alignItems: "baseline" }}>
              <span style={{ fontSize: 32, fontWeight: 700 }}>$12</span>
              <span className="text-muted text-sm">/month</span>
            </div>
            <p className="text-muted text-sm" style={{ marginBottom: 24 }}>Billed monthly, cancel any time</p>
            <div className="stack gap-3" style={{ flex: 1 }}>
              {PREMIUM_FEATURES.map((f) => (
                <div key={f} className="row gap-2 text-sm">
                  <Check size={16} className="text-indigo" /> {f}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Footer />

      <style>{`
        @media (max-width: 680px) {
          .pricing-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
