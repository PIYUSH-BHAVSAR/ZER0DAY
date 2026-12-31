import { citizenAccountId } from "../../../shared/api/client";
import type {
  AttachmentRef,
  Confirmation,
  DeviceLocation,
  Message,
} from "../api/contracts";

export type LocalDraft = {
  local_id: string;
  text: string;
  language: Message["language"];
  fields: Record<string, string>;
  revision?: number;
  schema_version?: string;
  photos: { file: File; ref: AttachmentRef }[];
  location?: DeviceLocation;
  audio?: Blob;
  created_at: string;
  modified_at: string;
};
export type QueuedSubmission = {
  client_submission_id: string;
  local_id: string;
  confirmed: Readonly<Confirmation>;
  revision: number;
  schema_version: string;
  status: "pending" | "syncing" | "review_needed" | "failed";
  attempts: number;
  lease_until?: number;
  created_at: string;
};

const DB_NAME = "hackfusion-citizen-local-v1";
const DRAFTS = "drafts";
const QUEUE = "queue";

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined")
    return Promise.reject(new Error("Local storage unavailable"));
  return new Promise((resolve, reject) => {
    const owner = citizenAccountId();
    const request = indexedDB.open(owner ? DB_NAME + "-" + owner : DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DRAFTS))
        db.createObjectStore(DRAFTS, { keyPath: "local_id" });
      if (!db.objectStoreNames.contains(QUEUE))
        db.createObjectStore(QUEUE, { keyPath: "client_submission_id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function transaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, done: (value: T) => void) => void,
): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        let value: T;
        tx.oncomplete = () => {
          db.close();
          resolve(value);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
        run(tx.objectStore(storeName), (result) => {
          value = result;
        });
      }),
  );
}
function read<T>(name: string, key?: IDBValidKey): Promise<T | undefined> {
  return transaction<T | undefined>(name, "readonly", (store, done) => {
    const request = key === undefined ? store.getAll() : store.get(key);
    request.onsuccess = () => done(request.result as T);
  });
}
export const localStore = {
  saveDraft(draft: LocalDraft) {
    return transaction<void>(DRAFTS, "readwrite", (store) => {
      store.put(draft);
    });
  },
  async latestDraft(): Promise<LocalDraft | undefined> {
    const drafts = await read<LocalDraft[]>(DRAFTS);
    return drafts?.sort((a, b) =>
      b.modified_at.localeCompare(a.modified_at),
    )[0];
  },
  deleteDraft(id: string) {
    return transaction<void>(DRAFTS, "readwrite", (store) => {
      store.delete(id);
    });
  },
  async queueEntry(): Promise<QueuedSubmission | undefined> {
    const entries = await read<QueuedSubmission[]>(QUEUE);
    return entries?.sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  },
  enqueue(entry: QueuedSubmission): Promise<void> {
    if (
      !entry.local_id ||
      !entry.client_submission_id ||
      entry.confirmed.confirmed !== true ||
      entry.confirmed.client_submission_id !== entry.client_submission_id ||
      entry.confirmed.revision !== entry.revision ||
      entry.confirmed.schema_version !== entry.schema_version ||
      !Number.isSafeInteger(entry.revision) ||
      entry.revision < 1 ||
      !entry.schema_version
    )
      return Promise.reject(new Error("Validated confirmation required"));
    return transaction<void>(QUEUE, "readwrite", (store) => {
      store.add(entry);
    });
  },
  saveQueue(entry: QueuedSubmission) {
    return transaction<void>(QUEUE, "readwrite", (store) => {
      store.put(entry);
    });
  },
  deleteQueue(id: string) {
    return transaction<void>(QUEUE, "readwrite", (store) => {
      store.delete(id);
    });
  },
  cancelQueue(id: string): Promise<boolean> {
    return transaction<boolean>(QUEUE, "readwrite", (store, done) => {
      const request = store.get(id);
      request.onsuccess = () => {
        const entry = request.result as QueuedSubmission | undefined;
        if (!entry || entry.status !== "pending" || entry.attempts !== 0) {
          done(false);
          return;
        }
        store.delete(id);
        done(true);
      };
    });
  },
  claim(id: string, now = Date.now()): Promise<QueuedSubmission | undefined> {
    return transaction<QueuedSubmission | undefined>(
      QUEUE,
      "readwrite",
      (store, done) => {
        const request = store.get(id);
        request.onsuccess = () => {
          const entry = request.result as QueuedSubmission | undefined;
          if (
            !entry ||
            entry.status === "review_needed" ||
            (entry.status === "syncing" && (entry.lease_until ?? 0) > now) ||
            entry.attempts >= 3
          ) {
            done(undefined);
            return;
          }
          const claimed = {
            ...entry,
            status: "syncing" as const,
            lease_until: now + 30_000,
            attempts: entry.attempts + 1,
          };
          store.put(claimed);
          done(claimed);
        };
      },
    );
  },
};

export function allowedDraftFields(draft: Record<string, unknown> | undefined) {
  const allowed = [
    "description",
    "category",
    "location",
    "duration",
    "urgency",
    "severity",
    "affected_population",
  ];
  return Object.fromEntries(
    allowed.flatMap((key) =>
      typeof draft?.[key] === "string" ? [[key, draft[key] as string]] : [],
    ),
  );
}
