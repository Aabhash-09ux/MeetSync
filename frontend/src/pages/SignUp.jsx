import { SignUp } from "@clerk/clerk-react";
import { Video } from "lucide-react";

export default function SignUpPage() {
  return (
    <div
      style={{
        minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", padding: "40px 20px",
        background: "radial-gradient(circle at 50% 0%, rgba(99,102,241,0.14), transparent 45%), var(--surface-container-lowest)",
      }}
    >
      <div className="fade-up" style={{ textAlign: "center", marginBottom: 28 }}>
        <div className="logo" style={{ justifyContent: "center", marginBottom: 12 }}>
          <span className="logo-mark"><Video size={16} strokeWidth={2.5} /></span>
          MeetSync
        </div>
        <p className="text-muted text-sm">Meet better. Stay connected.</p>
      </div>
      <div className="fade-up">
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" afterSignUpUrl="/dashboard" />
      </div>
    </div>
  );
}
