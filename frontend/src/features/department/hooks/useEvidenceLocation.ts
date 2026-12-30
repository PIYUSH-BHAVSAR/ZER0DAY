import { useCallback, useState } from "react";
import type { EvidenceLocation } from "../api/contracts";

export interface GeolocationPositionLike {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
  };
  timestamp: number;
}

export function geolocationSupported(
  navigatorLike: { geolocation?: unknown } | undefined,
): boolean {
  return !!navigatorLike?.geolocation;
}

/** Maps a real device position to evidence location — never invents coordinates. */
export function toEvidenceLocation(
  position: GeolocationPositionLike,
  source: EvidenceLocation["source"] = "DEVICE_GPS",
): EvidenceLocation {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: Math.round(position.coords.accuracy),
    capturedAt: new Date(position.timestamp).toISOString(),
    source,
  };
}

export function deniedLocation(): EvidenceLocation {
  return { source: "DEVICE_GPS", permissionDenied: true };
}

interface UseEvidenceLocationResult {
  location: EvidenceLocation | null;
  error: string | null;
  requesting: boolean;
  request: () => void;
  clear: () => void;
}

/** One-shot consented capture — no continuous tracking. */
export function useEvidenceLocation(): UseEvidenceLocationResult {
  const [location, setLocation] = useState<EvidenceLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const request = useCallback(() => {
    setError(null);
    if (typeof navigator === "undefined" || !geolocationSupported(navigator)) {
      setError(
        "Location is unavailable in this browser. Continue without GPS metadata — the backend accepts alternative evidence for review.",
      );
      return;
    }
    setRequesting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation(toEvidenceLocation(position));
        setRequesting(false);
      },
      (err) => {
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied — no coordinates were recorded. Continue without GPS or retry."
            : "Location unavailable or timed out. You can retry or continue without GPS metadata.",
        );
        setRequesting(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }, []);

  const clear = useCallback(() => setLocation(null), []);

  return { location, error, requesting, request, clear };
}
