import { Github, Linkedin } from "lucide-react";

// TODO: swap these for your real profile URLs.
const GITHUB_URL = "https://github.com/your-username";
const LINKEDIN_URL = "https://linkedin.com/in/your-username";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer style={{ borderTop: "1px solid var(--border)", marginTop: 44 }}>
      <div
        className="container row"
        style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12, padding: "24px 24px" }}
      >
        <span className="text-muted text-sm">© {year} MeetSync. All rights reserved.</span>
        <div className="row gap-3">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="GitHub"
            className="btn-icon"
            style={{ width: 36, height: 36 }}
          >
            <Github size={16} />
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="LinkedIn"
            className="btn-icon"
            style={{ width: 36, height: 36 }}
          >
            <Linkedin size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
