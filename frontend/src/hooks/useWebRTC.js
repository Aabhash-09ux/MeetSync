import { useCallback, useEffect, useRef, useState } from "react";

// Public STUN servers handle NAT traversal for most connections. They're
// not enough on their own once someone's behind a stricter NAT (corporate
// networks, some mobile carriers, VPNs) — that's when calls go one-way or
// don't connect at all, and a TURN relay is the actual fix. Set these three
// VITE_TURN_* env vars (see .env.example) to add one; the app runs fine
// without them, just with that one known gap.
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  ...(import.meta.env.VITE_TURN_URL
    ? [{
        urls: import.meta.env.VITE_TURN_URL,
        username: import.meta.env.VITE_TURN_USERNAME,
        credential: import.meta.env.VITE_TURN_CREDENTIAL,
      }]
    : []),
];

/**
 * Manages a full-mesh WebRTC call: one RTCPeerConnection per remote
 * participant, wired up through Socket.IO for SDP/ICE signaling. Media
 * itself flows directly peer-to-peer, never through the server.
 */
export function useWebRTC(socket, meetingCode, displayName, initialAudioEnabled = true, initialVideoEnabled = true) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({}); // socketId -> MediaStream
  const [peerMeta, setPeerMeta] = useState({}); // socketId -> { displayName, audio, video, sharingScreen }
  const [isMuted, setIsMuted] = useState(!initialAudioEnabled);
  const [isCameraOff, setIsCameraOff] = useState(!initialVideoEnabled);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [joinError, setJoinError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [whiteboardStrokes, setWhiteboardStrokes] = useState([]);

  const peerConnections = useRef({}); // socketId -> RTCPeerConnection
  const localStreamRef = useRef(null);
  const cameraTrackRef = useRef(null); // kept aside while screen-sharing so we can swap back to it

  const createPeerConnection = useCallback((remoteSocketId) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("webrtc-ice-candidate", { to: remoteSocketId, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      setRemoteStreams((prev) => ({ ...prev, [remoteSocketId]: event.streams[0] }));
    };

    pc.onconnectionstatechange = () => {
      if (["failed", "closed", "disconnected"].includes(pc.connectionState)) {
        // Let the explicit peer-left event handle cleanup; this is just a safety net.
      }
    };

    // Handy in the browser console when a call is one-way or won't connect —
    // "checking" stuck for a while, or straight to "failed", usually means
    // NAT traversal needs a TURN server (see the ICE_SERVERS comment above).
    pc.oniceconnectionstatechange = () => {
      console.log(`[webrtc] ${remoteSocketId} ICE state:`, pc.iceConnectionState);
    };

    peerConnections.current[remoteSocketId] = pc;
    return pc;
  }, [socket]);

  const closePeerConnection = useCallback((socketId) => {
    const pc = peerConnections.current[socketId];
    if (pc) {
      pc.close();
      delete peerConnections.current[socketId];
    }
    setRemoteStreams((prev) => {
      const next = { ...prev };
      delete next[socketId];
      return next;
    });
    setPeerMeta((prev) => {
      const next = { ...prev };
      delete next[socketId];
      return next;
    });
  }, []);

  // --- Acquire local camera/mic, then join the signaling room -------------
  useEffect(() => {
    if (!socket || !meetingCode) return;
    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        stream.getAudioTracks().forEach((t) => { t.enabled = initialAudioEnabled; });
        stream.getVideoTracks().forEach((t) => { t.enabled = initialVideoEnabled; });
        setLocalStream(stream);

        socket.emit("join-meeting", { meetingCode, displayName }, async (res) => {
          if (cancelled) return;
          if (res?.error) {
            setJoinError(res.error);
            return;
          }
          setConnected(true);
          setWhiteboardStrokes(res.whiteboard || []);
          socket.emit("media-state", { audio: initialAudioEnabled, video: initialVideoEnabled });
          // Initiate an offer to every peer already in the room.
          for (const peer of res.peers) {
            setPeerMeta((prev) => ({ ...prev, [peer.socketId]: { displayName: peer.displayName } }));
            const pc = createPeerConnection(peer.socketId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit("webrtc-offer", { to: peer.socketId, offer });
          }
        });
      } catch (err) {
        setJoinError("Camera/microphone access is required to join the meeting.");
      }
    }
    start();

    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      cameraTrackRef.current?.stop();
      Object.keys(peerConnections.current).forEach(closePeerConnection);
      socket.emit("leave-meeting");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, meetingCode]);

  // --- Socket signaling event wiring --------------------------------------
  useEffect(() => {
    if (!socket) return;

    async function onOffer({ from, offer }) {
      const pc = createPeerConnection(from);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc-answer", { to: from, answer });
    }

    async function onAnswer({ from, answer }) {
      const pc = peerConnections.current[from];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    }

    async function onIceCandidate({ from, candidate }) {
      const pc = peerConnections.current[from];
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // benign — can happen if candidate arrives before remote description
        }
      }
    }

    function onPeerJoined({ socketId, displayName: name }) {
      setPeerMeta((prev) => ({ ...prev, [socketId]: { displayName: name } }));
      // The newcomer will send us an offer; we just wait.
    }

    function onPeerLeft({ socketId }) {
      closePeerConnection(socketId);
    }

    function onPeerMediaState({ socketId, audio, video }) {
      setPeerMeta((prev) => ({ ...prev, [socketId]: { ...prev[socketId], audio, video } }));
    }

    function onPeerScreenShareState({ socketId, sharing }) {
      setPeerMeta((prev) => ({ ...prev, [socketId]: { ...prev[socketId], sharingScreen: sharing } }));
    }

    function onWhiteboardStroke(stroke) {
      setWhiteboardStrokes((prev) => [...prev, stroke]);
    }

    function onWhiteboardClear() {
      setWhiteboardStrokes([]);
    }

    socket.on("webrtc-offer", onOffer);
    socket.on("webrtc-answer", onAnswer);
    socket.on("webrtc-ice-candidate", onIceCandidate);
    socket.on("peer-joined", onPeerJoined);
    socket.on("peer-left", onPeerLeft);
    socket.on("peer-media-state", onPeerMediaState);
    socket.on("peer-screen-share-state", onPeerScreenShareState);
    socket.on("whiteboard-stroke", onWhiteboardStroke);
    socket.on("whiteboard-clear", onWhiteboardClear);

    return () => {
      socket.off("webrtc-offer", onOffer);
      socket.off("webrtc-answer", onAnswer);
      socket.off("webrtc-ice-candidate", onIceCandidate);
      socket.off("peer-joined", onPeerJoined);
      socket.off("peer-left", onPeerLeft);
      socket.off("peer-media-state", onPeerMediaState);
      socket.off("peer-screen-share-state", onPeerScreenShareState);
      socket.off("whiteboard-stroke", onWhiteboardStroke);
      socket.off("whiteboard-clear", onWhiteboardClear);
    };
  }, [socket, createPeerConnection, closePeerConnection]);

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
    socket?.emit("media-state", { audio: track.enabled, video: !isCameraOff });
  }, [socket, isCameraOff]);

  const toggleCamera = useCallback(() => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsCameraOff(!track.enabled);
    socket?.emit("media-state", { audio: !isMuted, video: track.enabled });
  }, [socket, isMuted]);

  // Swaps the outgoing video track to the screen and back — same
  // RTCRtpSender the whole time, so no renegotiation or reconnect needed.
  const stopScreenShare = useCallback(async () => {
    if (!localStreamRef.current) return;

    const screenTrack = localStreamRef.current.getVideoTracks()[0];
    screenTrack?.stop();

    let cameraTrack = cameraTrackRef.current;
    if (!cameraTrack || cameraTrack.readyState === "ended") {
      // The stashed camera track died (or we never had one) — grab a new one.
      try {
        const fresh = await navigator.mediaDevices.getUserMedia({ video: true });
        cameraTrack = fresh.getVideoTracks()[0];
      } catch {
        cameraTrack = null;
      }
    }

    Object.values(peerConnections.current).forEach((pc) => {
      const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
      if (sender && cameraTrack) sender.replaceTrack(cameraTrack);
    });

    const audioTracks = localStreamRef.current.getAudioTracks();
    const newStream = cameraTrack ? new MediaStream([cameraTrack, ...audioTracks]) : new MediaStream(audioTracks);
    localStreamRef.current = newStream;
    setLocalStream(newStream);
    setIsCameraOff(!cameraTrack);
    cameraTrackRef.current = null;
    setIsScreenSharing(false);
    socket?.emit("screen-share-state", { sharing: false });
    socket?.emit("media-state", { audio: !isMuted, video: !!cameraTrack });
  }, [socket, isMuted]);

  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      await stopScreenShare();
      return;
    }
    if (!localStreamRef.current) return;

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      cameraTrackRef.current = localStreamRef.current.getVideoTracks()[0] || null;

      Object.values(peerConnections.current).forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
        if (sender) sender.replaceTrack(screenTrack);
      });

      const audioTracks = localStreamRef.current.getAudioTracks();
      const newStream = new MediaStream([screenTrack, ...audioTracks]);
      localStreamRef.current = newStream;
      setLocalStream(newStream);
      setIsCameraOff(false);
      setIsScreenSharing(true);
      socket?.emit("screen-share-state", { sharing: true });
      socket?.emit("media-state", { audio: !isMuted, video: true });

      // Covers the browser's own "Stop sharing" button, not just our UI.
      screenTrack.onended = () => stopScreenShare();
    } catch {
      // Picker was cancelled or permission denied — nothing to clean up.
    }
  }, [isScreenSharing, socket, isMuted, stopScreenShare]);

  const sendStroke = useCallback((stroke) => {
    if (!socket) return;
    socket.emit("whiteboard-stroke", stroke);
    setWhiteboardStrokes((prev) => [...prev, stroke]); // draw locally right away, don't wait on the round trip
  }, [socket]);

  const clearWhiteboard = useCallback(() => {
    socket?.emit("whiteboard-clear");
    setWhiteboardStrokes([]);
  }, [socket]);

  return {
    localStream,
    remoteStreams,
    peerMeta,
    isMuted,
    isCameraOff,
    toggleMute,
    toggleCamera,
    isScreenSharing,
    toggleScreenShare,
    whiteboardStrokes,
    sendStroke,
    clearWhiteboard,
    joinError,
    connected,
  };
}
