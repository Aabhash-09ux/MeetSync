import { useEffect, useRef, useState } from "react";
import { Send, MessageCircle } from "lucide-react";
import { EmptyState } from "./Alert.jsx";

export default function Chat({ socket, messages, setMessages, onClose, myDisplayName }) {
  const [text, setText] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function sendMessage(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !socket) return;
    socket.emit("chat-message", { body }, (res) => {
      if (res?.error) console.error(res.error);
    });
    setText("");
  }

  return (
    <div
      className="chat-panel"
      style={{
        width: 340, display: "flex", flexDirection: "column",
        background: "var(--surface-container)", border: "1px solid var(--border)", borderRadius: 16,
        height: "100%", overflow: "hidden",
      }}
    >
      <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row gap-2">
            <MessageCircle size={16} color="var(--primary)" />
            <strong style={{ fontSize: 14 }}>Messages</strong>
          </div>
          {onClose && (
            <button className="btn-icon chat-close-btn" style={{ width: 30, height: 30 }} onClick={onClose} aria-label="Close chat">
              ×
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        {messages.length === 0 && (
          <EmptyState icon={MessageCircle} title="No messages yet" description="Start the conversation." />
        )}
        {messages.map((m) => {
          const isMine = m.display_name === myDisplayName;
          return (
            <div key={m.id} className="fade-up" style={{ alignSelf: isMine ? "flex-end" : "flex-start", maxWidth: "85%" }}>
              {!isMine && <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{m.display_name}</div>}
              <div
                style={{
                  fontSize: 13.5, lineHeight: 1.5, wordBreak: "break-word",
                  background: isMine ? "var(--primary-hover)" : "var(--surface-container-high)",
                  color: "white",
                  borderRadius: isMine ? "12px 4px 12px 12px" : "4px 12px 12px 12px",
                  padding: "9px 13px",
                }}
              >
                {m.body}
              </div>
              <div className="text-muted text-sm" style={{ marginTop: 3, textAlign: isMine ? "right" : "left", fontSize: 11 }}>
                {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={sendMessage} className="row gap-2" style={{ padding: 12, borderTop: "1px solid var(--border)" }}>
        <input
          className="input"
          placeholder="Write a message…"
          aria-label="Write a message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" aria-label="Send message" style={{ padding: 0, width: 42, flexShrink: 0 }}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
