import { expect, it, vi, afterEach } from "vitest";
import { createMockCitizenApi } from "../api/mockCitizenApi";
import { providerLanguage } from "../api/speech";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("maps supported Sarvam language codes", () =>
  expect(providerLanguage).toEqual({ en: "en-IN", hi: "hi-IN", mr: "mr-IN" }));
it("keeps evidence metadata in the canonical mock draft and advances revision", async () => {
  const api = createMockCitizenApi();
  const first = await api.sendMessage({
    session_id: null,
    message_id: crypto.randomUUID(),
    channel: "web",
    language: "en",
    text: "No water",
    attachments: [],
  });
  const ref = {
    attachment_id: "SIM-photo",
    file_name: "example.png",
    mime_type: "image/png",
    size_bytes: 321,
    device_timestamp: new Date().toISOString(),
    simulated: true,
  };
  const point = {
    latitude: 19.16,
    longitude: 77.31,
    accuracy_m: 20,
    device_timestamp: new Date().toISOString(),
  };
  const next = await api.sendMessage({
    session_id: first.session_id,
    message_id: crypto.randomUUID(),
    channel: "web",
    language: "en",
    text: "Demo Square",
    attachments: [ref],
    location: point,
  });
  expect(next.revision).toBe(first.revision + 1);
  expect(next.draft.attachments).toEqual([ref]);
  expect(next.draft.device_location).toEqual(point);
  expect(next.missing_fields).toContain("duration");
  expect(next.review_fields?.map((f) => f.key)).toContain("attachments");
  expect(next.review_fields?.map((f) => f.key)).toContain("device_location");
});
it("blocks real speech adapter without a backend endpoint", async () => {
  vi.stubEnv("VITE_USE_MOCK_API", "false");
  vi.resetModules();
  const { transcribeAudio } = await import("../api/speech");
  await expect(transcribeAudio(new Blob(["x"]), "mr")).rejects.toThrow(
    "unavailable",
  );
});
it("uses Sarvam speech independently of the mock grievance workflow", async () => {
  vi.stubEnv("VITE_USE_MOCK_API", "true");
  vi.stubEnv("VITE_SPEECH_MODE", "sarvam");
  vi.stubEnv("VITE_API_BASE_URL", "http://127.0.0.1:8000/api");
  vi.resetModules();
  const fetch = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        transcript: "नमस्ते",
        language_code: "hi-IN",
      }),
      { status: 200 },
    ),
  );
  vi.stubGlobal("fetch", fetch);
  const { speechMode, transcribeAudio } = await import("../api/speech");
  expect(speechMode).toBe("sarvam");
  const result = await transcribeAudio(
    new Blob(["test"], { type: "audio/webm;codecs=opus" }),
    "hi",
    4,
  );
  expect(result).toEqual({ text: "नमस्ते", simulated: false });
  expect(fetch.mock.calls[0][0]).toBe(
    "http://127.0.0.1:8000/api/speech/transcribe",
  );
  expect(fetch.mock.calls[0][1].headers["X-Language-Code"]).toBe("hi-IN");
  expect(fetch.mock.calls[0][1].headers["Content-Type"]).toBe("audio/webm");
  expect(fetch.mock.calls[0][1].headers["X-Audio-Duration-Seconds"]).toBe("4");
  await expect(
    transcribeAudio(new Blob(["test"], { type: "audio/webm" }), "hi", 31),
  ).rejects.toThrow("30 seconds");
});
it("does not replace provider failures with simulated text", async () => {
  vi.stubEnv("VITE_USE_MOCK_API", "true");
  vi.stubEnv("VITE_SPEECH_MODE", "sarvam");
  vi.stubEnv("VITE_API_BASE_URL", "http://127.0.0.1:8000/api");
  vi.resetModules();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 429 })),
  );
  const { transcribeAudio } = await import("../api/speech");
  await expect(
    transcribeAudio(new Blob(["test"], { type: "audio/webm" }), "en", 2),
  ).rejects.toThrow();
});
it("plays, caches and stops provider audio", async () => {
  vi.stubEnv("VITE_SPEECH_MODE", "sarvam");
  vi.stubEnv("VITE_API_BASE_URL", "http://127.0.0.1:8000/api");
  vi.resetModules();
  const fetch = vi.fn().mockResolvedValue(
    new Response("wav", {
      status: 200,
      headers: { "Content-Type": "audio/wav" },
    }),
  );
  const revoke = vi.fn();
  const pause = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("window", {});
  vi.stubGlobal(
    "Audio",
    class {
      play = vi.fn().mockResolvedValue(undefined);
      pause = pause;
      onended = null;
      onerror = null;
      constructor(public src: string) {}
    },
  );
  const OriginalURL = URL;
  vi.stubGlobal(
    "URL",
    class extends OriginalURL {
      static createObjectURL = vi.fn().mockReturnValue("blob:test");
      static revokeObjectURL = revoke;
    },
  );
  const { synthesizeSpeech, stopSpeech } = await import("../api/speech");
  await synthesizeSpeech("Hello there", "en");
  stopSpeech();
  await synthesizeSpeech("Hello there", "en");
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(revoke).toHaveBeenCalledWith("blob:test");
  expect(pause).toHaveBeenCalled();
  stopSpeech();
});
