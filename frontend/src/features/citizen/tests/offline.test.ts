import { afterEach, expect, it, vi } from "vitest";
import { browserOnline, watchConnectivity } from "../offline/connectivity";
import {
  allowedDraftFields,
  localStore,
  type LocalDraft,
  type QueuedSubmission,
} from "../offline/storage";
import { cancelPending, syncConfirmed } from "../offline/sync";
import { CitizenApiError, type Session } from "../api/contracts";

afterEach(() => vi.unstubAllGlobals());

function memoryIndexedDB(): IDBFactory {
  const records = new Map<string, Map<string, unknown>>();
  const db = {
    objectStoreNames: { contains: (name: string) => records.has(name) },
    createObjectStore(name: string) {
      records.set(name, new Map());
    },
    close() {},
    transaction(name: string) {
      let pending = 0;
      let error: Error | null = null;
      const tx = {
        oncomplete: null as (() => void) | null,
        onerror: null as (() => void) | null,
        onabort: null as (() => void) | null,
        get error() {
          return error;
        },
        objectStore() {
          const rows = records.get(name)!;
          function operation(fn: () => unknown) {
            const request = {
              result: undefined as unknown,
              error: null as Error | null,
              onsuccess: null as (() => void) | null,
              onerror: null as (() => void) | null,
            };
            pending++;
            queueMicrotask(() => {
              try {
                request.result = fn();
                request.onsuccess?.();
              } catch (cause) {
                error = cause as Error;
                request.error = error;
                request.onerror?.();
                tx.onerror?.();
              }
              pending--;
              queueMicrotask(() => {
                if (!pending && !error) tx.oncomplete?.();
              });
            });
            return request;
          }
          return {
            get: (key: string) => operation(() => rows.get(key)),
            getAll: () => operation(() => [...rows.values()]),
            put: (value: {
              local_id?: string;
              client_submission_id?: string;
            }) =>
              operation(() => {
                rows.set(
                  name === "drafts"
                    ? value.local_id!
                    : value.client_submission_id!,
                  structuredClone(value),
                );
              }),
            add: (value: { client_submission_id: string }) =>
              operation(() => {
                if (rows.has(value.client_submission_id))
                  throw new Error("duplicate");
                rows.set(value.client_submission_id, structuredClone(value));
              }),
            delete: (key: string) =>
              operation(() => {
                rows.delete(key);
              }),
          };
        },
      };
      return tx;
    },
  };
  return {
    open() {
      const request = {
        result: db,
        error: null,
        onupgradeneeded: null as (() => void) | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => {
        if (!records.size) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  } as unknown as IDBFactory;
}

const draft: LocalDraft = {
  local_id: "local-1",
  text: "Water stopped",
  language: "en",
  fields: { description: "Water stopped" },
  revision: 3,
  schema_version: "v1",
  photos: [],
  created_at: "2026-01-01T00:00:00Z",
  modified_at: "2026-01-02T00:00:00Z",
};
const entry: QueuedSubmission = {
  client_submission_id: "submit-1",
  local_id: draft.local_id,
  confirmed: {
    confirmed: true,
    revision: 3,
    schema_version: "v1",
    client_submission_id: "submit-1",
  },
  revision: 3,
  schema_version: "v1",
  status: "pending",
  attempts: 0,
  created_at: "2026-01-02T00:00:00Z",
};
const session = {
  session_id: "runtime-only",
  revision: 3,
  schema_version: "v1",
  ready_for_confirmation: true,
  contact: {
    preferred_language: "en",
    preferred_channel: "manual",
    notification_consent: false,
  },
} as Session;

it("detects offline state and stores only allowlisted draft fields", () => {
  expect(browserOnline({ onLine: false })).toBe(false);
  expect(browserOnline({ onLine: true })).toBe(true);
  const target = new EventTarget();
  const changed = vi.fn();
  const stop = watchConnectivity(target, changed);
  target.dispatchEvent(new Event("offline"));
  target.dispatchEvent(new Event("online"));
  expect(changed.mock.calls).toEqual([[false], [true]]);
  stop();
  target.dispatchEvent(new Event("offline"));
  expect(changed).toHaveBeenCalledTimes(2);
  expect(
    allowedDraftFields({
      description: "Issue",
      category: "Water",
      phone: "9000000000",
      recovery_code: "secret",
      contact: { email: "private" },
    }),
  ).toEqual({ description: "Issue", category: "Water" });
});

it("saves, reloads and deletes a local draft with selected media", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  const saved = {
    ...draft,
    photos: [
      {
        file: new File(["photo"], "photo.jpg", { type: "image/jpeg" }),
        ref: {
          attachment_id: "SIM-photo",
          file_name: "photo.jpg",
          mime_type: "image/jpeg",
          size_bytes: 5,
          device_timestamp: "2026-01-01T00:00:00Z",
          simulated: true,
        },
      },
    ],
    audio: new Blob(["voice"], { type: "audio/webm" }),
  };
  await localStore.saveDraft(saved);
  expect(await localStore.latestDraft()).toMatchObject({
    local_id: "local-1",
    text: "Water stopped",
    revision: 3,
  });
  expect((await localStore.latestDraft())?.photos[0].file.size).toBe(5);
  expect((await localStore.latestDraft())?.photos[0].ref.device_timestamp).toBe(
    "2026-01-01T00:00:00Z",
  );
  await localStore.deleteDraft(draft.local_id);
  expect(await localStore.latestDraft()).toBeUndefined();
});

it("persists one queue entry and prevents duplicate or concurrent claims", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  await localStore.enqueue(entry);
  await expect(localStore.enqueue({ ...entry, revision: 4 })).rejects.toThrow(
    "Validated confirmation",
  );
  expect(await localStore.queueEntry()).toEqual(entry);
  await expect(localStore.enqueue(entry)).rejects.toThrow();
  const one = await localStore.claim(entry.client_submission_id);
  const two = await localStore.claim(entry.client_submission_id);
  expect([one, two].filter(Boolean)).toHaveLength(1);
  expect(await cancelPending(entry)).toBe(false);
  await localStore.deleteQueue(entry.client_submission_id);
  expect(await localStore.queueEntry()).toBeUndefined();
  await localStore.enqueue(entry);
  expect(await cancelPending(entry)).toBe(true);
  expect(await localStore.queueEntry()).toBeUndefined();
});

it("blocks offline registration, revalidates on reconnect and cleans sensitive local data after a receipt", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  await localStore.saveDraft(draft);
  await localStore.enqueue(entry);
  const confirm = vi.fn().mockResolvedValue({
    simulated: true,
    grievance_id: "DEMO-GRV-001",
    status: "submitted",
    message: "Simulation",
  });
  const getSession = vi.fn().mockResolvedValue(session);
  const options = { online: false, mock: true, getSession, confirm };
  expect(await syncConfirmed(entry, session, options)).toBe("blocked");
  expect(confirm).not.toHaveBeenCalled();
  expect(await localStore.queueEntry()).toEqual(entry);
  const result = await syncConfirmed(entry, session, {
    ...options,
    online: true,
  });
  expect(result).toMatchObject({ receipt: { simulated: true } });
  expect(confirm).toHaveBeenCalledWith("runtime-only", entry.confirmed);
  expect(await localStore.queueEntry()).toBeUndefined();
  expect(await localStore.latestDraft()).toBeUndefined();
});

it("keeps the submission UUID on retry and requires reconfirmation after schema change", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  await localStore.enqueue(entry);
  const confirm = vi
    .fn()
    .mockRejectedValueOnce(new CitizenApiError("NETWORK_ERROR", "Unavailable"))
    .mockResolvedValue({
      simulated: true,
      grievance_id: "DEMO-GRV-001",
      status: "submitted",
      message: "Simulation",
    });
  const getSession = vi.fn().mockResolvedValue(session);
  expect(
    await syncConfirmed(entry, session, {
      online: true,
      mock: true,
      getSession,
      confirm,
    }),
  ).toBe("failed");
  const pending = (await localStore.queueEntry())!;
  expect(pending.attempts).toBe(1);
  expect(pending.confirmed.client_submission_id).toBe(
    entry.client_submission_id,
  );
  expect(
    await syncConfirmed(pending, session, {
      online: true,
      mock: true,
      getSession,
      confirm,
    }),
  ).toMatchObject({ receipt: { simulated: true } });
  await localStore.enqueue(entry);
  getSession.mockResolvedValue({
    ...session,
    revision: 4,
    schema_version: "v2",
  });
  expect(
    await syncConfirmed(entry, session, {
      online: true,
      mock: true,
      getSession,
      confirm,
    }),
  ).toBe("review_needed");
  expect((await localStore.queueEntry())?.status).toBe("review_needed");
  expect(confirm).toHaveBeenCalledTimes(2);
});

it("stops automatic retries after three failed attempts", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  await localStore.enqueue(entry);
  const confirm = vi
    .fn()
    .mockRejectedValue(new CitizenApiError("NETWORK_ERROR", "Unavailable"));
  const getSession = vi.fn().mockResolvedValue(session);
  for (let attempt = 1; attempt <= 3; attempt++) {
    const current = (await localStore.queueEntry())!;
    expect(
      await syncConfirmed(current, session, {
        online: true,
        mock: true,
        getSession,
        confirm,
      }),
    ).toBe("failed");
    expect((await localStore.queueEntry())?.attempts).toBe(attempt);
  }
  expect((await localStore.queueEntry())?.status).toBe("failed");
  expect(
    await syncConfirmed((await localStore.queueEntry())!, session, {
      online: true,
      mock: true,
      getSession,
      confirm,
    }),
  ).toBe("busy");
  expect(confirm).toHaveBeenCalledTimes(3);
});

it("recovers an uncertain prior registration with the original submission UUID", async () => {
  vi.stubGlobal("indexedDB", memoryIndexedDB());
  await localStore.enqueue(entry);
  const confirm = vi.fn().mockResolvedValue({
    simulated: true,
    grievance_id: "DEMO-GRV-001",
    status: "submitted",
    message: "Prior receipt",
  });
  const result = await syncConfirmed(entry, session, {
    online: true,
    mock: true,
    getSession: vi
      .fn()
      .mockResolvedValue({ ...session, ready_for_confirmation: false }),
    confirm,
  });
  expect(result).toMatchObject({ receipt: { grievance_id: "DEMO-GRV-001" } });
  expect(confirm).toHaveBeenCalledWith(session.session_id, entry.confirmed);
});
