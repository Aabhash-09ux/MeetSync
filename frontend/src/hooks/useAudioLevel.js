import { useEffect, useRef, useState } from "react";

// Taps into a stream's audio track and watches its volume so we can glow the
// tile when someone's actually talking — real analysis, not a random blink.
// Threshold/hysteresis numbers below were picked by ear, feel free to tweak.
export function useAudioLevel(stream, enabled = true) {
  const [speaking, setSpeaking] = useState(false);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!stream || !enabled) {
      setSpeaking(false);
      return;
    }
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0 || !audioTracks[0].enabled) {
      setSpeaking(false);
      return;
    }

    let audioCtx;
    let analyser;
    let source;
    let cancelled = false;

    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.6;
      source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let aboveThresholdFrames = 0;

      const tick = () => {
        if (cancelled) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        // Small hysteresis so the glow doesn't flicker on brief noise.
        if (avg > 14) {
          aboveThresholdFrames = Math.min(aboveThresholdFrames + 1, 6);
        } else {
          aboveThresholdFrames = Math.max(aboveThresholdFrames - 1, 0);
        }
        setSpeaking(aboveThresholdFrames >= 3);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Web Audio isn't available in some old browsers — no glow, no crash.
    }

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      source?.disconnect();
      analyser?.disconnect();
      audioCtx?.close().catch(() => {});
    };
  }, [stream, enabled]);

  return speaking;
}
