import type { Language } from "../i18n/labels";
import { request } from "../../../shared/api/client";
import { useMockApi } from "./config";

export const providerLanguage = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
} as const;
export const speechMode =
  import.meta.env.VITE_SPEECH_MODE === "sarvam"
    ? "sarvam"
    : import.meta.env.DEV &&
        useMockApi &&
        import.meta.env.VITE_SPEECH_MODE !== "off"
      ? "mock"
      : "off";

const cache = new Map<string, Blob>();
let player: HTMLAudioElement | undefined;
let playbackUrl = "";
let pending: AbortController | undefined;
let sequence = 0;

export async function speechErrorMessage(error: unknown): Promise<string> {
  if (error instanceof Error && error.cause instanceof Response) {
    const body: unknown = await error.cause.json().catch(() => null);
    const code =
      body && typeof body === "object" && "detail" in body ? body.detail : "";
    if (code === "SPEECH_NOT_CONFIGURED")
      return "Speech is not configured on the server. You can type instead.";
    if (code === "SPEECH_CREDENTIALS")
      return "Speech credentials were rejected. You can type instead.";
    if (code === "SPEECH_LIMIT" || error.cause.status === 429)
      return "Speech limit reached. Please try later or type instead.";
    if (code === "UNSUPPORTED_AUDIO" || error.cause.status === 415)
      return "This recording format is unsupported. Please type instead.";
    if (code === "EMPTY_TRANSCRIPT")
      return "No speech was detected. Please try again or type instead.";
    if (code === "SPEECH_UNAUTHORIZED")
      return "Speech is unavailable until access is enabled.";
  }
  if (error instanceof Error && error.message.includes("text-only"))
    return error.message;
  return "Speech is unavailable. Please try again or type instead.";
}

function safeText(text: string) {
  // Assistant messages with account/contact credentials stay text-only.
  if (
    /recovery|verification code|otp|password|\b\d{10}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(
      text,
    )
  )
    throw new Error("This message is text-only for privacy.");
  return text.trim();
}

export function stopSpeech() {
  sequence++;
  pending?.abort();
  pending = undefined;
  player?.pause();
  player = undefined;
  if (playbackUrl) URL.revokeObjectURL(playbackUrl);
  playbackUrl = "";
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

export async function transcribeAudio(
  audio: Blob,
  language: Language,
  durationSeconds = 30,
) {
  if (speechMode === "mock")
    return {
      text: {
        en: "Sample water supply issue",
        hi: "पानी की समस्या",
        mr: "पाण्याची समस्या",
      }[language],
      simulated: true,
    };
  if (speechMode !== "sarvam") throw new Error("Speech service unavailable");
  if (
    !audio.size ||
    audio.size > 3_000_000 ||
    durationSeconds <= 0 ||
    durationSeconds > 30
  )
    throw new Error("Recording must be under 30 seconds and 3 MB.");
  const mime = audio.type.split(";", 1)[0];
  if (!["audio/webm", "audio/mp4", "audio/wav", "audio/ogg"].includes(mime))
    throw new Error("Unsupported audio format.");
  const response = await request("speech/transcribe", {
    method: "POST",
    headers: {
      "Content-Type": mime,
      "X-Language-Code": providerLanguage[language],
      "X-Audio-Duration-Seconds": String(durationSeconds),
    },
    body: audio,
  });
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== "object" ||
    !("transcript" in data) ||
    typeof data.transcript !== "string" ||
    !data.transcript.trim() ||
    !("language_code" in data) ||
    !Object.values(providerLanguage).includes(data.language_code as never)
  )
    throw new Error("Invalid transcription response.");
  return { text: data.transcript, simulated: false };
}

export async function synthesizeSpeech(
  text: string,
  language: Language,
  onEnd?: () => void,
) {
  if (speechMode === "off") throw new Error("Speech service unavailable");
  text = safeText(text);
  stopSpeech();
  const current = sequence;
  if (speechMode === "mock") {
    if (!("speechSynthesis" in window))
      throw new Error("Speech playback unavailable");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = providerLanguage[language];
    utterance.onend = onEnd ?? null;
    window.speechSynthesis.speak(utterance);
    return { simulated: true, stop: stopSpeech };
  }
  const key = providerLanguage[language] + "\0" + text;
  let blob = cache.get(key);
  if (!blob) {
    pending = new AbortController();
    const response = await request("speech/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language_code: providerLanguage[language] }),
      signal: pending.signal,
    });
    blob = await response.blob();
    if (blob.type !== "audio/wav" || !blob.size)
      throw new Error("Invalid speech audio.");
    if (cache.size >= 16) cache.delete(cache.keys().next().value!);
    cache.set(key, blob);
  }
  if (current !== sequence) return { simulated: false, stop: stopSpeech };
  pending = undefined;
  playbackUrl = URL.createObjectURL(blob);
  player = new Audio(playbackUrl);
  player.onended = () => {
    stopSpeech();
    onEnd?.();
  };
  player.onerror = () => {
    stopSpeech();
    onEnd?.();
  };
  try {
    await player.play();
  } catch (error) {
    stopSpeech();
    throw error;
  }
  return { simulated: false, stop: stopSpeech };
}
