import { useEffect, useRef } from "react";
import { MicOff, Cast } from "lucide-react";
import { useAudioLevel } from "../hooks/useAudioLevel.js";

function VideoTile({ stream, label, muted, isCameraOff, isSelf, isMicOff, isPresenting }) {
  const videoRef = useRef(null);
  const speaking = useAudioLevel(stream, !isMicOff);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div
      className="video-tile"
      style={{
        position: "relative",
        background: "var(--surface-container-low)",
        borderRadius: "var(--radius-xl)",
        overflow: "hidden",
        aspectRatio: "16/9",
        border: isPresenting ? "1px solid var(--secondary)" : "1px solid var(--border)",
        boxShadow: speaking ? "var(--shadow-glow)" : "none",
        transition: "box-shadow 160ms ease",
        gridColumn: isPresenting ? "1 / -1" : undefined,
      }}
    >
      {!isCameraOff && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          style={{
            width: "100%", height: "100%",
            objectFit: isPresenting ? "contain" : "cover",
            transform: isSelf && !isPresenting ? "scaleX(-1)" : "none",
          }}
        />
      ) : (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              width: 72, height: 72, borderRadius: "50%",
              background: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, fontWeight: 700, color: "white",
            }}
          >
            {label?.[0]?.toUpperCase() || "?"}
          </div>
        </div>
      )}

      {isPresenting && (
        <div className="row gap-2" style={{
          position: "absolute", top: 10, left: 10,
          background: "var(--secondary)",
          padding: "4px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700,
          letterSpacing: "0.04em", textTransform: "uppercase", color: "white",
        }}>
          <Cast size={12} /> Presenting
        </div>
      )}

      {!isPresenting && speaking && (
        <div className="row gap-2" style={{
          position: "absolute", top: 10, left: 10,
          background: "rgba(11,14,20,0.8)", backdropFilter: "blur(6px)",
          padding: "4px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700,
          letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--secondary)",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--secondary)", display: "inline-block" }} />
          Speaking
        </div>
      )}

      <div
        style={{
          position: "absolute", bottom: 10, left: 10, right: 10,
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
        }}
      >
        <span style={{
          background: "rgba(11,14,20,0.75)", backdropFilter: "blur(6px)",
          padding: "5px 10px", borderRadius: 8, fontSize: 12.5, fontWeight: 500,
        }}>
          {label} {isSelf ? "(You)" : ""}
        </span>
        {isMicOff && (
          <span
            aria-label={`${label} is muted`}
            style={{
              width: 26, height: 26, borderRadius: "50%", background: "rgba(239,68,68,0.9)",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}
          >
            <MicOff size={13} color="white" />
          </span>
        )}
      </div>
    </div>
  );
}

export default function VideoGrid({ localStream, localName, isMuted, isCameraOff, isScreenSharing, remoteStreams, peerMeta }) {
  const remoteEntries = Object.entries(remoteStreams);
  const tileCount = remoteEntries.length + 1;

  return (
    <div
      className="video-grid"
      style={{
        display: "grid",
        gridTemplateColumns: tileCount <= 1 ? "1fr" : tileCount <= 4 ? "repeat(2, 1fr)" : "repeat(3, 1fr)",
        gap: 14,
      }}
    >
      <VideoTile
        stream={localStream}
        label={localName}
        muted
        isCameraOff={isCameraOff}
        isSelf
        isMicOff={isMuted}
        isPresenting={isScreenSharing}
      />
      {remoteEntries.map(([socketId, stream]) => (
        <VideoTile
          key={socketId}
          stream={stream}
          label={peerMeta[socketId]?.displayName || "Participant"}
          isCameraOff={peerMeta[socketId]?.video === false}
          isMicOff={peerMeta[socketId]?.audio === false}
          isPresenting={!!peerMeta[socketId]?.sharingScreen}
        />
      ))}

      <style>{`
        @media (max-width: 720px) {
          .video-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
