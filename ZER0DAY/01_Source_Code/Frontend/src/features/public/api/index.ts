import { mockAdapter } from "./mock";
import { realAdapter } from "./real";
import type { PublicApi } from "./contracts";

export const publicApi: PublicApi =
  import.meta.env.VITE_DASHBOARD_API_MODE === "real"
    ? realAdapter
    : mockAdapter;

export type { PublicApi };
export * from "./contracts";
