import { useCallback, useEffect, useRef, useState } from "react";

export interface MediaStreamLike {
  getTracks(): { stop(): void }[];
}

export function cameraSupported(
  navigatorLike: { mediaDevices?: unknown } | undefined,
): boolean {
  const media = navigatorLike?.mediaDevices as
    { getUserMedia?: unknown } | undefined;
  return typeof media?.getUserMedia === "function";
}

export function stopMediaStream(
  stream: MediaStreamLike | null | undefined,
): void {
  if (!stream) return;
  for (const track of stream.getTracks()) track.stop();
}

export function resolveCameraError(error: unknown): string {
  const name =
    typeof (error as { name?: unknown })?.name === "string"
      ? (error as { name: string }).name
      : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera permission denied. Use the file upload alternative instead.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera is available on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "The camera is already in use by another application.";
    case "SecurityError":
      return "Camera access requires a secure (HTTPS or localhost) context.";
    default:
      return error instanceof Error
        ? `Camera error: ${error.message}`
        : "Unexpected camera failure.";
  }
}

export interface UseCameraResult {
  active: boolean;
  stream: MediaStreamLike | null;
  error: string | null;
  start: () => void;
  stop: () => void;
  /** Returns an object URL plus device capture time when capture succeeds. */
  capture: (
    video: HTMLVideoElement | null,
  ) => Promise<{ objectUrl: string; deviceCapturedAt: string } | null>;
}

/** Camera starts only after the explicit start() action — never on mount. */
export function useCamera(): UseCameraResult {
  const streamRef = useRef<MediaStreamLike | null>(null);
  const [stream, setStream] = useState<MediaStreamLike | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
    setActive(false);
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    setError(null);
    if (
      !cameraSupported(typeof navigator === "undefined" ? undefined : navigator)
    ) {
      setError(
        "This browser does not support camera capture. Use the file upload alternative.",
      );
      return;
    }
    void (async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        streamRef.current = mediaStream as unknown as MediaStreamLike;
        setStream(streamRef.current);
        setActive(true);
      } catch (err: unknown) {
        setError(resolveCameraError(err));
        stopMediaStream(streamRef.current);
        streamRef.current = null;
        setActive(false);
      }
    })();
  }, []);

  const capture = useCallback(
    async (
      video: HTMLVideoElement | null,
    ): Promise<{ objectUrl: string; deviceCapturedAt: string } | null> => {
      if (!active || !video || !streamRef.current) {
        setError("Start the camera before capturing.");
        return null;
      }
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas capture unavailable.");
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const objectUrl = canvas.toDataURL("image/jpeg");
        stopMediaStream(streamRef.current);
        streamRef.current = null;
        setStream(null);
        setActive(false);
        return { objectUrl, deviceCapturedAt: new Date().toISOString() };
      } catch (err: unknown) {
        setError(resolveCameraError(err));
        stopMediaStream(streamRef.current);
        streamRef.current = null;
        setStream(null);
        setActive(false);
        return null;
      }
    },
    [active],
  );

  return { active, stream, error, start, stop, capture };
}
