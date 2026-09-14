import { Mic, MicOff, Video, VideoOff, MessageCircle, Link as LinkIcon, PhoneOff, Check, Cast, PenTool } from "lucide-react";
import { useState } from "react";

const canShareScreen = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

export default function Controls({
  isMuted, isCameraOff, onToggleMute, onToggleCamera, onLeave, onToggleChat, chatOpen,
  isScreenSharing, onToggleScreenShare, whiteboardOpen, onToggleWhiteboard, meetingCode,
}) {
  const [copied, setCopied] = useState(false);

  function copyId() {
    navigator.clipboard.writeText(meetingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <nav
      className="controls-dock row gap-3"
      style={{
        justifyContent: "center",
        padding: "10px 14px",
        background: "rgba(11,14,20,0.85)",
        backdropFilter: "blur(16px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 999,
        boxShadow: "0 12px 32px -4px rgba(0,0,0,0.6)",
        margin: "0 auto 16px",
        width: "fit-content",
        maxWidth: "100%",
        flexWrap: "wrap",
      }}
    >
      <button
        className={`btn-icon tooltip ${isMuted ? "is-off" : ""}`}
        onClick={onToggleMute}
        aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
        data-tooltip={isMuted ? "Unmute" : "Mute"}
      >
        {isMuted ? <MicOff size={19} /> : <Mic size={19} />}
      </button>

      <button
        className={`btn-icon tooltip ${isCameraOff ? "is-off" : ""}`}
        onClick={onToggleCamera}
        aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
        data-tooltip={isCameraOff ? "Start video" : "Stop video"}
      >
        {isCameraOff ? <VideoOff size={19} /> : <Video size={19} />}
      </button>

      <button
        className={`btn-icon tooltip ${chatOpen ? "is-active" : ""}`}
        onClick={onToggleChat}
        aria-label={chatOpen ? "Close chat" : "Open chat"}
        data-tooltip="Chat"
      >
        <MessageCircle size={19} />
      </button>

      <button
        className={`btn-icon tooltip ${whiteboardOpen ? "is-active" : ""}`}
        onClick={onToggleWhiteboard}
        aria-label={whiteboardOpen ? "Close whiteboard" : "Open whiteboard"}
        data-tooltip="Whiteboard"
      >
        <PenTool size={19} />
      </button>

      {canShareScreen && (
        <button
          className={`btn-icon tooltip ${isScreenSharing ? "is-active" : ""}`}
          onClick={onToggleScreenShare}
          aria-label={isScreenSharing ? "Stop sharing your screen" : "Cast your screen"}
          data-tooltip={isScreenSharing ? "Stop presenting" : "Cast screen"}
        >
          <Cast size={19} />
        </button>
      )}

      <div style={{ width: 1, height: 24, background: "var(--surface-container-highest)", margin: "0 2px" }} />

      <button className="btn btn-secondary btn-pill tooltip" onClick={copyId} data-tooltip="Copy meeting ID" aria-label="Copy meeting ID" style={{ border: "none", background: "var(--surface-container)" }}>
        {copied ? <Check size={16} /> : <LinkIcon size={16} />}
        <span className="controls-dock-label">{copied ? "Copied" : meetingCode}</span>
      </button>

      <button className="btn btn-danger btn-pill" onClick={onLeave} aria-label="Leave meeting">
        <PhoneOff size={16} />
        Leave
      </button>

      <style>{`
        @media (max-width: 480px) {
          .controls-dock-label { display: none; }
        }
      `}</style>
    </nav>
  );
}
