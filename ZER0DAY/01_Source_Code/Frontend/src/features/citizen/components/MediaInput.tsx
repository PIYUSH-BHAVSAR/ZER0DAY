import { useEffect, useRef, useState } from "react";
import { useCitizen } from "./CitizenLayout";
import { Icon } from "./Icon";
import { speechErrorMessage, speechMode, transcribeAudio } from "../api/speech";
import type { AttachmentRef } from "../api/contracts";
import { MapPinPicker } from "./MapPinPicker";
const MAX = 5 * 1024 * 1024;
export function MediaInput() {
  const { chat, language, t } = useCitizen();
  const [recording, setRecording] = useState(false),
    [seconds, setSeconds] = useState(0),
    [audioUrl, setAudioUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>(
    {},
  );
  const [mapOpen, setMapOpen] = useState(false);
  const locationRequested = useRef(false);
  const photoUrls = useRef(new Map<string, string>());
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
  useEffect(() => {
    if (!chat.audio) {
      setAudioUrl("");
      return;
    }
    const url = URL.createObjectURL(chat.audio);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [chat.audio]);
  useEffect(() => {
    const current = new Set(chat.photos.map(({ ref }) => ref.attachment_id));
    for (const [id, url] of photoUrls.current)
      if (!current.has(id)) {
        URL.revokeObjectURL(url);
        photoUrls.current.delete(id);
      }
    for (const { file, ref } of chat.photos)
      if (!photoUrls.current.has(ref.attachment_id))
        photoUrls.current.set(ref.attachment_id, URL.createObjectURL(file));
    setPhotoPreviews(Object.fromEntries(photoUrls.current));
  }, [chat.photos]);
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
      const startedAt = Date.now();
      const chunks: BlobPart[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        media.getTracks().forEach((track) => track.stop());
        if (chunks.length) {
          const blob = new Blob(chunks, { type: r.mimeType });
          chat.setAudio(blob);
          void transcribeBlob(blob, Math.max(1, Math.min(30, Math.ceil((Date.now() - startedAt) / 1000))));
        } else {
          setError(t("mediaError"));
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
    chat.setAudio(undefined);
  }
  async function transcribeBlob(audio: Blob, duration: number) {
    if (!chat.online) {
      setError(t("offlineSpeech"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await transcribeAudio(
        audio,
        language,
        duration,
      );
      chat.setText(result.text);
      if (result.simulated) setError(t("simTranscript"));
    } catch (error) {
      setError(await speechErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function transcribe() {
    if (chat.audio) await transcribeBlob(chat.audio, Math.max(1, seconds));
  }
  async function add(files: FileList | null) {
    if (!files) return;
    if (!chat.session && import.meta.env.VITE_USE_MOCK_API !== "true") {
      setError("Send your first text message before adding photos.");
      return;
    }
    setError("");
    let count = chat.photos.length;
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
      count++;
      chat.setPhotos((current) => [...current, { file, ref }]);
      chat.setAttachments((current) => [...current, ref]);
    }
  }
  function remove(id: string) {
    chat.setPhotos((current) =>
      current.filter((p) => p.ref.attachment_id !== id),
    );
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
  useEffect(() => {
    if (!navigator.geolocation || locationRequested.current) return;
    locationRequested.current = true;
    if (!navigator.permissions?.query) {
      locate();
      return;
    }
    void navigator.permissions.query({ name: "geolocation" })
      .then((permission) => {
        if (permission.state !== "denied") locate();
      })
      .catch(locate);
  }, []);
  return (
    <div className="cc-media">
      <div className="flex flex-wrap gap-2">
        {speechMode !== "off" && <button
          type="button"
          onClick={recording ? cleanup : start}
          aria-label={recording ? "Stop and transcribe" : "Record for transcription with Sarvam"}
        >
          <Icon name="mic" />
          {recording ? seconds + "s" : t("record")}
        </button>}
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
        <button type="button" onClick={() => setMapOpen((value) => !value)}>
          {t(mapOpen ? "hideMap" : "chooseMapPin")}
        </button>
      </div>
      {chat.lastLocation && <p role="status">{t("locationReady")}</p>}
      {mapOpen && (
        <MapPinPicker
          language={language}
          initial={chat.lastLocation}
          onSelect={(value) => {
            setMapOpen(false);
            chat.setLocation(value);
          }}
        />
      )}
      <p className="text-xs text-slate-600">
        {language === "mr"
          ? "परिसर आणि तालुका शोधण्यासाठी अंदाजे स्थान Google Maps कडे, आणि ते उपलब्ध नसल्यास OpenStreetMap कडे पाठवले जाते."
          : language === "hi"
            ? "इलाका और तालुका खोजने के लिए अनुमानित स्थान Google Maps को, और वह उपलब्ध न होने पर OpenStreetMap को भेजा जाता है।"
            : "Approximate location is sent to Google Maps, or OpenStreetMap if Google is unavailable, to find the locality and taluka."}{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          © OpenStreetMap contributors
        </a>
      </p>
      {audioUrl && (
        <div>
          <audio controls src={audioUrl} aria-label={t("audioPreview")} />
          <button
            type="button"
            disabled={busy || !chat.online}
            onClick={transcribe}
          >
            {busy ? t("loading") : t("transcribe")}
          </button>
          <button type="button" onClick={cancel}>
            {t("remove")}
          </button>
        </div>
      )}
      {chat.photos.map((p) => (
        <div key={p.ref.attachment_id}>
          {photoPreviews[p.ref.attachment_id] && (
            <img
              width="100"
              height="80"
              src={photoPreviews[p.ref.attachment_id]}
              alt={t("photoPreview")}
            />
          )}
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
