import { useEffect, useRef, useState } from "react";
import { useCitizen } from "./CitizenLayout";
import { Icon } from "./Icon";
import { speechErrorMessage, transcribeAudio } from "../api/speech";
import type { AttachmentRef } from "../api/contracts";
const MAX = 5 * 1024 * 1024;
export function MediaInput() {
  const { chat, language, t } = useCitizen();
  const [recording, setRecording] = useState(false),
    [seconds, setSeconds] = useState(0),
    [audio, setAudio] = useState<Blob>(),
    [audioUrl, setAudioUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<
    { file: File; url: string; ref: AttachmentRef }[]
  >([]);
  const photoUrls = useRef<string[]>([]);
  const recorder = useRef<MediaRecorder | undefined>(undefined),
    stream = useRef<MediaStream | undefined>(undefined),
    timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  function cleanup() {
    if (timer.current) clearInterval(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    setRecording(false);
  }
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      stream.current?.getTracks().forEach((track) => track.stop());
      if (recorder.current?.state === "recording") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      photoUrls.current.forEach(URL.revokeObjectURL);
    },
    [],
  );
  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    },
    [audioUrl],
  );
  async function start() {
    setError("");
    try {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      )
        throw Error();
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
        (x) => MediaRecorder.isTypeSupported(x),
      );
      const r = new MediaRecorder(media, type ? { mimeType: type } : undefined);
      recorder.current = r;
      const chunks: BlobPart[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        media.getTracks().forEach((track) => track.stop());
        if (chunks.length) {
          const blob = new Blob(chunks, { type: r.mimeType });
          setAudio(blob);
          setAudioUrl(URL.createObjectURL(blob));
        }
      };
      r.onerror = () => {
        setError(t("mediaError"));
        cleanup();
      };
      r.start();
      setSeconds(0);
      setRecording(true);
      timer.current = setInterval(
        () =>
          setSeconds((n) => {
            if (n >= 29) {
              cleanup();
              return 30;
            }
            return n + 1;
          }),
        1000,
      );
    } catch {
      stream.current?.getTracks().forEach((x) => x.stop());
      setError(t("micError"));
    }
  }
  function cancel() {
    if (recorder.current) recorder.current.onstop = null;
    cleanup();
    setAudio(undefined);
    setAudioUrl("");
  }
  async function transcribe() {
    if (!audio) return;
    setBusy(true);
    setError("");
    try {
      const result = await transcribeAudio(
        audio,
        language,
        Math.max(1, seconds),
      );
      chat.setText(result.text);
      if (result.simulated) setError(t("simTranscript"));
    } catch (error) {
      setError(await speechErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function add(files: FileList | null) {
    if (!files) return;
    setError("");
    let count = chat.attachments.length;
    for (const file of Array.from(files)) {
      if (count >= 3) {
        setError(t("photoLimit"));
        break;
      }
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > MAX
      ) {
        setError(t("photoInvalid"));
        continue;
      }
      try {
        await createImageBitmap(file);
      } catch {
        setError(t("photoInvalid"));
        continue;
      }
      const ref: AttachmentRef = {
        attachment_id: "SIM-" + crypto.randomUUID(),
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        device_timestamp: new Date().toISOString(),
        simulated: true,
      };
      const url = URL.createObjectURL(file);
      photoUrls.current.push(url);
      count++;
      setPhotos((current) => [...current, { file, url, ref }]);
      chat.setAttachments((current) => [...current, ref]);
    }
  }
  function remove(id: string) {
    const target = photos.find((p) => p.ref.attachment_id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
      photoUrls.current = photoUrls.current.filter((url) => url !== target.url);
    }
    setPhotos((current) => current.filter((p) => p.ref.attachment_id !== id));
    chat.setAttachments((current) =>
      current.filter((p) => p.attachment_id !== id),
    );
  }
  function locate() {
    setError("");
    if (!navigator.geolocation) {
      setError(t("gpsError"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        chat.setLocation({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy_m: p.coords.accuracy,
          device_timestamp: new Date(p.timestamp).toISOString(),
        }),
      () => setError(t("gpsError")),
      { timeout: 10000, enableHighAccuracy: false, maximumAge: 0 },
    );
  }
  return (
    <div className="cc-media">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={recording ? cleanup : start}
          aria-label={t(recording ? "stopRecording" : "record")}
        >
          <Icon name="mic" />
          {recording ? seconds + "s" : t("record")}
        </button>
        {recording && (
          <button type="button" onClick={cancel}>
            {t("cancelRecording")}
          </button>
        )}
        <label className="cc-secondary">
          <Icon name="camera" />
          {t("photos")}
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            multiple
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <label className="cc-secondary">
          {t("choosePhotos")}
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" onClick={locate}>
          {t("shareLocation")}
        </button>
      </div>
      {audioUrl && (
        <div>
          <audio controls src={audioUrl} aria-label={t("audioPreview")} />
          <button type="button" disabled={busy} onClick={transcribe}>
            {busy ? t("loading") : t("transcribe")}
          </button>
          <button type="button" onClick={cancel}>
            {t("remove")}
          </button>
        </div>
      )}
      {photos.map((p) => (
        <div key={p.ref.attachment_id}>
          <img width="100" height="80" src={p.url} alt={t("photoPreview")} />
          <button type="button" onClick={() => remove(p.ref.attachment_id)}>
            {t("remove")}
          </button>
        </div>
      ))}
      {chat.location && (
        <p>
          {t("gpsAttached")} · {chat.location.latitude.toFixed(4)},{" "}
          {chat.location.longitude.toFixed(4)} · ±
          {chat.location.accuracy_m.toFixed(0)} m{" "}
          <button type="button" onClick={() => chat.setLocation(undefined)}>
            {t("remove")}
          </button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
