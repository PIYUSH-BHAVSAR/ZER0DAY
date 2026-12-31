import React from "react";
import { useCamera } from "../../hooks/useCamera";

interface CameraCaptureProps {
  onCapture: (objectUrl: string, deviceCapturedAt: string) => void;
  onCancel: () => void;
}

export function CameraCapture({ onCapture, onCancel }: CameraCaptureProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const { active, error, start, stop, capture } = useCamera();

  React.useEffect(() => {
    if (active && videoRef.current) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: "environment" }, audio: false })
        .then((stream) => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(() => undefined);
    }
  }, [active]);

  async function handleCapture() {
    const result = await capture(videoRef.current ?? null);
    if (result) {
      onCapture(result.objectUrl, result.deviceCapturedAt);
    }
  }

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Camera starts only after you press the button below — no background
        recording. Camera access requires a secure (HTTPS or localhost) context.
        All MediaStream tracks are stopped on close, capture or error.
      </p>
      {error && (
        <p
          role="alert"
          style={{
            margin: "0 0 0.75rem",
            padding: "0.5rem 0.75rem",
            background: "#FEE2E2",
            border: "1px solid var(--color-danger)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
          }}
        >
          {error}
        </p>
      )}
      {!active && !error && (
        <button
          type="button"
          onClick={start}
          aria-label="Start camera"
          style={{
            padding: "0.5rem 0.875rem",
            border: "none",
            borderRadius: "0.375rem",
            background: "var(--color-primary)",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
            marginBottom: "0.75rem",
          }}
        >
          Start camera
        </button>
      )}
      {active && (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            aria-label="Camera live preview"
            style={{
              maxWidth: "100%",
              maxHeight: "16rem",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              display: "block",
              marginBottom: "0.75rem",
              background: "#000",
            }}
          />
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => void handleCapture()}
              style={{
                padding: "0.5rem 0.875rem",
                border: "none",
                borderRadius: "0.375rem",
                background: "var(--color-primary)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Capture photograph
            </button>
            <button
              type="button"
              onClick={() => {
                stop();
                onCancel();
              }}
              style={{
                padding: "0.5rem 0.875rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </>
      )}
      {(error || !active) && (
        <>
          <p
            style={{
              margin: "0.75rem 0 0.5rem",
              fontSize: "0.875rem",
            }}
          >
            Use file upload as an alternative:
          </p>
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: "0.375rem 0.75rem",
              border: "1px solid var(--color-border)",
              borderRadius: "0.375rem",
              background: "transparent",
              cursor: "pointer",
              fontSize: "0.875rem",
            }}
          >
            Use file upload instead
          </button>
        </>
      )}
    </div>
  );
}
