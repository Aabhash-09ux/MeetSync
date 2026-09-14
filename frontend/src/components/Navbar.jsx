import { Link, useLocation } from "react-router-dom";
import { UserButton } from "@clerk/clerk-react";
import { LayoutGrid, History as HistoryIcon, Gem, Video, ShieldAlert } from "lucide-react";

const LINKS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/history", label: "Sessions", icon: HistoryIcon },
  { to: "/pricing", label: "Pricing", icon: Gem },
];

// The top nav every signed-in page shares — indigo pill for the active
// link, avatar with a little green "online" dot, matching the Stitch design.
export default function Navbar({ plan, greeting, isAdmin }) {
  const { pathname } = useLocation();
  const links = isAdmin ? [...LINKS, { to: "/admin", label: "Admin", icon: ShieldAlert }] : LINKS;

  return (
    <div className="navbar">
      <div className="container navbar-inner">
        <Link to="/dashboard" className="logo">
          <span className="logo-mark"><Video size={16} strokeWidth={2.5} /></span>
          MeetSync
        </Link>

        <nav className="navbar-links">
          {links.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={`navbar-link ${pathname === to ? "is-active" : ""}`}>
              <Icon size={15} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="navbar-right">
          {greeting && (
            <span className="text-sm text-muted" style={{ display: "none" }} data-show-sm>
              Welcome, <strong style={{ color: "var(--text)", fontWeight: 500 }}>{greeting}</strong>
            </span>
          )}
          {plan && (
            <span className={`badge ${plan === "premium" ? "badge-premium" : "badge-free"}`}>
              {plan === "premium" ? "Premium" : "Free"}
            </span>
          )}
          <div style={{ position: "relative" }}>
            <UserButton afterSignOutUrl="/" />
            <span style={{
              position: "absolute", bottom: -1, right: -1, width: 9, height: 9,
              borderRadius: "50%", background: "var(--success)",
              border: "2px solid var(--surface-container-lowest)",
            }} />
          </div>
        </div>
      </div>

      <style>{`
        @media (min-width: 640px) { [data-show-sm] { display: inline-block !important; } }
      `}</style>
    </div>
  );
}
