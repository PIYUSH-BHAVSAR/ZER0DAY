import { CitizenApiError, type Receipt, type Session } from "../api/contracts";
import { localStore, type QueuedSubmission } from "./storage";

type Store = Pick<
  typeof localStore,
  "claim" | "saveQueue" | "deleteQueue" | "deleteDraft"
>;
export type SyncResult =
  "blocked" | "busy" | "review_needed" | "failed" | { receipt: Receipt };

export async function syncConfirmed(
  entry: QueuedSubmission,
  session: Session | undefined,
  options: {
    online: boolean;
    onlineNow?: () => boolean;
    mock: boolean;
    getSession: (id: string) => Promise<Session>;
    confirm: (
      id: string,
      payload: QueuedSubmission["confirmed"],
    ) => Promise<Receipt>;
    store?: Store;
  },
): Promise<SyncResult> {
  // Shared guest authorization and evidence staging are not available in HTTP mode.
  if (!options.online || !options.mock || !session) return "blocked";
  const store = options.store ?? localStore;
  const claimed = await store.claim(entry.client_submission_id);
  if (!claimed) return "busy";
  try {
    if (options.onlineNow && !options.onlineNow()) {
      await store.saveQueue({
        ...claimed,
        status: "pending",
        lease_until: undefined,
      });
      return "blocked";
    }
    const latest = await options.getSession(session.session_id);
    if (
      !latest.contact ||
      latest.revision !== claimed.revision ||
      latest.schema_version !== claimed.schema_version
    ) {
      await store.saveQueue({
        ...claimed,
        status: "review_needed",
        lease_until: undefined,
      });
      return "review_needed";
    }
    if (options.onlineNow && !options.onlineNow()) {
      await store.saveQueue({
        ...claimed,
        status: "pending",
        lease_until: undefined,
      });
      return "blocked";
    }
    const receipt = await options.confirm(
      session.session_id,
      claimed.confirmed,
    );
    if (!receipt.simulated)
      throw new Error("Unexpected real registration in mock mode");
    await store.deleteQueue(claimed.client_submission_id);
    await store.deleteDraft(claimed.local_id);
    return { receipt };
  } catch (error) {
    if (
      error instanceof CitizenApiError &&
      ["STALE_DRAFT", "DRAFT_INCOMPLETE"].includes(error.code)
    ) {
      await store.saveQueue({
        ...claimed,
        status: "review_needed",
        lease_until: undefined,
      });
      return "review_needed";
    }
    await store.saveQueue({
      ...claimed,
      status: claimed.attempts >= 3 ? "failed" : "pending",
      lease_until: undefined,
    });
    return "failed";
  }
}

export async function cancelPending(
  entry: QueuedSubmission,
  store = localStore,
) {
  return store.cancelQueue(entry.client_submission_id);
}
