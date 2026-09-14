import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Video, VideoOff, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";
import Card from "./Card.jsx";

// The screen you land on before actually joining a call. Grabs the camera
// early so you can check how you look and flip mic/cam off if you want,
// then hands those choices off to the real call once you hit "Join now".
export default function PreJoinLobby({ meetingCode, displayName, onJoin }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((s) => {
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = s;
        setStream(s);
      })
      .catch(() => setError("Camera or microphone access was denied. You can still join with them off."));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  function toggleMic() {
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = !track.enabled;
    setMicOn((v) => !v);
  }

  function toggleCam() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) track.enabled = !track.enabled;
    setCamOn((v) => !v);
  }

  function handleJoin() {
    // Release the lobby's preview tracks — the real call acquires its own
    // fresh stream via useWebRTC and applies these same on/off choices.
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onJoin({ audioEnabled: micOn, videoEnabled: camOn });
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="fade-up" style={{ width: "100%", maxWidth: 920 }}>
        <div className="row gap-2" style={{ justifyContent: "center", marginBottom: 20 }}>
          <div className="eyebrow-pill">
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--primary)", display: "inline-block" }} />
            Live Lobby
          </div>
        </div>
        <h2 style={{ textAlign: "center", marginBottom: 6 }}>Ready to join?</h2>
        <p className="text-muted text-sm" style={{ textAlign: "center", marginBottom: 32 }}>
          Meeting ID <code style={{ color: "var(--text)" }}>{meetingCode}</code>
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20 }} className="lobby-grid">
          {/* Preview stage */}
          <div style={{
            position: "relative", aspectRatio: "16/9", borderRadius: 16, overflow: "hidden",
            background: "var(--surface-container-lowest)", border: "1px solid var(--border)",
          }}>
            {camOn && stream ? (
              <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} />
            ) : (
              <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{
                  width: 88, height: 88, borderRadius: "50%", background: "var(--surface-container-high)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700, color: "var(--primary)",
                }}>
                  {displayName?.[0]?.toUpperCase() || "?"}
                </div>
              </div>
            )}

            <div className="row gap-3" style={{ position: "absolute", bottom: 16, left: 0, right: 0, justifyContent: "center" }}>
              <button
                className={`btn-icon tooltip ${!micOn ? "is-off" : ""}`}
                onClick={toggleMic}
                aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                data-tooltip={micOn ? "Mute" : "Unmute"}
              >
                {micOn ? <Mic size={19} /> : <MicOff size={19} />}
              </button>
              <button
                className={`btn-icon tooltip ${!camOn ? "is-off" : ""}`}
                onClick={toggleCam}
                aria-label={camOn ? "Turn camera off" : "Turn camera on"}
                data-tooltip={camOn ? "Stop video" : "Start video"}
              >
                {camOn ? <Video size={19} /> : <VideoOff size={19} />}
              </button>
            </div>
          </div>

          {/* Setup / confirm panel */}
          <Card className="stack" style={{ justifyContent: "space-between", gap: 20 }}>
            <div>
              <h3 style={{ marginBottom: 4 }}>Joining as</h3>
              <div className="row gap-2" style={{ marginTop: 10 }}>
                <span style={{
                  width: 34, height: 34, borderRadius: "50%", background: "var(--primary)",
                  color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13,
                }}>
                  {displayName?.[0]?.toUpperCase() || "?"}
                </span>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{displayName}</span>
              </div>

              {error && (
                <div className="row gap-2 text-sm" style={{ marginTop: 16, color: "var(--warning)" }}>
                  <AlertCircle size={15} /> {error}
                </div>
              )}

              <div className="row gap-2 text-sm text-muted" style={{ marginTop: 16 }}>
                <ShieldCheck size={15} color="var(--success)" /> Peer-to-peer encrypted connection
              </div>
            </div>

            <button className="btn btn-primary btn-pill btn-lg btn-block" onClick={handleJoin}>
              Join now <ArrowRight size={18} />
            </button>
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 760px) {
          .lobby-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
