import { AlertCircle } from "lucide-react";

export function Alert({ title, children }) {
  return (
    <div className="alert alert-danger" role="alert">
      <AlertCircle size={18} className="alert-icon" />
      <div>
        {title && <div style={{ fontWeight: 600, marginBottom: 2 }}>{title}</div>}
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      className="stack fade-up"
      style={{ alignItems: "center", textAlign: "center", padding: "56px 24px", gap: 10 }}
    >
      {Icon && (
        <div
          style={{
            width: 52, height: 52, borderRadius: 16, display: "flex", alignItems: "center",
            justifyContent: "center", background: "var(--primary-soft)", color: "var(--primary-hover)",
            marginBottom: 6,
          }}
        >
          <Icon size={24} strokeWidth={2} />
        </div>
      )}
      <h3 style={{ margin: 0 }}>{title}</h3>
      {description && <p className="text-muted text-sm" style={{ maxWidth: 320 }}>{description}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
