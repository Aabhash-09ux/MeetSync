import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Video, AlertCircle, Clock, Users, MessageSquare, Download, ArrowLeft } from "lucide-react";
import { api } from "../lib/api.js";
import { getSocket, disconnectSocket } from "../lib/socket.js";
import { useWebRTC } from "../hooks/useWebRTC.js";
import VideoGrid from "../components/VideoGrid.jsx";
import Controls from "../components/Controls.jsx";
import Chat from "../components/Chat.jsx";
import Whiteboard from "../components/Whiteboard.jsx";
import Card from "../components/Card.jsx";
import PreJoinLobby from "../components/PreJoinLobby.jsx";

function ConnectionStatus({ connected }) {
  return (
    <span className="row gap-2 text-sm" style={{ color: connected ? "var(--success)" : "var(--warning)" }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: connected ? "var(--success)" : "var(--warning)", display: "inline-block" }} />
      {connected ? "Connected" : "Connecting…"}
    </span>
  );
}

function MeetingSummary({ code, durationSeconds, peakParticipants, messages, onBack }) {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = Math.round(durationSeconds % 60);

  function downloadChat() {
    const lines = messages.map(
      (m) => `[${new Date(m.created_at).toLocaleTimeString()}] ${m.display_name}: ${m.body}`
    );
    const blob = new Blob([lines.join("\n") || "No messages were sent."], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meetsync-${code}-chat.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Card className="fade-up" style={{ maxWidth: 460, width: "100%", textAlign: "center" }}>
        <div style={{
          width: 56, height: 56, borderRadius: 16, background: "var(--success-soft)", color: "var(--success)",
          display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px",
        }}>
          <Video size={24} />
        </div>
        <h2 style={{ marginBottom: 6 }}>Meeting ended</h2>
        <p className="text-muted text-sm" style={{ marginBottom: 28 }}>Meeting ID: <code>{code}</code></p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
          <div style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <Clock size={16} className="text-indigo" style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 20, fontWeight: 700 }}>{minutes}m {seconds}s</div>
            <div className="text-muted text-sm">Duration</div>
          </div>
          <div style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <Users size={16} className="text-blue" style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 20, fontWeight: 700 }}>{peakParticipants}</div>
            <div className="text-muted text-sm">Peak participants</div>
          </div>
        </div>

        <div className="row gap-3" style={{ justifyContent: "center" }}>
          <button className="btn btn-secondary btn-pill" onClick={downloadChat}>
            <Download size={15} /> Download chat ({messages.length})
          </button>
          <button className="btn btn-primary btn-pill" onClick={onBack}>
            <ArrowLeft size={15} /> Back to dashboard
          </button>
        </div>
      </Card>
    </div>
  );
}

export default function MeetingRoom() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { user } = useUser();

  const [socket, setSocket] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [chatOpen, setChatOpen] = useState(true);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" && window.innerWidth <= 860);

  // phase: 'lobby' -> 'call' -> 'ended'
  const [phase, setPhase] = useState("lobby");
  const [lobbyChoice, setLobbyChoice] = useState({ audioEnabled: true, videoEnabled: true });
  const callStartRef = useRef(null);
  const [summary, setSummary] = useState(null);

  const displayName = user?.fullName || user?.primaryEmailAddress?.emailAddress || "Guest";

  useEffect(() => {
    function onResize() {
      const mobile = window.innerWidth <= 860;
      setIsMobile(mobile);
      if (mobile) setChatOpen(false);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.get(`/api/meetings/${encodeURIComponent(code)}`).catch((err) => {
      if (!cancelled) setLoadError(err.response?.data?.error || "Unable to join this meeting");
    });
    return () => { cancelled = true; };
  }, [code]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (cancelled) return;
      setSocket(getSocket(token));
    })();
    return () => { disconnectSocket(); };
  }, [getToken]);

  useEffect(() => {
    if (!socket) return;
    function onChatMessage(msg) { setMessages((prev) => [...prev, msg]); }
    socket.on("chat-message", onChatMessage);
    return () => socket.off("chat-message", onChatMessage);
  }, [socket]);

  const activeCode = phase === "call" && !loadError ? code : null;

  const {
    localStream, remoteStreams, peerMeta, isMuted, isCameraOff,
    toggleMute, toggleCamera, isScreenSharing, toggleScreenShare,
    whiteboardStrokes, sendStroke, clearWhiteboard,
    joinError, connected,
  } = useWebRTC(socket, activeCode, displayName, lobbyChoice.audioEnabled, lobbyChoice.videoEnabled);

  const peakRef = useRef(1);
  const currentCount = Object.keys(remoteStreams).length + 1;
  peakRef.current = Math.max(peakRef.current, currentCount);

  function handleJoinFromLobby({ audioEnabled, videoEnabled }) {
    setLobbyChoice({ audioEnabled, videoEnabled });
    callStartRef.current = Date.now();
    setPhase("call");
  }

  function handleLeave() {
    const durationSeconds = callStartRef.current ? (Date.now() - callStartRef.current) / 1000 : 0;
    setSummary({ durationSeconds, peakParticipants: peakRef.current, messages });
    disconnectSocket();
    setPhase("ended");
  }

  const error = loadError || joinError;

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Card className="fade-up" style={{ maxWidth: 420, textAlign: "center" }}>
          <div style={{
            width: 52, height: 52, borderRadius: 16, background: "var(--danger-soft)", color: "var(--danger)",
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
          }}>
            <AlertCircle size={24} />
          </div>
          <h3 style={{ marginBottom: 8 }}>Can't join this meeting</h3>
          <p className="text-muted text-sm" style={{ marginBottom: 20 }}>{error}</p>
          <button className="btn btn-primary btn-pill" onClick={() => navigate("/dashboard")}>Back to dashboard</button>
        </Card>
      </div>
    );
  }

  if (phase === "ended" && summary) {
    return (
      <MeetingSummary
        code={code}
        durationSeconds={summary.durationSeconds}
        peakParticipants={summary.peakParticipants}
        messages={summary.messages}
        onBack={() => navigate("/dashboard")}
      />
    );
  }

  if (phase === "lobby") {
    return <PreJoinLobby meetingCode={code} displayName={displayName} onJoin={handleJoinFromLobby} />;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div className="row" style={{ justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
        <div className="logo" style={{ fontSize: 15 }}>
          <span className="logo-mark" style={{ width: 26, height: 26 }}><Video size={14} /></span>
          MeetSync
          <span className="text-muted text-sm" style={{ fontWeight: 400 }}>· {code}</span>
        </div>
        <ConnectionStatus connected={connected} />
      </div>

      <div style={{ flex: 1, display: "flex", gap: 16, minHeight: 0, padding: "16px 16px 0" }}>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {whiteboardOpen ? (
            <Whiteboard
              strokes={whiteboardStrokes}
              onStroke={sendStroke}
              onClear={clearWhiteboard}
              onClose={isMobile ? () => setWhiteboardOpen(false) : undefined}
            />
          ) : (
            <VideoGrid
              localStream={localStream}
              localName={displayName}
              isMuted={isMuted}
              isCameraOff={isCameraOff}
              isScreenSharing={isScreenSharing}
              remoteStreams={remoteStreams}
              peerMeta={peerMeta}
            />
          )}
        </div>

        {chatOpen && !isMobile && (
          <Chat socket={socket} messages={messages} setMessages={setMessages} myDisplayName={displayName} />
        )}
      </div>

      {chatOpen && isMobile && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 50, display: "flex", justifyContent: "flex-end" }}
          onClick={(e) => e.target === e.currentTarget && setChatOpen(false)}
        >
          <div style={{ width: "min(92vw, 360px)", height: "100%", padding: 12 }}>
            <Chat socket={socket} messages={messages} setMessages={setMessages} myDisplayName={displayName} onClose={() => setChatOpen(false)} />
          </div>
        </div>
      )}

      <Controls
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onLeave={handleLeave}
        onToggleChat={() => setChatOpen((v) => !v)}
        chatOpen={chatOpen}
        isScreenSharing={isScreenSharing}
        onToggleScreenShare={toggleScreenShare}
        whiteboardOpen={whiteboardOpen}
        onToggleWhiteboard={() => setWhiteboardOpen((v) => !v)}
        meetingCode={code}
      />
    </div>
  );
}
